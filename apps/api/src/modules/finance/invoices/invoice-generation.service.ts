import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { parseYmd, todayIn } from '../../../common/utils/dates.js';
import { FinanceConfigService } from '../settings/finance-config.js';
import { calculateDiscount, selectBestFeeRule } from '../fees/fee-pricing.service.js';
import { dec, moneyStr, round2, ZERO } from '../shared/money.js';
import {
  formatSequenceNumber,
  NumberSequenceService,
} from '../sequences/number-sequence.service.js';
import type { BulkCreateInvoicesDto } from './dto/invoice.dto.js';
import { resolveAcademicYearId, getSchoolTimezone, defaultDueDate } from './invoice-helpers.js';
import { BulkCreateResult } from './invoice-views.js';

@Injectable()
export class InvoiceGenerationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly sequences: NumberSequenceService,
    private readonly configService: FinanceConfigService,
  ) {}

  async bulkCreate(access: Access, dto: BulkCreateInvoicesDto): Promise<BulkCreateResult> {
    const config = await this.configService.getForSchool(access.schoolId);

    return this.prisma.$transaction(
      async (tx) => {
        const yearId = await resolveAcademicYearId(tx, access.schoolId, dto.academicYearId);
        const ft = await tx.feeType.findFirst({
          where: { id: dto.feeTypeId, schoolId: access.schoolId },
          select: { id: true, name: true, recurrence: true, isActive: true },
        });
        if (!ft) throw new NotFoundException('Jenis biaya tidak ditemukan');
        if (!ft.isActive) {
          throw new BadRequestException(`Jenis biaya "${ft.name}" tidak aktif`);
        }

        const period =
          dto.period && dto.period.length > 0 ? dto.period : ft.recurrence === 'ONCE' ? 'ONCE' : '';
        if (!period) {
          throw new BadRequestException(`Periode wajib diisi untuk jenis biaya "${ft.name}"`);
        }

        const tz = await getSchoolTimezone(tx, access.schoolId);
        const issueYmd = dto.issueDate ?? todayIn(tz);
        const dueYmd = dto.dueDate ?? defaultDueDate(issueYmd, config.dueDay);
        const [issueY, issueM] = issueYmd.split('-').map(Number);
        const seqPeriod = `${issueY}-${String(issueM).padStart(2, '0')}`;

        const enrollments = await tx.enrollment.findMany({
          where: {
            schoolId: access.schoolId,
            academicYearId: yearId,
            status: 'ACTIVE',
            student: { status: 'ACTIVE' },
            ...(dto.classroomId ? { classroomId: dto.classroomId } : {}),
            ...(dto.gradeLevelId || dto.majorId
              ? {
                  classroom: {
                    ...(dto.gradeLevelId ? { gradeLevelId: dto.gradeLevelId } : {}),
                    ...(dto.majorId ? { majorId: dto.majorId } : {}),
                  },
                }
              : {}),
          },
          select: {
            classroomId: true,
            classroom: { select: { gradeLevelId: true, majorId: true } },
            student: { select: { id: true, name: true } },
          },
          orderBy: { student: { nis: 'asc' } },
        });

        const studentIds = enrollments.map((e) => e.student.id);
        const [existingItems, rules, allStudentDiscounts] = await Promise.all([
          tx.invoiceItem.findMany({
            where: {
              schoolId: access.schoolId,
              feeTypeId: ft.id,
              period,
              isActive: true,
              studentId: { in: studentIds },
            },
            select: { studentId: true },
          }),
          tx.feeRule.findMany({
            where: {
              schoolId: access.schoolId,
              feeTypeId: ft.id,
              academicYearId: yearId,
            },
            select: {
              id: true,
              classroomId: true,
              gradeLevelId: true,
              majorId: true,
              amount: true,
            },
          }),
          tx.studentDiscount.findMany({
            where: {
              schoolId: access.schoolId,
              studentId: { in: studentIds },
              academicYearId: yearId,
              discount: { isActive: true },
              OR: [{ feeTypeId: null }, { feeTypeId: ft.id }],
            },
            select: {
              studentId: true,
              discount: { select: { type: true, value: true } },
            },
          }),
        ]);

        const alreadyBilled = new Set(existingItems.map((i) => i.studentId));
        const discountsByStudent = new Map<
          string,
          { type: 'PERCENT' | 'FIXED'; value: ReturnType<typeof dec> }[]
        >();
        for (const sd of allStudentDiscounts) {
          const arr = discountsByStudent.get(sd.studentId) ?? [];
          arr.push({ type: sd.discount.type, value: dec(sd.discount.value) });
          discountsByStudent.set(sd.studentId, arr);
        }

        const skipped: BulkCreateResult['skipped'] = [];
        const toCreate: {
          studentId: string;
          amount: ReturnType<typeof round2>;
          discount: ReturnType<typeof round2>;
          netAmount: ReturnType<typeof round2>;
        }[] = [];

        for (const enr of enrollments) {
          const { student } = enr;
          if (alreadyBilled.has(student.id)) {
            skipped.push({
              studentId: student.id,
              studentName: student.name,
              reason: 'Tagihan aktif untuk periode ini sudah ada',
            });
            continue;
          }

          const chosen = selectBestFeeRule(
            rules,
            enr.classroom.gradeLevelId,
            enr.classroom.majorId,
            enr.classroomId,
          );
          if (!chosen) {
            skipped.push({
              studentId: student.id,
              studentName: student.name,
              reason: 'Tarif belum diatur',
            });
            continue;
          }

          const amount = round2(dec(chosen.amount));
          const discount = calculateDiscount(amount, discountsByStudent.get(student.id) ?? []);
          const netAmount = round2(amount.sub(discount));
          toCreate.push({ studentId: student.id, amount, discount, netAmount });
        }

        if (toCreate.length === 0) {
          return { created: 0, skipped };
        }

        const startSeq = await this.sequences.reserveRange(
          tx,
          access.schoolId,
          'invoice',
          seqPeriod,
          toCreate.length,
        );
        const description =
          dto.description ?? (period === 'ONCE' ? ft.name : `${ft.name} (${period})`);
        const issueDateObj = parseYmd(issueYmd);
        const dueDateObj = parseYmd(dueYmd);

        let created = 0;
        let grandTotal = ZERO;
        const numbers: string[] = [];
        for (let i = 0; i < toCreate.length; i += 1) {
          const item = toCreate[i];
          const number = formatSequenceNumber(config.invoiceNumberFormat, {
            year: issueY,
            month: issueM,
            seq: startSeq + i,
          });

          const inv = await tx.invoice.create({
            data: {
              schoolId: access.schoolId,
              studentId: item.studentId,
              number,
              issueDate: issueDateObj,
              dueDate: dueDateObj,
              total: item.netAmount,
              paidAmount: ZERO,
              status: item.netAmount.equals(ZERO) ? 'PAID' : 'UNPAID',
              items: {
                create: {
                  schoolId: access.schoolId,
                  studentId: item.studentId,
                  feeTypeId: ft.id,
                  description,
                  period,
                  amount: item.amount,
                  discount: item.discount,
                  isActive: true,
                },
              },
            },
            select: { id: true, number: true, total: true },
          });

          numbers.push(inv.number);
          grandTotal = grandTotal.add(inv.total);
          created += 1;
        }

        await this.audit.logAccess(tx, access, {
          action: 'finance.invoice.bulk_create',
          entity: 'invoice',
          after: {
            feeTypeId: ft.id,
            feeType: ft.name,
            period,
            academicYearId: yearId,
            classroomId: dto.classroomId ?? null,
            gradeLevelId: dto.gradeLevelId ?? null,
            majorId: dto.majorId ?? null,
            issueDate: issueYmd,
            dueDate: dueYmd,
            created,
            skipped: skipped.length,
            total: moneyStr(grandTotal),
            firstNumber: numbers[0],
            lastNumber: numbers[numbers.length - 1],
          },
        });

        return { created, skipped };
      },
      { timeout: 60_000 },
    );
  }
}
