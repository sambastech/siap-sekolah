import { expect, test } from '@playwright/test';

import { loginAs } from './helpers.ts';

test('mobile: isi absensi memakai tombol status ≥44px dan menyimpan', async ({ page }) => {
  await loginAs(page, 'absensi@e2e.test');
  await page.goto('/attendance/fill');
  await page.getByRole('combobox', { name: 'Kelas' }).click();
  await page.getByRole('option', { name: 'VII A' }).click();

  const citra = page.getByTestId('att-row-9003');
  const alpa = citra.getByRole('button', { name: 'Alpa' });
  await expect(alpa).toBeVisible();
  const box = await alpa.boundingBox();
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);

  await alpa.click();
  await expect(page.getByTestId('att-count-ABSENT')).toHaveText('1');

  const save = page.getByRole('button', { name: /Simpan (absensi|perubahan)/ });
  await expect(save).toBeVisible();
  await save.click();
  await expect(page.getByText('Absensi disimpan').first()).toBeVisible();

  const viewport = page.viewportSize();
  const last = await citra.getByRole('button', { name: 'Terlambat' }).boundingBox();
  expect((last?.x ?? 0) + (last?.width ?? 0)).toBeLessThanOrEqual(viewport?.width ?? 0);
});
