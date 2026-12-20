import { expect, test } from '@playwright/test';

import { loginAs } from './helpers.ts';

const ADMIN = 'admin@e2e.test';

// Minimal valid 1x1 PNG
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2ZkAAAAASUVORK5CYII=',
  'base64',
);

const FAKE_SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');

test.describe('Upload & Hapus Logo (Branding & Kop Surat)', () => {
  test('branding: tolak SVG palsu, unggah PNG valid, dan hapus logo', async ({ page }) => {
    await loginAs(page, ADMIN);
    await page.goto('/settings?tab=branding');
    await expect(page.getByRole('button', { name: 'Upload Logo' })).toBeVisible();

    const fileInput = page.locator('input[type="file"]').first();

    // Reject fake SVG disguised as PNG
    await fileInput.setInputFiles({
      name: 'evil.png',
      mimeType: 'image/png',
      buffer: FAKE_SVG,
    });
    await expect(page.getByText(/PNG|JPG|WEBP|format|tidak valid|gambar/i).first()).toBeVisible();

    // Upload valid 1x1 PNG
    await fileInput.setInputFiles({
      name: 'logo.png',
      mimeType: 'image/png',
      buffer: TINY_PNG,
    });
    await expect(page.getByRole('button', { name: 'Hapus' })).toBeVisible();

    // Delete logo via confirm dialog
    await page.getByRole('button', { name: 'Hapus' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Hapus logo' }).click();
    await expect(page.getByRole('button', { name: 'Hapus' })).toHaveCount(0);
  });
});

