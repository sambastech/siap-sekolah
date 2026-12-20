import type { INestApplication } from '@nestjs/common';
import argon2 from 'argon2';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool, createStudent, createUser } from './factories.js';
import { httpOf } from './helpers.js';

describe('custom domain login isolation (auth & portal)', () => {
  let app: INestApplication;
  const api = () => request(httpOf(app));
  const prisma = () => getTestPrisma();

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

  it('staf login di custom domain hanya menerima anggota sekolah pemilik domain tersebut', async () => {
    const schoolA = await createSchool({ name: 'SMK Negeri 1' });
    const schoolB = await createSchool({ name: 'SMK Negeri 2' });
    await prisma().school.update({
      where: { id: schoolA.id },
      data: { customDomain: 'smkn1.sch.id', customDomainVerifiedAt: new Date() },
    });

    const staffA = await createUser({
      school: schoolA,
      email: 'staff-a@smkn1.sch.id',
      password: 'Password123',
    });
    const staffB = await createUser({
      school: schoolB,
      email: 'staff-b@smkn2.sch.id',
      password: 'Password123',
    });

    const multi = await createUser({
      school: schoolB,
      email: 'multi@yayasan.id',
      password: 'Password123',
    });
    await prisma().schoolUser.create({
      data: { schoolId: schoolA.id, userId: multi.user.id, status: 'ACTIVE' },
    });

    const okA = await api()
      .post('/api/auth/login')
      .set('Host', 'smkn1.sch.id')
      .send({ email: staffA.user.email, password: staffA.password })
      .expect(200);
    expect((okA.body as { school: { id: string } }).school.id).toBe(schoolA.id);

    const okMulti = await api()
      .post('/api/auth/login')
      .set('Host', 'smkn1.sch.id')
      .send({ email: multi.user.email, password: multi.password })
      .expect(200);
    expect((okMulti.body as { school: { id: string } }).school.id).toBe(schoolA.id);

    await api()
      .post('/api/auth/login')
      .set('Host', 'smkn1.sch.id')
      .send({ email: staffB.user.email, password: staffB.password })
      .expect(401);

    await api()
      .post('/api/auth/login')
      .set('Host', 'unverified.sch.id')
      .send({ email: staffA.user.email, password: staffA.password })
      .expect(401);

    const okPrimary = await api()
      .post('/api/auth/login')
      .send({ email: staffB.user.email, password: staffB.password })
      .expect(200);
    expect((okPrimary.body as { school: { id: string } }).school.id).toBe(schoolB.id);
  });

  it('portal siswa di custom domain otomatis terikat ke sekolah pemilik domain dan menolak sekolah lain', async () => {
    const schoolA = await createSchool({ name: 'SMA Alpha' });
    const schoolB = await createSchool({ name: 'SMA Beta' });
    await prisma().school.update({
      where: { id: schoolA.id },
      data: { customDomain: 'sma-alpha.sch.id', customDomainVerifiedAt: new Date() },
    });

    const studentA = await createStudent(schoolA, { nis: '2026001', name: 'Budi Alpha' });
    const studentB = await createStudent(schoolB, { nis: '2026001', name: 'Budi Beta' });
    const onlyB = await createStudent(schoolB, { nis: '2026999', name: 'Siti Beta' });

    const passwordHash = await argon2.hash('Siswa1234', { type: argon2.argon2id });
    await prisma().studentAccount.createMany({
      data: [
        { schoolId: schoolA.id, studentId: studentA.id, passwordHash, mustChangePassword: false },
        { schoolId: schoolB.id, studentId: studentB.id, passwordHash, mustChangePassword: false },
        { schoolId: schoolB.id, studentId: onlyB.id, passwordHash, mustChangePassword: false },
      ],
    });

    const okA = await api()
      .post('/api/portal/auth/login')
      .set('Host', 'sma-alpha.sch.id')
      .send({ identifier: '2026001', password: 'Siswa1234' })
      .expect(200);
    expect((okA.body as { school: { id: string } }).school.id).toBe(schoolA.id);

    await api()
      .post('/api/portal/auth/login')
      .set('Host', 'sma-alpha.sch.id')
      .send({ identifier: '2026999', password: 'Siswa1234' })
      .expect(401);

    await api()
      .post('/api/portal/auth/login')
      .set('Host', 'asing.sch.id')
      .send({ identifier: '2026001', password: 'Siswa1234' })
      .expect(401);
  });
});
