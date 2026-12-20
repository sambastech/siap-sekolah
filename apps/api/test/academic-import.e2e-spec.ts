import type { INestApplication } from '@nestjs/common';
import ExcelJS from 'exceljs';
import request from 'supertest';
import { buildWorkbookBuffer } from '../src/common/excel/excel.util.js';
import type { PermissionCode } from '../src/modules/access/permissions/permissions.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createAcademicYear, createClassroom, createSchool, createStudent } from './factories.js';
import { httpOf, signedIn } from './helpers.js';

const prisma = () => getTestPrisma();

interface ImportBody {
  totalRows: number;
  validCount: number;
  importedCount: number;
  errors: { row: number; message: string }[];
}

function sheet(rows: Record<string, string | number>[]) {
  const keys = Object.keys(rows[0]);
  return buildWorkbookBuffer([
    { name: 'Data', columns: keys.map((k) => ({ header: k, key: k })), rows },
  ]);
}

const ADMIN: PermissionCode[] = [
  'academic.subject.manage',
  'academic.class_subject.manage',
  'academic.grade.read',
  'academic.grade.manage',
];

describe('impor mapel & nilai akademik (T24.4)', () => {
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

  const upload = (cookie: string, path: string, buf: Buffer, dryRun = false) =>
    api()
      .post(`${path}${path.includes('?') ? '&' : '?'}dryRun=${dryRun}`)
      .set('Cookie', cookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .attach('file', buf, 'data.xlsx');

  it('mapel: validasi kode/KKM, duplikat ditolak, tersimpan', async () => {
    const school = await createSchool({ modules: ['core', 'academic'] });
    const { cookie } = await signedIn(ADMIN, school);
    await api().get('/api/academic/subjects/import/template').set('Cookie', cookie).expect(200);
    const buf = await sheet([
      { kode: 'mtk', nama: 'Matematika', kelompok: 'Umum', kkm: 75, urutan: 1 },
      { kode: 'MTK', nama: 'Dobel', kelompok: '', kkm: 70, urutan: 2 },
      { kode: 'IPA', nama: '', kelompok: '', kkm: 120, urutan: '' },
      { kode: 'BIND', nama: 'Bahasa Indonesia', kelompok: '', kkm: '', urutan: '' },
    ]);
    const dry = (await upload(cookie, '/api/academic/subjects/import', buf, true))
      .body as ImportBody;
    expect(dry).toMatchObject({ validCount: 2, importedCount: 0 });
    expect(dry.errors.map((e) => e.row)).toEqual([3, 4]);
    const done = (await upload(cookie, '/api/academic/subjects/import', buf)).body as ImportBody;
    expect(done.importedCount).toBe(2);
    const bind = await prisma().academicSubject.findFirstOrThrow({ where: { code: 'BIND' } });
    expect(bind.kkm).toBe(75);
    const reader = await signedIn(['academic.grade.read'], school);
    await upload(reader.cookie, '/api/academic/subjects/import', buf, true).expect(403);
  });

  it('nilai: template berisi siswa kelas, NIS dicocokkan, baris kosong dilewati, rapor terbit terkunci, akses guru', async () => {
    const school = await createSchool({ modules: ['core', 'academic'] });
    const admin = await signedIn(ADMIN, school);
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
    await createStudent(school, { nis: 'A2', name: 'Cici', classroomId: a.id });
    const dodi = await createStudent(school, { nis: 'A3', name: 'Dodi', classroomId: a.id });
    await createStudent(school, { nis: 'B1', name: 'Budi', classroomId: b.id });
    const subject = await prisma().academicSubject.create({
      data: { schoolId: school.id, code: 'MTK', name: 'Matematika', kkm: 75 },
    });
    const cs = await prisma().academicClassSubject.create({
      data: { schoolId: school.id, classroomId: a.id, subjectId: subject.id, kkm: 75 },
    });
    const qs = `classSubjectId=${cs.id}&termId=${term.id}`;

    const tpl = await api()
      .get(`/api/academic/grades/import/template?${qs}`)
      .set('Cookie', admin.cookie)
      .buffer(true)
      .parse((res, cb) => {
        const chunks: Buffer[] = [];
        res.on('data', (c: Buffer) => chunks.push(c));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      })
      .expect(200);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(tpl.body as ArrayBuffer);
    const nisCol = wb.worksheets[0].getColumn(1).values.slice(2);
    expect(nisCol).toEqual(['A1', 'A2', 'A3']);

    await prisma().academicReportCard.create({
      data: {
        schoolId: school.id,
        classroomId: a.id,
        termId: term.id,
        studentId: dodi.id,
        status: 'PUBLISHED',
      },
    });
    const buf = await sheet([
      { nis: 'A1', nama: 'Ani', pengetahuan: '80,5', keterampilan: 90, deskripsi: 'Baik' },
      { nis: 'A2', nama: 'Cici', pengetahuan: '', keterampilan: '', deskripsi: '' },
      { nis: 'A3', nama: 'Dodi', pengetahuan: 70, keterampilan: 70, deskripsi: '' },
      { nis: 'B1', nama: 'Budi', pengetahuan: 70, keterampilan: 70, deskripsi: '' },
      { nis: 'A1', nama: 'Ani', pengetahuan: 120, keterampilan: '', deskripsi: '' },
    ]);
    const path = `/api/academic/grades/import?${qs}`;
    const dry = (await upload(admin.cookie, path, buf, true)).body as ImportBody;
    expect(dry).toMatchObject({ totalRows: 5, validCount: 1, importedCount: 0 });
    expect(dry.errors.map((e) => e.row)).toEqual([4, 5, 6]);
    expect(dry.errors[0].message).toContain('Rapor');
    expect(await prisma().academicGrade.count()).toBe(0);

    const done = (await upload(admin.cookie, path, buf)).body as ImportBody;
    expect(done.importedCount).toBe(1);
    const grade = await prisma().academicGrade.findFirstOrThrow({ where: { studentId: ani.id } });
    expect(grade.knowledge?.toFixed(2)).toBe('80.50');
    expect(await prisma().auditLog.count({ where: { action: 'academic.grade.import' } })).toBe(1);

    const otherTeacher = await signedIn(['academic.grade.read', 'academic.grade.write'], school);
    await upload(otherTeacher.cookie, path, buf, true).expect(403);
    const outsider = await signedIn(ADMIN, await createSchool({ modules: ['core', 'academic'] }));
    await upload(outsider.cookie, path, buf, true).expect(404);
  });
});
