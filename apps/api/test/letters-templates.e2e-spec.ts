import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createClassroom, createSchool, createStudent } from './factories.js';
import { httpOf, signedIn } from './helpers.js';

type Tpl = { id: string; name: string; audience: string };

describe('template surat (T27.3)', () => {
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

  it('preset, isian data siswa/pegawai, lalu terbit sebagai surat keluar', async () => {
    const school = await createSchool({ modules: ['core', 'letters'] });
    const { cookie } = await signedIn(
      ['letters.outgoing.read', 'letters.outgoing.manage', 'letters.settings.manage'],
      school,
    );
    await getTestPrisma().schoolLetterhead.create({
      data: { schoolId: school.id, principalName: 'Drs. Budi', principalNip: '1970' },
    });
    const preset = await api()
      .post('/api/letters/settings/templates/presets')
      .set('Cookie', cookie)
      .expect(201);
    expect((preset.body as { created: number }).created).toBe(4);
    await api()
      .post('/api/letters/settings/templates/presets')
      .set('Cookie', cookie)
      .expect(201)
      .expect((r) => expect((r.body as { created: number }).created).toBe(0));
    const list = (
      await api().get('/api/letters/settings/templates').set('Cookie', cookie).expect(200)
    ).body as { data: Tpl[]; placeholders: string[] };
    expect(list.placeholders).toContain('siswa.kelas');
    const active = list.data.find((t) => t.name === 'Surat keterangan aktif')!;
    const task = list.data.find((t) => t.name === 'Surat tugas')!;
    await api()
      .post('/api/letters/settings/templates')
      .set('Cookie', cookie)
      .send({ name: 'Surat tugas', subject: 'x', body: 'y', audience: 'NONE' })
      .expect(409);

    const classroom = await createClassroom(school, { name: 'VIII-A' });
    const student = await createStudent(school, {
      name: 'Ani Lestari',
      nis: '2401',
      nisn: '0099',
      classroomId: classroom.id,
    });
    const people = await api()
      .get('/api/letters/compose/people?audience=STUDENT&search=ani')
      .set('Cookie', cookie)
      .expect(200);
    expect(people.body).toEqual([{ id: student.id, name: 'Ani Lestari', code: '2401' }]);
    await api()
      .post('/api/letters/compose/render')
      .set('Cookie', cookie)
      .send({ templateId: active.id })
      .expect(400);
    const rendered = (
      await api()
        .post('/api/letters/compose/render')
        .set('Cookie', cookie)
        .send({ templateId: active.id, studentId: student.id, letterDate: '2026-12-06' })
        .expect(201)
    ).body as { subject: string; body: string; templateId: string };
    expect(rendered.body).toContain('Nama: Ani Lestari');
    expect(rendered.body).toContain('NIS / NISN: 2401 / 0099');
    expect(rendered.body).toContain('Kelas: VIII-A');
    expect(rendered.body).not.toContain('{{');

    const teacher = await getTestPrisma().teacher.create({
      data: { schoolId: school.id, name: 'Pak Joko', nip: '1985', gender: 'MALE' },
    });
    const tugas = (
      await api()
        .post('/api/letters/compose/render')
        .set('Cookie', cookie)
        .send({ templateId: task.id, teacherId: teacher.id })
        .expect(201)
    ).body as { body: string };
    expect(tugas.body).toContain('Nama: Pak Joko');
    expect(tugas.body).toContain('NIP: 1985');

    const out = await api()
      .post('/api/letters/outgoing')
      .set('Cookie', cookie)
      .send({
        letterDate: '2026-12-06',
        recipient: 'Orang tua Ani Lestari',
        subject: rendered.subject,
        body: rendered.body,
        templateId: rendered.templateId,
      })
      .expect(201);
    expect((out.body as { template: { name: string } }).template.name).toBe(
      'Surat keterangan aktif',
    );

    const other = await signedIn(
      ['letters.outgoing.manage'],
      await createSchool({ modules: ['core', 'letters'] }),
    );
    await api()
      .post('/api/letters/compose/render')
      .set('Cookie', other.cookie)
      .send({ templateId: active.id, studentId: student.id })
      .expect(404);
    const reader = await signedIn(['letters.outgoing.read'], school);
    await api()
      .post('/api/letters/compose/render')
      .set('Cookie', reader.cookie)
      .send({ templateId: active.id, studentId: student.id })
      .expect(403);
  });
});
