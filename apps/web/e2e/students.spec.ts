import { expect, test } from '@playwright/test';

import { loginAs } from './helpers.ts';

const ADMIN = 'admin@e2e.test';
const STAF = 'staf@e2e.test';

test.describe.serial('Data Sekolah (T3.4 & T3.5)', () => {
  test('admin mengelola tahun ajaran, kelas, wali, dan siswa secara end-to-end', async ({
    page,
  }) => {
    await loginAs(page, ADMIN);

    await page.goto('/core/academic-years');
    await expect(page.getByRole('heading', { name: 'Tahun ajaran' })).toBeVisible();

    await page.getByRole('button', { name: 'Tambah tahun ajaran' }).click();
    await page.getByLabel('Nama tahun ajaran').fill('2026/2027');
    await page.getByLabel('Tanggal mulai').fill('2026-07-01');
    await page.getByLabel('Tanggal selesai').fill('2027-06-30');
    await page.getByRole('button', { name: 'Simpan' }).click();

    await expect(page.getByText('2026/2027', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Aktifkan' }).click();
    await expect(page.getByText('Aktif', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Semester' }).click();
    await page.getByLabel('Nama semester').fill('Ganjil');
    await page.getByLabel('Tanggal mulai').fill('2026-07-01');
    await page.getByLabel('Tanggal selesai').fill('2026-12-31');
    await page.getByRole('button', { name: 'Simpan' }).click();
    await expect(page.getByText('Ganjil')).toBeVisible();

    await page.goto('/core/classrooms');
    await expect(page.getByRole('heading', { name: 'Kelas dan rombel' })).toBeVisible();

    await page.getByRole('tab', { name: 'Tingkat' }).click();
    await page.getByRole('button', { name: 'Tambah tingkat' }).first().click();
    await page.getByLabel('Nama tingkat').fill('X');
    await page.getByLabel('Urutan').fill('10');
    await page.getByRole('button', { name: 'Simpan' }).click();
    await expect(page.getByRole('cell', { name: 'X', exact: true })).toBeVisible();

    await page.getByRole('tab', { name: 'Program Keahlian' }).click();
    await page.getByRole('button', { name: 'Tambah program keahlian' }).first().click();
    await page.getByLabel('Kode').fill('AKL');
    await page.getByLabel('Nama program keahlian').fill('Akuntansi dan Keuangan Lembaga');
    await page.getByRole('button', { name: 'Simpan' }).click();
    await expect(page.getByRole('cell', { name: 'AKL', exact: true })).toBeVisible();

    await page.getByRole('tab', { name: 'Kelas & Rombel' }).click();
    await page.getByRole('button', { name: 'Tambah kelas' }).first().click();
    await page.getByRole('combobox', { name: 'Tingkat' }).click();
    await page.getByRole('option', { name: 'X', exact: true }).click();
    await page.getByRole('combobox', { name: 'Program Keahlian (opsional)' }).click();
    await page.getByRole('option', { name: /AKL/ }).click();
    await page.getByLabel('Nama kelas').fill('X AKL 1');
    await page.getByRole('button', { name: 'Simpan kelas' }).click();
    await expect(page.getByRole('cell', { name: 'X AKL 1', exact: true })).toBeVisible();

    await page.goto('/core/guardians');
    await expect(page.getByRole('heading', { name: 'Wali murid' })).toBeVisible();

    await page.getByRole('button', { name: 'Tambah wali' }).first().click();
    await page.getByLabel('Nama lengkap').fill('Budi Santoso');
    await page.getByLabel('Nomor HP (opsional)').fill('081234567890');
    await page.getByRole('button', { name: 'Simpan' }).click();
    await expect(page.getByRole('cell', { name: 'Budi Santoso' })).toBeVisible();

    await page.goto('/core/students');
    await expect(page.getByRole('heading', { name: 'Siswa' })).toBeVisible();

    await page.getByRole('button', { name: 'Tambah siswa' }).first().click();
    await page.getByLabel('NIS', { exact: true }).fill('260001');
    await page.getByLabel('Nama lengkap').fill('Aulia Rahma');
    await page.getByLabel('Kelas awal (opsional)').click();
    await page.getByRole('option', { name: /X AKL 1/ }).click();
    await page.getByRole('button', { name: 'Simpan siswa' }).click();

    await expect(page.getByRole('cell', { name: 'Aulia Rahma' })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'X AKL 1' })).toBeVisible();

    await page.getByLabel('Cari siswa').fill('260001');
    await expect(page.getByRole('cell', { name: 'Aulia Rahma' })).toBeVisible();

    await page.getByRole('button', { name: 'Detail' }).first().click();
    await expect(page.getByRole('heading', { name: 'Aulia Rahma' })).toBeVisible();

    await page.getByRole('button', { name: 'Tautkan wali' }).click();
    await page.getByLabel('Pilih wali murid').click();
    await page.getByRole('option', { name: /Budi Santoso/ }).click();
    await page.getByRole('button', { name: 'Tautkan', exact: true }).click();
    await expect(page.getByText('Budi Santoso', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Ubah profil' }).click();
    await page.getByLabel('Nama lengkap').fill('Aulia Rahmawati');
    await page.getByRole('button', { name: 'Simpan perubahan' }).click();
    await expect(page.getByRole('cell', { name: 'Aulia Rahmawati' })).toBeVisible();
  });

  test('staf dengan izin baca saja dapat melihat siswa tanpa tombol tambah/ubah', async ({
    page,
  }) => {
    await loginAs(page, STAF);
    await expect(page).toHaveURL(/\/modules$/);
    await page.goto('/core/students');
    await expect(page).toHaveURL(/\/core\/students$/);

    await expect(page.getByRole('cell', { name: 'Aulia Rahmawati' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Tambah siswa' })).toHaveCount(0);

    await page.getByRole('button', { name: 'Detail' }).first().click();
    await expect(page.getByRole('heading', { name: 'Aulia Rahmawati' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ubah profil' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Tautkan wali' })).toHaveCount(0);
  });
});
