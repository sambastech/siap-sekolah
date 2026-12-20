import { expect, type Page } from '@playwright/test';

export const PASSWORD = 'password-123';

export async function login(page: Page, email: string, password = PASSWORD): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Kata sandi', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Masuk' }).click();
}

export async function loginAs(page: Page, email: string): Promise<void> {
  await login(page, email);
  await expect(page).not.toHaveURL(/\/login/);
}

export const FORBIDDEN_TEXT = 'Anda tidak memiliki izin untuk membuka halaman ini.';
export const MODULE_INACTIVE_TEXT = 'Modul ini belum aktif untuk sekolah Anda.';
