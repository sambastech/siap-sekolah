import { expect, test, type Page } from '@playwright/test';

import { loginAs } from './helpers.ts';

const ADMIN = 'absensi@e2e.test';
const WALI = 'wali@e2e.test';

async function pickClass(page: Page, name: string): Promise<void> {
  await page.getByRole('combobox', { name: 'Kelas' }).click();
  await page.getByRole('option', { name }).click();
}

const budiRow = (page: Page) => page.getByTestId('att-row-9002');

test.describe.serial('Absensi (T13.4 & T13.5)', () => {
  test('isi absensi: default Hadir, ubah satu siswa jadi Sakit, simpan, simpan ulang', async ({
    page,
  }) => {
    await loginAs(page, ADMIN);
    await page.goto('/attendance/fill');
    await expect(page.getByRole('heading', { name: 'Isi Absensi' })).toBeVisible();
    await pickClass(page, 'VII A');

    await expect(page.getByTestId('att-roster').getByRole('listitem')).toHaveCount(3);
    await expect(page.getByTestId('att-count-PRESENT')).toHaveText('3');

    await budiRow(page).getByRole('button', { name: 'Sakit' }).click();
    await budiRow(page).getByLabel('Catatan Budi Santoso').fill('Demam');
    await expect(page.getByTestId('att-count-PRESENT')).toHaveText('2');
    await expect(page.getByTestId('att-count-SICK')).toHaveText('1');

    await page.getByRole('button', { name: 'Simpan absensi' }).click();
    await expect(page.getByText('Absensi disimpan').first()).toBeVisible();

    await page.reload();
    await pickClass(page, 'VII A');
    await expect(budiRow(page).getByRole('button', { name: 'Sakit' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(budiRow(page).getByLabel('Catatan Budi Santoso')).toHaveValue('Demam');

    await budiRow(page).getByRole('button', { name: 'Izin' }).click();
    await page.getByRole('button', { name: 'Simpan perubahan' }).click();
    await expect(page.getByText('Absensi disimpan').first()).toBeVisible();
    await expect(page.getByTestId('att-count-PERMIT')).toHaveText('1');
    await expect(page.getByTestId('att-count-SICK')).toHaveText('0');
  });

  test('rekap bulanan menampilkan hasil absensi dan tombol ekspor', async ({ page }) => {
    await loginAs(page, ADMIN);
    await page.goto('/attendance/reports/monthly');
    await expect(page.getByRole('heading', { name: 'Rekap Absensi' })).toBeVisible();
    await pickClass(page, 'VII A');

    const row = page.getByTestId('att-matrix-row-9002');
    await expect(row).toBeVisible();
    await expect(row.getByRole('cell', { name: 'I', exact: true }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ekspor Excel' })).toBeEnabled();
  });

  test('dashboard menampilkan kelas yang belum mengisi dan persentase hadir', async ({ page }) => {
    await loginAs(page, ADMIN);
    await page.goto('/attendance');
    await expect(page.getByRole('heading', { name: 'Dashboard Absensi' })).toBeVisible();
    await expect(page.getByText('Kehadiran per Kelas')).toBeVisible();
    await expect(page.getByText('VII A').first()).toBeVisible();
    await expect(page.getByText('VII B').first()).toBeVisible();
  });

  test('pengaturan: tambah dan hapus hari libur', async ({ page }) => {
    await loginAs(page, ADMIN);
    await page.goto('/attendance/settings');
    await page.getByLabel('Tanggal mulai').fill('2027-01-01');
    await page.getByLabel('Keterangan').fill('Tahun Baru');
    await page.getByRole('button', { name: 'Tambah' }).click();
    await expect(page.getByTestId('att-holidays').getByText('Tahun Baru')).toBeVisible();
    await page.getByRole('button', { name: 'Hapus Tahun Baru' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Hapus' }).click();
    await expect(page.getByTestId('att-holidays')).toBeHidden();
  });

  test('wali kelas hanya melihat kelasnya', async ({ page }) => {
    await loginAs(page, WALI);
    await page.goto('/attendance/fill');
    await page.getByRole('combobox', { name: 'Kelas' }).click();
    await expect(page.getByRole('option', { name: 'VII A' })).toBeVisible();
    await expect(page.getByRole('option', { name: 'VII B' })).toHaveCount(0);
    await page.keyboard.press('Escape');

    await page.goto('/attendance/settings');
    await expect(page.getByRole('heading', { name: 'Kode error 403' })).toBeVisible();
  });
});
