import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { PermissionCode } from '../src/modules/access/permissions/permissions.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import {
  createAcademicYear,
  createClassroom,
  createGradeLevel,
  createSchool,
  createStudent,
} from './factories.js';
import { errOf, httpOf, signedIn } from './helpers.js';
import { portalLoginAs } from './portal-helpers.js';

const prisma = () => getTestPrisma();
const ALL: PermissionCode[] = [
  'evoting.election.read',
  'evoting.election.manage',
  'evoting.result.read',
];

interface ElectionBody {
  id: string;
  phase: string;
  candidateCount: number;
  ballotCount: number;
}
interface PortalElection {
  id: string;
  phase: string;
  votedAt: string | null;
  candidates: { id: string; number: number; votes: number | null }[];
}

describe('modul e-voting (Tahap 21)', () => {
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

  async function setup() {
    const school = await createSchool({ modules: ['core', 'evoting'] });
    const { cookie } = await signedIn(ALL, school);
    const year = await createAcademicYear(school, { isActive: true });
    const g7 = await createGradeLevel(school, { name: 'VII' });
    const g8 = await createGradeLevel(school, { name: 'VIII' });
    const c7 = await createClassroom(school, { academicYearId: year.id, gradeLevelId: g7.id });
    const c8 = await createClassroom(school, { academicYearId: year.id, gradeLevelId: g8.id });
    const voter = await createStudent(school, { name: 'Ani', classroomId: c7.id });
    const voter2 = await createStudent(school, { name: 'Budi', classroomId: c7.id });
    const outsider = await createStudent(school, { name: 'Caca', classroomId: c8.id });
    const election = (
      await api()
        .post('/api/evoting/elections')
        .set('Cookie', cookie)
        .send({
          title: 'Pemilihan Ketua OSIS',
          startsAt: new Date(Date.now() - 60_000).toISOString(),
          endsAt: new Date(Date.now() + 3_600_000).toISOString(),
          gradeLevelIds: [g7.id],
          showResultToVoters: true,
        })
        .expect(201)
    ).body as ElectionBody;
    return { school, cookie, voter, voter2, outsider, election };
  }

  const addCandidate = (cookie: string, electionId: string, number: number, name: string) =>
    api()
      .post(`/api/evoting/elections/${electionId}/candidates`)
      .set('Cookie', cookie)
      .send({ number, name });

  it('alur pemilihan: kandidat, terbit, suara rahasia satu kali, hasil', async () => {
    const s = await setup();
    expect(s.election.phase).toBe('DRAFT');
    const c1 = (await addCandidate(s.cookie, s.election.id, 1, 'Paslon A').expect(201)).body as {
      id: string;
    };
    await api()
      .post(`/api/evoting/elections/${s.election.id}/publish`)
      .set('Cookie', s.cookie)
      .expect(400);
    await addCandidate(s.cookie, s.election.id, 1, 'Duplikat').expect(409);
    await addCandidate(s.cookie, s.election.id, 2, 'Paslon B').expect(201);
    const pub = (
      await api()
        .post(`/api/evoting/elections/${s.election.id}/publish`)
        .set('Cookie', s.cookie)
        .expect(201)
    ).body as ElectionBody;
    expect(pub.phase).toBe('OPEN');
    await addCandidate(s.cookie, s.election.id, 3, 'Telat').expect(400);

    const portal = await portalLoginAs(app, s.school, s.voter);
    const list = (await api().get('/api/portal/voting').set('Cookie', portal.cookie).expect(200))
      .body as PortalElection[];
    expect(list).toHaveLength(1);
    expect(list[0].candidates.every((c) => c.votes === null)).toBe(true);

    const votes = await Promise.all(
      [0, 1, 2].map(() =>
        api()
          .post(`/api/portal/voting/${s.election.id}/vote`)
          .set('Cookie', portal.cookie)
          .send({ candidateId: c1.id }),
      ),
    );
    expect(votes.filter((r) => r.status === 201)).toHaveLength(1);
    expect(votes.filter((r) => r.status === 409)).toHaveLength(2);
    expect(await prisma().evotingVote.count()).toBe(1);
    const voteColumns = Object.keys((await prisma().evotingVote.findFirstOrThrow()));
    expect(voteColumns).not.toContain('studentId');

    const outsider = await portalLoginAs(app, s.school, s.outsider);
    const none = await api().get('/api/portal/voting').set('Cookie', outsider.cookie).expect(200);
    expect(none.body).toEqual([]);
    await api()
      .post(`/api/portal/voting/${s.election.id}/vote`)
      .set('Cookie', outsider.cookie)
      .send({ candidateId: c1.id })
      .expect(404);

    await api()
      .post(`/api/evoting/elections/${s.election.id}/unpublish`)
      .set('Cookie', s.cookie)
      .expect(400);
    const results = await api()
      .get(`/api/evoting/elections/${s.election.id}/results`)
      .set('Cookie', s.cookie)
      .expect(200);
    expect(results.body).toMatchObject({ eligible: 2, voted: 1 });

    await prisma().evotingElection.update({
      where: { id: s.election.id },
      data: { endsAt: new Date(Date.now() - 1000) },
    });
    const late = await portalLoginAs(app, s.school, s.voter2);
    const closed = await api()
      .post(`/api/portal/voting/${s.election.id}/vote`)
      .set('Cookie', late.cookie)
      .send({ candidateId: c1.id })
      .expect(400);
    expect(errOf(closed).message).toContain('tidak sedang dibuka');
    const after = (await api().get('/api/portal/voting').set('Cookie', late.cookie).expect(200))
      .body as PortalElection[];
    expect(after[0].phase).toBe('CLOSED');
    expect(after[0].candidates.find((c) => c.id === c1.id)?.votes).toBe(1);
  });

  it('akses ditolak: tanpa izin hasil, lintas sekolah, portal modul tidak aktif', async () => {
    const s = await setup();
    const other = await createSchool({ modules: ['core', 'evoting'] });
    const otherUser = await signedIn(ALL, other);
    const reader = await signedIn(['evoting.election.read'], s.school);
    await api()
      .get(`/api/evoting/elections/${s.election.id}/results`)
      .set('Cookie', reader.cookie)
      .expect(403);
    await api()
      .post('/api/evoting/elections')
      .set('Cookie', reader.cookie)
      .send({ title: 'x', startsAt: new Date().toISOString(), endsAt: new Date().toISOString() })
      .expect(403);
    await api()
      .get(`/api/evoting/elections/${s.election.id}`)
      .set('Cookie', otherUser.cookie)
      .expect(404);
    await addCandidate(otherUser.cookie, s.election.id, 5, 'Penyusup').expect(404);

    const noModule = await createSchool({ modules: ['core'] });
    const student = await createStudent(noModule);
    const portal = await portalLoginAs(app, noModule, student);
    await api().get('/api/portal/voting').set('Cookie', portal.cookie).expect(403);
  });
});
