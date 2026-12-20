import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { paginated, toPrismaPage, type Paginated } from '../../../common/pagination/pagination.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { parseYmd, todayIn } from '../../../common/utils/dates.js';
import { FinanceConfigService } from '../settings/finance-config.js';
import { FeePricingService } from '../fees/fee-pricing.service.js';
import { dec, round2, ZERO } from '../shared/money.js';
import {
  formatSequenceNumber,
  NumberSequenceService,
} from '../sequences/number-sequence.service.js';
import type {
  BulkVoidInvoicesDto,
  CreateInvoiceDto,
  ListInvoicesQueryDto,
  VoidInvoiceDto,
} from './dto/invoice.dto.js';
import { resolveAcademicYearId, getSchoolTimezone, defaultDueDate } from './invoice-helpers.js';
import {
  InvoiceListItem,
  listInclude,
  toListItem,
  InvoiceDetail,
  detailInclude,
  toDetail,
  BulkVoidResult,
} from './invoice-views.js';

@Injectable()
export class InvoicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly pricing: FeePricingService,
    private readonly sequences: NumberSequenceService,
    private readonly configService: FinanceConfigService,
  ) {}

  async list(access: Access, q: ListInvoicesQueryDto): Promise<Paginated<InvoiceListItem>> {
    const scope = access.scopeFor('finance.invoice.read');
    const classroomIds = [...scope.classroomIds];
    if (!scope.all && classroomIds.length === 0) return paginated([], 0, q);
    if (!scope.all && q.classroomId && !scope.classroomIds.has(q.classroomId)) {
      return paginated([], 0, q);
    }
    const scopedClassroomFilter = !scope.all
      ? q.classroomId
        ? q.classroomId
        : { in: classroomIds }
      : q.classroomId;

    const where: Prisma.InvoiceWhereInput = {
      schoolId: access.schoolId,
      ...(q.status ? { status: q.status } : {}),
      ...(q.studentId ? { studentId: q.studentId } : {}),
      ...(scopedClassroomFilter
        ? {
            student: {
              enrollments: {
                some: {
                  schoolId: access.schoolId,
                  classroomId: scopedClassroomFilter,
                  status: 'ACTIVE',
                },
              },
            },
          }
        : {}),
      ...(q.period ? { items: { some: { period: q.period } } } : {}),
      ...(q.search
        ? {
            OR: [
              { number: { contains: q.search, mode: 'insensitive' } },
              { student: { name: { contains: q.search, mode: 'insensitive' } } },
              { student: { nis: { contains: q.search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [rows, total] = await Promise.all([
      this.prisma.invoice.findMany({
        where,
        include: listInclude,
        orderBy: [{ issueDate: 'desc' }, { createdAt: 'desc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.invoice.count({ where }),
    ]);

    return paginated(rows.map(toListItem), total, q);
  }

  async get(access: Access, id: string): Promise<InvoiceDetail> {
    const scope = access.scopeFor('finance.invoice.read');
    const inv = await this.prisma.invoice.findFirst({
      where: { id, schoolId: access.schoolId },
      include: detailInclude,
    });
    if (!inv) throw new NotFoundException('Tagihan tidak ditemukan');
    if (!scope.all) {
      const enrolled = await this.prisma.enrollment.findFirst({
        where: {
          schoolId: access.schoolId,
          studentId: inv.studentId,
          classroomId: { in: [...scope.classroomIds] },
          status: 'ACTIVE',
        },
        select: { id: true },
      });
      if (!enrolled) {
        throw new ForbiddenException('Anda tidak memiliki akses ke tagihan siswa kelas lain');
      }
    }
    return toDetail(inv);
  }

  async create(access: Access, dto: CreateInvoiceDto): Promise<InvoiceDetail> {
    const config = await this.configService.getForSchool(access.schoolId);

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const yearId = await resolveAcademicYearId(tx, access.schoolId, dto.academicYearId);
        const tz = await getSchoolTimezone(tx, access.schoolId);
        const issueYmd = dto.issueDate ?? todayIn(tz);
        const dueYmd = dto.dueDate ?? defaultDueDate(issueYmd, config.dueDay);

        const [issueY, issueM] = issueYmd.split('-').map(Number);

        const preparedItems: {
          feeTypeId: string;
          description: string;
          period: string;
          amount: Prisma.Decimal;
          discount: Prisma.Decimal;
        }[] = [];

        let total = ZERO;

        for (const item of dto.items) {
          const ft = await tx.feeType.findFirst({
            where: { id: item.feeTypeId, schoolId: access.schoolId },
            select: { id: true, name: true, recurrence: true, isActive: true },
          });
          if (!ft) throw new NotFoundException('Jenis biaya tidak ditemukan');
          if (!ft.isActive) {
            throw new BadRequestException(`Jenis biaya "${ft.name}" tidak aktif`);
          }

          const period =
            item.period && item.period.length > 0
              ? item.period
              : ft.recurrence === 'ONCE'
                ? 'ONCE'
                : '';
          if (!period) {
            throw new BadRequestException(`Periode wajib diisi untuk jenis biaya "${ft.name}"`);
          }

          const resolved = await this.pricing.resolve(tx, access, {
            studentId: dto.studentId,
            feeTypeId: ft.id,
            academicYearId: yearId,
          });

          const description =
            item.description ?? (period === 'ONCE' ? ft.name : `${ft.name} (${period})`);

          preparedItems.push({
            feeTypeId: ft.id,
            description,
            period,
            amount: resolved.amount,
            discount: resolved.discount,
          });
          total = round2(total.add(resolved.netAmount));
        }

        const seqPeriod = `${issueY}-${String(issueM).padStart(2, '0')}`;
        const seq = await this.sequences.next(tx, access.schoolId, 'invoice', seqPeriod);
        const number = formatSequenceNumber(config.invoiceNumberFormat, {
          year: issueY,
          month: issueM,
          seq,
        });

        const status = total.equals(ZERO) ? 'PAID' : 'UNPAID';

        const invoice = await tx.invoice.create({
          data: {
            schoolId: access.schoolId,
            studentId: dto.studentId,
            number,
            issueDate: parseYmd(issueYmd),
            dueDate: parseYmd(dueYmd),
            total,
            paidAmount: ZERO,
            status,
            items: {
              create: preparedItems.map((it) => ({
                schoolId: access.schoolId,
                studentId: dto.studentId,
                feeTypeId: it.feeTypeId,
                description: it.description,
                period: it.period,
                amount: it.amount,
                discount: it.discount,
                isActive: true,
              })),
            },
          },
          include: detailInclude,
        });

        await this.audit.logAccess(tx, access, {
          action: 'finance.invoice.create',
          entity: 'invoice',
          entityId: invoice.id,
          after: toDetail(invoice),
        });

        return invoice;
      });

      return toDetail(created);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException({
          code: 'DUPLICATE_INVOICE',
          message: 'Tagihan aktif untuk siswa, jenis biaya, dan periode ini sudah ada',
        });
      }
      throw error;
    }
  }

  async voidInvoice(access: Access, id: string, dto: VoidInvoiceDto): Promise<InvoiceDetail> {
    const updated = await this.prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<{ id: string }[]>`
        SELECT id::text FROM invoices
        WHERE id = ${id}::uuid AND school_id = ${access.schoolId}::uuid
        FOR UPDATE
      `;
      if (locked.length === 0) throw new NotFoundException('Tagihan tidak ditemukan');

      const inv = await tx.invoice.findFirst({
        where: { id, schoolId: access.schoolId },
        include: detailInclude,
      });
      if (!inv) throw new NotFoundException('Tagihan tidak ditemukan');
      if (inv.status === 'VOID') {
        throw new BadRequestException('Tagihan sudah dibatalkan');
      }
      if (dec(inv.paidAmount).greaterThan(ZERO)) {
        throw new BadRequestException({
          code: 'INVOICE_HAS_PAYMENT',
          message:
            'Tagihan yang sudah memiliki pembayaran tidak dapat dibatalkan. Batalkan pembayarannya terlebih dahulu.',
        });
      }

      const before = toDetail(inv);
      await tx.invoiceItem.updateMany({
        where: { invoiceId: inv.id, schoolId: access.schoolId },
        data: { isActive: false },
      });

      const next = await tx.invoice.update({
        where: { id: inv.id },
        data: {
          status: 'VOID',
          voidReason: dto.reason,
          voidedAt: new Date(),
        },
        include: detailInclude,
      });

      await this.audit.logAccess(tx, access, {
        action: 'finance.invoice.void',
        entity: 'invoice',
        entityId: next.id,
        before,
        after: toDetail(next),
      });
      return next;
    });

    return toDetail(updated);
  }

  async bulkVoid(access: Access, dto: BulkVoidInvoicesDto): Promise<BulkVoidResult> {
    const uniqueIds = [...new Set(dto.invoiceIds)].sort();
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw<{ id: string }[]>`
        SELECT id::text FROM invoices
        WHERE id = ANY(${uniqueIds}::uuid[]) AND school_id = ${access.schoolId}::uuid
        ORDER BY id ASC
        FOR UPDATE
      `;

      const rows = await tx.invoice.findMany({
        where: { id: { in: uniqueIds }, schoolId: access.schoolId },
        select: { id: true, number: true, status: true, paidAmount: true },
      });

      const skipped: BulkVoidResult['skipped'] = [];
      const toVoid: { id: string; number: string }[] = [];

      for (const inv of rows) {
        if (inv.status === 'VOID') {
          skipped.push({ invoiceId: inv.id, number: inv.number, reason: 'Sudah dibatalkan' });
          continue;
        }
        if (dec(inv.paidAmount).greaterThan(ZERO)) {
          skipped.push({
            invoiceId: inv.id,
            number: inv.number,
            reason: 'Sudah memiliki pembayaran aktif',
          });
          continue;
        }
        toVoid.push({ id: inv.id, number: inv.number });
      }

      if (toVoid.length > 0) {
        const voidIds = toVoid.map((v) => v.id);
        const now = new Date();
        await tx.invoiceItem.updateMany({
          where: { invoiceId: { in: voidIds }, schoolId: access.schoolId },
          data: { isActive: false },
        });
        await tx.invoice.updateMany({
          where: { id: { in: voidIds }, schoolId: access.schoolId },
          data: { status: 'VOID', voidReason: dto.reason, voidedAt: now },
        });
        await this.audit.logAccess(tx, access, {
          action: 'finance.invoice.bulk_void',
          entity: 'invoice',
          after: {
            count: toVoid.length,
            reason: dto.reason,
            invoiceNumbers: toVoid.map((v) => v.number),
          },
        });
      }

      return { voided: toVoid.length, skipped };
    });
  }
}
