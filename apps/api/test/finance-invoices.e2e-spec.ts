import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { NumberSequenceService } from '../src/modules/finance/sequences/number-sequence.service.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import {
  createAcademicYear,
  createClassroom,
  createGradeLevel,
  createSchool,
  createStudent,
} from './factories.js';
import { httpOf, signedIn } from './helpers.js';

interface InvoiceBody {
  id: string;
  number: string;
  total: string;
  paidAmount: string;
  remaining: string;
  status: string;
  items: { amount: string; discount: string; isActive: boolean }[];
}

interface BulkBody {
  created: number;
  skipped: { studentId: string; reason: string }[];
}

const PERMS = [
  'finance.fee_type.read',
  'finance.fee_type.manage',
  'finance.invoice.read',
  'finance.invoice.create',
  'finance.invoice.void',
] as const;

describe('finance invoices & sequences (T5.1–T5.3)', () => {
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

  it('generates 50 unique sequential numbers under parallel calls (T5.1)', async () => {
    const school = await createSchool({ modules: ['core', 'finance'] });
    const seqService = app.get(NumberSequenceService);
    const prisma = getTestPrisma();

    const results = await Promise.all(
      Array.from({ length: 50 }, () =>
        prisma.$transaction((tx) => seqService.next(tx, school.id, 'invoice', '2026-11')),
      ),
    );
    const sorted = [...results].sort((a, b) => a - b);
    expect(sorted).toEqual(Array.from({ length: 50 }, (_, i) => i + 1));
  });

  it('creates snapshot invoice, blocks parallel duplicates, supports bulk & void + re-bill', async () => {
    const school = await createSchool({ modules: ['core', 'finance'] });
    const otherSchool = await createSchool({ modules: ['core', 'finance'] });
    const { cookie } = await signedIn([...PERMS], school);
    const { cookie: otherCookie } = await signedIn([...PERMS], otherSchool);

    const year = await createAcademicYear(school, { name: '2026/2027', isActive: true });
    const grade = await createGradeLevel(school, { name: 'X', order: 10 });
    const classroom = await createClassroom(school, {
      academicYearId: year.id,
      gradeLevelId: grade.id,
      name: 'X-1',
    });
    const s1 = await createStudent(school, {
      nis: '001',
      name: 'Siswa 1',
      classroomId: classroom.id,
    });
    await createStudent(school, { nis: '002', name: 'Siswa 2', classroomId: classroom.id });

    const ft = await getTestPrisma().feeType.create({
      data: { schoolId: school.id, code: 'SPP', name: 'SPP', recurrence: 'MONTHLY' },
    });
    const rule = await getTestPrisma().feeRule.create({
      data: {
        schoolId: school.id,
        feeTypeId: ft.id,
        academicYearId: year.id,
        amount: '250000',
      },
    });

    const [r1, r2] = await Promise.all([
      api()
        .post('/api/finance/invoices')
        .set('Cookie', cookie)
        .send({
          studentId: s1.id,
          issueDate: '2026-11-01',
          items: [{ feeTypeId: ft.id, period: '2026-11' }],
        }),
      api()
        .post('/api/finance/invoices')
        .set('Cookie', cookie)
        .send({
          studentId: s1.id,
          issueDate: '2026-11-01',
          items: [{ feeTypeId: ft.id, period: '2026-11' }],
        }),
    ]);
    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([201, 409]);

    const created = (r1.status === 201 ? r1.body : r2.body) as InvoiceBody;
    expect(created.total).toBe('250000.00');
    expect(created.number).toMatch(/^INV\/2026\/11\/\d{4}$/);

    await getTestPrisma().feeRule.update({ where: { id: rule.id }, data: { amount: '300000' } });
    const fetched = (
      await api().get(`/api/finance/invoices/${created.id}`).set('Cookie', cookie).expect(200)
    ).body as InvoiceBody;
    expect(fetched.total).toBe('250000.00');

    await api().get(`/api/finance/invoices/${created.id}`).set('Cookie', otherCookie).expect(404);

    const bulkRes = (
      await api()
        .post('/api/finance/invoices/bulk')
        .set('Cookie', cookie)
        .send({
          feeTypeId: ft.id,
          period: '2026-11',
          classroomId: classroom.id,
          issueDate: '2026-11-02',
        })
        .expect(201)
    ).body as BulkBody;
    expect(bulkRes.created).toBe(1);
    expect(bulkRes.skipped).toHaveLength(1);
    expect(bulkRes.skipped[0].studentId).toBe(s1.id);
    const bulkLogs = await getTestPrisma().auditLog.findMany({
      where: { action: { in: ['finance.invoice.create', 'finance.invoice.bulk_create'] } },
      orderBy: { createdAt: 'asc' },
    });
    expect(bulkLogs.map((l) => l.action)).toEqual([
      'finance.invoice.create',
      'finance.invoice.bulk_create',
    ]);
    expect(bulkLogs[1].after).toMatchObject({ created: 1, skipped: 1, period: '2026-11' });

    const voided = (
      await api()
        .post(`/api/finance/invoices/${created.id}/void`)
        .set('Cookie', cookie)
        .send({ reason: 'Salah tarif' })
        .expect(200)
    ).body as InvoiceBody;
    expect(voided.status).toBe('VOID');
    expect(voided.items[0].isActive).toBe(false);

    const rebilled = (
      await api()
        .post('/api/finance/invoices')
        .set('Cookie', cookie)
        .send({
          studentId: s1.id,
          issueDate: '2026-11-03',
          items: [{ feeTypeId: ft.id, period: '2026-11' }],
        })
        .expect(201)
    ).body as InvoiceBody;
    expect(rebilled.total).toBe('300000.00');
  });
});
