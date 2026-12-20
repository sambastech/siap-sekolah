import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createClassroom, createSchool, createStudent } from './factories.js';
import { httpOf, signedIn } from './helpers.js';
import { portalLoginAs } from './portal-helpers.js';

interface Line {
  kind: string;
  date: string;
  reference: string;
  debit: string;
  credit: string;
  balance: string;
  studentNis?: string;
}

interface Statement {
  openingBalance: string;
  totalDebit: string;
  totalCredit: string;
  closingBalance: string;
  lines: Line[];
  student: { nis: string; classroomName: string | null };
}

interface Ledger extends Omit<Statement, 'student'> {
  byClass: { classroomName: string; studentCount: number; closingBalance: string }[];
  meta: { total: number };
}

const day = (s: string) => new Date(`${s}T00:00:00.000Z`);
const at = (s: string) => new Date(`${s}T03:00:00.000Z`);

async function seedLedger() {
  const prisma = getTestPrisma();
  const school = await createSchool({ modules: ['core', 'finance'] });
  const staff = await signedIn(
    ['finance.invoice.read', 'finance.report.read', 'finance.report.export'],
    school,
  );
  const cls = await createClassroom(school, { name: '7A' });
  const a = await createStudent(school, { nis: '701', name: 'Ani', classroomId: cls.id });
  const b = await createStudent(school, { nis: '702', name: 'Budi' });
  const ft = await prisma.feeType.create({
    data: { schoolId: school.id, code: 'SPP', name: 'SPP', recurrence: 'MONTHLY' },
  });
  const invoice = (
    studentId: string,
    number: string,
    issue: string,
    total: string,
    extra: Record<string, unknown> = {},
  ) =>
    prisma.invoice.create({
      data: {
        schoolId: school.id,
        studentId,
        number,
        issueDate: day(issue),
        dueDate: day(issue),
        total,
        ...extra,
        items: {
          create: {
            schoolId: school.id,
            studentId,
            feeTypeId: ft.id,
            description: `SPP ${number}`,
            period: number,
            amount: total,
          },
        },
      },
    });
  const payment = (receipt: string, paid: string, amount: string, extra = {}) =>
    prisma.payment.create({
      data: {
        schoolId: school.id,
        studentId: a.id,
        receiptNumber: receipt,
        amount,
        method: 'CASH',
        paidAt: at(paid),
        receivedById: staff.user.id,
        ...extra,
      },
    });

  await invoice(a.id, 'INV-1', '2026-01-05', '100000', { paidAmount: '100000', status: 'PAID' });
  await payment('KW-1', '2026-01-10', '100000');
  await invoice(a.id, 'INV-2', '2026-02-05', '150000', {
    status: 'VOID',
    voidReason: 'Salah nominal',
    voidedAt: at('2026-02-07'),
  });
  await invoice(a.id, 'INV-3', '2026-03-05', '200000', { paidAmount: '50000', status: 'PARTIAL' });
  await payment('KW-2', '2026-03-10', '50000');
  await payment('KW-3', '2026-03-11', '30000', {
    status: 'VOID',
    voidReason: 'Dobel input',
    voidedAt: at('2026-03-12'),
  });
  await invoice(b.id, 'INV-4', '2026-03-01', '80000');
  return { school, staff, cls, a, b };
}

describe('rekening koran keuangan (T24.1–T24.2)', () => {
  let app: INestApplication;
  const api = () => request(httpOf(app));

  beforeAll(async () => {
    app = await createTestApp();
  });
  beforeEach(resetDatabase);
  afterAll(async () => {
    await closeTestApp(app);
    await disconnectTestPrisma();
  });

  it('per siswa: saldo berjalan, void tampil sebagai baris pembalik, saldo awal periode', async () => {
    const { staff, a } = await seedLedger();
    const get = (qs = '') =>
      api()
        .get(`/api/finance/students/${a.id}/statement${qs}`)
        .set('Cookie', staff.cookie)
        .expect(200)
        .then((r) => r.body as Statement);

    const all = await get('?to=2026-12-31');
    expect(all.student).toMatchObject({ nis: '701', classroomName: '7A' });
    expect(all.lines.map((l) => [l.kind, l.reference, l.balance])).toEqual([
      ['INVOICE', 'INV-1', '100000.00'],
      ['PAYMENT', 'KW-1', '0.00'],
      ['INVOICE', 'INV-2', '150000.00'],
      ['INVOICE_VOID', 'INV-2', '0.00'],
      ['INVOICE', 'INV-3', '200000.00'],
      ['PAYMENT', 'KW-2', '150000.00'],
      ['PAYMENT', 'KW-3', '120000.00'],
      ['PAYMENT_VOID', 'KW-3', '150000.00'],
    ]);
    expect(all).toMatchObject({ openingBalance: '0.00', closingBalance: '150000.00' });

    const march = await get('?from=2026-02-06&to=2026-03-10');
    expect(march).toMatchObject({
      openingBalance: '150000.00',
      totalDebit: '200000.00',
      totalCredit: '200000.00',
      closingBalance: '150000.00',
    });
    expect(march.lines).toHaveLength(3);

    await api()
      .get(`/api/finance/students/${a.id}/statement?from=2026-04-01&to=2026-03-01`)
      .set('Cookie', staff.cookie)
      .expect(400);
    const xlsx = await api()
      .get(`/api/finance/students/${a.id}/statement/export?to=2026-12-31`)
      .set('Cookie', staff.cookie)
      .expect(200);
    expect(xlsx.headers['content-disposition']).toContain('rekening-koran-701.xlsx');
  });

  it('global: buku besar berhalaman dengan saldo berjalan, rekap per kelas, filter kelas', async () => {
    const { staff, cls } = await seedLedger();
    const get = (qs: string) =>
      api()
        .get(`/api/finance/reports/ledger${qs}`)
        .set('Cookie', staff.cookie)
        .expect(200)
        .then((r) => r.body as Ledger);

    const march = await get('?from=2026-03-01&to=2026-03-31&pageSize=2&page=3');
    expect(march).toMatchObject({
      openingBalance: '0.00',
      totalDebit: '310000.00',
      totalCredit: '80000.00',
      closingBalance: '230000.00',
      meta: { total: 5 },
    });
    expect(march.lines).toEqual([
      expect.objectContaining({ kind: 'PAYMENT_VOID', balance: '230000.00', studentNis: '701' }),
    ]);
    expect(march.byClass).toEqual([
      expect.objectContaining({
        classroomName: '7A',
        studentCount: 1,
        closingBalance: '150000.00',
      }),
      expect.objectContaining({ classroomName: 'Tanpa kelas aktif', closingBalance: '80000.00' }),
    ]);

    const late = await get('?from=2026-03-06&to=2026-03-31');
    expect(late).toMatchObject({ openingBalance: '280000.00', closingBalance: '230000.00' });
    expect(late.lines[0]).toMatchObject({ reference: 'KW-2', balance: '230000.00' });

    const byClass = await get(`?from=2026-03-01&to=2026-03-31&classroomId=${cls.id}`);
    expect(byClass).toMatchObject({ closingBalance: '150000.00', meta: { total: 4 } });

    await api()
      .get('/api/finance/reports/ledger/export?from=2026-03-01&to=2026-03-31')
      .set('Cookie', staff.cookie)
      .expect(200);
  });

  it('akses ditolak: izin tidak ada, siswa sekolah lain, modul nonaktif; portal hanya milik sendiri', async () => {
    const { school, a, b } = await seedLedger();
    const cashier = await signedIn(['finance.payment.read'], school);
    await api()
      .get(`/api/finance/students/${a.id}/statement`)
      .set('Cookie', cashier.cookie)
      .expect(403);
    await api().get('/api/finance/reports/ledger').set('Cookie', cashier.cookie).expect(403);

    const reader = await signedIn(['finance.invoice.read', 'finance.report.read'], school);
    await api().get('/api/finance/reports/ledger/export').set('Cookie', reader.cookie).expect(403);

    const other = await createSchool({ modules: ['core', 'finance'] });
    const outsider = await signedIn(['finance.invoice.read'], other);
    await api()
      .get(`/api/finance/students/${a.id}/statement`)
      .set('Cookie', outsider.cookie)
      .expect(404);

    const noFinance = await createSchool({ modules: ['core'] });
    const off = await signedIn(['finance.invoice.read'], noFinance);
    const offStudent = await createStudent(noFinance);
    await api()
      .get(`/api/finance/students/${offStudent.id}/statement`)
      .set('Cookie', off.cookie)
      .expect(403);

    const { cookie } = await portalLoginAs(app, school, b);
    const mine = await api()
      .get('/api/portal/statement?to=2026-12-31')
      .set('Cookie', cookie)
      .expect(200);
    expect(mine.body as Statement).toMatchObject({
      student: { nis: '702' },
      closingBalance: '80000.00',
    });
  });
});
