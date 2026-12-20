import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { PermissionCode } from '../src/modules/access/permissions/permissions.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool, createStudent } from './factories.js';
import { errOf, httpOf, signedIn } from './helpers.js';
import { portalLogin, portalLoginAs } from './portal-helpers.js';

const ALL: PermissionCode[] = [
  'savings.account.read',
  'savings.transaction.create',
  'savings.transaction.void',
  'savings.report.read',
  'savings.report.export',
  'savings.settings.manage',
];
const TREASURER: PermissionCode[] = [
  'savings.account.read',
  'savings.transaction.create',
  'savings.report.read',
];

interface TxBody {
  id: string;
  number: string;
  type: string;
  amount: string;
  balanceAfter: string;
  status: string;
}

describe('modul tabungan siswa (T15.2–T15.4)', () => {
  let app: INestApplication;
  const api = () => request(httpOf(app));
  const prisma = getTestPrisma;

  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(async () => {
    await closeTestApp(app);
    await disconnectTestPrisma();
  });
  beforeEach(resetDatabase);

  async function setup(perms: PermissionCode[] = ALL) {
    const school = await createSchool({ modules: ['core', 'savings'] });
    const { cookie } = await signedIn(perms, school);
    const student = await createStudent(school, { name: 'Ani' });
    return { school, cookie, student };
  }

  const tx = (cookie: string, body: Record<string, unknown>) =>
    api().post('/api/savings/transactions').set('Cookie', cookie).send(body);

  const balanceOf = async (studentId: string) =>
    (await prisma().savingsAccount.findUniqueOrThrow({ where: { studentId } })).balance.toFixed(2);

  async function expectLedgerConsistent(studentId: string) {
    const rows = await prisma().savingsTransaction.findMany({
      where: { studentId, status: 'VALID' },
    });
    const sum = rows.reduce(
      (acc, r) => (r.type === 'DEPOSIT' ? acc.add(r.amount) : acc.sub(r.amount)),
      rows[0]?.amount.mul(0) ?? null,
    );
    expect(await balanceOf(studentId)).toBe(sum ? sum.toFixed(2) : '0.00');
  }

  it('setor membuat rekening, tarik mengurangi saldo, nomor bukti dari urutan', async () => {
    const { cookie, student } = await setup();
    const dep = (
      await tx(cookie, {
        studentId: student.id,
        type: 'DEPOSIT',
        amount: '50000.50',
        method: 'CASH',
      }).expect(201)
    ).body as TxBody;
    expect(dep).toMatchObject({ amount: '50000.50', balanceAfter: '50000.50', status: 'VALID' });
    expect(dep.number).toMatch(/^TAB\/\d{4}\/\d{2}\/0001$/);

    const wd = (
      await tx(cookie, {
        studentId: student.id,
        type: 'WITHDRAWAL',
        amount: '20000.25',
        method: 'CASH',
      }).expect(201)
    ).body as TxBody;
    expect(wd.balanceAfter).toBe('30000.25');
    expect(wd.number).toMatch(/0002$/);

    const over = await tx(cookie, {
      studentId: student.id,
      type: 'WITHDRAWAL',
      amount: '30000.26',
      method: 'CASH',
    }).expect(400);
    expect(errOf(over).code).toBe('INSUFFICIENT_BALANCE');

    const detail = await api()
      .get(`/api/savings/accounts/${student.id}`)
      .set('Cookie', cookie)
      .expect(200);
    expect((detail.body as { account: { balance: string } }).account.balance).toBe('30000.25');

    const list = await api().get('/api/savings/accounts').set('Cookie', cookie).expect(200);
    expect((list.body as { summary: { totalBalance: string } }).summary.totalBalance).toBe(
      '30000.25',
    );
    await expectLedgerConsistent(student.id);
    expect(
      await prisma().auditLog.count({
        where: { action: { in: ['savings.deposit.create', 'savings.withdrawal.create'] } },
      }),
    ).toBe(2);
  });

  it('aturan pengaturan: setoran minimal, saldo minimal, penarikan ditutup, metode', async () => {
    const { school, cookie, student } = await setup();
    const bad = await api()
      .put('/api/savings/settings')
      .set('Cookie', cookie)
      .send({ numberFormat: 'TAB/{YYYY}/{0001}' })
      .expect(400);
    expect(errOf(bad).code).toBe('VALIDATION_ERROR');
    await api()
      .put('/api/savings/settings')
      .set('Cookie', cookie)
      .send({ minDeposit: '5000', minBalance: '10000', methods: ['CASH'] })
      .expect(200);

    const low = await tx(cookie, {
      studentId: student.id,
      type: 'DEPOSIT',
      amount: '4999',
      method: 'CASH',
    }).expect(400);
    expect(errOf(low).code).toBe('BELOW_MIN_DEPOSIT');
    await tx(cookie, {
      studentId: student.id,
      type: 'DEPOSIT',
      amount: '5000',
      method: 'TRANSFER',
    }).expect(400);
    await tx(cookie, {
      studentId: student.id,
      type: 'DEPOSIT',
      amount: '30000',
      method: 'CASH',
    }).expect(201);
    const keep = await tx(cookie, {
      studentId: student.id,
      type: 'WITHDRAWAL',
      amount: '20001',
      method: 'CASH',
    }).expect(400);
    expect(errOf(keep).code).toBe('INSUFFICIENT_BALANCE');
    await tx(cookie, {
      studentId: student.id,
      type: 'WITHDRAWAL',
      amount: '20000',
      method: 'CASH',
    }).expect(201);

    await api()
      .put('/api/savings/settings')
      .set('Cookie', cookie)
      .send({ withdrawalEnabled: false })
      .expect(200);
    const closed = await tx(cookie, {
      studentId: student.id,
      type: 'WITHDRAWAL',
      amount: '1',
      method: 'CASH',
    }).expect(400);
    expect(errOf(closed).code).toBe('WITHDRAWAL_DISABLED');

    const noAcc = await createStudent(school);
    await api().put('/api/savings/settings').set('Cookie', cookie).send({}).expect(200);
    const none = await tx(cookie, {
      studentId: noAcc.id,
      type: 'WITHDRAWAL',
      amount: '1',
      method: 'CASH',
    }).expect(400);
    expect(errOf(none).code).toBe('NO_ACCOUNT');
  });

  it('10 penarikan bersamaan tidak membuat saldo negatif', async () => {
    const { cookie, student } = await setup();
    await tx(cookie, {
      studentId: student.id,
      type: 'DEPOSIT',
      amount: '100000',
      method: 'CASH',
    }).expect(201);
    const results = await Promise.all(
      Array.from({ length: 10 }, () =>
        tx(cookie, { studentId: student.id, type: 'WITHDRAWAL', amount: '20000', method: 'CASH' }),
      ),
    );
    expect(results.filter((r) => r.status === 201)).toHaveLength(5);
    expect(results.filter((r) => r.status === 400)).toHaveLength(5);
    expect(await balanceOf(student.id)).toBe('0.00');
    const numbers = await prisma().savingsTransaction.findMany({ select: { number: true } });
    expect(new Set(numbers.map((n) => n.number)).size).toBe(6);
    await expectLedgerConsistent(student.id);
  });

  it('void: penarikan mengembalikan saldo, setoran yang sudah terpakai ditolak, tidak bisa dua kali', async () => {
    const { cookie, student } = await setup();
    const dep = (
      await tx(cookie, {
        studentId: student.id,
        type: 'DEPOSIT',
        amount: '50000',
        method: 'CASH',
      }).expect(201)
    ).body as TxBody;
    const wd = (
      await tx(cookie, {
        studentId: student.id,
        type: 'WITHDRAWAL',
        amount: '40000',
        method: 'CASH',
      }).expect(201)
    ).body as TxBody;

    const blocked = await api()
      .post(`/api/savings/transactions/${dep.id}/void`)
      .set('Cookie', cookie)
      .send({ reason: 'Salah input' })
      .expect(400);
    expect(errOf(blocked).code).toBe('INSUFFICIENT_BALANCE');

    await api()
      .post(`/api/savings/transactions/${wd.id}/void`)
      .set('Cookie', cookie)
      .send({})
      .expect(400);
    const voided = (
      await api()
        .post(`/api/savings/transactions/${wd.id}/void`)
        .set('Cookie', cookie)
        .send({ reason: 'Salah input' })
        .expect(200)
    ).body as TxBody;
    expect(voided.status).toBe('VOID');
    expect(await balanceOf(student.id)).toBe('50000.00');
    await api()
      .post(`/api/savings/transactions/${wd.id}/void`)
      .set('Cookie', cookie)
      .send({ reason: 'Lagi' })
      .expect(400);
    await api()
      .post(`/api/savings/transactions/${dep.id}/void`)
      .set('Cookie', cookie)
      .send({ reason: 'Salah input' })
      .expect(200);
    expect(await balanceOf(student.id)).toBe('0.00');
    await expectLedgerConsistent(student.id);
    expect(await prisma().auditLog.count({ where: { action: 'savings.transaction.void' } })).toBe(
      2,
    );
  });

  it('tutup rekening hanya bila saldo 0; setoran berikutnya membuka kembali', async () => {
    const { cookie, student } = await setup();
    await tx(cookie, {
      studentId: student.id,
      type: 'DEPOSIT',
      amount: '10000',
      method: 'CASH',
    }).expect(201);
    const notZero = await api()
      .post(`/api/savings/accounts/${student.id}/close`)
      .set('Cookie', cookie)
      .expect(400);
    expect(errOf(notZero).code).toBe('BALANCE_NOT_ZERO');
    await tx(cookie, {
      studentId: student.id,
      type: 'WITHDRAWAL',
      amount: '10000',
      method: 'CASH',
    }).expect(201);
    await api().post(`/api/savings/accounts/${student.id}/close`).set('Cookie', cookie).expect(200);
    const wd = await tx(cookie, {
      studentId: student.id,
      type: 'WITHDRAWAL',
      amount: '1',
      method: 'CASH',
    }).expect(400);
    expect(errOf(wd).message).toContain('ditutup');
    await tx(cookie, {
      studentId: student.id,
      type: 'DEPOSIT',
      amount: '2000',
      method: 'CASH',
    }).expect(201);
    const acc = await prisma().savingsAccount.findUniqueOrThrow({
      where: { studentId: student.id },
    });
    expect(acc.status).toBe('ACTIVE');
  });

  it('akses yang harus ditolak: tanpa izin, modul nonaktif, lintas sekolah', async () => {
    const { cookie: treasurer, student } = await setup(TREASURER);
    const dep = (
      await tx(treasurer, {
        studentId: student.id,
        type: 'DEPOSIT',
        amount: '10000',
        method: 'CASH',
      }).expect(201)
    ).body as TxBody;
    await api()
      .post(`/api/savings/transactions/${dep.id}/void`)
      .set('Cookie', treasurer)
      .send({ reason: 'x' })
      .expect(403);
    await api().put('/api/savings/settings').set('Cookie', treasurer).send({}).expect(403);
    await api()
      .post(`/api/savings/accounts/${student.id}/close`)
      .set('Cookie', treasurer)
      .expect(403);

    const other = await createSchool({ modules: ['core', 'savings'] });
    const { cookie: otherCookie } = await signedIn(ALL, other);
    await api().get(`/api/savings/accounts/${student.id}`).set('Cookie', otherCookie).expect(404);
    await api().get(`/api/savings/transactions/${dep.id}`).set('Cookie', otherCookie).expect(404);
    await api()
      .post(`/api/savings/transactions/${dep.id}/void`)
      .set('Cookie', otherCookie)
      .send({ reason: 'x' })
      .expect(404);
    await tx(otherCookie, {
      studentId: student.id,
      type: 'DEPOSIT',
      amount: '10000',
      method: 'CASH',
    }).expect(404);
    const list = await api().get('/api/savings/accounts').set('Cookie', otherCookie).expect(200);
    expect((list.body as { meta: { total: number } }).meta.total).toBe(0);

    const noModule = await createSchool({ modules: ['core', 'finance'] });
    const { cookie: noModCookie } = await signedIn(ALL, noModule);
    await api().get('/api/savings/accounts').set('Cookie', noModCookie).expect(403);
  });

  it('dashboard & rekap: void dikecualikan, batas hari mengikuti WIB, ekspor Excel', async () => {
    const { school, cookie, student } = await setup();
    const { user } = await signedIn(ALL, school);
    const account = await prisma().savingsAccount.create({
      data: { schoolId: school.id, studentId: student.id, balance: '30000' },
    });
    const base = {
      schoolId: school.id,
      accountId: account.id,
      studentId: student.id,
      method: 'CASH' as const,
      recordedById: user.id,
    };
    await prisma().savingsTransaction.createMany({
      data: [
        {
          ...base,
          number: 'T1',
          type: 'DEPOSIT',
          amount: '10000',
          balanceAfter: '10000',
          occurredAt: new Date('2026-12-01T16:59:00Z'),
        },
        {
          ...base,
          number: 'T2',
          type: 'DEPOSIT',
          amount: '25000',
          balanceAfter: '35000',
          occurredAt: new Date('2026-12-01T17:30:00Z'),
        },
        {
          ...base,
          number: 'T3',
          type: 'WITHDRAWAL',
          amount: '5000',
          balanceAfter: '30000',
          occurredAt: new Date('2026-12-02T03:00:00Z'),
        },
        {
          ...base,
          number: 'T4',
          type: 'DEPOSIT',
          amount: '99999',
          balanceAfter: '30000',
          occurredAt: new Date('2026-12-02T04:00:00Z'),
          status: 'VOID',
          voidReason: 'salah',
        },
      ],
    });

    const sum = (
      await api()
        .get('/api/savings/reports/summary?from=2026-12-02&to=2026-12-02')
        .set('Cookie', cookie)
        .expect(200)
    ).body as {
      totals: Record<string, unknown>;
      byRecorder: { name: string; deposit: string; count: number }[];
    };
    expect(sum.totals).toEqual({
      deposit: '25000.00',
      depositCount: 1,
      withdrawal: '5000.00',
      withdrawalCount: 1,
      net: '20000.00',
    });
    expect(sum.byRecorder).toHaveLength(1);
    expect(sum.byRecorder[0]).toMatchObject({ name: user.name, deposit: '25000.00', count: 2 });

    const listed = await api()
      .get('/api/savings/transactions?from=2026-12-02&to=2026-12-02')
      .set('Cookie', cookie)
      .expect(200);
    expect((listed.body as { meta: { total: number } }).meta.total).toBe(3);

    const dash = await api().get('/api/savings/dashboard').set('Cookie', cookie).expect(200);
    expect(dash.body).toMatchObject({ totalBalance: '30000.00', activeSavers: 1 });

    const xlsx = await api()
      .get('/api/savings/reports/transactions/export?from=2026-12-02&to=2026-12-02')
      .set('Cookie', cookie)
      .expect(200);
    expect(xlsx.headers['content-type']).toContain('spreadsheetml');
    await api().get('/api/savings/reports/accounts/export').set('Cookie', cookie).expect(200);
  });

  it('portal siswa: hanya melihat tabungan sendiri, modul nonaktif ditolak', async () => {
    const { school, cookie, student } = await setup();
    const other = await createStudent(school, { name: 'Budi' });
    await tx(cookie, {
      studentId: student.id,
      type: 'DEPOSIT',
      amount: '15000',
      method: 'CASH',
    }).expect(201);
    await tx(cookie, {
      studentId: other.id,
      type: 'DEPOSIT',
      amount: '99000',
      method: 'CASH',
    }).expect(201);

    const { cookie: portal } = await portalLoginAs(app, school, student);
    const res = (await api().get('/api/portal/savings').set('Cookie', portal).expect(200)).body as {
      account: { balance: string };
      transactions: { data: { amount: string }[]; meta: { total: number } };
    };
    expect(res.account.balance).toBe('15000.00');
    expect(res.transactions.meta.total).toBe(1);
    expect(res.transactions.data[0].amount).toBe('15000.00');
    const dash = await api().get('/api/portal/dashboard').set('Cookie', portal).expect(200);
    expect((dash.body as { savingsSummary: unknown }).savingsSummary).toEqual({
      balance: '15000.00',
      status: 'ACTIVE',
    });

    const { cookie: none } = await portalLogin(app, ['core', 'finance']);
    await api().get('/api/portal/savings').set('Cookie', none).expect(403);
    const noDash = await api().get('/api/portal/dashboard').set('Cookie', none).expect(200);
    expect((noDash.body as { savingsSummary: unknown }).savingsSummary).toBeNull();
  });
});
