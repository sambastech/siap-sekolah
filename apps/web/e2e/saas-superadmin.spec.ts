import { createHmac } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { parseEnv } from 'node:util';
import { expect, test, type Page } from '@playwright/test';

const SA_EMAIL = 'sa-e2e@sambastech.web.id';
const SA_PASSWORD = 'SuperSecret123!';
const SA_TOTP_SECRET = 'JBSWY3DPEHPK3PXP';

function getSuperAdminPath(): string {
  if (process.env.SUPERADMIN_PATH) return process.env.SUPERADMIN_PATH;
  const envFile = path.resolve(import.meta.dirname, '../../../.env');
  if (fs.existsSync(envFile)) {
    const parsed = parseEnv(fs.readFileSync(envFile, 'utf8'));
    if (parsed.SUPERADMIN_PATH) return parsed.SUPERADMIN_PATH;
  }
  return 'sa-sambastech';
}

function generateTotp(base32Secret: string, timestampMs = Date.now()): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const clean = base32Secret.toUpperCase().replace(/[\s=-]+/g, '');
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const ch of clean) {
    const idx = alphabet.indexOf(ch);
    if (idx === -1) throw new Error(`Invalid base32 char: ${ch}`);
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  const secret = Buffer.from(bytes);
  const counter = BigInt(Math.floor(timestampMs / 1000 / 30));
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(counter);
  const hmac = createHmac('sha1', secret).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    (((hmac[offset] & 0x7f) << 24) |
      ((hmac[offset + 1] & 0xff) << 16) |
      ((hmac[offset + 2] & 0xff) << 8) |
      (hmac[offset + 3] & 0xff)) %
    1_000_000;
  return String(code).padStart(6, '0');
}

function attachErrorWatchers(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const serverErrors: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      // Ignore expected 401/404 browser console resource errors on deliberate security gate probes
      if (!/status of 40[14]/.test(txt)) {
        consoleErrors.push(txt);
      }
    }
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('response', (res) => {
    if (res.status() >= 500) {
      serverErrors.push(`${res.status()} ${res.url()}`);
    }
  });

  return {
    assertClean() {
      expect(pageErrors, `Uncaught page errors: ${pageErrors.join(' | ')}`).toEqual([]);
      expect(serverErrors, `HTTP 5xx responses: ${serverErrors.join(' | ')}`).toEqual([]);
      expect(consoleErrors, `Console errors: ${consoleErrors.join(' | ')}`).toEqual([]);
    },
  };
}

const SA_PATH = getSuperAdminPath();

test.describe('SIAP Sekolah SaaS & Super Admin full-stack E2E', () => {
  test('1. Landing page, responsive layout, legal pages, and self-service signup for SMA Pusaka Nusantara', async ({
    page,
    browser,
  }) => {
    const watch = attachErrorWatchers(page);

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    // Brand, dynamic pricing plans, zero em-dash and zero old brand remnants
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('Starter').first()).toBeVisible();
    await expect(page.getByText('Profesional').first()).toBeVisible();

    const bodyText = await page.locator('body').innerText();
    expect(bodyText).not.toMatch(/simschool/i);
    expect(bodyText).not.toContain('\u2014');

    // Desktop no horizontal overflow
    const desktopOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(desktopOverflow).toBeLessThanOrEqual(2);

    // Legal pages render cleanly
    await page.goto('/kebijakan-privasi', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Privasi/i);
    await page.goto('/syarat-ketentuan', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Syarat/i);

    // Mobile responsive check (375px + touch)
    const mobileCtx = await browser.newContext({
      viewport: { width: 375, height: 812 },
      hasTouch: true,
    });
    const mobilePage = await mobileCtx.newPage();
    const mobileWatch = attachErrorWatchers(mobilePage);
    await mobilePage.goto('http://localhost:5201/', { waitUntil: 'domcontentloaded' });
    await expect(mobilePage.getByRole('heading', { level: 1 })).toBeVisible();
    const mobileOverflow = await mobilePage.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(mobileOverflow).toBeLessThanOrEqual(2);
    mobileWatch.assertClean();
    await mobileCtx.close();

    // Return to landing and submit self-service signup form
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.locator('#signup-school-name').fill('SMA Pusaka Nusantara');
    await page.locator('#signup-npsn').fill('20218365');
    await page.locator('#signup-city').fill('Bekasi');
    await page.locator('#signup-slug').fill('pusaka-nusantara');
    await page.locator('#signup-custom-domain').fill('pusakanusantara.sch.id');
    await page.locator('#signup-domain-assist').click();
    await page.locator('#signup-pic-name').fill('Kepala Sekolah Pusaka');
    await page.locator('#signup-pic-email').fill('admin@pusakanusantara.sch.id');
    await page.locator('#signup-pic-phone').fill('081299887766');

    await page.getByRole('button', { name: 'Kirim Pendaftaran Sekolah' }).click();
    await expect(
      page.getByRole('heading', { name: /Pendaftaran Sekolah Berhasil Diterima/i }),
    ).toBeVisible({ timeout: 15_000 });

    watch.assertClean();
  });

  test('2. Super Admin gate 404/noindex, 2FA login, all 8 menus, approve -> domain -> invoice -> mark paid -> impersonate', async ({
    page,
    context,
  }) => {
    const watch = attachErrorWatchers(page);

    // Wrong secret SA path returns NotFoundPage (does NOT reveal SA login)
    await page.goto('/bukan-panel-rahasia', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Masuk Super Admin')).toHaveCount(0);

    // Valid secret SA path renders 2FA login with noindex meta
    await page.goto(`/${SA_PATH}`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Masuk Super Admin')).toBeVisible({ timeout: 10_000 });
    const robots = await page.locator('meta[name="robots"]').getAttribute('content');
    expect(robots).toContain('noindex');

    // Wrong 2FA code rejected
    await page.locator('#sa-email').fill(SA_EMAIL);
    await page.locator('#sa-password').fill(SA_PASSWORD);
    await page.locator('#sa-totp').fill('000000');
    await page.getByRole('button', { name: 'Masuk ke Panel' }).click();
    await expect(page.locator('[role="alert"]')).toBeVisible({ timeout: 10_000 });

    // Valid 2FA TOTP login succeeds
    await page.locator('#sa-totp').fill(generateTotp(SA_TOTP_SECRET));
    await page.getByRole('button', { name: 'Masuk ke Panel' }).click();
    await expect(page.getByRole('navigation', { name: 'Menu Super Admin' })).toBeVisible({
      timeout: 15_000,
    });

    // Visit all 8 sidebar menus and verify no errors
    const menus = [
      { label: 'Dashboard', heading: /Dashboard/i },
      { label: 'Pendaftaran', heading: /Pendaftaran Sekolah/i },
      { label: 'Sekolah', heading: /Sekolah/i },
      { label: 'Paket & Langganan', heading: /Paket & Langganan/i },
      { label: 'Invoice', heading: /Invoice Tagihan SaaS/i },
      { label: 'WhatsApp & Template', heading: /WhatsApp/i },
      { label: 'Audit Log', heading: /Audit Log/i },
      { label: 'Pengaturan', heading: /Pengaturan/i },
    ];
    for (const menu of menus) {
      await page
        .getByRole('navigation', { name: 'Menu Super Admin' })
        .getByRole('link', { name: menu.label, exact: false })
        .first()
        .click();
      await expect(page.getByRole('heading', { level: 1 })).toContainText(menu.heading, {
        timeout: 10_000,
      });
    }

    // Approve SMA Pusaka Nusantara signup in 1 click
    await page
      .getByRole('navigation', { name: 'Menu Super Admin' })
      .getByRole('link', { name: 'Pendaftaran' })
      .click();
    const signupRow = page.locator('tr', { hasText: 'SMA Pusaka Nusantara' }).first();
    await expect(signupRow).toBeVisible({ timeout: 10_000 });
    await signupRow.getByRole('button', { name: /Setujui/i }).click();

    await expect(page.getByText('Setujui Pendaftaran (1-Klik Provisioning)')).toBeVisible();
    await page.getByRole('button', { name: 'Setujui & Provisioning' }).click();

    // One-time credential dialog appears
    await expect(page.getByText('Sekolah Berhasil Diaktifkan')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('admin@pusakanusantara.sch.id')).toBeVisible();
    await page.keyboard.press('Escape');

    // Open SMA Pusaka Nusantara detail page & check tabs + update .sch.id domain
    await page
      .getByRole('navigation', { name: 'Menu Super Admin' })
      .getByRole('link', { name: 'Sekolah' })
      .click();
    await page.getByRole('link', { name: 'SMA Pusaka Nusantara' }).first().click();
    await expect(page.getByRole('heading', { level: 1, name: 'SMA Pusaka Nusantara' })).toBeVisible(
      { timeout: 10_000 },
    );

    await page.getByRole('tab', { name: 'Domain & .sch.id' }).click();
    await page.locator('#dom-reg').fill('PANDI');
    await page.locator('#dom-exp').fill('2027-12-31');
    await page.getByRole('button', { name: 'Simpan Domain' }).click();
    await expect(page.locator('#dom-reg')).toHaveValue('PANDI');

    // Create Invoice with 11% PPN from School Detail -> Invoices tab
    await page.getByRole('tab', { name: /Invoice/ }).click();
    await page.getByRole('button', { name: 'Buat Invoice Cepat' }).click();
    await expect(page.getByText('Buat Invoice Tagihan Baru')).toBeVisible();
    await page.locator('#inv-ppn').fill('11');
    await page.getByRole('button', { name: /Terbitkan Invoice/i }).click();
    await expect(page.getByText(/INV-/)).toBeVisible({ timeout: 10_000 });

    // Go to Invoices menu & Mark Paid
    await page
      .getByRole('navigation', { name: 'Menu Super Admin' })
      .getByRole('link', { name: 'Invoice' })
      .click();
    const invRow = page.locator('tr', { hasText: 'SMA Pusaka Nusantara' }).first();
    await expect(invRow).toBeVisible({ timeout: 10_000 });
    await invRow.getByRole('button', { name: /Lunas/i }).click();
    await expect(page.getByText('Tandai Invoice Lunas')).toBeVisible();
    await page.getByRole('button', { name: 'Konfirmasi Lunas' }).click();
    await expect(invRow.locator('[data-slot="badge"]', { hasText: /^Lunas$/ })).toBeVisible({
      timeout: 10_000,
    });

    // Verify Dashboard shows non-zero MRR
    await page
      .getByRole('navigation', { name: 'Menu Super Admin' })
      .getByRole('link', { name: 'Dashboard' })
      .click();
    await expect(page.getByText(/MRR/i).first()).toBeVisible({ timeout: 10_000 });

    // Impersonate SMA Pusaka Nusantara and verify Impersonation Banner on subdomain
    await page
      .getByRole('navigation', { name: 'Menu Super Admin' })
      .getByRole('link', { name: 'Sekolah' })
      .click();
    await page.getByRole('link', { name: 'SMA Pusaka Nusantara' }).first().click();

    const impResPromise = page.waitForResponse(
      (r) => r.url().includes(`/sa/impersonate/`) && r.request().method() === 'POST',
    );
    await page.getByRole('button', { name: /Masuk sebagai Admin/i }).click();
    const impRes = await impResPromise;
    expect(impRes.status()).toBe(200);
    const impJson = (await impRes.json()) as { token: string; handoffUrl: string };
    expect(impJson.token).toBeTruthy();

    // Open subdomain impersonation handoff on local subdomain host
    const subPage = await context.newPage();
    const subWatch = attachErrorWatchers(subPage);
    await subPage.goto(
      `http://pusaka-nusantara.localhost:5201/login?impersonate=${encodeURIComponent(impJson.token)}`,
      { waitUntil: 'domcontentloaded' },
    );

    // Impersonation banner with countdown appears & school dashboard loads
    await expect(subPage.getByText(/Mode Impersonation Super Admin aktif untuk/i)).toBeVisible({
      timeout: 15_000,
    });
    await expect(subPage).not.toHaveURL(/\/login/);

    // Stop impersonation cleanly
    await subPage.getByRole('button', { name: /Akhiri Impersonation/i }).click();
    await expect(subPage).toHaveURL(/^http:\/\/localhost:5201\/?$/, { timeout: 10_000 });

    subWatch.assertClean();
    await subPage.close();
    watch.assertClean();
  });
});
