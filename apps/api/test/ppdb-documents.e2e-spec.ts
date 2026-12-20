import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createAcademicYear, createSchool } from './factories.js';
import { httpOf, signedIn } from './helpers.js';
import {
  MAX_PPDB_DOC_BYTES,
  MAX_PPDB_DOCS_PER_APPLICANT,
} from '../src/modules/ppdb/shared/ppdb-documents.util.js';

const XHR = { 'X-Requested-With': 'XMLHttpRequest' };
const MIN_PDF = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n');
const MIN_PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
const FAKE_SVG = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
);
const OVERSIZED_PDF = Buffer.concat([MIN_PDF, Buffer.alloc(MAX_PPDB_DOC_BYTES, 0x20)]);

function binaryParse(res: request.Response, cb: (err: Error | null, data: Buffer) => void) {
  const chunks: Buffer[] = [];
  res.on('data', (chunk: Buffer) => chunks.push(chunk));
  res.on('end', () => cb(null, Buffer.concat(chunks)));
}

describe('PPDB/SPMB: upload & download dokumen (admin & publik)', () => {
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

  async function setupOpenPeriod() {
    const prisma = getTestPrisma();
    const rawSchool = await createSchool({ modules: ['core', 'ppdb'] });
    const slug = `smk-ppdb-${rawSchool.id.slice(0, 8)}`;
    const school = await prisma.school.update({
      where: { id: rawSchool.id },
      data: { slug },
    });
    const ay = await createAcademicYear(school, { isActive: true });
    const period = await prisma.ppdbPeriod.create({
      data: {
        schoolId: school.id,
        academicYearId: ay.id,
        name: 'Gelombang 1',
        registrationStart: new Date('2026-01-01T00:00:00.000Z'),
        registrationEnd: new Date('2099-12-31T00:00:00.000Z'),
        status: 'OPEN',
        isPublicOpen: true,
      },
    });
    const applied = await api()
      .post(`/api/public/ppdb/${slug}/apply`)
      .send({
        periodId: period.id,
        fullName: 'Budi Pendaftar',
        gender: 'MALE',
        guardianName: 'Orang Tua Budi',
      })
      .expect(201);
    const body = applied.body as {
      registrationNo: string;
      accessCode: string;
    };
    const record = await prisma.ppdbApplicant.findFirstOrThrow({
      where: { schoolId: school.id, registrationNo: body.registrationNo },
      select: { id: true },
    });
    return {
      school,
      slug,
      period,
      applicant: {
        id: record.id,
        registrationNo: body.registrationNo,
        accessCode: body.accessCode,
      },
    };
  }

  it('publik: unggah & unduh dokumen dengan accessCode valid, tolak CSRF / kode salah / slug salah', async () => {
    const { slug, applicant } = await setupOpenPeriod();

    // Missing X-Requested-With on multipart upload -> 415
    await api()
      .post(`/api/public/ppdb/${slug}/applicants/${applicant.registrationNo}/documents`)
      .field('accessCode', applicant.accessCode)
      .field('docType', 'AKTA')
      .attach('file', MIN_PDF, 'akta.pdf')
      .expect(415);

    // Wrong accessCode on upload
    await api()
      .post(`/api/public/ppdb/${slug}/applicants/${applicant.registrationNo}/documents`)
      .set(XHR)
      .field('accessCode', 'SALAH123')
      .field('docType', 'AKTA')
      .attach('file', MIN_PDF, 'akta.pdf')
      .expect(404);

    // Wrong schoolSlug
    await api()
      .post(`/api/public/ppdb/sekolah-tidak-ada/applicants/${applicant.registrationNo}/documents`)
      .set(XHR)
      .field('accessCode', applicant.accessCode)
      .field('docType', 'AKTA')
      .attach('file', MIN_PDF, 'akta.pdf')
      .expect(404);

    // Valid PDF upload
    const up = await api()
      .post(`/api/public/ppdb/${slug}/applicants/${applicant.registrationNo}/documents`)
      .set(XHR)
      .field('accessCode', applicant.accessCode)
      .field('docType', 'AKTA')
      .attach('file', MIN_PDF, 'akta.pdf')
      .expect(201);
    const doc = up.body as { id: string; docType: string; mimeType: string };
    expect(doc.docType).toBe('AKTA');
    expect(doc.mimeType).toBe('application/pdf');

    // Wrong accessCode on download
    await api()
      .get(
        `/api/public/ppdb/${slug}/applicants/${applicant.registrationNo}/documents/${doc.id}?accessCode=SALAH`,
      )
      .expect(404);

    // Valid download
    const dl = await api()
      .get(
        `/api/public/ppdb/${slug}/applicants/${applicant.registrationNo}/documents/${doc.id}?accessCode=${encodeURIComponent(applicant.accessCode)}`,
      )
      .buffer(true)
      .parse(binaryParse)
      .expect(200);
    expect(dl.headers['content-type']).toContain('application/pdf');
    expect(dl.headers['content-disposition']).toContain('inline;');
    expect((dl.body as Buffer).subarray(0, 5).toString()).toBe('%PDF-');
  });

  it('admin: validasi file, batas 8 berkas, izin, modul nonaktif, dan isolasi lintas sekolah', async () => {
    const { school, applicant } = await setupOpenPeriod();
    const admin = await signedIn(['ppdb.applicant.write', 'ppdb.applicant.read'], school);
    const reader = await signedIn(['ppdb.applicant.read'], school);
    const otherSchool = await createSchool({ modules: ['core', 'ppdb'] });
    const otherAdmin = await signedIn(['ppdb.applicant.write', 'ppdb.applicant.read'], otherSchool);
    const noModSchool = await createSchool({ modules: ['core'] });
    const noModAdmin = await signedIn(['ppdb.applicant.write', 'ppdb.applicant.read'], noModSchool);

    const adminUploadUrl = `/api/ppdb/applicants/${applicant.id}/documents`;

    await api().post(adminUploadUrl).expect(401);
    await api()
      .post(adminUploadUrl)
      .set('Cookie', reader.cookie)
      .set(XHR)
      .field('docType', 'KK')
      .attach('file', MIN_PNG, 'kk.png')
      .expect(403);
    await api()
      .post(adminUploadUrl)
      .set('Cookie', noModAdmin.cookie)
      .set(XHR)
      .field('docType', 'KK')
      .attach('file', MIN_PNG, 'kk.png')
      .expect(403);

    // Cross-school isolation
    await api()
      .post(adminUploadUrl)
      .set('Cookie', otherAdmin.cookie)
      .set(XHR)
      .field('docType', 'KK')
      .attach('file', MIN_PNG, 'kk.png')
      .expect(404);

    // Missing file
    await api()
      .post(adminUploadUrl)
      .set('Cookie', admin.cookie)
      .set(XHR)
      .field('docType', 'KK')
      .expect(400);

    // Invalid docType
    await api()
      .post(adminUploadUrl)
      .set('Cookie', admin.cookie)
      .set(XHR)
      .field('docType', 'INVALID_TYPE')
      .attach('file', MIN_PNG, 'kk.png')
      .expect(400);

    // SVG spoofed as PDF
    await api()
      .post(adminUploadUrl)
      .set('Cookie', admin.cookie)
      .set(XHR)
      .field('docType', 'KK')
      .attach('file', FAKE_SVG, 'fake.pdf')
      .expect(400);

    // Oversized (> 1 MB)
    await api()
      .post(adminUploadUrl)
      .set('Cookie', admin.cookie)
      .set(XHR)
      .field('docType', 'KK')
      .attach('file', OVERSIZED_PDF, 'huge.pdf')
      .expect(413);

    // Valid upload + download + non-UUID docId + cross-school download
    const up = await api()
      .post(adminUploadUrl)
      .set('Cookie', admin.cookie)
      .set(XHR)
      .field('docType', 'KK')
      .attach('file', MIN_PNG, 'kk.png')
      .expect(201);
    const docId = (up.body as { id: string }).id;

    await api()
      .get(`/api/ppdb/applicants/${applicant.id}/documents/bukan-uuid`)
      .set('Cookie', admin.cookie)
      .expect(400);

    await api()
      .get(`/api/ppdb/applicants/${applicant.id}/documents/${docId}`)
      .set('Cookie', otherAdmin.cookie)
      .expect(404);

    const dl = await api()
      .get(`/api/ppdb/applicants/${applicant.id}/documents/${docId}`)
      .set('Cookie', admin.cookie)
      .buffer(true)
      .parse(binaryParse)
      .expect(200);
    expect(dl.headers['content-type']).toContain('image/png');

    // Fill up to MAX_PPDB_DOCS_PER_APPLICANT (8), then verify 9th is rejected
    for (let i = 1; i < MAX_PPDB_DOCS_PER_APPLICANT; i++) {
      await api()
        .post(adminUploadUrl)
        .set('Cookie', admin.cookie)
        .set(XHR)
        .field('docType', 'LAINNYA')
        .attach('file', MIN_PDF, `doc-${i}.pdf`)
        .expect(201);
    }
    await api()
      .post(adminUploadUrl)
      .set('Cookie', admin.cookie)
      .set(XHR)
      .field('docType', 'LAINNYA')
      .attach('file', MIN_PDF, 'doc-overflow.pdf')
      .expect(400);
  });
});
