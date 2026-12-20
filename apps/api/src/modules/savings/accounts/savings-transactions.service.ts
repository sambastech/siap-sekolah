import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ymdInZone } from '../../../common/utils/dates.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { dec, moneyStr, round2, rupiahText, ZERO } from '../../finance/shared/money.js';
import {
  formatSequenceNumber,
  NumberSequenceService,
} from '../../finance/sequences/number-sequence.service.js';
import { SavingsConfigService } from '../settings/savings-config.service.js';
import type { CreateSavingsTransactionDto, VoidSavingsTransactionDto } from './dto/savings.dto.js';
import {
  toTransactionView,
  transactionInclude,
  type SavingsTransactionView,
} from './savings-views.js';

interface LockedAccount {
  id: string;
  balance: string;
  status: 'ACTIVE' | 'CLOSED';
}

const FUTURE_TOLERANCE_MS = 5 * 60 * 1000;

@Injectable()
export class SavingsTransactionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly sequences: NumberSequenceService,
    private readonly config: SavingsConfigService,
  ) {}

  private async lockAccount(
    tx: Prisma.TransactionClient,
    schoolId: string,
    studentId: string,
  ): Promise<LockedAccount | undefined> {
    const rows = await tx.$queryRaw<LockedAccount[]>`
      SELECT id::text, balance::text, status::text FROM savings_accounts
      WHERE school_id = ${schoolId}::uuid AND student_id = ${studentId}::uuid
      FOR UPDATE
    `;
    return rows[0];
  }

  async create(access: Access, dto: CreateSavingsTransactionDto): Promise<SavingsTransactionView> {
    const config = await this.config.getForSchool(access.schoolId);
    const amount = round2(dec(dto.amount));
    if (amount.lessThanOrEqualTo(ZERO)) {
      throw new BadRequestException('Nominal harus lebih dari 0');
    }
    if (!config.methods.includes(dto.method)) {
      throw new BadRequestException(`Metode ${dto.method} tidak diaktifkan untuk tabungan`);
    }
    const occurredAt = dto.occurredAt ? new Date(dto.occurredAt) : new Date();
    if (occurredAt.getTime() > Date.now() + FUTURE_TOLERANCE_MS) {
      throw new BadRequestException('Tanggal transaksi tidak boleh di masa depan');
    }
    const isDeposit = dto.type === 'DEPOSIT';
    if (isDeposit && amount.lessThan(dec(config.minDeposit))) {
      throw new BadRequestException({
        code: 'BELOW_MIN_DEPOSIT',
        message: `Setoran minimal ${rupiahText(config.minDeposit)}`,
      });
    }
    if (!isDeposit && !config.withdrawalEnabled) {
      throw new BadRequestException({
        code: 'WITHDRAWAL_DISABLED',
        message: 'Penarikan tabungan sedang ditutup oleh sekolah',
      });
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const student = await tx.student.findFirst({
        where: { id: dto.studentId, schoolId: access.schoolId },
        select: { id: true, status: true, name: true },
      });
      if (!student) throw new NotFoundException('Siswa tidak ditemukan');
      if (isDeposit && student.status !== 'ACTIVE') {
        throw new BadRequestException('Setoran hanya untuk siswa aktif');
      }

      if (isDeposit) {
        await tx.$executeRaw`
          INSERT INTO savings_accounts (id, school_id, student_id, balance, status, opened_at, created_at, updated_at)
          VALUES (${randomUUID()}::uuid, ${access.schoolId}::uuid, ${student.id}::uuid, 0, 'ACTIVE', NOW(), NOW(), NOW())
          ON CONFLICT (student_id) DO NOTHING
        `;
      }
      const account = await this.lockAccount(tx, access.schoolId, student.id);
      if (!account) {
        throw new BadRequestException({
          code: 'NO_ACCOUNT',
          message: 'Siswa belum memiliki tabungan',
        });
      }
      const balance = dec(account.balance);
      let newBalance: Prisma.Decimal;
      if (isDeposit) {
        newBalance = round2(balance.add(amount));
      } else {
        if (account.status === 'CLOSED') {
          throw new BadRequestException('Rekening tabungan sudah ditutup');
        }
        const available = round2(balance.sub(dec(config.minBalance)));
        if (amount.greaterThan(available)) {
          throw new BadRequestException({
            code: 'INSUFFICIENT_BALANCE',
            message: `Saldo tidak cukup. Maksimal penarikan ${rupiahText(
              available.greaterThan(ZERO) ? available : ZERO,
            )}`,
          });
        }
        newBalance = round2(balance.sub(amount));
      }

      const local = ymdInZone(occurredAt, await this.timezone(tx, access.schoolId));
      const year = Number(local.slice(0, 4));
      const month = Number(local.slice(5, 7));
      const seq = await this.sequences.next(tx, access.schoolId, 'savings', local.slice(0, 7));
      const number = formatSequenceNumber(config.numberFormat, { year, month, seq });

      await tx.savingsAccount.update({
        where: { id: account.id },
        data: {
          balance: newBalance,
          ...(account.status === 'CLOSED' ? { status: 'ACTIVE', closedAt: null } : {}),
        },
      });
      const row = await tx.savingsTransaction.create({
        data: {
          schoolId: access.schoolId,
          accountId: account.id,
          studentId: student.id,
          number,
          type: dto.type,
          amount,
          balanceAfter: newBalance,
          method: dto.method,
          occurredAt,
          recordedById: access.userId,
          note: dto.note || null,
        },
        include: transactionInclude,
      });
      await this.audit.logAccess(tx, access, {
        action: isDeposit ? 'savings.deposit.create' : 'savings.withdrawal.create',
        entity: 'savings_transaction',
        entityId: row.id,
        after: {
          number,
          studentId: student.id,
          amount: moneyStr(amount),
          balanceBefore: moneyStr(balance),
          balanceAfter: moneyStr(newBalance),
          method: dto.method,
        },
      });
      return row;
    });
    return toTransactionView(created);
  }

  async void(
    access: Access,
    id: string,
    dto: VoidSavingsTransactionDto,
  ): Promise<SavingsTransactionView> {
    const updated = await this.prisma.$transaction(async (tx) => {
      const found = await tx.savingsTransaction.findFirst({
        where: { id, schoolId: access.schoolId },
        select: { studentId: true },
      });
      if (!found) throw new NotFoundException('Transaksi tabungan tidak ditemukan');
      const account = await this.lockAccount(tx, access.schoolId, found.studentId);
      if (!account) throw new NotFoundException('Rekening tabungan tidak ditemukan');
      const t = await tx.savingsTransaction.findUniqueOrThrow({ where: { id } });
      if (t.status === 'VOID') throw new BadRequestException('Transaksi sudah dibatalkan');

      const balance = dec(account.balance);
      const amount = dec(t.amount);
      const newBalance = round2(t.type === 'DEPOSIT' ? balance.sub(amount) : balance.add(amount));
      if (newBalance.lessThan(ZERO)) {
        throw new BadRequestException({
          code: 'INSUFFICIENT_BALANCE',
          message: 'Setoran tidak bisa dibatalkan karena saldo sudah terpakai untuk penarikan',
        });
      }

      await tx.savingsAccount.update({
        where: { id: account.id },
        data: {
          balance: newBalance,
          ...(account.status === 'CLOSED' && newBalance.greaterThan(ZERO)
            ? { status: 'ACTIVE', closedAt: null }
            : {}),
        },
      });
      const row = await tx.savingsTransaction.update({
        where: { id },
        data: {
          status: 'VOID',
          voidReason: dto.reason,
          voidedById: access.userId,
          voidedAt: new Date(),
        },
        include: transactionInclude,
      });
      await this.audit.logAccess(tx, access, {
        action: 'savings.transaction.void',
        entity: 'savings_transaction',
        entityId: id,
        before: { status: 'VALID', balance: moneyStr(balance) },
        after: { status: 'VOID', reason: dto.reason, balance: moneyStr(newBalance) },
      });
      return row;
    });
    return toTransactionView(updated);
  }

  async postOpeningBalance(
    tx: Prisma.TransactionClient,
    access: Access,
    input: { studentId: string; amount: Prisma.Decimal; occurredAt: Date; note: string },
    ctx: { numberFormat: string; timezone: string },
  ): Promise<{ id: string; number: string }> {
    await tx.$executeRaw`
      INSERT INTO savings_accounts (id, school_id, student_id, balance, status, opened_at, created_at, updated_at)
      VALUES (${randomUUID()}::uuid, ${access.schoolId}::uuid, ${input.studentId}::uuid, 0, 'ACTIVE', NOW(), NOW(), NOW())
      ON CONFLICT (student_id) DO NOTHING
    `;
    const account = await this.lockAccount(tx, access.schoolId, input.studentId);
    if (!account) throw new NotFoundException('Rekening tabungan tidak ditemukan');
    const used = await tx.savingsTransaction.findFirst({
      where: { schoolId: access.schoolId, accountId: account.id },
      select: { id: true },
    });
    if (used) {
      throw new ConflictException({
        code: 'SAVINGS_ALREADY_USED',
        message: 'Saldo awal hanya untuk siswa yang belum punya transaksi tabungan',
      });
    }
    const local = ymdInZone(input.occurredAt, ctx.timezone);
    const seq = await this.sequences.next(tx, access.schoolId, 'savings', local.slice(0, 7));
    const number = formatSequenceNumber(ctx.numberFormat, {
      year: Number(local.slice(0, 4)),
      month: Number(local.slice(5, 7)),
      seq,
    });
    await tx.savingsAccount.update({
      where: { id: account.id },
      data: { balance: input.amount, status: 'ACTIVE', closedAt: null },
    });
    const row = await tx.savingsTransaction.create({
      data: {
        schoolId: access.schoolId,
        accountId: account.id,
        studentId: input.studentId,
        number,
        type: 'DEPOSIT',
        amount: input.amount,
        balanceAfter: input.amount,
        method: 'CASH',
        occurredAt: input.occurredAt,
        recordedById: access.userId,
        note: input.note,
      },
      select: { id: true, number: true },
    });
    return row;
  }

  private async timezone(tx: Prisma.TransactionClient, schoolId: string): Promise<string> {
    const school = await tx.school.findUniqueOrThrow({
      where: { id: schoolId },
      select: { timezone: true },
    });
    return school.timezone;
  }
}
