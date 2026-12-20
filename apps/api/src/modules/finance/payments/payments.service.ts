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
import { FinanceConfigService } from '../settings/finance-config.js';
import { dec, minDec, round2, ZERO, type Decimal } from '../shared/money.js';
import {
  formatSequenceNumber,
  NumberSequenceService,
} from '../sequences/number-sequence.service.js';
import type { CreatePaymentDto, ListPaymentsQueryDto } from './dto/payment.dto.js';
import { LockedInvoiceRow, PaymentView, paymentInclude, toPaymentView } from './payment-views.js';

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly sequences: NumberSequenceService,
    private readonly configService: FinanceConfigService,
  ) {}

  async list(access: Access, q: ListPaymentsQueryDto): Promise<Paginated<PaymentView>> {
    const scope = access.scopeFor('finance.payment.read');
    const classroomIds = [...scope.classroomIds];
    if (!scope.all && classroomIds.length === 0) return paginated([], 0, q);

    const where: Prisma.PaymentWhereInput = {
      schoolId: access.schoolId,
      ...(!scope.all
        ? {
            student: {
              enrollments: {
                some: {
                  schoolId: access.schoolId,
                  classroomId: { in: classroomIds },
                  status: 'ACTIVE',
                },
              },
            },
          }
        : {}),
      ...(q.studentId ? { studentId: q.studentId } : {}),
      ...(q.status ? { status: q.status } : {}),
      ...(q.method ? { method: q.method } : {}),
      ...(q.search
        ? {
            OR: [
              { receiptNumber: { contains: q.search, mode: 'insensitive' } },
              { student: { name: { contains: q.search, mode: 'insensitive' } } },
              { student: { nis: { contains: q.search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [rows, total] = await Promise.all([
      this.prisma.payment.findMany({
        where,
        include: paymentInclude,
        orderBy: [{ paidAt: 'desc' }, { createdAt: 'desc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.payment.count({ where }),
    ]);

    return paginated(rows.map(toPaymentView), total, q);
  }

  async get(access: Access, id: string): Promise<PaymentView> {
    const scope = access.scopeFor('finance.payment.read');
    const p = await this.prisma.payment.findFirst({
      where: { id, schoolId: access.schoolId },
      include: paymentInclude,
    });
    if (!p) throw new NotFoundException('Pembayaran tidak ditemukan');
    if (!scope.all) {
      const enrolled = await this.prisma.enrollment.findFirst({
        where: {
          schoolId: access.schoolId,
          studentId: p.studentId,
          classroomId: { in: [...scope.classroomIds] },
          status: 'ACTIVE',
        },
        select: { id: true },
      });
      if (!enrolled) {
        throw new ForbiddenException('Anda tidak memiliki akses ke pembayaran siswa kelas lain');
      }
    }
    return toPaymentView(p);
  }

  async create(access: Access, dto: CreatePaymentDto): Promise<PaymentView> {
    const config = await this.configService.getForSchool(access.schoolId);
    const amount = round2(dec(dto.amount));
    if (amount.lessThanOrEqualTo(ZERO)) {
      throw new BadRequestException('Nominal pembayaran harus lebih dari 0');
    }
    if (!config.methods.includes(dto.method)) {
      throw new BadRequestException(`Metode pembayaran ${dto.method} tidak diaktifkan`);
    }

    const paidAt = dto.paidAt ? new Date(dto.paidAt) : new Date();
    const minInstallment = round2(dec(config.minInstallment));

    const created = await this.prisma.$transaction(async (tx) => {
      const student = await tx.student.findFirst({
        where: { id: dto.studentId, schoolId: access.schoolId },
        select: { id: true },
      });
      if (!student) throw new NotFoundException('Siswa tidak ditemukan');

      const plan: { invoiceId: string; amount: Decimal }[] = [];
      let locked: LockedInvoiceRow[];

      if (dto.allocations && dto.allocations.length > 0) {
        const seen = new Set<string>();
        let allocSum = ZERO;
        for (const a of dto.allocations) {
          if (seen.has(a.invoiceId)) {
            throw new BadRequestException(
              'Tagihan tidak boleh muncul lebih dari satu kali dalam alokasi',
            );
          }
          seen.add(a.invoiceId);
          const aAmt = round2(dec(a.amount));
          if (aAmt.lessThanOrEqualTo(ZERO)) {
            throw new BadRequestException('Nominal alokasi harus lebih dari 0');
          }
          allocSum = round2(allocSum.add(aAmt));
          plan.push({ invoiceId: a.invoiceId, amount: aAmt });
        }
        if (!allocSum.equals(amount)) {
          throw new BadRequestException({
            code: 'ALLOCATION_MISMATCH',
            message: 'Total alokasi harus sama dengan nominal pembayaran',
          });
        }

        const sortedIds = [...seen].sort();
        locked = await tx.$queryRaw<LockedInvoiceRow[]>`
          SELECT id::text, student_id::text, total::text, paid_amount::text, status::text, due_date
          FROM invoices
          WHERE id = ANY(${sortedIds}::uuid[]) AND school_id = ${access.schoolId}::uuid
          ORDER BY id ASC
          FOR UPDATE
        `;
        if (locked.length !== sortedIds.length) {
          throw new NotFoundException('Salah satu tagihan tidak ditemukan');
        }
      } else {
        if (!config.autoAllocate) {
          throw new BadRequestException('Alokasi tagihan wajib diisi');
        }
        const openIds = await tx.invoice.findMany({
          where: {
            schoolId: access.schoolId,
            studentId: dto.studentId,
            status: { in: ['UNPAID', 'PARTIAL'] },
          },
          select: { id: true },
          orderBy: { id: 'asc' },
        });
        if (openIds.length === 0) {
          throw new BadRequestException({
            code: 'NO_OPEN_INVOICES',
            message: 'Siswa tidak memiliki tagihan terbuka',
          });
        }
        const ids = openIds.map((r) => r.id);
        locked = await tx.$queryRaw<LockedInvoiceRow[]>`
          SELECT id::text, student_id::text, total::text, paid_amount::text, status::text, due_date
          FROM invoices
          WHERE id = ANY(${ids}::uuid[]) AND school_id = ${access.schoolId}::uuid
          ORDER BY id ASC
          FOR UPDATE
        `;

        const byDue = [...locked]
          .filter((inv) => inv.status === 'UNPAID' || inv.status === 'PARTIAL')
          .sort((a, b) => {
            const diff = new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
            return diff !== 0 ? diff : a.id.localeCompare(b.id);
          });

        let left = amount;
        for (const inv of byDue) {
          if (left.lessThanOrEqualTo(ZERO)) break;
          const remaining = round2(dec(inv.total).sub(dec(inv.paid_amount)));
          if (remaining.lessThanOrEqualTo(ZERO)) continue;
          const take = round2(minDec(left, remaining));
          plan.push({ invoiceId: inv.id, amount: take });
          left = round2(left.sub(take));
        }

        if (left.greaterThan(ZERO)) {
          throw new BadRequestException({
            code: 'OVERPAYMENT',
            message: 'Nominal pembayaran melebihi total sisa tagihan siswa',
          });
        }
      }

      const byId = new Map(locked.map((r) => [r.id, r]));

      for (const item of plan) {
        const inv = byId.get(item.invoiceId);
        if (!inv) throw new NotFoundException('Tagihan tidak ditemukan');
        if (inv.student_id !== dto.studentId) {
          throw new BadRequestException({
            code: 'INVOICE_STUDENT_MISMATCH',
            message: 'Tagihan bukan milik siswa yang dipilih',
          });
        }
        if (inv.status === 'VOID' || inv.status === 'PAID') {
          throw new BadRequestException({
            code: 'INVOICE_NOT_PAYABLE',
            message: 'Tagihan sudah lunas atau dibatalkan',
          });
        }
        const remaining = round2(dec(inv.total).sub(dec(inv.paid_amount)));
        if (item.amount.greaterThan(remaining)) {
          throw new BadRequestException({
            code: 'OVERPAYMENT',
            message: 'Nominal alokasi melebihi sisa tagihan',
          });
        }
        const isPartial = item.amount.lessThan(remaining);
        if (isPartial) {
          if (!config.allowInstallment) {
            throw new BadRequestException({
              code: 'INSTALLMENT_NOT_ALLOWED',
              message: 'Pembayaran cicilan tidak diizinkan oleh pengaturan sekolah',
            });
          }
          if (item.amount.lessThan(minInstallment)) {
            throw new BadRequestException({
              code: 'BELOW_MIN_INSTALLMENT',
              message: `Nominal cicilan minimal Rp ${minInstallment.toFixed(0)}`,
            });
          }
        }
      }

      const paidYear = paidAt.getUTCFullYear();
      const paidMonth = paidAt.getUTCMonth() + 1;
      let receiptNumber = '';
      for (let attempt = 0; attempt < 25; attempt++) {
        const seq = await this.sequences.next(tx, access.schoolId, 'receipt', String(paidYear));
        const candidate = formatSequenceNumber(config.receiptNumberFormat, {
          year: paidYear,
          month: paidMonth,
          seq,
        });
        const exists = await tx.payment.findUnique({
          where: {
            schoolId_receiptNumber: { schoolId: access.schoolId, receiptNumber: candidate },
          },
          select: { id: true },
        });
        if (!exists) {
          receiptNumber = candidate;
          break;
        }
      }
      if (!receiptNumber) {
        throw new ConflictException('Gagal menghasilkan nomor kuitansi unik');
      }

      const payment = await tx.payment.create({
        data: {
          schoolId: access.schoolId,
          studentId: dto.studentId,
          receiptNumber,
          amount,
          method: dto.method,
          paidAt,
          receivedById: access.userId,
          note: dto.note ?? null,
          status: 'VALID',
          allocations: {
            create: plan.map((item) => ({
              schoolId: access.schoolId,
              invoiceId: item.invoiceId,
              amount: item.amount,
            })),
          },
        },
        include: paymentInclude,
      });

      for (const item of plan) {
        const inv = byId.get(item.invoiceId)!;
        const total = round2(dec(inv.total));
        const nextPaid = round2(dec(inv.paid_amount).add(item.amount));
        const nextStatus = nextPaid.greaterThanOrEqualTo(total) ? 'PAID' : 'PARTIAL';
        await tx.invoice.update({
          where: { id: inv.id },
          data: { paidAmount: nextPaid, status: nextStatus },
        });
      }

      await this.audit.logAccess(tx, access, {
        action: 'finance.payment.create',
        entity: 'payment',
        entityId: payment.id,
        after: toPaymentView(payment),
      });

      return payment;
    });

    return toPaymentView(created);
  }
}
