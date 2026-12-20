import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AccessProbeController } from './access-probe.controller.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool } from './factories.js';
import { errOf, httpOf, signedIn } from './helpers.js';

interface Page {
  data: { id: string; name: string }[];
  meta: { page: number; pageSize: number; total: number };
}

describe('pagination (D17)', () => {
  let app: INestApplication;
  let cookie: string;
  let other: string[];

  const list = (query: string): request.Test =>
    request(httpOf(app)).get(`/api/test-probe/roles${query}`).set('Cookie', cookie);

  beforeAll(async () => {
    app = await createTestApp({ controllers: [AccessProbeController] });
  });
  afterAll(async () => {
    await closeTestApp(app);
    await disconnectTestPrisma();
  });
  beforeEach(async () => {
    await resetDatabase();
    const a = await signedIn();
    cookie = a.cookie;
    await getTestPrisma().role.createMany({
      data: Array.from({ length: 24 }, (_, i) => ({
        schoolId: a.school.id,
        name: `A role ${String(i).padStart(2, '0')}`,
      })),
    });
    const b = await createSchool();
    await getTestPrisma().role.createMany({
      data: [1, 2, 3].map((i) => ({ schoolId: b.id, name: `B role ${i}` })),
    });
    other = (await getTestPrisma().role.findMany({ where: { schoolId: b.id } })).map((r) => r.id);
  });

  it('pages through only the caller school', async () => {
    const p1 = (await list('?page=1&pageSize=10').expect(200)).body as Page;
    expect(p1.data).toHaveLength(10);
    expect(p1.meta).toEqual({ page: 1, pageSize: 10, total: 25 });
    const p3 = (await list('?page=3&pageSize=10').expect(200)).body as Page;
    expect(p3.data).toHaveLength(5);
    const p4 = (await list('?page=4&pageSize=10').expect(200)).body as Page;
    expect(p4.data).toHaveLength(0);
    const ids = [...p1.data, ...p3.data].map((r) => r.id);
    expect(ids.some((id) => other.includes(id))).toBe(false);
    const names = p1.data.map((r) => r.name);
    expect(names).toEqual([...names].sort());
  });

  it('defaults to page 1, pageSize 20', async () => {
    const res = (await list('').expect(200)).body as Page;
    expect(res.meta).toEqual({ page: 1, pageSize: 20, total: 25 });
    expect(res.data).toHaveLength(20);
  });

  it.each(['?pageSize=101', '?page=0', '?page=abc', '?pageSize=0'])('400 for %s', async (q) => {
    const res = await list(q).expect(400);
    expect(errOf(res).code).toBe('BAD_REQUEST');
    expect(errOf(res).message).toBe('Data tidak valid');
  });
});
