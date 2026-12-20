import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { PermissionCode } from '../src/modules/access/permissions/permissions.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool, createStudent } from './factories.js';
import { errOf, httpOf, signedIn } from './helpers.js';
import { portalLoginAs } from './portal-helpers.js';

const prisma = () => getTestPrisma();
const ALL: PermissionCode[] = [
  'library.book.read',
  'library.book.manage',
  'library.loan.read',
  'library.loan.manage',
  'library.report.read',
  'library.report.export',
  'library.settings.manage',
];

interface LoanBody {
  id: string;
  number: string;
  status: string;
  lateDays: number;
  fine: string;
  dueDate: string;
}

describe('modul perpustakaan (Tahap 18)', () => {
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

  async function setup(copies = 1) {
    const school = await createSchool({ modules: ['core', 'library'] });
    const { cookie } = await signedIn(ALL, school);
    const book = (
      await api()
        .post('/api/library/books')
        .set('Cookie', cookie)
        .send({ code: 'B-001', title: 'Laskar Pelangi', author: 'Andrea Hirata', copies })
        .expect(201)
    ).body as { id: string };
    const student = await createStudent(school, { name: 'Ani' });
    return { school, cookie, bookId: book.id, student };
  }

  const borrow = (cookie: string, body: Record<string, unknown>) =>
    api().post('/api/library/loans').set('Cookie', cookie).send(body);

  it('pinjam mengurangi stok, kembali terlambat menghitung denda', async () => {
    const s = await setup(1);
    const loan = (
      await borrow(s.cookie, {
        bookId: s.bookId,
        borrowerType: 'STUDENT',
        studentId: s.student.id,
      }).expect(201)
    ).body as LoanBody;
    expect(loan.number).toMatch(/^PJM\/\d{4}\/\d{2}\/0001$/);

    const other = await createStudent(s.school, { name: 'Budi' });
    const res = await borrow(s.cookie, {
      bookId: s.bookId,
      borrowerType: 'STUDENT',
      studentId: other.id,
    }).expect(400);
    expect(errOf(res).code).toBe('BOOK_UNAVAILABLE');

    const books = await api().get('/api/library/books').set('Cookie', s.cookie).expect(200);
    expect((books.body as { data: { available: number }[] }).data[0].available).toBe(0);

    const threeDaysAgo = new Date(Date.now() - 3 * 86_400_000);
    await prisma().libraryLoan.update({
      where: { id: loan.id },
      data: { dueDate: new Date(`${threeDaysAgo.toISOString().slice(0, 10)}T00:00:00.000Z`) },
    });
    const overdue = await api()
      .get('/api/library/loans?status=OVERDUE')
      .set('Cookie', s.cookie)
      .expect(200);
    expect((overdue.body as { meta: { total: number } }).meta.total).toBe(1);

    const returned = (
      await api()
        .post(`/api/library/loans/${loan.id}/return`)
        .set('Cookie', s.cookie)
        .send({})
        .expect(201)
    ).body as LoanBody;
    expect(returned.status).toBe('RETURNED');
    expect(returned.lateDays).toBeGreaterThanOrEqual(3);
    expect(returned.fine).toBe((returned.lateDays * 500).toFixed(2));
    await api()
      .post(`/api/library/loans/${loan.id}/return`)
      .set('Cookie', s.cookie)
      .send({})
      .expect(400);
    await borrow(s.cookie, {
      bookId: s.bookId,
      borrowerType: 'STUDENT',
      studentId: other.id,
    }).expect(201);
  });

  it('pinjaman bersamaan tidak melebihi jumlah eksemplar', async () => {
    const s = await setup(2);
    const students = await Promise.all(
      Array.from({ length: 6 }, (_, i) => createStudent(s.school, { name: `S${i}` })),
    );
    const results = await Promise.all(
      students.map((st) =>
        borrow(s.cookie, { bookId: s.bookId, borrowerType: 'STUDENT', studentId: st.id }),
      ),
    );
    expect(results.filter((r) => r.status === 201)).toHaveLength(2);
    expect(await prisma().libraryLoan.count({ where: { status: 'BORROWED' } })).toBe(2);

    const first = results.find((r) => r.status === 201)!.body as LoanBody;
    const lost = (
      await api()
        .post(`/api/library/loans/${first.id}/return`)
        .set('Cookie', s.cookie)
        .send({ lost: true })
        .expect(201)
    ).body as LoanBody;
    expect(lost.status).toBe('LOST');
    const book = await prisma().libraryBook.findUniqueOrThrow({ where: { id: s.bookId } });
    expect(book.copies).toBe(1);
  });

  it('batas pinjaman per peminjam, guru bisa meminjam, eksemplar tidak bisa di bawah pinjaman', async () => {
    const s = await setup(5);
    await api()
      .put('/api/library/settings')
      .set('Cookie', s.cookie)
      .send({ maxActiveLoans: 1 })
      .expect(200);
    const book2 = (
      await api()
        .post('/api/library/books')
        .set('Cookie', s.cookie)
        .send({ code: 'B-002', title: 'Bumi Manusia', copies: 3 })
        .expect(201)
    ).body as { id: string };
    await borrow(s.cookie, {
      bookId: s.bookId,
      borrowerType: 'STUDENT',
      studentId: s.student.id,
    }).expect(201);
    await borrow(s.cookie, {
      bookId: s.bookId,
      borrowerType: 'STUDENT',
      studentId: s.student.id,
    }).expect(400);
    const limited = await borrow(s.cookie, {
      bookId: book2.id,
      borrowerType: 'STUDENT',
      studentId: s.student.id,
    }).expect(400);
    expect(errOf(limited).code).toBe('LOAN_LIMIT');

    const teacher = await prisma().teacher.create({
      data: { schoolId: s.school.id, name: 'Pak Guru', gender: 'MALE' },
    });
    await borrow(s.cookie, {
      bookId: s.bookId,
      borrowerType: 'TEACHER',
      teacherId: teacher.id,
    }).expect(201);
    await api()
      .patch(`/api/library/books/${s.bookId}`)
      .set('Cookie', s.cookie)
      .send({ code: 'B-001', title: 'Laskar Pelangi', copies: 1 })
      .expect(400);
    await api()
      .post('/api/library/books')
      .set('Cookie', s.cookie)
      .send({ code: 'B-002', title: 'Duplikat', copies: 1 })
      .expect(409);

    const search = await api()
      .get('/api/library/borrowers/search?q=an')
      .set('Cookie', s.cookie)
      .expect(200);
    expect((search.body as { name: string; activeLoans: number }[])[0]).toMatchObject({
      name: 'Ani',
      activeLoans: 1,
    });
    const dash = await api().get('/api/library/dashboard').set('Cookie', s.cookie).expect(200);
    expect(dash.body).toMatchObject({ books: 2, copies: 8, borrowed: 2 });
    const file = await api().get('/api/library/loans/export').set('Cookie', s.cookie).expect(200);
    expect(file.headers['content-type']).toContain('spreadsheetml');
  });

  it('akses ditolak dan portal siswa hanya melihat pinjamannya', async () => {
    const s = await setup(3);
    await borrow(s.cookie, {
      bookId: s.bookId,
      borrowerType: 'STUDENT',
      studentId: s.student.id,
    }).expect(201);
    const other = await createSchool({ modules: ['core', 'library'] });
    const otherCookie = (await signedIn(ALL, other)).cookie;
    await borrow(otherCookie, {
      bookId: s.bookId,
      borrowerType: 'STUDENT',
      studentId: s.student.id,
    }).expect(404);
    const reader = await signedIn(['library.book.read'], s.school);
    await borrow(reader.cookie, {
      bookId: s.bookId,
      borrowerType: 'STUDENT',
      studentId: s.student.id,
    }).expect(403);

    const budi = await createStudent(s.school, { name: 'Budi' });
    await borrow(s.cookie, { bookId: s.bookId, borrowerType: 'STUDENT', studentId: budi.id }).expect(
      201,
    );
    const { cookie } = await portalLoginAs(app, s.school, s.student);
    const res = await api().get('/api/portal/library').set('Cookie', cookie).expect(200);
    expect((res.body as { active: unknown[] }).active).toHaveLength(1);
    await prisma().schoolModule.updateMany({
      where: { schoolId: s.school.id, moduleKey: 'library' },
      data: { enabled: false },
    });
    await api().get('/api/portal/library').set('Cookie', cookie).expect(403);
  });
});
