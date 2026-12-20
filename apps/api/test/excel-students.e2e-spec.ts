import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildWorkbookBuffer, EXCEL_MIME } from '../src/common/excel/excel.util.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createAcademicYear, createClassroom } from './factories.js';
import { httpOf, signedIn } from './helpers.js';

const ALL = ['core.student.read', 'core.student.create', 'core.student.update'] as const;

describe('core students excel import/export', () => {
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

  it('downloads template, validates dry-run, imports students + enrollment + guardian, and exports xlsx', async () => {
    const { cookie, school } = await signedIn([...ALL]);
    const year = await createAcademicYear(school, { isActive: true });
    await createClassroom(school, { academicYearId: year.id, name: 'X RPL 1' });

    const tplRes = await api()
      .get('/api/core/students/import/template')
      .set('Cookie', cookie)
      .expect(200);
    expect(tplRes.headers['content-type']).toContain(EXCEL_MIME);

    const badBuf = await buildWorkbookBuffer([
      {
        name: 'Data Siswa',
        columns: [
          { header: 'nis', key: 'nis' },
          { header: 'nisn', key: 'nisn' },
          { header: 'nama', key: 'nama' },
          { header: 'jenis_kelamin', key: 'jenis_kelamin' },
          { header: 'tanggal_lahir', key: 'tanggal_lahir' },
          { header: 'kelas', key: 'kelas' },
          { header: 'nama_wali', key: 'nama_wali' },
          { header: 'telepon_wali', key: 'telepon_wali' },
          { header: 'hubungan_wali', key: 'hubungan_wali' },
        ],
        rows: [
          {
            nis: '26001',
            nisn: '0090001111',
            nama: 'Budi Santoso',
            jenis_kelamin: 'L',
            tanggal_lahir: '2010-04-12',
            kelas: 'X RPL 1',
            nama_wali: 'Slamet',
            telepon_wali: '08123456789',
            hubungan_wali: 'AYAH',
          },
          {
            nis: '26002',
            nisn: '',
            nama: '',
            jenis_kelamin: 'X',
            tanggal_lahir: 'invalid-date',
            kelas: 'KELAS-TIDAK-ADA',
            nama_wali: '',
            telepon_wali: '',
            hubungan_wali: '',
          },
        ],
      },
    ]);

    await api()
      .post('/api/core/students/import?dryRun=true')
      .set('Cookie', cookie)
      .attach('file', badBuf, 'siswa.xlsx')
      .expect(415);

    const dryRes = await api()
      .post('/api/core/students/import?dryRun=true')
      .set('Cookie', cookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .attach('file', badBuf, 'siswa.xlsx')
      .expect(201);
    const dryBody = dryRes.body as {
      dryRun: boolean;
      totalRows: number;
      validCount: number;
      importedCount: number;
      errors: { row: number; message: string }[];
    };
    expect(dryBody.dryRun).toBe(true);
    expect(dryBody.totalRows).toBe(2);
    expect(dryBody.validCount).toBe(1);
    expect(dryBody.importedCount).toBe(0);
    expect(dryBody.errors.length).toBeGreaterThan(0);

    const prisma = getTestPrisma();
    expect(await prisma.student.count({ where: { schoolId: school.id } })).toBe(0);

    const goodBuf = await buildWorkbookBuffer([
      {
        name: 'Data Siswa',
        columns: [
          { header: 'nis', key: 'nis' },
          { header: 'nisn', key: 'nisn' },
          { header: 'nama', key: 'nama' },
          { header: 'jenis_kelamin', key: 'jenis_kelamin' },
          { header: 'tanggal_lahir', key: 'tanggal_lahir' },
          { header: 'kelas', key: 'kelas' },
          { header: 'nama_wali', key: 'nama_wali' },
          { header: 'telepon_wali', key: 'telepon_wali' },
          { header: 'hubungan_wali', key: 'hubungan_wali' },
        ],
        rows: [
          {
            nis: '26001',
            nisn: '0090001111',
            nama: 'Budi Santoso',
            jenis_kelamin: 'L',
            tanggal_lahir: '2010-04-12',
            kelas: 'X RPL 1',
            nama_wali: 'Slamet',
            telepon_wali: '08123456789',
            hubungan_wali: 'AYAH',
          },
          {
            nis: '26002',
            nisn: '',
            nama: 'Siti Aminah',
            jenis_kelamin: 'P',
            tanggal_lahir: '',
            kelas: 'X RPL 1',
            nama_wali: '',
            telepon_wali: '',
            hubungan_wali: '',
          },
        ],
      },
    ]);

    const impRes = await api()
      .post('/api/core/students/import')
      .set('Cookie', cookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .attach('file', goodBuf, 'siswa-valid.xlsx')
      .expect(201);
    const impBody = impRes.body as {
      dryRun: boolean;
      importedCount: number;
      errors: unknown[];
    };
    expect(impBody.dryRun).toBe(false);
    expect(impBody.importedCount).toBe(2);
    expect(impBody.errors).toHaveLength(0);

    const students = await prisma.student.findMany({
      where: { schoolId: school.id },
      include: { enrollments: true, guardians: true },
      orderBy: { nis: 'asc' },
    });
    expect(students).toHaveLength(2);
    expect(students[0].enrollments).toHaveLength(1);
    expect(students[0].guardians).toHaveLength(1);

    const expRes = await api().get('/api/core/students/export').set('Cookie', cookie).expect(200);
    expect(expRes.headers['content-type']).toContain(EXCEL_MIME);
  });

  it('enforces core.student.create on import endpoints while allowing read-only export', async () => {
    const { cookie } = await signedIn(['core.student.read']);
    await api().get('/api/core/students/export').set('Cookie', cookie).expect(200);
    await api().get('/api/core/students/import/template').set('Cookie', cookie).expect(403);
    await api().post('/api/core/students/import').set('Cookie', cookie).expect(403);
  });
});
