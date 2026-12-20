import type { INestApplication } from '@nestjs/common';
import ExcelJS from 'exceljs';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createClassroom, createSchool, createStudent } from './factories.js';
import { httpOf, signedIn } from './helpers.js';

describe('data siswa ala Dapodik (T28.3)', () => {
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

  it('isi profil tervalidasi, kelengkapan, ekspor kolom Dapodik, akses ditolak', async () => {
    const school = await createSchool({ modules: ['core'] });
    const { cookie } = await signedIn(['core.student.read', 'core.student.update'], school);
    const kelas = await createClassroom(school, { name: 'X-1' });
    const ani = await createStudent(school, { name: 'Ani', nis: '2401', classroomId: kelas.id });

    const empty = await api()
      .get(`/api/core/students/${ani.id}/profile`)
      .set('Cookie', cookie)
      .expect(200);
    expect(empty.body).toMatchObject({ nik: null, completeness: 0 });
    await api()
      .put(`/api/core/students/${ani.id}/profile`)
      .set('Cookie', cookie)
      .send({ nik: '123', religion: 'Islam' })
      .expect(400);
    await api()
      .put(`/api/core/students/${ani.id}/profile`)
      .set('Cookie', cookie)
      .send({ religion: 'Lainnya' })
      .expect(400);
    const saved = await api()
      .put(`/api/core/students/${ani.id}/profile`)
      .set('Cookie', cookie)
      .send({
        nik: '3201010101100001',
        birthPlace: 'Bogor',
        religion: 'Islam',
        address: 'Jl. Melati 1',
        rt: '01',
        rw: '02',
        childOrder: 2,
        motherName: 'Siti',
        fatherName: '  ',
      })
      .expect(200);
    expect(saved.body).toMatchObject({ birthPlace: 'Bogor', fatherName: null, childOrder: 2 });
    expect((saved.body as { completeness: number }).completeness).toBeGreaterThan(0);
    expect(
      await getTestPrisma().auditLog.count({ where: { action: 'core.student.profile' } }),
    ).toBe(1);

    const res = await api()
      .get('/api/core/students/export-dapodik')
      .set('Cookie', cookie)
      .buffer(true)
      .parse((r, cb) => {
        const chunks: Buffer[] = [];
        r.on('data', (c: Buffer) => chunks.push(c));
        r.on('end', () => cb(null, Buffer.concat(chunks)));
      })
      .expect(200);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(res.body as ArrayBuffer);
    const ws = wb.worksheets[0];
    const header = (ws.getRow(1).values as unknown[]).slice(1);
    expect(header.slice(0, 7)).toEqual([
      'Nama',
      'NIPD',
      'JK',
      'NISN',
      'Tempat Lahir',
      'Tanggal Lahir',
      'NIK',
    ]);
    const row = (ws.getRow(2).values as unknown[]).slice(1);
    expect(row[0]).toBe('Ani');
    expect(row[6]).toBe('3201010101100001');
    expect(row[header.indexOf('Rombel Saat Ini')]).toBe('X-1');

    const other = await signedIn(
      ['core.student.read', 'core.student.update'],
      await createSchool({ modules: ['core'] }),
    );
    await api().get(`/api/core/students/${ani.id}/profile`).set('Cookie', other.cookie).expect(404);
    const reader = await signedIn(['core.student.read'], school);
    await api()
      .put(`/api/core/students/${ani.id}/profile`)
      .set('Cookie', reader.cookie)
      .send({ birthPlace: 'X' })
      .expect(403);
  });
});
