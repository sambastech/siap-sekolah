import { jest } from '@jest/globals';
import { ServiceUnavailableException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { HealthController as HealthControllerType } from './health.controller.js';

jest.unstable_mockModule('../prisma/prisma.service.js', () => ({
  PrismaService: class PrismaService {},
}));

describe('HealthController', () => {
  const queryRaw = jest.fn<() => Promise<unknown>>();
  let controller: HealthControllerType;

  beforeEach(async () => {
    queryRaw.mockReset();
    const { PrismaService } = await import('../prisma/prisma.service.js');
    const { HealthController } = await import('./health.controller.js');
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: PrismaService, useValue: { $queryRaw: queryRaw } }],
    }).compile();
    controller = moduleRef.get(HealthController);
  });

  it('returns ok when the database responds', async () => {
    queryRaw.mockResolvedValue([{ '?column?': 1 }]);
    await expect(controller.check()).resolves.toEqual({ status: 'ok', db: 'ok' });
  });

  it('returns 503 when the database query fails', async () => {
    queryRaw.mockRejectedValue(new Error('connection refused'));
    const error = await controller.check().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ServiceUnavailableException);
    const exception = error as ServiceUnavailableException;
    expect(exception.getStatus()).toBe(503);
    expect(exception.getResponse()).toEqual({ status: 'error', db: 'down' });
  });
});
