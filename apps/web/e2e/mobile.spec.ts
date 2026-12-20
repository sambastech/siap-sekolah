import { expect, test } from '@playwright/test';

import { loginAs } from './helpers.ts';

test('mobile: tombol menu membuka sidebar dan tautan berpindah halaman', async ({ page }) => {
  await loginAs(page, 'admin@e2e.test');
  await expect(page).toHaveURL(/\/modules$/);

  await page.goto('/core/students');
  await expect(page).toHaveURL(/\/core\/students$/);

  await page.getByRole('button', { name: 'Buka menu' }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet).toBeVisible();
  await sheet.getByRole('link', { name: 'Kelas dan rombel' }).click();
  await expect(page).toHaveURL(/\/core\/classrooms$/);
  await expect(sheet).toBeHidden();
});
