import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildWorkbookBuffer, EXCEL_MIME } from '../src/common/excel/excel.util.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { httpOf, signedIn } from './helpers.js';

describe('system users excel import/export', () => {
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

  it('downloads template, validates dry-run + escalation, imports users with mustChangePassword, and exports xlsx', async () => {
    const { cookie, school } = await signedIn(['system.user.manage', 'core.student.read']);
    const prisma = getTestPrisma();

    const permRead = await prisma.permission.findUniqueOrThrow({
      where: { code: 'core.student.read' },
    });
    const permRoleManage = await prisma.permission.findUniqueOrThrow({
      where: { code: 'system.role.manage' },
    });

    await prisma.role.create({
      data: {
        schoolId: school.id,
        name: 'Staf Akademik',
        isSystem: false,
        permissions: { create: [{ permissionId: permRead.id }] },
      },
    });
    await prisma.role.create({
      data: {
        schoolId: school.id,
        name: 'Super Admin Role',
        isSystem: false,
        permissions: { create: [{ permissionId: permRoleManage.id }] },
      },
    });

    const tplRes = await api()
      .get('/api/system/users/import/template')
      .set('Cookie', cookie)
      .expect(200);
    expect(tplRes.headers['content-type']).toContain(EXCEL_MIME);

    const badBuf = await buildWorkbookBuffer([
      {
        name: 'Data Pengguna',
        columns: [
          { header: 'nama', key: 'nama' },
          { header: 'email', key: 'email' },
          { header: 'password_awal', key: 'password_awal' },
          { header: 'role', key: 'role' },
        ],
        rows: [
          {
            nama: 'Staf Valid',
            email: 'staf1@sekolah.sch.id',
            password_awal: 'SandiAwal123',
            role: 'Staf Akademik',
          },
          {
            nama: 'Escalation User',
            email: 'esc@sekolah.sch.id',
            password_awal: 'SandiAwal123',
            role: 'Super Admin Role',
          },
          {
            nama: 'Short Pass',
            email: 'short@sekolah.sch.id',
            password_awal: '123',
            role: 'Staf Akademik',
          },
        ],
      },
    ]);

    const dryRes = await api()
      .post('/api/system/users/import?dryRun=true')
      .set('Cookie', cookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .attach('file', badBuf, 'users.xlsx')
      .expect(201);
    const dryBody = dryRes.body as {
      totalRows: number;
      validCount: number;
      importedCount: number;
      errors: { row: number; message: string }[];
    };
    expect(dryBody.totalRows).toBe(3);
    expect(dryBody.validCount).toBe(1);
    expect(dryBody.importedCount).toBe(0);
    expect(dryBody.errors).toHaveLength(2);
    expect(dryBody.errors[0].message).toContain('di luar hak akses');

    const goodBuf = await buildWorkbookBuffer([
      {
        name: 'Data Pengguna',
        columns: [
          { header: 'nama', key: 'nama' },
          { header: 'email', key: 'email' },
          { header: 'password_awal', key: 'password_awal' },
          { header: 'role', key: 'role' },
        ],
        rows: [
          {
            nama: 'Staf Satu',
            email: 'staf1@sekolah.sch.id',
            password_awal: 'SandiAwal123',
            role: 'Staf Akademik',
          },
          {
            nama: 'Staf Dua',
            email: 'staf2@sekolah.sch.id',
            password_awal: 'SandiAwal456',
            role: 'Staf Akademik',
          },
        ],
      },
    ]);

    const impRes = await api()
      .post('/api/system/users/import')
      .set('Cookie', cookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .attach('file', goodBuf, 'users-valid.xlsx')
      .expect(201);
    const impBody = impRes.body as { importedCount: number; errors: unknown[] };
    expect(impBody.importedCount).toBe(2);
    expect(impBody.errors).toHaveLength(0);

    const createdUser = await prisma.user.findUniqueOrThrow({
      where: { email: 'staf1@sekolah.sch.id' },
    });
    expect(createdUser.mustChangePassword).toBe(true);

    const expRes = await api().get('/api/system/users/export').set('Cookie', cookie).expect(200);
    expect(expRes.headers['content-type']).toContain(EXCEL_MIME);
  });
});
