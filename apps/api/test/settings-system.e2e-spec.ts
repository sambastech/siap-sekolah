import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PERMISSION_CODES } from '../src/modules/access/permissions/permissions.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool, createSession, createUser } from './factories.js';
import { httpOf, signedIn } from './helpers.js';

interface RoleBody {
  id: string;
  name: string;
  isSystem: boolean;
  permissions: string[];
}

interface UserBody {
  id: string;
  email: string;
  status: string;
}

describe('finance settings & system RBAC/modules (T8.1 & T8.2)', () => {
  let app: INestApplication;
  const api = () => request(httpOf(app));

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await closeTestApp(app);
    await disconnectTestPrisma();
  });

  it('validates and updates finance settings with audit trail (T8.1)', async () => {
    const school = await createSchool({ modules: ['core', 'finance'] });
    const { cookie } = await signedIn(['finance.settings.manage'], school);

    const def = await api().get('/api/finance/settings').set('Cookie', cookie).expect(200);
    expect((def.body as { dueDay: number }).dueDay).toBe(10);

    await api().put('/api/finance/settings').set('Cookie', cookie).send({ dueDay: 31 }).expect(400);

    const updated = await api()
      .put('/api/finance/settings')
      .set('Cookie', cookie)
      .send({
        allowInstallment: false,
        minInstallment: '100000',
        autoAllocate: true,
        dueDay: 15,
        lateFee: { type: 'DAILY', amount: '5000' },
        methods: ['TRANSFER'],
        voidRequiresApproval: false,
        invoiceNumberFormat: 'INV/{YYYY}/{MM}/{0001}',
        receiptNumberFormat: 'KW/{YYYY}/{0001}',
      })
      .expect(200);
    expect((updated.body as { dueDay: number }).dueDay).toBe(15);

    const logs = await getTestPrisma().auditLog.findMany({
      where: { schoolId: school.id, action: 'finance.settings.update' },
    });
    expect(logs).toHaveLength(1);
  });

  it('enforces privilege escalation, last admin protection, system role protection, and module subscription rules (T8.2)', async () => {
    const school = await createSchool({ modules: ['core'] });
    const prisma = getTestPrisma();

    const allPerms = await prisma.permission.findMany({ select: { id: true } });
    const adminRole = await prisma.role.create({
      data: {
        schoolId: school.id,
        name: 'Admin sekolah',
        systemKey: 'admin',
        isSystem: true,
        permissions: { create: allPerms.map((p) => ({ permissionId: p.id })) },
      },
    });

    const adminUser = await createUser({ school, permissions: [], email: 'admin@sys.test' });
    await prisma.schoolUserRole.create({
      data: {
        schoolId: school.id,
        schoolUserId: adminUser.schoolUser.id,
        roleId: adminRole.id,
        scopeType: 'SCHOOL',
        scopeId: null,
      },
    });
    const { cookie: adminCookie } = await createSession({ user: adminUser.user, school });

    const { cookie: limitedCookie } = await signedIn(
      ['system.role.manage', 'core.student.read'],
      school,
    );

    await api()
      .post('/api/system/roles')
      .set('Cookie', limitedCookie)
      .send({ name: 'Hacker', permissions: ['finance.payment.void'] })
      .expect(403);

    await api()
      .patch(`/api/system/roles/${adminRole.id}`)
      .set('Cookie', adminCookie)
      .send({ permissions: [] })
      .expect(400);
    await api()
      .patch(`/api/system/roles/${adminRole.id}`)
      .set('Cookie', limitedCookie)
      .send({ permissions: [] })
      .expect(400);

    const customRole = (
      await api()
        .post('/api/system/roles')
        .set('Cookie', adminCookie)
        .send({ name: 'Operator', permissions: ['core.student.read'] })
        .expect(201)
    ).body as RoleBody;
    expect(customRole.isSystem).toBe(false);

    await api().delete(`/api/system/roles/${adminRole.id}`).set('Cookie', adminCookie).expect(400);

    await api()
      .patch(`/api/system/users/${adminUser.schoolUser.id}`)
      .set('Cookie', adminCookie)
      .send({ status: 'INACTIVE' })
      .expect(400);

    await api()
      .patch(`/api/system/users/${adminUser.schoolUser.id}`)
      .set('Cookie', adminCookie)
      .send({ roleIds: [customRole.id] })
      .expect(400);

    const secondAdmin = (
      await api()
        .post('/api/system/users')
        .set('Cookie', adminCookie)
        .send({
          email: 'admin2@sys.test',
          name: 'Admin Kedua',
          password: 'password-123',
          roleIds: [adminRole.id],
        })
        .expect(201)
    ).body as UserBody;
    expect(secondAdmin.email).toBe('admin2@sys.test');

    await api().delete(`/api/system/roles/${customRole.id}`).set('Cookie', adminCookie).expect(204);

    await api()
      .patch('/api/system/modules/core')
      .set('Cookie', adminCookie)
      .send({ enabled: false })
      .expect(400);

    await api()
      .patch('/api/system/modules/finance')
      .set('Cookie', adminCookie)
      .send({ enabled: true })
      .expect(400);

    expect(PERMISSION_CODES.length).toBeGreaterThan(0);
  });
});
