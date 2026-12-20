import { expect, test } from '@playwright/test';

import { login, loginAs } from './helpers.ts';

const ADMIN = 'admin@e2e.test';
const TARGET = 'reset@e2e.test';
const NEW_PASSWORD = 'Sandi-Baru-E2E-2026';

test('admin reset sandi → pengguna wajib ganti sandi sebelum bisa memakai aplikasi', async ({
  page,
  browser,
}) => {
  await loginAs(page, ADMIN);
  await page.goto('/settings');
  const row = page.getByRole('row').filter({ hasText: TARGET });
  await row.getByRole('button', { name: /^Aksi lain untuk / }).click();
  await page.getByRole('menuitem', { name: 'Reset sandi' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Reset kata sandi' }).click();
  const tempField = dialog.getByLabel('Kata sandi sementara');
  await expect(tempField).toHaveValue(/^[A-Za-z0-9]{16}$/);
  const temp = await tempField.inputValue();
  await expect(dialog.getByRole('button', { name: 'Salin' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Selesai' }).click();
  await expect(dialog).toHaveCount(0);

  const context = await browser.newContext();
  const user = await context.newPage();
  await login(user, TARGET, temp);
  await expect(user).toHaveURL(/\/change-password$/);
  await user.goto('/core/students');
  await expect(user).toHaveURL(/\/change-password$/);
  await expect(user.getByText('Akun Anda memakai kata sandi sementara')).toBeVisible();

  await user.getByLabel('Kata sandi saat ini').fill(temp);
  await user.getByLabel('Kata sandi baru', { exact: true }).fill(NEW_PASSWORD);
  await user.getByLabel('Ulangi kata sandi baru').fill('beda-sekali-123');
  await user.getByRole('button', { name: 'Simpan kata sandi baru' }).click();
  await expect(user.getByText('Konfirmasi kata sandi tidak sama')).toBeVisible();

  await user.getByLabel('Ulangi kata sandi baru').fill(NEW_PASSWORD);
  await user.getByRole('button', { name: 'Simpan kata sandi baru' }).click();
  await expect(user).toHaveURL(/\/modules$/);

  await context.clearCookies();
  await login(user, TARGET, temp);
  await expect(user.getByText('Email atau kata sandi salah')).toBeVisible();
  await login(user, TARGET, NEW_PASSWORD);
  await expect(user).toHaveURL(/\/modules$/);
  await context.close();
});
