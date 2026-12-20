import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createAcademicYear, createSchool, createStudent } from './factories.js';
import { httpOf, signedIn } from './helpers.js';
import { portalLoginAs } from './portal-helpers.js';

describe('modul PKL / Prakerin (e2e)', () => {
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

  it('menjalankan alur penuh mitra, periode, penempatan, jurnal portal, verifikasi, dan nilai', async () => {
    const school = await createSchool({ modules: ['core', 'pkl'] });
    const ay = await createAcademicYear(school);
    const teacher = await getTestPrisma().teacher.create({
      data: { schoolId: school.id, name: 'Pak Budi', gender: 'MALE' },
    });
    const student = await createStudent(school, { name: 'Raka Pratama' });
    const staff = await signedIn(
      [
        'pkl.partner.read',
        'pkl.partner.manage',
        'pkl.placement.read',
        'pkl.placement.manage',
        'pkl.journal.read',
        'pkl.journal.review',
        'pkl.grade.manage',
      ],
      school,
    );

    const partner = (
      await api()
        .post('/api/pkl/partners')
        .set('Cookie', staff.cookie)
        .send({ name: 'PT Maju Jaya', city: 'Bandung', quota: 2 })
        .expect(201)
    ).body as { id: string };

    const period = (
      await api()
        .post('/api/pkl/periods')
        .set('Cookie', staff.cookie)
        .send({
          academicYearId: ay.id,
          name: 'Gelombang 1',
          startDate: '2026-07-01',
          endDate: '2026-12-20',
        })
        .expect(201)
    ).body as { id: string };

    const placement = (
      await api()
        .post('/api/pkl/placements')
        .set('Cookie', staff.cookie)
        .send({
          periodId: period.id,
          partnerId: partner.id,
          studentId: student.id,
          teacherId: teacher.id,
          mentorName: 'Pak Andi',
          startDate: '2026-07-01',
          endDate: '2026-12-20',
          status: 'ACTIVE',
        })
        .expect(201)
    ).body as { id: string };

    // Portal siswa: lihat penempatan & isi jurnal
    const portal = await portalLoginAs(app, school, student);
    const overview = (await api().get('/api/portal/pkl').set('Cookie', portal.cookie).expect(200))
      .body as { placement: { id: string } | null };
    expect(overview.placement?.id).toBe(placement.id);

    const journal = (
      await api()
        .put('/api/portal/pkl/journals')
        .set('Cookie', portal.cookie)
        .send({
          journalDate: '2026-07-05',
          activity: 'Instalasi server Linux dan konfigurasi jaringan.',
          note: 'Lancar',
        })
        .expect(200)
    ).body as { id: string; status: string };
    expect(journal.status).toBe('SUBMITTED');

    // Staf verifikasi jurnal
    const reviewed = (
      await api()
        .patch(`/api/pkl/journals/${journal.id}/review`)
        .set('Cookie', staff.cookie)
        .send({ status: 'APPROVED', teacherComment: 'Dokumentasi jelas.' })
        .expect(200)
    ).body as { status: string };
    expect(reviewed.status).toBe('APPROVED');

    // Siswa tidak boleh mengubah jurnal yang sudah APPROVED
    await api()
      .put('/api/portal/pkl/journals')
      .set('Cookie', portal.cookie)
      .send({ journalDate: '2026-07-05', activity: 'Ubah paksa' })
      .expect(400);

    // Input nilai PKL
    const graded = (
      await api()
        .patch(`/api/pkl/placements/${placement.id}/grade`)
        .set('Cookie', staff.cookie)
        .send({ schoolScore: 88, industryScore: 92 })
        .expect(200)
    ).body as { finalScore: number; predicate: string };
    expect(graded.finalScore).toBe(90);
    expect(graded.predicate).toBe('A (Sangat Baik)');

    // Penempatan massal & verifikasi jurnal massal
    const student2 = await createStudent(school, { name: 'Dina Sari' });
    const bulkRes = (
      await api()
        .post('/api/pkl/placements/bulk')
        .set('Cookie', staff.cookie)
        .send({
          periodId: period.id,
          partnerId: partner.id,
          studentIds: [student.id, student2.id],
          startDate: '2026-07-01',
          endDate: '2026-12-20',
          status: 'ACTIVE',
        })
        .expect(201)
    ).body as { createdCount: number; skippedCount: number };
    expect(bulkRes).toEqual({ createdCount: 1, skippedCount: 1 });

    const portal2 = await portalLoginAs(app, school, student2);
    const j2 = (
      await api()
        .put('/api/portal/pkl/journals')
        .set('Cookie', portal2.cookie)
        .send({ journalDate: '2026-07-06', activity: 'Setup router mikrotik.' })
        .expect(200)
    ).body as { id: string };

    const bulkReview = (
      await api()
        .post('/api/pkl/journals/bulk-review')
        .set('Cookie', staff.cookie)
        .send({ ids: [j2.id], status: 'APPROVED' })
        .expect(201)
    ).body as { updatedCount: number };
    expect(bulkReview.updatedCount).toBe(1);
  });

  it('menolak akses lintas sekolah, modul non-aktif, dan tanpa izin', async () => {
    const schoolA = await createSchool({ modules: ['core', 'pkl'] });
    const schoolB = await createSchool({ modules: ['core', 'pkl'] });
    const staffA = await signedIn(['pkl.partner.read', 'pkl.partner.manage'], schoolA);
    const staffB = await signedIn(['pkl.partner.read', 'pkl.partner.manage'], schoolB);

    const partnerA = (
      await api()
        .post('/api/pkl/partners')
        .set('Cookie', staffA.cookie)
        .send({ name: 'PT Sekolah A' })
        .expect(201)
    ).body as { id: string };

    await api()
      .patch(`/api/pkl/partners/${partnerA.id}`)
      .set('Cookie', staffB.cookie)
      .send({ name: 'Dibajak B' })
      .expect(404);

    // Modul non-aktif -> 403
    const schoolOff = await createSchool({ modules: ['core'] });
    const staffOff = await signedIn(['pkl.partner.read'], schoolOff);
    await api().get('/api/pkl/partners').set('Cookie', staffOff.cookie).expect(403);

    // Tanpa izin -> 403
    const readOnly = await signedIn(['pkl.partner.read'], schoolA);
    await api()
      .post('/api/pkl/partners')
      .set('Cookie', readOnly.cookie)
      .send({ name: 'Tanpa Izin' })
      .expect(403);
  });
});
