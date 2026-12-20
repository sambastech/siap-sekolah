import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, resetDatabase } from './db.js';
import { createAcademicYear, createClassroom, createSchool, createStudent } from './factories.js';
import { httpOf, signedIn } from './helpers.js';

describe('core & blog dashboards', () => {
  let app: INestApplication;
  const api = () => request(httpOf(app));

  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(async () => {
    await closeTestApp(app);
    await disconnectTestPrisma();
  });
  beforeEach(async () => {
    await resetDatabase();
  });

  it('returns core dashboard KPIs and recent students', async () => {
    const { cookie, school } = await signedIn(['core.student.read']);
    const year = await createAcademicYear(school, { isActive: true });
    await createClassroom(school, { academicYearId: year.id, name: 'X-1' });
    await createStudent(school, { nis: '26001', name: 'Andi' });

    const res = await api().get('/api/core/dashboard').set('Cookie', cookie).expect(200);
    const body = res.body as {
      activeAcademicYear: { id: string } | null;
      kpi: { activeStudents: number; maleStudents: number; classroomsCount: number };
      recentStudents: { nis: string }[];
    };
    expect(body.activeAcademicYear?.id).toBe(year.id);
    expect(body.kpi.activeStudents).toBe(1);
    expect(body.kpi.maleStudents).toBe(1);
    expect(body.kpi.classroomsCount).toBe(1);
    expect(body.recentStudents[0]?.nis).toBe('26001');
  });

  it('returns blog dashboard KPIs and website readiness checklist', async () => {
    const school = await createSchool({ modules: ['core', 'blog'] });
    const { cookie } = await signedIn(['blog.post.read'], school);

    const res = await api().get('/api/blog/dashboard').set('Cookie', cookie).expect(200);
    const body = res.body as {
      kpi: { publishedPosts: number; draftPosts: number; categoriesCount: number };
      checklist: { hasHeroImage: boolean; hasPrincipalGreeting: boolean };
    };
    expect(body.kpi.publishedPosts).toBe(0);
    expect(body.kpi.draftPosts).toBe(0);
    expect(typeof body.checklist.hasHeroImage).toBe('boolean');
  });
});
