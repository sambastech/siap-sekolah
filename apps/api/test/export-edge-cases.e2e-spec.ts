import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, resetDatabase } from './db.js';
import { createSchool } from './factories.js';
import { httpOf, signedIn } from './helpers.js';
import type { ModuleKey, PermissionCode } from '../src/modules/access/permissions/permissions.js';
import { EXCEL_MIME } from '../src/common/excel/excel.util.js';

function binaryParse(res: request.Response, cb: (err: Error | null, data: Buffer) => void) {
  const chunks: Buffer[] = [];
  res.on('data', (chunk: Buffer) => chunks.push(chunk));
  res.on('end', () => cb(null, Buffer.concat(chunks)));
}

interface ExportCase {
  name: string;
  moduleKey: ModuleKey;
  permission: PermissionCode;
  url: string;
  format: 'xlsx' | 'csv';
}

const EXPORT_CASES: ExportCase[] = [
  {
    name: 'core/students',
    moduleKey: 'core',
    permission: 'core.student.read',
    url: '/api/core/students/export',
    format: 'xlsx',
  },
  {
    name: 'core/students-dapodik',
    moduleKey: 'core',
    permission: 'core.student.read',
    url: '/api/core/students/export-dapodik',
    format: 'xlsx',
  },
  {
    name: 'system/users',
    moduleKey: 'core',
    permission: 'system.user.manage',
    url: '/api/system/users/export',
    format: 'xlsx',
  },
  {
    name: 'alumni/graduates',
    moduleKey: 'alumni',
    permission: 'alumni.graduate.read',
    url: '/api/alumni/graduates/export',
    format: 'xlsx',
  },
  {
    name: 'discipline/points',
    moduleKey: 'discipline',
    permission: 'discipline.report.export',
    url: '/api/discipline/reports/points/export',
    format: 'xlsx',
  },
  {
    name: 'discipline/records',
    moduleKey: 'discipline',
    permission: 'discipline.report.export',
    url: '/api/discipline/records/export',
    format: 'xlsx',
  },
  {
    name: 'finance/invoices',
    moduleKey: 'finance',
    permission: 'finance.invoice.read',
    url: '/api/finance/invoices/export',
    format: 'xlsx',
  },
  {
    name: 'finance/payments',
    moduleKey: 'finance',
    permission: 'finance.payment.read',
    url: '/api/finance/payments/export',
    format: 'xlsx',
  },
  {
    name: 'finance/arrears-csv',
    moduleKey: 'finance',
    permission: 'finance.report.export',
    url: '/api/finance/reports/arrears/export',
    format: 'csv',
  },
  {
    name: 'finance/arrears-xlsx',
    moduleKey: 'finance',
    permission: 'finance.report.export',
    url: '/api/finance/reports/arrears/export-excel',
    format: 'xlsx',
  },
  {
    name: 'finance/income-csv',
    moduleKey: 'finance',
    permission: 'finance.report.export',
    url: '/api/finance/reports/income/export?from=2026-01-01&to=2026-12-31',
    format: 'csv',
  },
  {
    name: 'finance/income-xlsx',
    moduleKey: 'finance',
    permission: 'finance.report.export',
    url: '/api/finance/reports/income/export-excel?from=2026-01-01&to=2026-12-31',
    format: 'xlsx',
  },
  {
    name: 'finance/ledger',
    moduleKey: 'finance',
    permission: 'finance.report.export',
    url: '/api/finance/reports/ledger/export?from=2026-01-01&to=2026-12-31',
    format: 'xlsx',
  },
  {
    name: 'guestbook/visits',
    moduleKey: 'guestbook',
    permission: 'guestbook.report.export',
    url: '/api/guestbook/visits/export',
    format: 'xlsx',
  },
  {
    name: 'hris/employees',
    moduleKey: 'hris',
    permission: 'hris.report.export',
    url: '/api/hris/employees/export',
    format: 'xlsx',
  },
  {
    name: 'inventory/items',
    moduleKey: 'inventory',
    permission: 'inventory.report.export',
    url: '/api/inventory/items/export',
    format: 'xlsx',
  },
  {
    name: 'inventory/conditions',
    moduleKey: 'inventory',
    permission: 'inventory.report.export',
    url: '/api/inventory/reports/conditions/export',
    format: 'xlsx',
  },
  {
    name: 'library/books',
    moduleKey: 'library',
    permission: 'library.report.export',
    url: '/api/library/books/export',
    format: 'xlsx',
  },
  {
    name: 'library/summary',
    moduleKey: 'library',
    permission: 'library.report.export',
    url: '/api/library/reports/summary/export',
    format: 'xlsx',
  },
  {
    name: 'library/loans',
    moduleKey: 'library',
    permission: 'library.report.export',
    url: '/api/library/loans/export',
    format: 'xlsx',
  },
  {
    name: 'savings/transactions',
    moduleKey: 'savings',
    permission: 'savings.report.export',
    url: '/api/savings/reports/transactions/export',
    format: 'xlsx',
  },
  {
    name: 'savings/accounts',
    moduleKey: 'savings',
    permission: 'savings.report.export',
    url: '/api/savings/reports/accounts/export',
    format: 'xlsx',
  },
];

describe('Export edge cases (empty data, headers, auth, permission, module guard)', () => {
  let app: INestApplication;
  const api = () => request(httpOf(app));

  beforeAll(async () => {
    app = await createTestApp();
  });
  beforeEach(resetDatabase);
  afterAll(async () => {
    await closeTestApp(app);
    await disconnectTestPrisma();
  });

  for (const c of EXPORT_CASES) {
    it(`${c.name}: 401/403 guard & export kosong tetap 200 dengan header & isi valid`, async () => {
      await api().get(c.url).expect(401);

      const school = await createSchool({
        modules: c.moduleKey === 'core' ? ['core'] : ['core', c.moduleKey],
      });
      const admin = await signedIn([c.permission], school);
      const noPerm = await signedIn(['core.classroom.read'], school);

      // Missing permission
      await api().get(c.url).set('Cookie', noPerm.cookie).expect(403);

      // Module disabled (for non-core modules)
      if (c.moduleKey !== 'core') {
        const noModSchool = await createSchool({ modules: ['core'] });
        const noModUser = await signedIn([c.permission], noModSchool);
        await api().get(c.url).set('Cookie', noModUser.cookie).expect(403);
      }

      // Empty data export must still return 200 with valid headers and file payload
      const res = await api()
        .get(c.url)
        .set('Cookie', admin.cookie)
        .buffer(true)
        .parse(binaryParse)
        .expect(200);

      const buf = res.body as Buffer;
      expect(buf.length).toBeGreaterThan(0);
      expect(res.headers['content-disposition']).toMatch(/attachment;\s*filename=/i);

      if (c.format === 'xlsx') {
        expect(res.headers['content-type']).toContain(EXCEL_MIME);
        expect(buf[0]).toBe(0x50);
        expect(buf[1]).toBe(0x4b);
      } else {
        expect(res.headers['content-type']).toContain('text/csv');
      }
    });
  }
});
