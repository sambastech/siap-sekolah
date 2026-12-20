import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { closeTestApp, createTestApp } from './app.js';
import { disconnectTestPrisma, getTestPrisma, resetDatabase } from './db.js';
import { createSchool, createStudent } from './factories.js';
import { httpOf, signedIn } from './helpers.js';
import { portalLoginAs } from './portal-helpers.js';

interface SavingsStatementBody {
  openingBalance: string;
  totalIn: string;
  totalOut: string;
  closingBalance: string;
  lines: { kind: string; moneyIn: string; moneyOut: string; balance: string }[];
}

describe('rekening koran tabungan per siswa (T24.3)', () => {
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

  it('saldo berjalan, saldo awal periode, void sebagai baris pembalik, akses ditolak, portal', async () => {
    const school = await createSchool({ modules: ['core', 'savings'] });
    const { cookie } = await signedIn(
      [
        'savings.account.read',
        'savings.transaction.create',
        'savings.transaction.void',
        'savings.report.export',
      ],
      school,
    );
    const student = await createStudent(school, { nis: '801', name: 'Ani' });
    const tx = async (type: string, amount: string, occurredAt: string) =>
      (
        await api()
          .post('/api/savings/transactions')
          .set('Cookie', cookie)
          .send({
            studentId: student.id,
            type,
            amount,
            method: 'CASH',
            occurredAt: `${occurredAt}T03:00:00.000Z`,
          })
          .expect(201)
      ).body as { id: string };
    await tx('DEPOSIT', '100000', '2026-01-10');
    const second = await tx('DEPOSIT', '50000', '2026-02-10');
    await tx('WITHDRAWAL', '30000', '2026-03-10');
    await api()
      .post(`/api/savings/transactions/${second.id}/void`)
      .set('Cookie', cookie)
      .send({ reason: 'Salah siswa' })
      .expect(200);

    const path = `/api/savings/accounts/${student.id}/statement`;
    const all = (await api().get(`${path}?to=2099-12-31`).set('Cookie', cookie).expect(200))
      .body as SavingsStatementBody;
    expect(all.lines.map((l) => [l.kind, l.balance])).toEqual([
      ['DEPOSIT', '100000.00'],
      ['DEPOSIT', '150000.00'],
      ['WITHDRAWAL', '120000.00'],
      ['DEPOSIT_VOID', '70000.00'],
    ]);
    expect(all).toMatchObject({
      totalIn: '150000.00',
      totalOut: '80000.00',
      closingBalance: '70000.00',
    });
    const account = await getTestPrisma().savingsAccount.findUniqueOrThrow({
      where: { studentId: student.id },
    });
    expect(account.balance.toFixed(2)).toBe(all.closingBalance);

    const march = (
      await api().get(`${path}?from=2026-03-01&to=2026-03-31`).set('Cookie', cookie).expect(200)
    ).body as SavingsStatementBody;
    expect(march).toMatchObject({ openingBalance: '150000.00', closingBalance: '120000.00' });
    expect(march.lines).toHaveLength(1);

    const xlsx = await api().get(`${path}/export`).set('Cookie', cookie).expect(200);
    expect(xlsx.headers['content-disposition']).toContain('buku-tabungan-801.xlsx');

    const noPerm = await signedIn(['savings.transaction.create'], school);
    await api().get(path).set('Cookie', noPerm.cookie).expect(403);
    const reader = await signedIn(['savings.account.read'], school);
    await api().get(`${path}/export`).set('Cookie', reader.cookie).expect(403);
    const other = await createSchool({ modules: ['core', 'savings'] });
    const outsider = await signedIn(['savings.account.read'], other);
    await api().get(path).set('Cookie', outsider.cookie).expect(404);

    const portal = await portalLoginAs(app, school, student);
    const mine = (
      await api().get('/api/portal/savings/statement').set('Cookie', portal.cookie).expect(200)
    ).body as SavingsStatementBody;
    expect(mine.closingBalance).toBe('70000.00');
  });
});
