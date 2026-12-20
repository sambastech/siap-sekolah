import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { EXCEL_MIME } from '../src/common/excel/excel.util.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, resetDatabase } from './db.js';
import { httpOf, signedIn } from './helpers.js';

describe('finance excel export', () => {
  let app: INestApplication;
  const api = () => request(httpOf(app));

  beforeAll(async () => {
    app = await createTestApp();
  });
  afterAll(async () => {
    await closeTestApp(app);
    await disconnectTestPrisma();
  });
  beforeEach(async () => {
    await resetDatabase();
  });

  it('exports invoices, payments, arrears, and income as xlsx', async () => {
    const { cookie } = await signedIn([
      'finance.invoice.read',
      'finance.payment.read',
      'finance.report.export',
    ]);

    const invRes = await api()
      .get('/api/finance/invoices/export')
      .set('Cookie', cookie)
      .expect(200);
    expect(invRes.headers['content-type']).toContain(EXCEL_MIME);

    const payRes = await api()
      .get('/api/finance/payments/export')
      .set('Cookie', cookie)
      .expect(200);
    expect(payRes.headers['content-type']).toContain(EXCEL_MIME);

    const arrRes = await api()
      .get('/api/finance/reports/arrears/export-excel')
      .set('Cookie', cookie)
      .expect(200);
    expect(arrRes.headers['content-type']).toContain(EXCEL_MIME);

    const incRes = await api()
      .get('/api/finance/reports/income/export-excel?from=2026-01-01&to=2026-12-31')
      .set('Cookie', cookie)
      .expect(200);
    expect(incRes.headers['content-type']).toContain(EXCEL_MIME);
  });

  it('enforces finance.report.export on excel report endpoints', async () => {
    const { cookie } = await signedIn(['finance.report.read']);

    await api().get('/api/finance/reports/arrears/export-excel').set('Cookie', cookie).expect(403);
    await api()
      .get('/api/finance/reports/income/export-excel?from=2026-01-01&to=2026-12-31')
      .set('Cookie', cookie)
      .expect(403);
  });
});
