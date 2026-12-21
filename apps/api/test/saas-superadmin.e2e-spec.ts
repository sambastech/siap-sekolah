import { afterAll, beforeAll, beforeEach, describe, expect, it } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';
import argon2 from 'argon2';
import request from 'supertest';
import { env } from '../src/config/env.js';
import { signZenyWebhookPayload } from '../src/modules/superadmin/billing/payment-gateway.port.js';
import {
  encryptSecret,
  generateTotp,
  generateTotpSecret,
} from '../src/modules/superadmin/shared/sa-totp.js';
import { ensureSaasDefaults } from '../src/modules/superadmin/shared/saas-defaults.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { syncRegistry } from './factories.js';

const SA = env.SUPERADMIN_PATH;
const httpOf = (app: INestApplication): Server => app.getHttpServer() as Server;

function extractCookies(res: request.Response): string {
  const raw: unknown = res.headers['set-cookie'];
  const arr: string[] = Array.isArray(raw)
    ? raw.filter((v): v is string => typeof v === 'string')
    : typeof raw === 'string'
      ? [raw]
      : [];
  return arr.map((c) => c.split(';')[0] ?? '').join('; ');
}

describe('SIAP Sekolah SaaS & Super Admin Control Plane (e2e)', () => {
  let app: INestApplication;
  let totpSecret: string;
  let saCookie: string;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await closeTestApp(app);
    await disconnectTestPrisma();
  });

  beforeEach(async () => {
    await resetDatabase();
    const db = getTestPrisma();
    await syncRegistry();
    await ensureSaasDefaults(db);

    totpSecret = generateTotpSecret();
    await db.superAdmin.create({
      data: {
        email: 'owner@sambastech.web.id',
        name: 'Fai Owner',
        passwordHash: await argon2.hash('SuperSecret123!', { type: argon2.argon2id }),
        totpSecretEnc: encryptSecret(totpSecret),
        totpEnabled: true,
        status: 'ACTIVE',
      },
    });

    const loginRes = await request(httpOf(app))
      .post(`/api/${SA}/sa/auth/login`)
      .send({
        email: 'owner@sambastech.web.id',
        password: 'SuperSecret123!',
        totpCode: generateTotp(totpSecret),
      });
    expect(loginRes.status).toBe(200);
    saCookie = extractCookies(loginRes);
  });

  it('enforces SuperAdminGate (404 on wrong path or school subdomain + noindex header)', async () => {
    const wrongPath = await request(httpOf(app)).get('/api/wrong-path/sa/auth/probe');
    expect(wrongPath.status).toBe(404);
    expect(wrongPath.headers['x-robots-tag']).toBe('noindex, nofollow');

    const onSubdomain = await request(httpOf(app))
      .get(`/api/${SA}/sa/auth/probe`)
      .set('Host', 'pusaka.siapsekolah.sambastech.web.id');
    expect(onSubdomain.status).toBe(404);

    const validProbe = await request(httpOf(app)).get(`/api/${SA}/sa/auth/probe`);
    expect(validProbe.status).toBe(200);
    expect((validProbe.body as { ok: boolean }).ok).toBe(true);
    expect(validProbe.headers['x-robots-tag']).toBe('noindex, nofollow');

    const badTotp = await request(httpOf(app))
      .post(`/api/${SA}/sa/auth/login`)
      .send({
        email: 'owner@sambastech.web.id',
        password: 'SuperSecret123!',
        totpCode: '000000',
      });
    expect(badTotp.status).toBe(401);
  });

  it('executes full SaaS lifecycle: signup -> approve provision -> quota -> billing -> impersonate -> analytics -> WA -> audit CSV', async () => {
    const plansRes = await request(httpOf(app)).get('/api/public/saas/plans');
    expect(plansRes.status).toBe(200);
    const plans = plansRes.body as { id: string; code: string }[];
    expect(plans.length).toBeGreaterThanOrEqual(3);
    const proPlan = plans.find((p) => p.code === 'pro');
    expect(proPlan).toBeDefined();

    const botRes = await request(httpOf(app))
      .post('/api/public/saas/signups')
      .send({
        schoolName: 'Bot School',
        desiredSlug: 'bot-school',
        institutionType: 'sma',
        picName: 'Bot',
        picEmail: 'bot@example.com',
        picPhone: '08123456789',
        website: 'http://spam.example',
      });
    expect(botRes.status).toBe(201);

    const signupRes = await request(httpOf(app))
      .post('/api/public/saas/signups')
      .send({
        schoolName: 'SMA Pusaka Nusantara',
        npsn: '20218365',
        institutionType: 'sma',
        desiredSlug: 'pusaka-nusantara',
        desiredCustomDomain: 'pusakanusantara.sch.id',
        needDomainAssistance: true,
        city: 'Bekasi',
        picName: 'Kepala Sekolah',
        picEmail: 'admin@pusakanusantara.sch.id',
        picPhone: '081299887766',
        planId: proPlan!.id,
        billingCycle: 'MONTHLY',
      });
    expect(signupRes.status).toBe(201);
    const signupId = (signupRes.body as { id: string }).id;

    const approveRes = await request(httpOf(app))
      .post(`/api/${SA}/sa/signups/${signupId}/approve`)
      .set('Cookie', saCookie)
      .send({ trialDays: 14 });
    expect(approveRes.status).toBe(201);
    const approved = approveRes.body as {
      schoolId: string;
      slug: string;
      temporaryPassword: string;
    };
    const schoolId = approved.schoolId;
    expect(approved.slug).toBe('pusaka-nusantara');
    expect(approved.temporaryPassword).toBeTruthy();

    const dupApprove = await request(httpOf(app))
      .post(`/api/${SA}/sa/signups/${signupId}/approve`)
      .set('Cookie', saCookie)
      .send({});
    expect(dupApprove.status).toBe(409);

    const subUpd = await request(httpOf(app))
      .put(`/api/${SA}/sa/schools/${schoolId}/subscription`)
      .set('Cookie', saCookie)
      .send({ maxStudentsOverride: 1 });
    expect(subUpd.status).toBe(200);

    const impStart = await request(httpOf(app))
      .post(`/api/${SA}/sa/impersonate/${schoolId}`)
      .set('Cookie', saCookie);
    expect(impStart.status).toBe(200);
    const impToken = (impStart.body as { token: string }).token;

    const impAccept = await request(httpOf(app))
      .post('/api/auth/impersonate/accept')
      .set('Host', 'pusaka-nusantara.siapsekolah.sambastech.web.id')
      .send({ token: impToken });
    expect(impAccept.status).toBe(200);
    const schoolCookie = extractCookies(impAccept);

    const meRes = await request(httpOf(app))
      .get('/api/me')
      .set('Host', 'pusaka-nusantara.siapsekolah.sambastech.web.id')
      .set('Cookie', schoolCookie);
    expect(meRes.status).toBe(200);
    expect((meRes.body as { impersonation?: { active: boolean } }).impersonation?.active).toBe(true);

    const st1 = await request(httpOf(app))
      .post('/api/core/students')
      .set('Host', 'pusaka-nusantara.siapsekolah.sambastech.web.id')
      .set('Cookie', schoolCookie)
      .send({ nis: '2026001', name: 'Siswa Satu', gender: 'MALE' });
    expect(st1.status).toBe(201);

    const st2 = await request(httpOf(app))
      .post('/api/core/students')
      .set('Host', 'pusaka-nusantara.siapsekolah.sambastech.web.id')
      .set('Cookie', schoolCookie)
      .send({ nis: '2026002', name: 'Siswa Dua', gender: 'FEMALE' });
    expect(st2.status).toBe(403);
    expect((st2.body as { error: { code: string } }).error.code).toBe('STUDENT_QUOTA_EXCEEDED');

    const impStop = await request(httpOf(app))
      .post('/api/auth/impersonate/stop')
      .set('Host', 'pusaka-nusantara.siapsekolah.sambastech.web.id')
      .set('Cookie', schoolCookie);
    expect(impStop.status).toBe(200);

    const invCreate = await request(httpOf(app))
      .post(`/api/${SA}/sa/invoices`)
      .set('Cookie', saCookie)
      .send({
        schoolId,
        subtotal: 550000,
        ppnRate: 11,
        dueDate: new Date(Date.now() + 7 * 86400_000).toISOString(),
        periodStart: new Date().toISOString(),
        periodEnd: new Date(Date.now() + 30 * 86400_000).toISOString(),
      });
    expect(invCreate.status).toBe(201);
    const inv = invCreate.body as { id: string; ppnAmount: string; totalAmount: string };
    expect(Number(inv.ppnAmount)).toBe(60500);
    expect(Number(inv.totalAmount)).toBe(610500);

    const markPaid = await request(httpOf(app))
      .post(`/api/${SA}/sa/invoices/${inv.id}/mark-paid`)
      .set('Cookie', saCookie)
      .send({ paymentMethod: 'MANUAL_TRANSFER', paymentNotes: 'Transfer BCA diverifikasi' });
    expect(markPaid.status).toBe(200);
    expect((markPaid.body as { invoice: { status: string } }).invoice.status).toBe('PAID');

    const analytics = await request(httpOf(app))
      .get(`/api/${SA}/sa/analytics/overview`)
      .set('Cookie', saCookie);
    expect(analytics.status).toBe(200);
    const ov = analytics.body as {
      mrr: number;
      arr: number;
      schools: { active: number };
      totalActiveStudents: number;
    };
    expect(ov.mrr).toBe(550000);
    expect(ov.arr).toBe(6600000);
    expect(ov.schools.active).toBe(1);
    expect(ov.totalActiveStudents).toBe(1);

    const flushRes = await request(httpOf(app))
      .post(`/api/${SA}/sa/whatsapp/flush`)
      .set('Cookie', saCookie);
    expect(flushRes.status).toBe(200);
    expect((flushRes.body as { sent: number }).sent).toBeGreaterThanOrEqual(1);

    const csvRes = await request(httpOf(app))
      .get(`/api/${SA}/sa/audit-logs/export`)
      .set('Cookie', saCookie);
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers['content-type']).toContain('text/csv');
    expect(csvRes.text).toContain('sa.signup.approve');
  });

  it('verifies Zeny webhook HMAC-SHA256, amount integrity, idempotency, and auto markPaid', async () => {
    const prevSecret = process.env.ZENY_WEBHOOK_SECRET;
    const webhookSecret = 'zeny-e2e-webhook-secret-998877';
    process.env.ZENY_WEBHOOK_SECRET = webhookSecret;

    try {
      const plansRes = await request(httpOf(app)).get('/api/public/saas/plans').expect(200);
      const starter = (plansRes.body as { id: string; code: string }[]).find(
        (p) => p.code === 'starter',
      );
      expect(starter).toBeDefined();

      const createSchool = await request(httpOf(app))
        .post(`/api/${SA}/sa/schools`)
        .set('Cookie', saCookie)
        .send({
          name: 'SMK Zeny Uji',
          slug: 'smk-zeny-uji',
          institutionType: 'smk',
          adminEmail: 'admin@smkzeny.sch.id',
          adminName: 'Admin Zeny',
          planId: starter!.id,
          billingCycle: 'MONTHLY',
          trialDays: 14,
        })
        .expect(201);
      const schoolId = (createSchool.body as { schoolId: string }).schoolId;

      const invRes = await request(httpOf(app))
        .post(`/api/${SA}/sa/invoices`)
        .set('Cookie', saCookie)
        .send({
          schoolId,
          subtotal: 250000,
          ppnRate: 0,
          dueDate: new Date(Date.now() + 7 * 86400_000).toISOString(),
          periodStart: new Date().toISOString(),
          periodEnd: new Date(Date.now() + 30 * 86400_000).toISOString(),
          sendWa: false,
        })
        .expect(201);
      const invId = (invRes.body as { id: string }).id;

      // 1. Invalid HMAC signature -> 401
      const badPayload = JSON.stringify({
        id: 'evt_zeny_bad',
        event: 'payment.paid',
        data: { invoiceId: invId, amount: 250000 },
      });
      await request(httpOf(app))
        .post('/api/webhooks/zeny')
        .set('Content-Type', 'application/json')
        .set('x-zeny-signature', '0'.repeat(64))
        .send(badPayload)
        .expect(401);

      // 2. Valid signature but amount mismatch -> 400
      const wrongAmtPayload = JSON.stringify({
        id: 'evt_zeny_wrong_amt',
        event: 'payment.paid',
        data: { invoiceId: invId, amount: 100000, paymentMethod: 'QRIS' },
      });
      await request(httpOf(app))
        .post('/api/webhooks/zeny')
        .set('Content-Type', 'application/json')
        .set('x-zeny-signature', signZenyWebhookPayload(wrongAmtPayload, webhookSecret))
        .send(wrongAmtPayload)
        .expect(400);

      // 3. Official Zeny format: Webhook-Signature + Webhook-Timestamp + data.object.amount.value -> 200 PAID
      const goodPayload = JSON.stringify({
        id: 'evt_zeny_ok_001',
        object: 'event',
        type: 'payment.paid',
        apiVersion: 'v1',
        mode: 'test',
        data: {
          object: {
            id: 'pay_zeny_001',
            object: 'payment',
            reference: invId,
            amount: { value: '250000.00', currency: 'IDR' },
            amountReceived: { value: '250000.00', currency: 'IDR' },
            status: 'paid',
            instrument: 'QRIS',
            paidAt: new Date().toISOString(),
          },
        },
      });
      const ts = String(Math.floor(Date.now() / 1000));
      const goodSig = `sha256=${signZenyWebhookPayload(goodPayload, webhookSecret, ts)}`;
      const okRes = await request(httpOf(app))
        .post('/api/webhooks/zeny')
        .set('Content-Type', 'application/json')
        .set('Webhook-Timestamp', ts)
        .set('Webhook-Signature', goodSig)
        .set('Webhook-Id', 'evt_zeny_ok_001')
        .set('Webhook-Event', 'payment.paid')
        .send(goodPayload)
        .expect(200);
      expect(okRes.body).toMatchObject({ ok: true, invoiceId: invId, status: 'PAID' });

      // 4. Duplicate replay with same event ID -> 200 idempotent
      const dupRes = await request(httpOf(app))
        .post('/api/webhooks/zeny')
        .set('Content-Type', 'application/json')
        .set('Webhook-Timestamp', ts)
        .set('Webhook-Signature', goodSig)
        .send(goodPayload)
        .expect(200);
      expect(dupRes.body).toMatchObject({ ok: true, duplicate: true });

      const invAfter = await request(httpOf(app))
        .get(`/api/${SA}/sa/invoices/${invId}`)
        .set('Cookie', saCookie)
        .expect(200);
      expect((invAfter.body as { status: string }).status).toBe('PAID');
    } finally {
      if (prevSecret === undefined) delete process.env.ZENY_WEBHOOK_SECRET;
      else process.env.ZENY_WEBHOOK_SECRET = prevSecret;
    }
  });
});
