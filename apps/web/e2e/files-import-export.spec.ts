import { expect, test } from '@playwright/test';

import { loginAs } from './helpers.ts';

const ADMIN = 'admin@e2e.test';

test.describe('File Import & Export (Excel)', () => {
  test('siswa: download template, tolak file korup, dan export Excel', async ({ page }) => {
    await loginAs(page, ADMIN);
    await page.goto('/core/students');
    await expect(page.getByRole('heading', { name: 'Siswa' })).toBeVisible();

    // 1. Export Excel memicu event download .xlsx
    const exportPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export Excel' }).click();
    const exportDl = await exportPromise;
    expect(exportDl.suggestedFilename()).toMatch(/\.xlsx$/i);

    // 2. Buka dialog Import Excel
    await page.getByRole('button', { name: 'Import Excel' }).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    // 3. Unduh template Excel resmi
    const tplPromise = page.waitForEvent('download');
    await dialog.getByRole('button', { name: 'Unduh template' }).click();
    const tplDl = await tplPromise;
    expect(tplDl.suggestedFilename()).toMatch(/\.xlsx$/i);

    // 4. Upload file .xlsx korup → tampilkan pesan error di Alert
    const fileInput = dialog.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: 'corrupt.xlsx',
      mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      buffer: Buffer.from('bukan-file-excel-valid'),
    });
    await dialog.getByRole('button', { name: /Cek|Validasi|Periksa/i }).click();
    await expect(dialog.getByRole('alert')).toBeVisible();
  });

  test('pengguna (settings): download template & export Excel', async ({ page }) => {
    await loginAs(page, ADMIN);
    await page.goto('/settings');
    await expect(page.getByRole('heading', { name: 'Pengaturan sistem' })).toBeVisible();

    const exportPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export Excel' }).click();
    const exportDl = await exportPromise;
    expect(exportDl.suggestedFilename()).toMatch(/\.xlsx$/i);

    await page.getByRole('button', { name: 'Import Excel' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    const tplPromise = page.waitForEvent('download');
    await dialog.getByRole('button', { name: 'Unduh template' }).click();
    const tplDl = await tplPromise;
    expect(tplDl.suggestedFilename()).toMatch(/\.xlsx$/i);
  });
});

