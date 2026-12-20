import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildWorkbookBuffer } from '../src/common/excel/excel.util.js';
import type { PermissionCode } from '../src/modules/access/permissions/permissions.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool } from './factories.js';
import { httpOf, signedIn } from './helpers.js';

const prisma = () => getTestPrisma();

interface ImportBody {
  dryRun: boolean;
  totalRows: number;
  validCount: number;
  importedCount: number;
  errors: { row: number; message: string }[];
}

function sheet(name: string, rows: Record<string, string | number>[]) {
  const keys = Object.keys(rows[0]);
  return buildWorkbookBuffer([{ name, columns: keys.map((k) => ({ header: k, key: k })), rows }]);
}

describe('impor Excel modul (buku, inventaris, soal, guru)', () => {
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

  const upload = async (cookie: string, path: string, buf: Buffer, dryRun: boolean) =>
    api()
      .post(`${path}${dryRun ? '?dryRun=true' : ''}`)
      .set('Cookie', cookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .attach('file', buf, 'data.xlsx');

  it('buku: pratinjau tanpa menyimpan, validasi baris, duplikat ditolak, impor tersimpan', async () => {
    const school = await createSchool({ modules: ['core', 'library'] });
    const perms: PermissionCode[] = ['library.book.read', 'library.book.manage'];
    const { cookie } = await signedIn(perms, school);
    await api().get('/api/library/books/import/template').set('Cookie', cookie).expect(200);
    const buf = await sheet('Data', [
      { kode: 'BK-1', judul: 'Fisika', tahun_terbit: 2024, jumlah_eksemplar: 3 },
      { kode: 'BK-1', judul: 'Dobel', tahun_terbit: 2024, jumlah_eksemplar: 1 },
      { kode: 'BK-2', judul: '', tahun_terbit: 99, jumlah_eksemplar: 'x' },
      { kode: 'BK-3', judul: 'Kimia', tahun_terbit: '', jumlah_eksemplar: '' },
    ]);
    const dry = (await upload(cookie, '/api/library/books/import', buf, true)).body as ImportBody;
    expect(dry).toMatchObject({ dryRun: true, totalRows: 4, validCount: 2, importedCount: 0 });
    expect(dry.errors.map((e) => e.row)).toEqual([3, 4]);
    expect(await prisma().libraryBook.count()).toBe(0);
    const done = (await upload(cookie, '/api/library/books/import', buf, false)).body as ImportBody;
    expect(done.importedCount).toBe(2);
    const kimia = await prisma().libraryBook.findFirstOrThrow({ where: { code: 'BK-3' } });
    expect(kimia.copies).toBe(1);
    const again = (await upload(cookie, '/api/library/books/import', buf, true)).body as ImportBody;
    expect(again.validCount).toBe(0);
  });

  it('inventaris: kode otomatis, lokasi baru dibuat, kondisi divalidasi', async () => {
    const school = await createSchool({ modules: ['core', 'inventory'] });
    const { cookie } = await signedIn(['inventory.item.read', 'inventory.item.manage'], school);
    const buf = await sheet('Data', [
      { nama: 'Meja', lokasi: 'Kelas 7A', jumlah: 30, kondisi: 'Baik', harga_perolehan: '350000' },
      {
        nama: 'Kursi',
        lokasi: 'kelas 7a',
        jumlah: 30,
        kondisi: 'rusak ringan',
        harga_perolehan: '',
      },
      { nama: 'Papan', lokasi: '', jumlah: 0, kondisi: 'hilang', harga_perolehan: 'abc' },
    ]);
    const res = (await upload(cookie, '/api/inventory/items/import', buf, false))
      .body as ImportBody;
    expect(res).toMatchObject({ importedCount: 2, validCount: 2 });
    expect(res.errors[0].message).toContain('Kondisi');
    const items = await prisma().inventoryItem.findMany({ orderBy: { code: 'asc' } });
    expect(items.map((i) => i.code)).toEqual([
      expect.stringMatching(/^INV-\d{4}-0001$/),
      expect.stringMatching(/^INV-\d{4}-0002$/),
    ]);
    expect(await prisma().inventoryLocation.count()).toBe(1);
    expect(await prisma().inventoryItemLog.count()).toBe(2);
  });

  it('soal CBT & guru: kunci divalidasi, NIP unik; tanpa izin dan modul nonaktif ditolak', async () => {
    const school = await createSchool({ modules: ['core', 'cbt'] });
    const { cookie } = await signedIn(['cbt.question.manage', 'core.teacher.manage'], school);
    const soal = await sheet('PG', [
      {
        no: 1,
        pertanyaan: 'Air mendidih pada?',
        pilihan_a: '90',
        pilihan_b: '100',
        pilihan_c: '',
        kunci: 'B',
      },
      {
        no: 2,
        pertanyaan: 'Salah kunci',
        pilihan_a: 'x',
        pilihan_b: 'y',
        pilihan_c: '',
        kunci: 'C',
      },
    ]);
    const q = (await upload(cookie, '/api/cbt/questions/import?subject=IPA', soal, false))
      .body as ImportBody;
    expect(q).toMatchObject({ importedCount: 1 });
    const saved = await prisma().cbtQuestion.findFirstOrThrow();
    expect(saved).toMatchObject({
      type: 'SINGLE',
      content: { options: ['90', '100'] },
      answerKey: { correct: 1 },
    });

    const guru = await sheet('Data', [
      { nama: 'Bu Rina', jenis_kelamin: 'P', nip: '123', email: 'rina@contoh.sch.id' },
      { nama: 'Pak Budi', jenis_kelamin: 'L', nip: '123', email: '' },
      { nama: 'Pak Andi', jenis_kelamin: 'X', nip: '', email: 'bukan-email' },
    ]);
    const t = (await upload(cookie, '/api/core/teachers/import', guru, false)).body as ImportBody;
    expect(t).toMatchObject({ importedCount: 1 });
    expect(t.errors).toHaveLength(2);

    const reader = await signedIn(['cbt.exam.read'], school);
    await upload(reader.cookie, '/api/cbt/questions/import?subject=IPA', soal, true).then((r) =>
      expect(r.status).toBe(403),
    );
    const noModule = await createSchool({ modules: ['core'] });
    const other = await signedIn(['library.book.manage'], noModule);
    const books = await sheet('Data', [{ kode: 'A', judul: 'B' }]);
    await upload(other.cookie, '/api/library/books/import', books, true).then((r) =>
      expect(r.status).toBe(403),
    );
    expect(await prisma().teacher.count({ where: { schoolId: noModule.id } })).toBe(0);
  });
});
