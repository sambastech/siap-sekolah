/// <reference lib="dom" />
import { expect, test } from '@playwright/test';

import { loginAs } from './helpers.ts';

const ADMIN = 'admin@e2e.test';

test.describe('Modules & Public Pages Edge Cases', () => {
  test('pencarian tidak ditemukan & empty state pada siswa dan tagihan', async ({ page }) => {
    await loginAs(page, ADMIN);

    await page.goto('/core/students');
    await expect(page.getByRole('heading', { name: 'Siswa' })).toBeVisible();
    await page.getByLabel('Cari siswa').fill('ZZZZZ-TIDAK-ADA-99999');
    await expect(page.getByText(/Tidak ada|tidak ditemukan|Belum ada/i).first()).toBeVisible();

    await page.goto('/finance/invoices');
    await expect(page.getByRole('heading', { name: 'Tagihan' })).toBeVisible();
    await expect(page.getByText(/Belum ada|Tidak ada/i).first()).toBeVisible();
  });

  test('batal konfirmasi hapus hari libur mempertahankan data', async ({ page }) => {
    await loginAs(page, 'absensi@e2e.test');
    await page.goto('/attendance/settings');

    await page.getByLabel('Tanggal mulai').fill('2027-08-17');
    await page.getByLabel('Keterangan').fill('Hari Kemerdekaan Uji');
    await page.getByRole('button', { name: 'Tambah' }).click();
    await expect(page.getByTestId('att-holidays').getByText('Hari Kemerdekaan Uji')).toBeVisible();

    // Klik hapus lalu Batal -> data harus tetap ada
    await page.getByRole('button', { name: 'Hapus Hari Kemerdekaan Uji' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Batal' }).click();
    await expect(page.getByTestId('att-holidays').getByText('Hari Kemerdekaan Uji')).toBeVisible();

    // Bersihkan kembali
    await page.getByRole('button', { name: 'Hapus Hari Kemerdekaan Uji' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Hapus' }).click();
    await expect(page.getByText('Hari Kemerdekaan Uji')).toHaveCount(0);
  });

  test('halaman publik & login bebas error runtime dan bebas overflow mobile', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(err.message));

    const publicRoutes = ['/', '/tema', '/panduan', '/login', '/portal/login'];
    await page.setViewportSize({ width: 390, height: 844 });

    for (const route of publicRoutes) {
      await page.goto(route);
      await page.waitForLoadState('networkidle');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(overflow, `Horizontal overflow di ${route}`).toBe(false);
    }

    expect(errors, errors.join('\n')).toEqual([]);
  });
});
