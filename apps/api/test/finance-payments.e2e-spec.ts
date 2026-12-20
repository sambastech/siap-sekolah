import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createAcademicYear, createSchool, createStudent } from './factories.js';
import { httpOf, signedIn } from './helpers.js';

interface PaymentBody {
  id: string;
  receiptNumber: string;
  amount: string;
  status: string;
  allocations: { invoiceId: string; amount: string }[];
}

interface VoidBody {
  outcome: 'VOIDED' | 'PENDING_APPROVAL';
  approvalId?: string;
  payment: PaymentBody;
}

const PAY_PERMS = [
  'finance.invoice.read',
  'finance.invoice.create',
  'finance.payment.read',
  'finance.payment.create',
  'finance.payment.void',
  'finance.payment.approve_void',
] as const;

describe('finance payments, concurrency, void & approval (T6.1 & T6.2)', () => {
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

  async function seedInvoice(schoolId: string, studentId: string, total: string, dueDate: string) {
    const prisma = getTestPrisma();
    const ft =
      (await prisma.feeType.findFirst({ where: { schoolId, code: 'SPP' } })) ??
      (await prisma.feeType.create({
        data: { schoolId, code: 'SPP', name: 'SPP', recurrence: 'MONTHLY' },
      }));
    const n = Math.floor(Math.random() * 100000);
    return prisma.invoice.create({
      data: {
        schoolId,
        studentId,
        number: `INV/2026/${n}`,
        issueDate: new Date('2026-11-01T00:00:00Z'),
        dueDate: new Date(`${dueDate}T00:00:00Z`),
        total,
        paidAmount: '0',
        status: 'UNPAID',
        items: {
          create: {
            schoolId,
            studentId,
            feeTypeId: ft.id,
            description: `SPP ${dueDate}`,
            period: dueDate.slice(0, 7) + '-' + n,
            amount: total,
            discount: '0',
            isActive: true,
          },
        },
      },
    });
  }

  it('handles installments, validation, overpayment, wrong student, and prevents parallel over-allocation', async () => {
    const school = await createSchool({ modules: ['core', 'finance'] });
    await createAcademicYear(school, { isActive: true });
    const { cookie } = await signedIn([...PAY_PERMS], school);

    const s1 = await createStudent(school, { nis: '101', name: 'Siswa 1' });
    const s2 = await createStudent(school, { nis: '102', name: 'Siswa 2' });
    const inv1 = await seedInvoice(school.id, s1.id, '200000', '2026-10-10');
    const inv2 = await seedInvoice(school.id, s2.id, '200000', '2026-10-10');

    await api()
      .post('/api/finance/payments')
      .set('Cookie', cookie)
      .send({
        studentId: s1.id,
        amount: '10000',
        method: 'CASH',
        allocations: [{ invoiceId: inv1.id, amount: '10000' }],
      })
      .expect(400);

    await api()
      .post('/api/finance/payments')
      .set('Cookie', cookie)
      .send({
        studentId: s1.id,
        amount: '100000',
        method: 'CASH',
        allocations: [{ invoiceId: inv2.id, amount: '100000' }],
      })
      .expect(400);

    await api()
      .post('/api/finance/payments')
      .set('Cookie', cookie)
      .send({
        studentId: s1.id,
        amount: '250000',
        method: 'CASH',
        allocations: [{ invoiceId: inv1.id, amount: '250000' }],
      })
      .expect(400);

    const p1 = (
      await api()
        .post('/api/finance/payments')
        .set('Cookie', cookie)
        .send({
          studentId: s1.id,
          amount: '100000',
          method: 'CASH',
          allocations: [{ invoiceId: inv1.id, amount: '100000' }],
        })
        .expect(201)
    ).body as PaymentBody;
    expect(p1.receiptNumber).toMatch(/^KW\/\d{4}\/\d{4}$/);

    const afterP1 = await getTestPrisma().invoice.findUniqueOrThrow({ where: { id: inv1.id } });
    expect(afterP1.status).toBe('PARTIAL');
    expect(afterP1.paidAmount.toFixed(2)).toBe('100000.00');

    const [c1, c2] = await Promise.all([
      api()
        .post('/api/finance/payments')
        .set('Cookie', cookie)
        .send({
          studentId: s1.id,
          amount: '100000',
          method: 'TRANSFER',
          allocations: [{ invoiceId: inv1.id, amount: '100000' }],
        }),
      api()
        .post('/api/finance/payments')
        .set('Cookie', cookie)
        .send({
          studentId: s1.id,
          amount: '100000',
          method: 'TRANSFER',
          allocations: [{ invoiceId: inv1.id, amount: '100000' }],
        }),
    ]);
    expect([c1.status, c2.status].sort()).toEqual([201, 400]);

    const afterFull = await getTestPrisma().invoice.findUniqueOrThrow({ where: { id: inv1.id } });
    expect(afterFull.status).toBe('PAID');
    expect(afterFull.paidAmount.toFixed(2)).toBe('200000.00');
  });

  it('enforces void approval workflow (no self-approval, requires approve_void, restores invoice)', async () => {
    const school = await createSchool({ modules: ['core', 'finance'] });
    const { cookie: requesterCookie } = await signedIn([...PAY_PERMS], school);
    const { cookie: approverCookie } = await signedIn(['finance.payment.approve_void'], school);
    const { cookie: noApproveCookie } = await signedIn(['finance.payment.read'], school);

    const s1 = await createStudent(school, { nis: '201', name: 'Siswa Void' });
    const inv = await seedInvoice(school.id, s1.id, '150000', '2026-11-10');

    const paid = (
      await api()
        .post('/api/finance/payments')
        .set('Cookie', requesterCookie)
        .send({ studentId: s1.id, amount: '150000', method: 'CASH' })
        .expect(201)
    ).body as PaymentBody;

    const voidReq = (
      await api()
        .post(`/api/finance/payments/${paid.id}/void`)
        .set('Cookie', requesterCookie)
        .send({ reason: 'Salah input nominal' })
        .expect(200)
    ).body as VoidBody;
    expect(voidReq.outcome).toBe('PENDING_APPROVAL');
    expect(voidReq.approvalId).toBeDefined();

    await api()
      .post(`/api/finance/approvals/${voidReq.approvalId!}/approve`)
      .set('Cookie', requesterCookie)
      .send({ note: 'Setuju sendiri' })
      .expect(403);

    await api()
      .post(`/api/finance/approvals/${voidReq.approvalId!}/approve`)
      .set('Cookie', noApproveCookie)
      .send({})
      .expect(403);

    const [appRes, rejRes] = await Promise.all([
      api()
        .post(`/api/finance/approvals/${voidReq.approvalId!}/approve`)
        .set('Cookie', approverCookie)
        .send({ note: 'Disetujui kepala sekolah' }),
      api()
        .post(`/api/finance/approvals/${voidReq.approvalId!}/reject`)
        .set('Cookie', approverCookie)
        .send({ note: 'Tolak paralel' }),
    ]);
    expect([appRes.status, rejRes.status].sort()).toEqual([200, 400]);

    if (rejRes.status === 200) {
      const voidReq2 = (
        await api()
          .post(`/api/finance/payments/${paid.id}/void`)
          .set('Cookie', requesterCookie)
          .send({ reason: 'Ulangi void' })
          .expect(200)
      ).body as VoidBody;
      await api()
        .post(`/api/finance/approvals/${voidReq2.approvalId!}/approve`)
        .set('Cookie', approverCookie)
        .send({ note: 'Disetujui' })
        .expect(200);
    }

    const invAfter = await getTestPrisma().invoice.findUniqueOrThrow({ where: { id: inv.id } });
    expect(invAfter.status).toBe('UNPAID');
    expect(invAfter.paidAmount.toFixed(2)).toBe('0.00');

    await api()
      .post(`/api/finance/payments/${paid.id}/void`)
      .set('Cookie', requesterCookie)
      .send({ reason: 'Void kedua' })
      .expect(400);
  });
});
