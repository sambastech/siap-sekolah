import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createAcademicYear, createClassroom, createSchool, createStudent } from './factories.js';
import { httpOf, signedIn } from './helpers.js';

const prisma = () => getTestPrisma();

describe('laporan rekap modul (T24.6)', () => {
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

  it('leger nilai: nilai per mapel, rata-rata, peringkat seri, export, scope kelas', async () => {
    const school = await createSchool({ modules: ['core', 'academic'] });
    const year = await createAcademicYear(school, { isActive: true });
    const term = await prisma().term.create({
      data: {
        schoolId: school.id,
        academicYearId: year.id,
        name: 'Ganjil',
        startDate: new Date('2026-07-01T00:00:00.000Z'),
        endDate: new Date('2026-12-31T00:00:00.000Z'),
      },
    });
    const a = await createClassroom(school, { name: 'VII A', academicYearId: year.id });
    const b = await createClassroom(school, { name: 'VII B', academicYearId: year.id });
    const ani = await createStudent(school, { nis: 'A1', name: 'Ani', classroomId: a.id });
    const budi = await createStudent(school, { nis: 'A2', name: 'Budi', classroomId: a.id });
    const cici = await createStudent(school, { nis: 'A3', name: 'Cici', classroomId: a.id });
    const subjects = await Promise.all(
      ['MTK', 'IPA'].map((code, i) =>
        prisma().academicSubject.create({
          data: { schoolId: school.id, code, name: code, kkm: 75, sortOrder: i },
        }),
      ),
    );
    const cs = await Promise.all(
      subjects.map((s) =>
        prisma().academicClassSubject.create({
          data: { schoolId: school.id, classroomId: a.id, subjectId: s.id, kkm: 75 },
        }),
      ),
    );
    const { user, cookie } = await signedIn(['academic.report_card.read'], school);
    const grade = (studentId: string, i: number, knowledge: number, skill: number) =>
      prisma().academicGrade.create({
        data: {
          schoolId: school.id,
          classSubjectId: cs[i].id,
          termId: term.id,
          studentId,
          knowledge,
          skill,
          updatedById: user.id,
        },
      });
    await grade(ani.id, 0, 90, 90);
    await grade(ani.id, 1, 70, 70);
    await grade(budi.id, 0, 80, 80);
    await grade(budi.id, 1, 80, 80);
    await grade(cici.id, 0, 60, 70);

    const qs = `classroomId=${a.id}&termId=${term.id}`;
    const res = await api()
      .get(`/api/academic/report-cards/ledger?${qs}`)
      .set('Cookie', cookie)
      .expect(200);
    const body = res.body as {
      subjects: { code: string }[];
      subjectAverages: (number | null)[];
      rows: {
        student: { nis: string };
        scores: (number | null)[];
        average: number | null;
        belowKkm: number;
        rank: number | null;
      }[];
    };
    expect(body.subjects.map((s) => s.code)).toEqual(['MTK', 'IPA']);
    const byNis = Object.fromEntries(body.rows.map((r) => [r.student.nis, r]));
    expect(byNis.A1).toMatchObject({ scores: [90, 70], average: 80, rank: 1, belowKkm: 1 });
    expect(byNis.A2).toMatchObject({ average: 80, rank: 1, belowKkm: 0 });
    expect(byNis.A3).toMatchObject({ scores: [65, null], average: 65, rank: 3 });
    expect(body.subjectAverages).toEqual([78.33, 75]);
    await api()
      .get(`/api/academic/report-cards/ledger/export?${qs}`)
      .set('Cookie', cookie)
      .expect(200);

    const perms = await prisma().permission.findMany({
      where: { code: 'academic.report_card.read' },
    });
    const role = await prisma().role.create({
      data: {
        schoolId: school.id,
        name: 'Wali VII B',
        permissions: { create: perms.map((p) => ({ permissionId: p.id })) },
      },
    });
    const homeroom = await signedIn([], school);
    await prisma().schoolUserRole.deleteMany({ where: { schoolUserId: homeroom.schoolUser.id } });
    await prisma().schoolUserRole.create({
      data: {
        schoolId: school.id,
        schoolUserId: homeroom.schoolUser.id,
        roleId: role.id,
        scopeType: 'CLASSROOM',
        scopeId: b.id,
      },
    });
    await api()
      .get(`/api/academic/report-cards/ledger?${qs}`)
      .set('Cookie', homeroom.cookie)
      .expect(403);
  });

  it('rekap poin pelanggaran: semua siswa terfilter tanpa paginasi, export, izin', async () => {
    const school = await createSchool({ modules: ['core', 'discipline'] });
    const { cookie } = await signedIn(
      [
        'discipline.record.read',
        'discipline.record.create',
        'discipline.rule.manage',
        'discipline.report.read',
        'discipline.report.export',
      ],
      school,
    );
    const year = await createAcademicYear(school, { isActive: true });
    const a = await createClassroom(school, { name: 'X A', academicYearId: year.id });
    const ani = await createStudent(school, { nis: 'D1', name: 'Ani', classroomId: a.id });
    await createStudent(school, { nis: 'D2', name: 'Budi', classroomId: a.id });
    const rule = (
      await api()
        .post('/api/discipline/rules')
        .set('Cookie', cookie)
        .send({ name: 'Terlambat', severity: 'LIGHT', points: 30 })
        .expect(201)
    ).body as { id: string };
    for (let i = 0; i < 2; i++) {
      await api()
        .post('/api/discipline/records')
        .set('Cookie', cookie)
        .send({ studentId: ani.id, ruleId: rule.id })
        .expect(201);
    }
    const all = await api()
      .get(`/api/discipline/reports/points?filter=ALL&classroomId=${a.id}`)
      .set('Cookie', cookie)
      .expect(200);
    expect(all.body).toMatchObject({
      summary: { students: 2, withPoints: 1, totalPoints: 60 },
    });
    const withPoints = await api()
      .get('/api/discipline/reports/points?filter=WITH_POINTS')
      .set('Cookie', cookie)
      .expect(200);
    expect((withPoints.body as { rows: { nis: string; points: number }[] }).rows).toEqual([
      expect.objectContaining({ nis: 'D1', points: 60 }),
    ]);
    await api().get('/api/discipline/reports/points/export').set('Cookie', cookie).expect(200);
    const reader = await signedIn(['discipline.record.read'], school);
    await api().get('/api/discipline/reports/points').set('Cookie', reader.cookie).expect(403);
  });

  it('perpustakaan: export katalog & rekap denda/terpopuler per periode', async () => {
    const school = await createSchool({ modules: ['core', 'library'] });
    const { user, cookie } = await signedIn(
      ['library.book.read', 'library.report.read', 'library.report.export'],
      school,
    );
    const student = await createStudent(school, { nis: 'L1', name: 'Ani' });
    const book = (code: string) =>
      prisma().libraryBook.create({
        data: { schoolId: school.id, code, title: `Buku ${code}`, copies: 3 },
      });
    const b1 = await book('B1');
    const b2 = await book('B2');
    let n = 0;
    const loan = (bookId: string, borrowed: string, extra: Record<string, unknown> = {}) =>
      prisma().libraryLoan.create({
        data: {
          schoolId: school.id,
          number: `PJ-${++n}`,
          bookId,
          borrowerType: 'STUDENT',
          studentId: student.id,
          borrowedAt: new Date(`${borrowed}T03:00:00.000Z`),
          dueDate: new Date(`${borrowed}T00:00:00.000Z`),
          recordedById: user.id,
          ...extra,
        },
      });
    await loan(b1.id, '2026-03-02', {
      status: 'RETURNED',
      returnedAt: new Date('2026-03-10T03:00:00.000Z'),
      lateDays: 3,
      fine: '1500',
    });
    await loan(b1.id, '2026-03-05', {
      status: 'LOST',
      returnedAt: new Date('2026-03-20T03:00:00.000Z'),
      fine: '50000',
    });
    await loan(b2.id, '2026-03-06');
    await loan(b2.id, '2026-02-01', {
      status: 'RETURNED',
      returnedAt: new Date('2026-02-05T03:00:00.000Z'),
      fine: '9999',
    });
    const res = await api()
      .get('/api/library/reports/summary?from=2026-03-01&to=2026-03-31')
      .set('Cookie', cookie)
      .expect(200);
    expect(res.body).toMatchObject({
      summary: {
        borrowed: 3,
        returned: 1,
        lost: 1,
        overdueNow: 1,
        fineCount: 2,
        totalFine: '51500.00',
      },
      topBooks: [
        { code: 'B1', loans: 2 },
        { code: 'B2', loans: 1 },
      ],
    });
    await api()
      .get('/api/library/reports/summary/export?from=2026-03-01&to=2026-03-31')
      .set('Cookie', cookie)
      .expect(200);
    await api().get('/api/library/books/export').set('Cookie', cookie).expect(200);
    const reader = await signedIn(['library.book.read'], school);
    await api().get('/api/library/books/export').set('Cookie', reader.cookie).expect(403);
    await api().get('/api/library/reports/summary').set('Cookie', reader.cookie).expect(403);
  });

  it('inventaris: KIR per ruangan & rekap kondisi per lokasi, lintas sekolah ditolak', async () => {
    const school = await createSchool({ modules: ['core', 'inventory'] });
    const { cookie } = await signedIn(['inventory.item.read', 'inventory.report.export'], school);
    const loc = (name: string) =>
      prisma().inventoryLocation.create({ data: { schoolId: school.id, name } });
    const lab = await loc('Lab Komputer');
    await loc('Gudang');
    let n = 0;
    const item = (locationId: string | null, data: Record<string, unknown>) =>
      prisma().inventoryItem.create({
        data: { schoolId: school.id, code: `INV-${++n}`, name: `Barang ${n}`, locationId, ...data },
      });
    await item(lab.id, { quantity: 10, acquisitionCost: '5000000' });
    await item(lab.id, { quantity: 2, condition: 'MINOR_DAMAGE', acquisitionCost: '250000' });
    await item(lab.id, { quantity: 1, condition: 'MAJOR_DAMAGE' });
    await item(lab.id, { quantity: 5, status: 'DISPOSED' });
    await item(null, { quantity: 3 });

    const kir = await api()
      .get(`/api/inventory/reports/kir?locationId=${lab.id}`)
      .set('Cookie', cookie)
      .expect(200);
    expect(kir.body).toMatchObject({
      location: { name: 'Lab Komputer' },
      summary: {
        items: 3,
        quantity: 13,
        good: 10,
        minorDamage: 2,
        majorDamage: 1,
        totalValue: '50500000.00',
      },
    });
    const xlsx = await api()
      .get(`/api/inventory/reports/kir/export?locationId=${lab.id}`)
      .set('Cookie', cookie)
      .expect(200);
    expect(xlsx.headers['content-disposition']).toContain('kir-lab-komputer.xlsx');

    const recap = await api()
      .get('/api/inventory/reports/conditions')
      .set('Cookie', cookie)
      .expect(200);
    const body = recap.body as {
      rows: { name: string; quantity: number }[];
      totals: { quantity: number };
    };
    expect(body.rows.map((r) => [r.name, r.quantity])).toEqual([
      ['Gudang', 0],
      ['Lab Komputer', 13],
      ['Tanpa lokasi', 3],
    ]);
    expect(body.totals.quantity).toBe(16);
    await api().get('/api/inventory/reports/conditions/export').set('Cookie', cookie).expect(200);

    const reader = await signedIn(['inventory.item.read'], school);
    await api()
      .get('/api/inventory/reports/conditions/export')
      .set('Cookie', reader.cookie)
      .expect(403);
    const outsider = await signedIn(
      ['inventory.item.read'],
      await createSchool({ modules: ['core', 'inventory'] }),
    );
    await api()
      .get(`/api/inventory/reports/kir?locationId=${lab.id}`)
      .set('Cookie', outsider.cookie)
      .expect(404);
  });
  it('buku tamu: data cetak sesuai filter periode, urut datang, izin export', async () => {
    const school = await createSchool({ modules: ['core', 'guestbook'] });
    const { cookie } = await signedIn(['guestbook.visit.read', 'guestbook.report.export'], school);
    const visit = (name: string, at: string) =>
      prisma().guestVisit.create({
        data: { schoolId: school.id, name, purpose: 'Rapat', arrivedAt: new Date(at) },
      });
    await visit('Budi', '2026-03-10T03:00:00.000Z');
    await visit('Ani', '2026-03-02T03:00:00.000Z');
    await visit('Lama', '2026-02-01T03:00:00.000Z');
    const res = await api()
      .get('/api/guestbook/visits/print?from=2026-03-01&to=2026-03-31')
      .set('Cookie', cookie)
      .expect(200);
    const body = res.body as { total: number; truncated: boolean; rows: { name: string }[] };
    expect(body.total).toBe(2);
    expect(body.truncated).toBe(false);
    expect(body.rows.map((r) => r.name)).toEqual(['Ani', 'Budi']);
    const reader = await signedIn(['guestbook.visit.read'], school);
    await api().get('/api/guestbook/visits/print').set('Cookie', reader.cookie).expect(403);
  });
});
