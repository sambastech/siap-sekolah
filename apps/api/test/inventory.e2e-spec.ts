import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { PermissionCode } from '../src/modules/access/permissions/permissions.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool } from './factories.js';
import { httpOf, signedIn } from './helpers.js';

const prisma = () => getTestPrisma();
const ALL: PermissionCode[] = [
  'inventory.item.read',
  'inventory.item.manage',
  'inventory.item.dispose',
  'inventory.report.export',
];

interface ItemBody {
  id: string;
  code: string;
  status: string;
  condition: string;
  location: { id: string; name: string } | null;
  acquisitionCost: string | null;
  logs?: { type: string; fromValue: string | null; toValue: string | null }[];
}

describe('modul inventaris (Tahap 20)', () => {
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

  it('barang: kode otomatis, pindah lokasi & kondisi tercatat, penghapusan tanpa delete', async () => {
    const school = await createSchool({ modules: ['core', 'inventory'] });
    const { cookie } = await signedIn(ALL, school);
    const lab = (
      await api()
        .post('/api/inventory/locations')
        .set('Cookie', cookie)
        .send({ name: 'Lab Komputer' })
        .expect(201)
    ).body as { id: string };
    const kelas = (
      await api()
        .post('/api/inventory/locations')
        .set('Cookie', cookie)
        .send({ name: 'Kelas 7A' })
        .expect(201)
    ).body as { id: string };
    await api()
      .post('/api/inventory/locations')
      .set('Cookie', cookie)
      .send({ name: 'Lab Komputer' })
      .expect(409);

    const item = (
      await api()
        .post('/api/inventory/items')
        .set('Cookie', cookie)
        .send({
          name: 'Proyektor',
          quantity: 2,
          condition: 'GOOD',
          locationId: lab.id,
          acquisitionCost: '4500000',
        })
        .expect(201)
    ).body as ItemBody;
    expect(item.code).toMatch(/^INV-\d{4}-0001$/);
    expect(item.acquisitionCost).toBe('4500000.00');
    await api()
      .post('/api/inventory/items')
      .set('Cookie', cookie)
      .send({ code: item.code, name: 'Duplikat', quantity: 1, condition: 'GOOD' })
      .expect(409);

    await api()
      .patch(`/api/inventory/items/${item.id}`)
      .set('Cookie', cookie)
      .send({
        name: 'Proyektor',
        quantity: 2,
        condition: 'MINOR_DAMAGE',
        locationId: kelas.id,
        acquisitionCost: '4500000',
        changeNote: 'Dipinjam kelas',
      })
      .expect(200);
    const detail = (
      await api().get(`/api/inventory/items/${item.id}`).set('Cookie', cookie).expect(200)
    ).body as ItemBody;
    expect(detail.location?.name).toBe('Kelas 7A');
    expect(detail.logs?.map((l) => l.type).sort()).toEqual(['CONDITION', 'CREATE', 'MOVE']);

    await api().delete(`/api/inventory/locations/${kelas.id}`).set('Cookie', cookie).expect(400);
    await api().delete(`/api/inventory/locations/${lab.id}`).set('Cookie', cookie).expect(200);

    const dash = await api().get('/api/inventory/dashboard').set('Cookie', cookie).expect(200);
    expect(dash.body).toMatchObject({ items: 1, quantity: 2, totalValue: '9000000.00' });

    await api()
      .post(`/api/inventory/items/${item.id}/dispose`)
      .set('Cookie', cookie)
      .send({ reason: '' })
      .expect(400);
    await api()
      .post(`/api/inventory/items/${item.id}/dispose`)
      .set('Cookie', cookie)
      .send({ reason: 'Rusak total' })
      .expect(201);
    await api()
      .post(`/api/inventory/items/${item.id}/dispose`)
      .set('Cookie', cookie)
      .send({ reason: 'Lagi' })
      .expect(400);
    await api()
      .patch(`/api/inventory/items/${item.id}`)
      .set('Cookie', cookie)
      .send({ name: 'X', quantity: 1, condition: 'GOOD' })
      .expect(400);
    const active = await api().get('/api/inventory/items').set('Cookie', cookie).expect(200);
    expect((active.body as { meta: { total: number } }).meta.total).toBe(0);
    const disposed = await api()
      .get('/api/inventory/items?status=DISPOSED')
      .set('Cookie', cookie)
      .expect(200);
    expect((disposed.body as { meta: { total: number } }).meta.total).toBe(1);
    expect(await prisma().inventoryItem.count()).toBe(1);
    const file = await api().get('/api/inventory/items/export?status=ALL').set('Cookie', cookie);
    expect(file.status).toBe(200);
    expect(file.headers['content-type']).toContain('spreadsheetml');
  });

  it('akses ditolak: izin hapus terpisah, lintas sekolah, modul tidak aktif', async () => {
    const school = await createSchool({ modules: ['core', 'inventory'] });
    const other = await createSchool({ modules: ['core', 'inventory'] });
    const noModule = await createSchool({ modules: ['core'] });
    const { cookie } = await signedIn(ALL, school);
    const manager = await signedIn(['inventory.item.read', 'inventory.item.manage'], school);
    const otherUser = await signedIn(ALL, other);
    const noModuleUser = await signedIn(ALL, noModule);

    const item = (
      await api()
        .post('/api/inventory/items')
        .set('Cookie', cookie)
        .send({ name: 'Meja', quantity: 30, condition: 'GOOD' })
        .expect(201)
    ).body as ItemBody;
    await api()
      .post(`/api/inventory/items/${item.id}/dispose`)
      .set('Cookie', manager.cookie)
      .send({ reason: 'x' })
      .expect(403);
    await api().get(`/api/inventory/items/${item.id}`).set('Cookie', otherUser.cookie).expect(404);
    await api()
      .patch(`/api/inventory/items/${item.id}`)
      .set('Cookie', otherUser.cookie)
      .send({ name: 'Meja', quantity: 1, condition: 'GOOD' })
      .expect(404);
    const loc = (
      await api()
        .post('/api/inventory/locations')
        .set('Cookie', otherUser.cookie)
        .send({ name: 'Gudang' })
        .expect(201)
    ).body as { id: string };
    await api()
      .patch(`/api/inventory/items/${item.id}`)
      .set('Cookie', cookie)
      .send({ name: 'Meja', quantity: 30, condition: 'GOOD', locationId: loc.id })
      .expect(404);
    await api().get('/api/inventory/items').set('Cookie', noModuleUser.cookie).expect(403);
  });
});
