import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool, createStudent } from './factories.js';
import { httpOf, signedIn } from './helpers.js';

interface ArrearsBody {
  summary: {
    totalAmount: string;
    totalInvoices: number;
    bucket1to30: { count: number; amount: string };
    bucket31to60: { count: number; amount: string };
    bucketOver60: { count: number; amount: string };
  };
  items: { bucket: string; remaining: string; invoiceNumber: string }[];
  meta: { page: number; pageSize: number; total: number };
}

interface IncomeBody {
  totalAmount: string;
  paymentCount: number;
  byMethod: { method: string; total: string }[];
  byFeeType: { code: string; total: string }[];
}

interface DashboardBody {
  kpi: {
    incomeThisMonth: string;
    totalReceivables: string;
    overdueCount: number;
  };
}

const PERMS = [
  'finance.dashboard.read',
  'finance.report.read',
  'finance.report.export',
  'finance.payment.create',
] as const;

describe('finance reports & dashboard (T7.1–T7.3)', () => {
  let app: INestApplication;
  const api = () => request(httpOf(app));

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await closeTestApp(app);
    await disconnectTestPrisma();
  });

  it('aggregates arrears aging buckets, income reports, CSV export, and dashboard KPIs', async () => {
    const school = await createSchool({ modules: ['core', 'finance'] });
    const { cookie } = await signedIn([...PERMS], school);
    const { cookie: readOnlyCookie } = await signedIn(['finance.report.read'], school);

    const prisma = getTestPrisma();
    const s1 = await createStudent(school, { nis: '301', name: 'Siswa Laporan' });
    const ft = await prisma.feeType.create({
      data: { schoolId: school.id, code: 'SPP', name: 'SPP', recurrence: 'MONTHLY' },
    });

    const daysAgo = (d: number) => new Date(Date.now() - d * 24 * 60 * 60 * 1000);

    const inv1 = await prisma.invoice.create({
      data: {
        schoolId: school.id,
        studentId: s1.id,
        number: 'INV/RPT/01',
        issueDate: daysAgo(20),
        dueDate: daysAgo(10),
        total: '100000',
        paidAmount: '0',
        status: 'UNPAID',
        items: {
          create: {
            schoolId: school.id,
            studentId: s1.id,
            feeTypeId: ft.id,
            description: 'SPP 1',
            period: 'P1',
            amount: '100000',
            discount: '0',
          },
        },
      },
    });
    await prisma.invoice.create({
      data: {
        schoolId: school.id,
        studentId: s1.id,
        number: 'INV/RPT/02',
        issueDate: daysAgo(55),
        dueDate: daysAgo(45),
        total: '200000',
        paidAmount: '0',
        status: 'UNPAID',
        items: {
          create: {
            schoolId: school.id,
            studentId: s1.id,
            feeTypeId: ft.id,
            description: 'SPP 2',
            period: 'P2',
            amount: '200000',
            discount: '0',
          },
        },
      },
    });
    await prisma.invoice.create({
      data: {
        schoolId: school.id,
        studentId: s1.id,
        number: 'INV/RPT/03',
        issueDate: daysAgo(85),
        dueDate: daysAgo(75),
        total: '300000',
        paidAmount: '0',
        status: 'UNPAID',
        items: {
          create: {
            schoolId: school.id,
            studentId: s1.id,
            feeTypeId: ft.id,
            description: 'SPP 3',
            period: 'P3',
            amount: '300000',
            discount: '0',
          },
        },
      },
    });

    await api()
      .post('/api/finance/payments')
      .set('Cookie', cookie)
      .send({
        studentId: s1.id,
        amount: '50000',
        method: 'CASH',
        allocations: [{ invoiceId: inv1.id, amount: '50000' }],
      })
      .expect(201);

    const arrears = (
      await api().get('/api/finance/reports/arrears').set('Cookie', cookie).expect(200)
    ).body as ArrearsBody;
    expect(arrears.summary.totalInvoices).toBe(3);
    expect(arrears.summary.totalAmount).toBe('550000.00');
    expect(arrears.summary.bucket1to30.amount).toBe('50000.00');
    expect(arrears.summary.bucket31to60.amount).toBe('200000.00');
    expect(arrears.summary.bucketOver60.amount).toBe('300000.00');
    expect(arrears.meta).toEqual({ page: 1, pageSize: 20, total: 3 });

    const page1 = (
      await api()
        .get('/api/finance/reports/arrears?page=1&pageSize=2')
        .set('Cookie', cookie)
        .expect(200)
    ).body as ArrearsBody;
    expect(page1.items.map((i) => i.invoiceNumber)).toEqual(['INV/RPT/03', 'INV/RPT/02']);
    expect(page1.meta).toEqual({ page: 1, pageSize: 2, total: 3 });
    expect(page1.summary.totalInvoices).toBe(3);

    const page2 = (
      await api()
        .get('/api/finance/reports/arrears?page=2&pageSize=2')
        .set('Cookie', cookie)
        .expect(200)
    ).body as ArrearsBody;
    expect(page2.items.map((i) => i.invoiceNumber)).toEqual(['INV/RPT/01']);
    expect(page2.summary.totalAmount).toBe('550000.00');

    await api().get('/api/finance/reports/arrears?pageSize=101').set('Cookie', cookie).expect(400);

    await api()
      .get('/api/finance/reports/arrears/export')
      .set('Cookie', readOnlyCookie)
      .expect(403);
    const csvRes = await api()
      .get('/api/finance/reports/arrears/export')
      .set('Cookie', cookie)
      .expect(200);
    expect(csvRes.text).toContain('INV/RPT/01');

    const income = (
      await api().get('/api/finance/reports/income').set('Cookie', cookie).expect(200)
    ).body as IncomeBody;
    expect(income.totalAmount).toBe('50000.00');
    expect(income.paymentCount).toBe(1);
    expect(income.byMethod[0].method).toBe('CASH');
    expect(income.byFeeType[0].code).toBe('SPP');

    const dash = (await api().get('/api/finance/dashboard').set('Cookie', cookie).expect(200))
      .body as DashboardBody;
    expect(dash.kpi.incomeThisMonth).toBe('50000.00');
    expect(dash.kpi.totalReceivables).toBe('550000.00');
    expect(dash.kpi.overdueCount).toBe(3);
  });
});
