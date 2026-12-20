import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildWorkbookBuffer } from '../src/common/excel/excel.util.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool, createStudent } from './factories.js';
import { httpOf, signedIn } from './helpers.js';

interface ImportResult {
  totalRows: number;
  validCount: number;
  importedCount: number;
  errors: { row: number; message: string }[];
}

const prisma = () => getTestPrisma();

function sheet(rows: Record<string, string | number>[]) {
  const keys = Object.keys(rows[0]);
  return buildWorkbookBuffer([
    { name: 'Data', columns: keys.map((k) => ({ header: k, key: k })), rows },
  ]);
}

describe('impor aturan pelanggaran, saldo awal tabungan & tunggakan awal (T24.5)', () => {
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
      .post(`${path}?dryRun=${dryRun}`)
      .set('Cookie', cookie)
      .set('X-Requested-With', 'XMLHttpRequest')
      .attach('file', buf, 'data.xlsx');

  it('aturan pelanggaran: tingkat & poin divalidasi, duplikat ditolak, diaudit', async () => {
    const school = await createSchool({ modules: ['core', 'discipline'] });
    const { cookie } = await signedIn(['discipline.rule.manage'], school);
    await prisma().disciplineRule.create({
      data: { schoolId: school.id, name: 'Terlambat', severity: 'LIGHT', points: 5 },
    });
    await api().get('/api/discipline/rules/import/template').set('Cookie', cookie).expect(200);
    const buf = await sheet([
      { nama: 'Membolos', tingkat: 'Sedang', poin: 25, keterangan: '' },
      { nama: 'terlambat', tingkat: 'Ringan', poin: 5, keterangan: '' },
      { nama: 'Berkelahi', tingkat: 'Parah', poin: 75, keterangan: '' },
      { nama: 'Merokok', tingkat: 'berat', poin: 0, keterangan: '' },
      { nama: 'Mencontek', tingkat: 'HEAVY', poin: 50, keterangan: 'Saat ujian' },
    ]);
    const dry = (await upload(cookie, '/api/discipline/rules/import', buf, true).expect(201))
      .body as ImportResult;
    expect(dry).toMatchObject({ totalRows: 5, validCount: 2, importedCount: 0 });
    expect(dry.errors.map((e) => e.row)).toEqual([3, 4, 5]);
    const res = (await upload(cookie, '/api/discipline/rules/import', buf).expect(201))
      .body as ImportResult;
    expect(res.importedCount).toBe(2);
    const rules = await prisma().disciplineRule.findMany({
      where: { schoolId: school.id },
      orderBy: { name: 'asc' },
      select: { name: true, severity: true, points: true },
    });
    expect(rules).toEqual([
      { name: 'Membolos', severity: 'MEDIUM', points: 25 },
      { name: 'Mencontek', severity: 'HEAVY', points: 50 },
      { name: 'Terlambat', severity: 'LIGHT', points: 5 },
    ]);
    expect(await prisma().auditLog.count({ where: { action: 'discipline.rule.import' } })).toBe(1);
    const clerk = await signedIn(['discipline.record.create'], school);
    await upload(clerk.cookie, '/api/discipline/rules/import', buf).expect(403);
  });

  it('saldo awal tabungan: satu transaksi setoran per siswa, tolak yang sudah bertransaksi', async () => {
    const school = await createSchool({ modules: ['core', 'savings'] });
    const { cookie } = await signedIn(['savings.settings.manage', 'savings.account.read'], school);
    const ani = await createStudent(school, { nis: 'S1', name: 'Ani' });
    const budi = await createStudent(school, { nis: 'S2', name: 'Budi' });
    await createStudent(school, { nis: 'S3', name: 'Cici', status: 'GRADUATED' });
    const dodi = await createStudent(school, { nis: 'S4', name: 'Dodi' });
    const admin = await signedIn(['savings.transaction.create'], school);
    await api()
      .post('/api/savings/transactions')
      .set('Cookie', admin.cookie)
      .send({ studentId: dodi.id, type: 'DEPOSIT', amount: '10000', method: 'CASH' })
      .expect(201);
    await api()
      .get('/api/savings/opening-balances/import/template')
      .set('Cookie', cookie)
      .expect(200);
    const buf = await sheet([
      { nis: 'S1', saldo: 150000, tanggal: '2026-07-01', keterangan: 'Buku lama' },
      { nis: 'S2', saldo: '75000.50', tanggal: '', keterangan: '' },
      { nis: 's1', saldo: 1000, tanggal: '', keterangan: '' },
      { nis: 'S3', saldo: 1000, tanggal: '', keterangan: '' },
      { nis: 'S4', saldo: 1000, tanggal: '', keterangan: '' },
      { nis: 'S9', saldo: 0, tanggal: '2026-02-30', keterangan: '' },
    ]);
    const res = (await upload(cookie, '/api/savings/opening-balances/import', buf).expect(201))
      .body as ImportResult;
    expect(res).toMatchObject({ totalRows: 6, validCount: 2, importedCount: 2 });
    expect(res.errors.map((e) => e.row)).toEqual([4, 5, 6, 7]);
    const accounts = await prisma().savingsAccount.findMany({
      where: { studentId: { in: [ani.id, budi.id] } },
      select: { studentId: true, balance: true },
    });
    expect(Object.fromEntries(accounts.map((a) => [a.studentId, a.balance.toFixed(2)]))).toEqual({
      [ani.id]: '150000.00',
      [budi.id]: '75000.50',
    });
    const tx = await prisma().savingsTransaction.findFirstOrThrow({ where: { studentId: ani.id } });
    expect(tx).toMatchObject({ type: 'DEPOSIT', note: 'Saldo awal (impor): Buku lama' });
    expect(tx.balanceAfter.toFixed(2)).toBe('150000.00');
    await upload(cookie, '/api/savings/opening-balances/import', buf).expect(201);
    expect(await prisma().savingsTransaction.count({ where: { studentId: ani.id } })).toBe(1);
    expect(
      await prisma().auditLog.count({ where: { action: 'savings.opening_balance.import' } }),
    ).toBe(1);
    await upload(admin.cookie, '/api/savings/opening-balances/import', buf).expect(403);
  });

  it('tunggakan awal: tagihan snapshot nominal, nomor dari sequence, cegah duplikat periode', async () => {
    const school = await createSchool({ modules: ['core', 'finance'] });
    const { cookie } = await signedIn(['finance.settings.manage', 'finance.invoice.read'], school);
    const ani = await createStudent(school, { nis: 'F1', name: 'Ani' });
    await createStudent(school, { nis: 'F2', name: 'Budi' });
    const spp = await prisma().feeType.create({
      data: { schoolId: school.id, code: 'SPP', name: 'SPP', recurrence: 'MONTHLY' },
    });
    await prisma().feeType.create({
      data: { schoolId: school.id, code: 'GDG', name: 'Gedung', recurrence: 'ONCE' },
    });
    await api()
      .get('/api/finance/invoices/opening/import/template')
      .set('Cookie', cookie)
      .expect(200);
    const buf = await sheet([
      {
        nis: 'F1',
        kode_biaya: 'spp',
        periode: '2026-05',
        nominal: 250000,
        tanggal_tagihan: '2026-05-01',
        jatuh_tempo: '2026-05-10',
        keterangan: '',
      },
      {
        nis: 'F2',
        kode_biaya: 'GDG',
        periode: '',
        nominal: '1500000',
        tanggal_tagihan: '',
        jatuh_tempo: '',
        keterangan: 'Sisa uang gedung',
      },
      {
        nis: 'F1',
        kode_biaya: 'SPP',
        periode: '2026-05',
        nominal: 1,
        tanggal_tagihan: '',
        jatuh_tempo: '',
        keterangan: '',
      },
      {
        nis: 'F1',
        kode_biaya: 'XXX',
        periode: '',
        nominal: 1,
        tanggal_tagihan: '2026-05-10',
        jatuh_tempo: '2026-05-01',
        keterangan: '',
      },
    ]);
    const res = (await upload(cookie, '/api/finance/invoices/opening/import', buf).expect(201))
      .body as ImportResult;
    expect(res).toMatchObject({ totalRows: 4, validCount: 2, importedCount: 2 });
    expect(res.errors.map((e) => e.row)).toEqual([4, 5]);
    const inv = await prisma().invoice.findFirstOrThrow({
      where: { studentId: ani.id },
      include: { items: true },
    });
    expect(inv.total.toFixed(2)).toBe('250000.00');
    expect(inv.number).toMatch(/^INV\/2026\/05\/0001$/);
    expect(inv.items[0]).toMatchObject({
      feeTypeId: spp.id,
      period: '2026-05',
      description: 'Tunggakan awal: SPP (2026-05)',
    });
    const gedung = await prisma().invoiceItem.findFirstOrThrow({ where: { period: 'SALDO-AWAL' } });
    expect(gedung.description).toBe('Sisa uang gedung');
    const again = (await upload(cookie, '/api/finance/invoices/opening/import', buf).expect(201))
      .body as ImportResult;
    expect(again.importedCount).toBe(0);
    expect(await prisma().invoice.count({ where: { schoolId: school.id } })).toBe(2);
    expect(
      await prisma().auditLog.count({ where: { action: 'finance.invoice.opening_import' } }),
    ).toBe(1);
    const reader = await signedIn(['finance.invoice.read'], school);
    await upload(reader.cookie, '/api/finance/invoices/opening/import', buf).expect(403);
  });
});
