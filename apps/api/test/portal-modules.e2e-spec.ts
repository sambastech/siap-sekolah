import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { ModuleKey } from '../src/modules/access/permissions/permissions.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createUser } from './factories.js';
import { portalLogin } from './portal-helpers.js';
import { errOf, httpOf } from './helpers.js';

interface DashboardBody {
  financeSummary: { unpaidCount: number } | null;
  attendanceSummary: { month: string } | null;
  announcements: unknown[];
}

describe('portal siswa mengikuti modul aktif sekolah', () => {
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

  it('modul Keuangan & Absensi tidak aktif → endpoint ditolak 403 dan dashboard tanpa ringkasannya', async () => {
    const { cookie, loginModules } = await portalLogin(app, ['core']);
    expect(loginModules).toEqual(['core']);

    const me = await api().get('/api/portal/me').set('Cookie', cookie).expect(200);
    expect((me.body as { modules: ModuleKey[] }).modules).toEqual(['core']);

    const inv = await api().get('/api/portal/invoices').set('Cookie', cookie).expect(403);
    expect(errOf(inv).message).toBe('Modul tidak aktif untuk sekolah ini');
    await api().get('/api/portal/attendance').set('Cookie', cookie).expect(403);

    const dash = (await api().get('/api/portal/dashboard').set('Cookie', cookie).expect(200))
      .body as DashboardBody;
    expect(dash.financeSummary).toBeNull();
    expect(dash.attendanceSummary).toBeNull();
    expect(dash.announcements).toEqual([]);
  });

  it('modul aktif → endpoint dan ringkasan dashboard tersedia', async () => {
    const { cookie } = await portalLogin(app, ['core', 'finance', 'attendance', 'blog']);

    const me = await api().get('/api/portal/me').set('Cookie', cookie).expect(200);
    expect((me.body as { modules: ModuleKey[] }).modules.sort()).toEqual(
      ['attendance', 'blog', 'core', 'finance'].sort(),
    );
    await api().get('/api/portal/invoices').set('Cookie', cookie).expect(200);
    await api().get('/api/portal/attendance').set('Cookie', cookie).expect(200);

    const dash = (await api().get('/api/portal/dashboard').set('Cookie', cookie).expect(200))
      .body as DashboardBody;
    expect(dash.financeSummary).toMatchObject({ unpaidCount: 0 });
    expect(dash.attendanceSummary).not.toBeNull();
  });

  it('langganan modul kedaluwarsa → endpoint ditolak 403', async () => {
    const { cookie } = await portalLogin(app, ['core', 'finance'], 'expired');
    await api().get('/api/portal/invoices').set('Cookie', cookie).expect(403);
  });

  it('ringkasan tagihan portal dihitung dengan Decimal di server', async () => {
    const { school, student, cookie } = await portalLogin(app, ['core', 'finance']);
    const { user } = await createUser({ school });
    const base = { schoolId: school.id, studentId: student.id, issueDate: new Date('2026-01-02') };
    await prisma().invoice.createMany({
      data: [
        {
          ...base,
          number: 'INV-1',
          dueDate: new Date('2026-01-10'),
          total: '100000.10',
          paidAmount: '0',
          status: 'UNPAID',
        },
        {
          ...base,
          number: 'INV-2',
          dueDate: new Date('2026-01-10'),
          total: '50000.00',
          paidAmount: '20000.05',
          status: 'PARTIAL',
        },
        {
          ...base,
          number: 'INV-3',
          dueDate: new Date('2026-01-10'),
          total: '70000.00',
          paidAmount: '70000.00',
          status: 'PAID',
        },
      ],
    });
    const pay = {
      schoolId: school.id,
      studentId: student.id,
      method: 'CASH' as const,
      paidAt: new Date('2026-01-05'),
      receivedById: user.id,
    };
    await prisma().payment.createMany({
      data: [
        { ...pay, receiptNumber: 'KW-1', amount: '90000.05', status: 'VALID' },
        { ...pay, receiptNumber: 'KW-2', amount: '999.00', status: 'VOID' },
      ],
    });

    const fin = (await api().get('/api/portal/invoices').set('Cookie', cookie).expect(200))
      .body as {
      summary: Record<string, unknown>;
      invoices: { number: string; balance: string; hasBalance: boolean; isOverdue: boolean }[];
    };
    expect(fin.summary).toEqual({
      unpaidCount: 2,
      totalUnpaid: '130000.05',
      overdueCount: 2,
      totalPaid: '90000.05',
    });
    const inv2 = fin.invoices.find((i) => i.number === 'INV-2');
    expect(inv2).toMatchObject({ balance: '29999.95', hasBalance: true, isOverdue: true });
    expect(fin.invoices.find((i) => i.number === 'INV-3')).toMatchObject({
      balance: '0.00',
      hasBalance: false,
      isOverdue: false,
    });

    const dash = (await api().get('/api/portal/dashboard').set('Cookie', cookie).expect(200))
      .body as DashboardBody;
    expect(dash.financeSummary).toEqual({
      unpaidCount: 2,
      totalUnpaid: '130000.05',
      overdueCount: 2,
    });
  });
});
