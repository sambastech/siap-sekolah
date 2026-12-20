import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, resetDatabase } from './db.js';
import { createSchool } from './factories.js';
import { httpOf, signedIn } from './helpers.js';
import type { ModuleKey, PermissionCode } from '../src/modules/access/permissions/permissions.js';
import { EXCEL_MIME, MAX_EXCEL_BYTES } from '../src/common/excel/excel.util.js';
import { MAX_LOGO_BYTES } from '../src/modules/system/branding/school-branding.service.js';

const XHR = { 'X-Requested-With': 'XMLHttpRequest' };
const FAKE_XLSX = Buffer.from('not-a-real-zip-xlsx-content');
const OVERSIZED_XLSX = Buffer.alloc(MAX_EXCEL_BYTES + 1024, 0x41);
const OVERSIZED_PNG = Buffer.alloc(MAX_LOGO_BYTES + 1024, 0x41);
const FAKE_SVG = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
);

interface ExcelImportCase {
  name: string;
  moduleKey: ModuleKey;
  permission: PermissionCode;
  uploadUrl: string;
  templateUrl?: string;
}

const EXCEL_CASES: ExcelImportCase[] = [
  {
    name: 'core/students',
    moduleKey: 'core',
    permission: 'core.student.create',
    uploadUrl: '/api/core/students/import',
    templateUrl: '/api/core/students/import/template',
  },
  {
    name: 'core/teachers',
    moduleKey: 'core',
    permission: 'core.teacher.manage',
    uploadUrl: '/api/core/teachers/import',
    templateUrl: '/api/core/teachers/import/template',
  },
  {
    name: 'system/users',
    moduleKey: 'core',
    permission: 'system.user.manage',
    uploadUrl: '/api/system/users/import',
    templateUrl: '/api/system/users/import/template',
  },
  {
    name: 'academic/subjects',
    moduleKey: 'academic',
    permission: 'academic.subject.manage',
    uploadUrl: '/api/academic/subjects/import',
    templateUrl: '/api/academic/subjects/import/template',
  },
  {
    name: 'cbt/questions',
    moduleKey: 'cbt',
    permission: 'cbt.question.manage',
    uploadUrl: '/api/cbt/questions/import',
    templateUrl: '/api/cbt/questions/import/template',
  },
  {
    name: 'library/books',
    moduleKey: 'library',
    permission: 'library.book.manage',
    uploadUrl: '/api/library/books/import',
    templateUrl: '/api/library/books/import/template',
  },
  {
    name: 'inventory/items',
    moduleKey: 'inventory',
    permission: 'inventory.item.manage',
    uploadUrl: '/api/inventory/items/import',
    templateUrl: '/api/inventory/items/import/template',
  },
  {
    name: 'discipline/rules',
    moduleKey: 'discipline',
    permission: 'discipline.rule.manage',
    uploadUrl: '/api/discipline/rules/import',
    templateUrl: '/api/discipline/rules/import/template',
  },
  {
    name: 'savings/opening-balances',
    moduleKey: 'savings',
    permission: 'savings.settings.manage',
    uploadUrl: '/api/savings/opening-balances/import',
    templateUrl: '/api/savings/opening-balances/import/template',
  },
  {
    name: 'finance/invoices/opening',
    moduleKey: 'finance',
    permission: 'finance.settings.manage',
    uploadUrl: '/api/finance/invoices/opening/import',
    templateUrl: '/api/finance/invoices/opening/import/template',
  },
];

describe('Upload negative & security matrix (all import & logo endpoints)', () => {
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

  for (const c of EXCEL_CASES) {
    it(`${c.name}: CSRF/unauth/no-perm/tanpa file/ekstensi salah/korup/>5MB & template valid`, async () => {
      await api().post(c.uploadUrl).expect(401);

      const school = await createSchool({
        modules: c.moduleKey === 'core' ? ['core'] : ['core', c.moduleKey],
      });
      const admin = await signedIn([c.permission], school);
      const noPerm = await signedIn(['core.student.read'], school);

      // CSRF guard: multipart without X-Requested-With must be rejected with 415
      await api()
        .post(c.uploadUrl)
        .set('Cookie', admin.cookie)
        .attach('file', FAKE_XLSX, 'data.xlsx')
        .expect(415);

      // Missing permission
      await api()
        .post(c.uploadUrl)
        .set('Cookie', noPerm.cookie)
        .set(XHR)
        .attach('file', FAKE_XLSX, 'data.xlsx')
        .expect(403);

      // Module disabled (for non-core modules)
      if (c.moduleKey !== 'core') {
        const schoolNoMod = await createSchool({ modules: ['core'] });
        const userNoMod = await signedIn([c.permission], schoolNoMod);
        await api()
          .post(c.uploadUrl)
          .set('Cookie', userNoMod.cookie)
          .set(XHR)
          .attach('file', FAKE_XLSX, 'data.xlsx')
          .expect(403);
      }

      // Missing file
      await api().post(c.uploadUrl).set('Cookie', admin.cookie).set(XHR).expect(400);

      // Wrong extension (.txt)
      await api()
        .post(c.uploadUrl)
        .set('Cookie', admin.cookie)
        .set(XHR)
        .attach('file', Buffer.from('hello'), 'evil.txt')
        .expect(400);

      // Corrupt / fake xlsx bytes
      await api()
        .post(c.uploadUrl)
        .set('Cookie', admin.cookie)
        .set(XHR)
        .attach('file', FAKE_XLSX, 'corrupt.xlsx')
        .expect((res) => {
          expect([400, 422]).toContain(res.status);
        });

      // Oversized (> 5 MB)
      await api()
        .post(c.uploadUrl)
        .set('Cookie', admin.cookie)
        .set(XHR)
        .attach('file', OVERSIZED_XLSX, 'big.xlsx')
        .expect(413);

      // Template download valid
      if (c.templateUrl) {
        const tpl = await api()
          .get(c.templateUrl)
          .set('Cookie', admin.cookie)
          .buffer(true)
          .parse((res, cb) => {
            const chunks: Buffer[] = [];
            res.on('data', (chunk: Buffer) => chunks.push(chunk));
            res.on('end', () => cb(null, Buffer.concat(chunks)));
          })
          .expect(200);
        expect(tpl.headers['content-type']).toContain(EXCEL_MIME);
        expect(tpl.headers['content-disposition']).toMatch(/attachment; filename=".+\.xlsx"/);
        const buf = tpl.body as Buffer;
        expect(buf.length).toBeGreaterThan(100);
        // XLSX is a ZIP archive starting with PK\x03\x04
        expect(buf[0]).toBe(0x50);
        expect(buf[1]).toBe(0x4b);
      }
    });
  }

  it('logo branding & kop surat: CSRF, tanpa file, SVG palsu, >512KB, dan tanpa izin', async () => {
    const school = await createSchool({ modules: ['core'] });
    const admin = await signedIn(['system.module.manage', 'system.letterhead.manage'], school);
    const reader = await signedIn(['core.student.read'], school);

    const endpoints = [
      '/api/system/school/logo',
      '/api/system/letterhead/left/logo',
      '/api/system/letterhead/right/logo',
    ];

    for (const url of endpoints) {
      await api().post(url).expect(401);
      await api()
        .post(url)
        .set('Cookie', admin.cookie)
        .attach('file', FAKE_SVG, 'logo.png')
        .expect(415);
      await api()
        .post(url)
        .set('Cookie', reader.cookie)
        .set(XHR)
        .attach('file', FAKE_SVG, 'logo.png')
        .expect(403);
      await api().post(url).set('Cookie', admin.cookie).set(XHR).expect(400);
      await api()
        .post(url)
        .set('Cookie', admin.cookie)
        .set(XHR)
        .attach('file', FAKE_SVG, 'fake.png')
        .expect(400);
      await api()
        .post(url)
        .set('Cookie', admin.cookie)
        .set(XHR)
        .attach('file', OVERSIZED_PNG, 'huge.png')
        .expect(413);
    }
  });
});
