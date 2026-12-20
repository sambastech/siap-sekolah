import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import type { Access } from '../../access/permissions/access.js';
import { dec, minDec, round2, ZERO, type Decimal } from '../shared/money.js';

export interface CandidateRule {
  id: string;
  classroomId?: string | null;
  gradeLevelId: string | null;
  majorId: string | null;
  amount: Decimal;
}

export interface DiscountInput {
  type: 'PERCENT' | 'FIXED';
  value: Decimal;
}

export interface PricingResult {
  amount: Decimal;
  discount: Decimal;
  netAmount: Decimal;
  ruleId: string;
}

export function selectBestFeeRule(
  rules: CandidateRule[],
  gradeLevelId: string | null,
  majorId: string | null,
  classroomId: string | null = null,
): CandidateRule | null {
  let best: CandidateRule | null = null;
  let bestScore = -1;

  for (const r of rules) {
    const ruleClassId = r.classroomId ?? null;
    if (ruleClassId !== null) {
      if (ruleClassId !== classroomId) continue;
      if (4 > bestScore) {
        bestScore = 4;
        best = r;
      }
      continue;
    }

    const gradeMatch = r.gradeLevelId === null || r.gradeLevelId === gradeLevelId;
    const majorMatch = r.majorId === null || r.majorId === majorId;
    if (!gradeMatch || !majorMatch) continue;

    let score = 0;
    if (r.gradeLevelId !== null && r.majorId !== null) score = 3;
    else if (r.gradeLevelId !== null) score = 2;
    else if (r.majorId !== null) score = 1;

    if (score > bestScore) {
      bestScore = score;
      best = r;
    }
  }
  return best;
}

export function calculateDiscount(baseAmount: Decimal, discounts: DiscountInput[]): Decimal {
  const base = round2(baseAmount);
  if (base.lessThanOrEqualTo(ZERO) || discounts.length === 0) return ZERO;

  let totalDiscount = ZERO;

  for (const d of discounts) {
    if (d.type !== 'PERCENT') continue;
    const cut = round2(base.mul(d.value).div(100));
    totalDiscount = totalDiscount.add(cut);
  }

  for (const d of discounts) {
    if (d.type !== 'FIXED') continue;
    totalDiscount = totalDiscount.add(round2(d.value));
  }

  return round2(minDec(base, totalDiscount));
}

@Injectable()
export class FeePricingService {
  async resolve(
    tx: Prisma.TransactionClient,
    access: Access,
    params: { studentId: string; feeTypeId: string; academicYearId: string },
  ): Promise<PricingResult> {
    const student = await tx.student.findFirst({
      where: { id: params.studentId, schoolId: access.schoolId },
      select: {
        id: true,
        enrollments: {
          where: { academicYearId: params.academicYearId, status: 'ACTIVE' },
          select: {
            classroomId: true,
            classroom: { select: { gradeLevelId: true, majorId: true } },
          },
          take: 1,
        },
      },
    });
    if (!student) throw new NotFoundException('Siswa tidak ditemukan');

    const activeEnrollment = student.enrollments[0] ?? null;
    const classroomId = activeEnrollment?.classroomId ?? null;
    const gradeLevelId = activeEnrollment?.classroom.gradeLevelId ?? null;
    const majorId = activeEnrollment?.classroom.majorId ?? null;

    const rules = await tx.feeRule.findMany({
      where: {
        schoolId: access.schoolId,
        feeTypeId: params.feeTypeId,
        academicYearId: params.academicYearId,
      },
      select: { id: true, classroomId: true, gradeLevelId: true, majorId: true, amount: true },
    });

    const chosen = selectBestFeeRule(rules, gradeLevelId, majorId, classroomId);
    if (!chosen) {
      throw new BadRequestException({
        code: 'FEE_RULE_NOT_FOUND',
        message: 'Tarif belum diatur',
      });
    }

    const studentDiscounts = await tx.studentDiscount.findMany({
      where: {
        schoolId: access.schoolId,
        studentId: params.studentId,
        academicYearId: params.academicYearId,
        discount: { isActive: true },
        OR: [{ feeTypeId: null }, { feeTypeId: params.feeTypeId }],
      },
      select: { discount: { select: { type: true, value: true } } },
    });

    const amount = round2(dec(chosen.amount));
    const discount = calculateDiscount(
      amount,
      studentDiscounts.map((sd) => ({
        type: sd.discount.type,
        value: dec(sd.discount.value),
      })),
    );
    const netAmount = round2(amount.sub(discount));

    return { amount, discount, netAmount, ruleId: chosen.id };
  }
}
