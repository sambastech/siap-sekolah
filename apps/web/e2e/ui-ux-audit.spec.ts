/// <reference lib="dom" />
import { expect, test } from '@playwright/test';

import { loginAs } from './helpers.ts';

const ADMIN = 'admin@e2e.test';

const ROUTES = [
  '/modules',
  '/core',
  '/core/students',
  '/core/classrooms',
  '/core/academic-years',
  '/core/guardians',
  '/attendance',
  '/attendance/settings',
  '/finance',
  '/finance/invoices',
  '/finance/payments',
  '/settings',
  '/settings?tab=modules',
  '/settings?tab=branding',
];

test.describe('UI/UX & Accessibility Best-Practice Audit', () => {
  test('desktop: cek overflow horizontal, gambar rusak, tombol ikon tanpa label, & input tanpa label', async ({
    page,
  }) => {
    await loginAs(page, ADMIN);
    const findings: string[] = [];

    for (const route of ROUTES) {
      await page.goto(route);
      await page.waitForLoadState('networkidle');

      const audit = await page.evaluate(() => {
        const overflow = document.documentElement.scrollWidth > window.innerWidth + 1;
        const brokenImgs = Array.from(document.querySelectorAll('img'))
          .filter((img) => img.complete && img.naturalWidth === 0)
          .map((img) => img.getAttribute('src') || '(no src)');
        const unlabeledButtons = Array.from(document.querySelectorAll('button'))
          .filter((btn) => {
            const rect = btn.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) return false;
            const text = (btn.textContent || '').trim();
            const aria = (btn.getAttribute('aria-label') || '').trim();
            const title = (btn.getAttribute('title') || '').trim();
            return !text && !aria && !title;
          })
          .map((btn) => btn.outerHTML.slice(0, 80));
        const unlabeledInputs = Array.from(
          document.querySelectorAll('input:not([type="hidden"]):not([disabled])'),
        )
          .filter((inp) => {
            const rect = inp.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) return false;
            const el = inp as HTMLInputElement;
            if (el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`)) return false;
            if (el.closest('label')) return false;
            if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby')) return false;
            return true;
          })
          .map(
            (inp) =>
              `${inp.getAttribute('type') || 'text'}:${inp.getAttribute('placeholder') || ''}`,
          );
        return { overflow, brokenImgs, unlabeledButtons, unlabeledInputs };
      });

      if (audit.overflow) findings.push(`[${route}] Horizontal overflow on desktop`);
      if (audit.brokenImgs.length)
        findings.push(`[${route}] Broken images: ${audit.brokenImgs.join(', ')}`);
      if (audit.unlabeledButtons.length)
        findings.push(`[${route}] Unlabeled buttons (${audit.unlabeledButtons.length})`);
      if (audit.unlabeledInputs.length)
        findings.push(
          `[${route}] Unlabeled inputs: ${audit.unlabeledInputs.slice(0, 5).join(', ')}`,
        );
    }

    expect(findings, findings.join('\n')).toEqual([]);
  });

  test('mobile (390px): tidak ada horizontal overflow pada halaman inti', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await loginAs(page, ADMIN);
    const overflows: string[] = [];

    for (const route of ['/modules', '/core/students', '/finance/invoices', '/settings']) {
      await page.goto(route);
      await page.waitForLoadState('networkidle');
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      if (hasOverflow) overflows.push(route);
    }

    expect(overflows, `Overflow mobile di: ${overflows.join(', ')}`).toEqual([]);
  });
});
