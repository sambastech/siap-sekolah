import { describe, expect, it, jest } from '@jest/globals';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import type { SaAuditService } from '../shared/sa-audit.service.js';
import {
  nextBackoffSeconds,
  renderTemplate,
  WA_BACKOFF_SECONDS,
  WaOutboxService,
} from './wa-outbox.service.js';
import { FonnteWaSender, LogWaSender, normalizeIndoPhone } from './wa-sender.interface.js';

describe('normalizeIndoPhone', () => {
  it('normalizes 08xxx, +628xxx, 6208xxx, 8xxx, and formatted numbers into 628xxx', () => {
    expect(normalizeIndoPhone('0812-3456-7890')).toBe('6281234567890');
    expect(normalizeIndoPhone('+62 812 3456 7890')).toBe('6281234567890');
    expect(normalizeIndoPhone('62081234567890')).toBe('6281234567890');
    expect(normalizeIndoPhone('6281234567890')).toBe('6281234567890');
    expect(normalizeIndoPhone('81234567890')).toBe('6281234567890');
    expect(normalizeIndoPhone('  (0851) 5654-7056 ')).toBe('6285156547056');
    expect(normalizeIndoPhone('---')).toBe('');
  });
});

describe('renderTemplate & backoff schedule', () => {
  it('replaces valid {{var}} tokens and guards against missing or prototype keys', () => {
    const out = renderTemplate(
      'Halo {{ pic_name }}, sekolah {{school_name}} tagihan {{total}} ({{missing}}) [{{toString}}]',
      { pic_name: 'Ibu Sari', school_name: 'SMKN 1 Sambas', total: 'Rp 550.000' },
    );
    expect(out).toBe('Halo Ibu Sari, sekolah SMKN 1 Sambas tagihan Rp 550.000 () []');
  });

  it('returns exponential backoff steps capped at 21600s', () => {
    expect(WA_BACKOFF_SECONDS).toEqual([60, 300, 900, 3600, 21600]);
    expect(nextBackoffSeconds(1)).toBe(60);
    expect(nextBackoffSeconds(2)).toBe(300);
    expect(nextBackoffSeconds(3)).toBe(900);
    expect(nextBackoffSeconds(4)).toBe(3600);
    expect(nextBackoffSeconds(5)).toBe(21600);
    expect(nextBackoffSeconds(9)).toBe(21600);
  });
});

describe('WaOutboxService', () => {
  it('enqueues rendered template with normalized phone', async () => {
    const prisma = {
      waTemplate: {
        findUnique: jest.fn<(...a: unknown[]) => Promise<unknown>>().mockResolvedValue({
          key: 'invoice_created',
          bodyTemplate: 'Halo {{pic_name}}, tagihan {{total}}',
          isActive: true,
        }),
      },
      waOutbox: {
        create: jest
          .fn<(...a: unknown[]) => Promise<{ id: string }>>()
          .mockResolvedValue({ id: 'out-1' }),
      },
    };
    const saAudit = { log: jest.fn<(...a: unknown[]) => Promise<void>>() };
    const service = new WaOutboxService(
      prisma as unknown as PrismaService,
      saAudit as unknown as SaAuditService,
      new FonnteWaSender(),
      new LogWaSender(),
    );

    const res = await service.enqueueTemplate({
      schoolId: 'school-1',
      phone: '0812-9999-0000',
      templateKey: 'invoice_created',
      variables: { pic_name: 'Pak Andi', total: 'Rp 250.000' },
    });

    expect(res).toEqual({ id: 'out-1' });
    expect(prisma.waOutbox.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          schoolId: 'school-1',
          phone: '6281299990000',
          templateKey: 'invoice_created',
          payloadText: 'Halo Pak Andi, tagihan Rp 250.000',
          status: 'PENDING',
        }),
      }),
    );
  });

  it('flushPending marks SENT on success and FAILED with backoff on error', async () => {
    const prisma = {
      appSetting: {
        findUnique: jest.fn<(...a: unknown[]) => Promise<unknown>>().mockResolvedValue({
          key: 'wa_gateway',
          value: { enabled: false },
        }),
      },
      $queryRaw: jest.fn<(...a: unknown[]) => Promise<unknown>>().mockResolvedValue([
        { id: 'row-ok', phone: '628111', payload_text: 'Halo 1', attempts: 0, max_attempts: 5 },
        { id: 'row-fail', phone: '628222', payload_text: 'Halo 2', attempts: 1, max_attempts: 5 },
      ]),
      waOutbox: {
        update: jest.fn<(...a: unknown[]) => Promise<unknown>>().mockResolvedValue({}),
      },
    };
    const logSender = new LogWaSender();
    jest
      .spyOn(logSender, 'send')
      .mockResolvedValueOnce({ providerMessageId: 'log-abc' })
      .mockRejectedValueOnce(new Error('network timeout'));

    const saAudit = { log: jest.fn<(...a: unknown[]) => Promise<void>>() };
    const service = new WaOutboxService(
      prisma as unknown as PrismaService,
      saAudit as unknown as SaAuditService,
      new FonnteWaSender(),
      logSender,
    );

    const before = Date.now();
    const res = await service.flushPending(10);

    expect(res).toEqual({ claimed: 2, sent: 1, failed: 1, mode: 'log' });
    expect(prisma.waOutbox.update).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        where: { id: 'row-ok' },
        data: expect.objectContaining({
          status: 'SENT',
          attempts: 1,
          providerMessageId: 'log-abc',
        }),
      }),
    );
    const failCall = prisma.waOutbox.update.mock.calls[1]?.[0] as {
      where: { id: string };
      data: { status: string; attempts: number; nextRetryAt: Date; lastError: string };
    };
    expect(failCall.where.id).toBe('row-fail');
    expect(failCall.data.status).toBe('FAILED');
    expect(failCall.data.attempts).toBe(2);
    expect(failCall.data.lastError).toBe('network timeout');
    // 2nd attempt backoff = 300s
    expect(failCall.data.nextRetryAt.getTime()).toBeGreaterThanOrEqual(before + 295_000);
  });
});
