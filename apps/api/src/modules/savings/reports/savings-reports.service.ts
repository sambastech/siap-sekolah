import { Injectable } from '@nestjs/common';
import { buildWorkbookBuffer } from '../../../common/excel/excel.util.js';
import { startOfDayInZone, todayIn, ymdInZone } from '../../../common/utils/dates.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { dec, moneyStr, ZERO } from '../../finance/shared/money.js';
import type {
  ListSavingsAccountsQueryDto,
  ListSavingsTransactionsQueryDto,
} from '../accounts/dto/savings.dto.js';
import { SavingsAccountsService } from '../accounts/savings-accounts.service.js';
import { toTransactionView, transactionInclude } from '../accounts/savings-views.js';

const NUM_FMT_IDR = '#,##0';
const EXPORT_LIMIT = 50_000;
const TYPE_ID: Record<string, string> = { DEPOSIT: 'Setor', WITHDRAWAL: 'Tarik' };
const METHOD_ID: Record<string, string> = { CASH: 'Tunai', TRANSFER: 'Transfer' };
const STATUS_ID: Record<string, string> = { VALID: 'Sah', VOID: 'Dibatalkan' };

interface FlowTotals {
  deposit: string;
  depositCount: number;
  withdrawal: string;
  withdrawalCount: number;
  net: string;
}

@Injectable()
export class SavingsReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly accounts: SavingsAccountsService,
  ) {}

  private async flow(where: Prisma.SavingsTransactionWhereInput): Promise<FlowTotals> {
    const groups = await this.prisma.savingsTransaction.groupBy({
      by: ['type'],
      where: { ...where, status: 'VALID' },
      _sum: { amount: true },
      _count: { _all: true },
    });
    const pick = (type: 'DEPOSIT' | 'WITHDRAWAL') => groups.find((g) => g.type === type);
    const deposit = dec(pick('DEPOSIT')?._sum.amount ?? ZERO);
    const withdrawal = dec(pick('WITHDRAWAL')?._sum.amount ?? ZERO);
    return {
      deposit: moneyStr(deposit),
      depositCount: pick('DEPOSIT')?._count._all ?? 0,
      withdrawal: moneyStr(withdrawal),
      withdrawalCount: pick('WITHDRAWAL')?._count._all ?? 0,
      net: moneyStr(deposit.sub(withdrawal)),
    };
  }

  async dashboard(access: Access) {
    const school = await this.prisma.school.findUniqueOrThrow({
      where: { id: access.schoolId },
      select: { timezone: true },
    });
    const today = todayIn(school.timezone);
    const dayStart = startOfDayInZone(today, school.timezone);
    const monthStart = startOfDayInZone(`${today.slice(0, 7)}-01`, school.timezone);
    const base = { schoolId: access.schoolId };
    const [agg, activeSavers, todayFlow, monthFlow, recent] = await Promise.all([
      this.prisma.savingsAccount.aggregate({ where: base, _sum: { balance: true } }),
      this.prisma.savingsAccount.count({
        where: { ...base, status: 'ACTIVE', balance: { gt: 0 } },
      }),
      this.flow({ ...base, occurredAt: { gte: dayStart } }),
      this.flow({ ...base, occurredAt: { gte: monthStart } }),
      this.prisma.savingsTransaction.findMany({
        where: base,
        include: transactionInclude,
        orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }],
        take: 8,
      }),
    ]);
    return {
      today,
      totalBalance: moneyStr(agg._sum.balance ?? ZERO),
      activeSavers,
      todayFlow,
      monthFlow,
      recent: recent.map(toTransactionView),
    };
  }

  async summary(access: Access, q: ListSavingsTransactionsQueryDto) {
    const where = await this.accounts.transactionWhere(access.schoolId, {
      ...q,
      status: undefined,
    });
    const [totals, groups] = await Promise.all([
      this.flow(where),
      this.prisma.savingsTransaction.groupBy({
        by: ['recordedById', 'type'],
        where: { ...where, status: 'VALID' },
        _sum: { amount: true },
        _count: { _all: true },
      }),
    ]);
    const userIds = [...new Set(groups.map((g) => g.recordedById))];
    const users = await this.prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true },
    });
    const byRecorder = userIds
      .map((id) => {
        const of = (type: string) => groups.find((g) => g.recordedById === id && g.type === type);
        const deposit = dec(of('DEPOSIT')?._sum.amount ?? ZERO);
        const withdrawal = dec(of('WITHDRAWAL')?._sum.amount ?? ZERO);
        return {
          userId: id,
          name: users.find((u) => u.id === id)?.name ?? '—',
          deposit: moneyStr(deposit),
          withdrawal: moneyStr(withdrawal),
          net: moneyStr(deposit.sub(withdrawal)),
          count: (of('DEPOSIT')?._count._all ?? 0) + (of('WITHDRAWAL')?._count._all ?? 0),
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'id'));
    return { totals, byRecorder };
  }

  async exportTransactions(access: Access, q: ListSavingsTransactionsQueryDto): Promise<Buffer> {
    const school = await this.prisma.school.findUniqueOrThrow({
      where: { id: access.schoolId },
      select: { timezone: true },
    });
    const where = await this.accounts.transactionWhere(access.schoolId, q);
    const rows = await this.prisma.savingsTransaction.findMany({
      where,
      include: transactionInclude,
      orderBy: [{ occurredAt: 'asc' }, { id: 'asc' }],
      take: EXPORT_LIMIT,
    });
    return buildWorkbookBuffer([
      {
        name: 'Mutasi Tabungan',
        columns: [
          { header: 'No. Bukti', key: 'number', width: 22 },
          { header: 'Tanggal', key: 'date', width: 14 },
          { header: 'NIS', key: 'nis', width: 16 },
          { header: 'Nama Siswa', key: 'name', width: 28 },
          { header: 'Jenis', key: 'type', width: 10 },
          { header: 'Metode', key: 'method', width: 12 },
          { header: 'Nominal (Rp)', key: 'amount', width: 18, numFmt: NUM_FMT_IDR },
          { header: 'Saldo Setelah (Rp)', key: 'balanceAfter', width: 20, numFmt: NUM_FMT_IDR },
          { header: 'Status', key: 'status', width: 12 },
          { header: 'Petugas', key: 'recordedBy', width: 22 },
          { header: 'Catatan', key: 'note', width: 28 },
        ],
        rows: rows.map((t) => ({
          number: t.number,
          date: ymdInZone(t.occurredAt, school.timezone),
          nis: t.student.nis,
          name: t.student.name,
          type: TYPE_ID[t.type] ?? t.type,
          method: METHOD_ID[t.method] ?? t.method,
          amount: Number(moneyStr(t.amount)),
          balanceAfter: Number(moneyStr(t.balanceAfter)),
          status: STATUS_ID[t.status] ?? t.status,
          recordedBy: t.recordedBy.name,
          note: t.status === 'VOID' ? `Dibatalkan: ${t.voidReason ?? ''}` : (t.note ?? ''),
        })),
      },
    ]);
  }

  async exportAccounts(access: Access, q: ListSavingsAccountsQueryDto): Promise<Buffer> {
    const res = await this.accounts.list(access, { ...q, page: 1, pageSize: EXPORT_LIMIT });
    return buildWorkbookBuffer([
      {
        name: 'Saldo Tabungan',
        columns: [
          { header: 'NIS', key: 'nis', width: 16 },
          { header: 'Nama Siswa', key: 'name', width: 28 },
          { header: 'Kelas', key: 'classroom', width: 14 },
          { header: 'Status Rekening', key: 'status', width: 16 },
          { header: 'Saldo (Rp)', key: 'balance', width: 18, numFmt: NUM_FMT_IDR },
        ],
        rows: res.data.map((r) => ({
          nis: r.nis,
          name: r.name,
          classroom: r.classroomName ?? '',
          status: r.account ? (r.account.status === 'ACTIVE' ? 'Aktif' : 'Ditutup') : 'Belum ada',
          balance: Number(r.account?.balance ?? '0'),
        })),
      },
    ]);
  }
}
