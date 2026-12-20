import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { FeePricingService } from '../src/modules/finance/fees/fee-pricing.service.js';
import { moneyStr } from '../src/modules/finance/shared/money.js';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import {
  createAcademicYear,
  createClassroom,
  createGradeLevel,
  createMajor,
  createSchool,
  createStudent,
} from './factories.js';
import { httpOf, signedIn } from './helpers.js';

interface IdBody {
  id: string;
}
interface FeeTypeBody extends IdBody {
  code: string;
}
interface FeeRuleBody extends IdBody {
  amount: string;
}

const PERMS = ['finance.fee_type.read', 'finance.fee_type.manage'] as const;

describe('finance fees & pricing (T4.1 & T4.2)', () => {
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

  it('manages fee types, fee rules, discounts, and rejects duplicates and cross-school access', async () => {
    const schoolA = await createSchool({ name: 'SMK A', modules: ['core', 'finance'] });
    const schoolB = await createSchool({ name: 'SMK B', modules: ['core', 'finance'] });
    const { cookie: cookieA } = await signedIn([...PERMS], schoolA);
    const { cookie: cookieB } = await signedIn([...PERMS], schoolB);
    const { cookie: readOnly } = await signedIn(['finance.fee_type.read'], schoolA);

    const yearA = await createAcademicYear(schoolA, { name: '2026/2027', isActive: true });
    const gradeX = await createGradeLevel(schoolA, { name: 'X', order: 10 });
    const majorAkl = await createMajor(schoolA, { code: 'AKL', name: 'Akuntansi' });

    const ftRes = await api()
      .post('/api/finance/fee-types')
      .set('Cookie', cookieA)
      .send({ code: 'spp', name: 'SPP Bulanan', recurrence: 'MONTHLY' })
      .expect(201);
    const feeType = ftRes.body as FeeTypeBody;
    expect(feeType.code).toBe('SPP');

    await api()
      .post('/api/finance/fee-types')
      .set('Cookie', cookieA)
      .send({ code: 'SPP', name: 'SPP Ganda', recurrence: 'MONTHLY' })
      .expect(409);

    await api()
      .post('/api/finance/fee-types')
      .set('Cookie', readOnly)
      .send({ code: 'LAB', name: 'Uang Lab', recurrence: 'SEMESTER' })
      .expect(403);

    await api()
      .patch(`/api/finance/fee-types/${feeType.id}`)
      .set('Cookie', cookieB)
      .send({ name: 'Hack' })
      .expect(404);

    const ruleGeneralRes = await api()
      .post('/api/finance/fee-rules')
      .set('Cookie', cookieA)
      .send({ feeTypeId: feeType.id, academicYearId: yearA.id, amount: '200000' })
      .expect(201);
    const ruleGeneral = ruleGeneralRes.body as FeeRuleBody;
    expect(ruleGeneral.amount).toBe('200000.00');

    await api()
      .post('/api/finance/fee-rules')
      .set('Cookie', cookieA)
      .send({ feeTypeId: feeType.id, academicYearId: yearA.id, amount: '210000' })
      .expect(409);

    const ruleSpecificRes = await api()
      .post('/api/finance/fee-rules')
      .set('Cookie', cookieA)
      .send({
        feeTypeId: feeType.id,
        academicYearId: yearA.id,
        gradeLevelId: gradeX.id,
        majorId: majorAkl.id,
        amount: '300000',
      })
      .expect(201);
    const ruleSpecific = ruleSpecificRes.body as FeeRuleBody;

    await api()
      .post('/api/finance/discounts')
      .set('Cookie', cookieA)
      .send({ name: 'Salah', type: 'PERCENT', value: '120' })
      .expect(400);

    const discPct = (
      await api()
        .post('/api/finance/discounts')
        .set('Cookie', cookieA)
        .send({ name: 'Beasiswa 25%', type: 'PERCENT', value: '25' })
        .expect(201)
    ).body as IdBody;

    const discFixed = (
      await api()
        .post('/api/finance/discounts')
        .set('Cookie', cookieA)
        .send({ name: 'Potongan Saudara', type: 'FIXED', value: '25000' })
        .expect(201)
    ).body as IdBody;

    const classroom = await createClassroom(schoolA, {
      academicYearId: yearA.id,
      gradeLevelId: gradeX.id,
      majorId: majorAkl.id,
      name: 'X AKL 1',
    });
    const student = await createStudent(schoolA, {
      nis: '260001',
      name: 'Aulia',
      classroomId: classroom.id,
    });

    await api()
      .post('/api/finance/student-discounts')
      .set('Cookie', cookieA)
      .send({ studentId: student.id, discountId: discPct.id, academicYearId: yearA.id })
      .expect(201);

    await api()
      .post('/api/finance/student-discounts')
      .set('Cookie', cookieA)
      .send({
        studentId: student.id,
        discountId: discFixed.id,
        feeTypeId: feeType.id,
        academicYearId: yearA.id,
      })
      .expect(201);

    const pricing = app.get(FeePricingService);
    const permsSet = new Set(PERMS);
    const result = await getTestPrisma().$transaction((tx) =>
      pricing.resolve(
        tx,
        {
          userId: 'u',
          schoolId: schoolA.id,
          schoolUserId: 'su',
          permissions: permsSet,
          modules: new Set(['core', 'finance']),
          schoolSuspended: false,
          scopes: [],
          has: (code) => permsSet.has(code as (typeof PERMS)[number]),
          scopeFor: () => ({ all: true, classroomIds: new Set<string>() }),
          canAccessClassroom: () => true,
        },
        { studentId: student.id, feeTypeId: feeType.id, academicYearId: yearA.id },
      ),
    );
    expect(result.ruleId).toBe(ruleSpecific.id);
    expect(moneyStr(result.amount)).toBe('300000.00');
    expect(moneyStr(result.discount)).toBe('100000.00');
    expect(moneyStr(result.netAmount)).toBe('200000.00');

    const ruleClassRes = await api()
      .post('/api/finance/fee-rules')
      .set('Cookie', cookieA)
      .send({
        feeTypeId: feeType.id,
        academicYearId: yearA.id,
        classroomId: classroom.id,
        amount: '350000',
      })
      .expect(201);
    const ruleClass = ruleClassRes.body as FeeRuleBody;

    await api()
      .post('/api/finance/fee-rules')
      .set('Cookie', cookieA)
      .send({
        feeTypeId: feeType.id,
        academicYearId: yearA.id,
        classroomId: classroom.id,
        amount: '360000',
      })
      .expect(409);

    const resultClass = await getTestPrisma().$transaction((tx) =>
      pricing.resolve(
        tx,
        {
          userId: 'u',
          schoolId: schoolA.id,
          schoolUserId: 'su',
          permissions: permsSet,
          modules: new Set(['core', 'finance']),
          schoolSuspended: false,
          scopes: [],
          has: (code) => permsSet.has(code as (typeof PERMS)[number]),
          scopeFor: () => ({ all: true, classroomIds: new Set<string>() }),
          canAccessClassroom: () => true,
        },
        { studentId: student.id, feeTypeId: feeType.id, academicYearId: yearA.id },
      ),
    );
    expect(resultClass.ruleId).toBe(ruleClass.id);
    expect(moneyStr(resultClass.amount)).toBe('350000.00');
  });
});
