import { describe, expect, it, jest } from '@jest/globals';
import {
  BadRequestException,
  NotImplementedException,
  UnauthorizedException,
} from '@nestjs/common';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import type { SaSubscriptionSyncService } from '../plans/sa-subscription-sync.service.js';
import type { SaAuditService } from '../shared/sa-audit.service.js';
import type { WaOutboxService } from '../whatsapp/wa-outbox.service.js';
import {
  ManualTransferGateway,
  signZenyWebhookPayload,
  verifyZenyHmacSignature,
  ZenyPaymentGateway,
} from './payment-gateway.port.js';
import { computeInvoiceAmounts, SaBillingService } from './sa-billing.service.js';

describe('computeInvoiceAmounts (PPN math)', () => {
  it('computes 0% PPN cleanly', () => {
    expect(computeInvoiceAmounts(250_000, 0)).toEqual({
      subtotal: 250_000,
      ppnRate: 0,
      ppnAmount: 0,
      totalAmount: 250_000,
    });
  });

  it('computes 11% and 12% PPN accurately', () => {
    expect(computeInvoiceAmounts(550_000, 11)).toEqual({
      subtotal: 550_000,
      ppnRate: 11,
      ppnAmount: 60_500,
      totalAmount: 610_500,
    });
    expect(computeInvoiceAmounts(950_000, 12)).toEqual({
      subtotal: 950_000,
      ppnRate: 12,
      ppnAmount: 114_000,
      totalAmount: 1_064_000,
    });
  });

  it('rounds fractional Rupiah PPN and clamps out-of-range inputs', () => {
    expect(computeInvoiceAmounts(250_001, 11)).toEqual({
      subtotal: 250_001,
      ppnRate: 11,
      ppnAmount: 27_500,
      totalAmount: 277_501,
    });
    expect(computeInvoiceAmounts(-100, 150)).toEqual({
      subtotal: 0,
      ppnRate: 100,
      ppnAmount: 0,
      totalAmount: 0,
    });
  });
});

describe('ZenyPaymentGateway & ManualTransferGateway', () => {
  const secret = 'whsec_test_secret_1234567890';
  const payloadObj = {
    id: 'evt_zeny_001',
    event: 'payment.paid',
    timestamp: '2026-12-20T10:00:00.000Z',
    data: {
      invoiceId: '01941234-5678-7000-8000-000000000001',
      paymentId: 'pay_zeny_999',
      amount: 610_500,
      paymentMethod: 'QRIS',
      paidAt: '2026-12-20T09:59:58.000Z',
    },
  };
  const rawBody = JSON.stringify(payloadObj);

  it('verifies valid HMAC-SHA256 signature with or without sha256= prefix', () => {
    const sig = signZenyWebhookPayload(rawBody, secret);
    expect(verifyZenyHmacSignature(rawBody, sig, secret)).toBe(true);
    expect(verifyZenyHmacSignature(rawBody, `sha256=${sig}`, secret)).toBe(true);

    const gw = ZenyPaymentGateway.withSecrets('', secret);
    const verified = gw.verifyWebhook(rawBody, { 'X-Zeny-Signature': `sha256=${sig}` });
    expect(verified).toMatchObject({
      provider: 'ZENY',
      externalEventId: 'evt_zeny_001',
      eventType: 'payment.paid',
      invoiceId: '01941234-5678-7000-8000-000000000001',
      externalPaymentId: 'pay_zeny_999',
      amount: 610_500,
      paymentMethod: 'QRIS',
    });
    expect(verified.paidAt?.toISOString()).toBe('2026-12-20T09:59:58.000Z');
  });

  it('rejects tampered payload, wrong signature, or missing signature', () => {
    const sig = signZenyWebhookPayload(rawBody, secret);
    const gw = ZenyPaymentGateway.withSecrets('', secret);

    expect(() => gw.verifyWebhook(`${rawBody} `, { 'x-zeny-signature': sig })).toThrow(
      UnauthorizedException,
    );
    expect(() => gw.verifyWebhook(rawBody, { 'x-zeny-signature': 'deadbeef' })).toThrow(
      UnauthorizedException,
    );
    expect(() => gw.verifyWebhook(rawBody, {})).toThrow(UnauthorizedException);
  });

  it('throws NotImplementedException on Zeny createCheckout when secret key is unset', async () => {
    const gw = ZenyPaymentGateway.withSecrets('', secret);
    await expect(
      gw.createCheckout({
        id: 'inv-1',
        invoiceNumber: 'INV-202612-0001',
        totalAmount: 550_000,
        schoolName: 'SMK Test',
        dueDate: new Date(),
      }),
    ).rejects.toThrow(NotImplementedException);
  });

  it('ManualTransferGateway returns manual checkout and rejects webhooks', async () => {
    const manual = new ManualTransferGateway();
    await expect(manual.createCheckout()).resolves.toEqual({
      provider: 'MANUAL',
      externalPaymentId: null,
      paymentUrl: null,
    });
    expect(() => manual.verifyWebhook()).toThrow(NotImplementedException);
  });
});

describe('SaBillingService (idempotency & atomic markPaid)', () => {
  function buildMocks() {
    const tx = {
      saasInvoice: {
        findUnique: jest.fn<(...a: unknown[]) => Promise<unknown>>(),
        findUniqueOrThrow: jest.fn<(...a: unknown[]) => Promise<unknown>>(),
        updateMany: jest.fn<(...a: unknown[]) => Promise<{ count: number }>>(),
      },
      saasSubscription: {
        updateMany: jest.fn<(...a: unknown[]) => Promise<{ count: number }>>(),
      },
      school: {
        update: jest.fn<(...a: unknown[]) => Promise<unknown>>(),
      },
    };
    const prisma = {
      appSetting: { findUnique: jest.fn<(...a: unknown[]) => Promise<unknown>>() },
      school: { findUnique: jest.fn<(...a: unknown[]) => Promise<unknown>>() },
      saasInvoice: {
        findUnique: jest.fn<(...a: unknown[]) => Promise<unknown>>(),
        findFirst: jest.fn<(...a: unknown[]) => Promise<unknown>>(),
        create: jest.fn<(...a: unknown[]) => Promise<unknown>>(),
        update: jest.fn<(...a: unknown[]) => Promise<unknown>>(),
      },
      $transaction: jest.fn(async (cb: (client: typeof tx) => Promise<unknown>) => cb(tx)),
    };
    const saAudit = {
      log: jest.fn<(...a: unknown[]) => Promise<void>>().mockResolvedValue(undefined),
    };
    const waOutbox = {
      enqueueTemplate: jest
        .fn<(...a: unknown[]) => Promise<{ id: string }>>()
        .mockResolvedValue({ id: 'wa-1' }),
    };
    const syncService = {
      syncSchoolModules: jest
        .fn<(schoolId: string) => Promise<void>>()
        .mockResolvedValue(undefined),
    };
    const zenyGateway = {
      provider: 'ZENY' as const,
      createCheckout: jest.fn<(...a: unknown[]) => Promise<unknown>>(),
    };
    const service = new SaBillingService(
      prisma as unknown as PrismaService,
      saAudit as unknown as SaAuditService,
      waOutbox as unknown as WaOutboxService,
      syncService as unknown as SaSubscriptionSyncService,
      zenyGateway as unknown as ZenyPaymentGateway,
    );
    return { service, prisma, tx, saAudit, waOutbox, syncService, zenyGateway };
  }

  it('createInvoice returns existing invoice on duplicate idempotencyKey', async () => {
    const { service, prisma, waOutbox, saAudit } = buildMocks();
    const existing = { id: 'inv-existing', invoiceNumber: 'INV-202612-0001' };
    prisma.saasInvoice.findUnique.mockResolvedValue(existing);

    const result = await service.createInvoice({
      schoolId: '01941234-5678-7000-8000-000000000010',
      periodStart: '2026-12-01T00:00:00.000Z',
      periodEnd: '2027-01-01T00:00:00.000Z',
      subtotal: 550_000,
      idempotencyKey: 'renewal:sub-1:2026-12-01',
    });

    expect(result).toBe(existing);
    expect(prisma.saasInvoice.create).not.toHaveBeenCalled();
    expect(waOutbox.enqueueTemplate).not.toHaveBeenCalled();
    expect(saAudit.log).not.toHaveBeenCalled();
  });

  it('createInvoice calculates PPN from settings and creates sequential invoice', async () => {
    const { service, prisma, waOutbox } = buildMocks();
    prisma.saasInvoice.findUnique.mockResolvedValue(null);
    prisma.school.findUnique.mockResolvedValue({
      id: 'school-1',
      name: 'SMA Nusantara',
      picName: 'Budi',
      picPhone: '081234567890',
      picEmail: 'budi@school.id',
    });
    prisma.appSetting.findUnique.mockResolvedValue({
      key: 'billing',
      value: { ppnRate: 11, invoicePrefix: 'SIAP' },
    });
    prisma.saasInvoice.findFirst.mockResolvedValue({ invoiceNumber: 'SIAP-202612-0004' });
    prisma.saasInvoice.create.mockImplementation((arg: unknown) =>
      Promise.resolve({
        id: 'inv-new',
        ...(arg as { data: Record<string, unknown> }).data,
      }),
    );

    const created = await service.createInvoice(
      {
        schoolId: 'school-1',
        periodStart: '2026-12-01T00:00:00.000Z',
        periodEnd: '2027-01-01T00:00:00.000Z',
        subtotal: 500_000,
        idempotencyKey: 'manual:test-ppn',
      },
      'sa-1',
    );

    expect(created.invoiceNumber).toMatch(/^SIAP-\d{6}-0005$/);
    expect(Number(created.ppnAmount)).toBe(55_000);
    expect(Number(created.totalAmount)).toBe(555_000);
    expect(waOutbox.enqueueTemplate).toHaveBeenCalledTimes(1);
  });

  it('markPaid is idempotent for already-PAID invoice and rejects VOID invoice', async () => {
    const { service, tx, syncService } = buildMocks();
    const paidInv = {
      id: 'inv-1',
      schoolId: 'school-1',
      status: 'PAID',
      school: { id: 'school-1', status: 'ACTIVE' },
    };
    tx.saasInvoice.findUnique.mockResolvedValueOnce(paidInv);

    const res = await service.markPaid('inv-1', {}, 'sa-1');
    expect(res.alreadyPaid).toBe(true);
    expect(tx.saasInvoice.updateMany).not.toHaveBeenCalled();
    expect(syncService.syncSchoolModules).not.toHaveBeenCalled();

    tx.saasInvoice.findUnique.mockResolvedValueOnce({
      id: 'inv-2',
      schoolId: 'school-1',
      status: 'VOID',
      school: { id: 'school-1', status: 'ACTIVE' },
    });
    await expect(service.markPaid('inv-2', {}, 'sa-1')).rejects.toThrow(BadRequestException);
  });

  it('markPaid atomically marks PAID, reactivates suspended school, and syncs modules', async () => {
    const { service, tx, syncService } = buildMocks();
    const start = new Date('2026-12-01T00:00:00.000Z');
    const end = new Date('2027-01-01T00:00:00.000Z');
    tx.saasInvoice.findUnique.mockResolvedValue({
      id: 'inv-3',
      schoolId: 'school-9',
      subscriptionId: 'sub-9',
      status: 'UNPAID',
      periodStart: start,
      periodEnd: end,
      school: { id: 'school-9', status: 'SUSPENDED' },
    });
    tx.saasInvoice.updateMany.mockResolvedValue({ count: 1 });
    tx.saasInvoice.findUniqueOrThrow.mockResolvedValue({
      id: 'inv-3',
      schoolId: 'school-9',
      status: 'PAID',
      paymentMethod: 'TRANSFER',
    });

    const res = await service.markPaid('inv-3', { paymentMethod: 'TRANSFER' }, 'sa-1');
    expect(res.alreadyPaid).toBe(false);
    expect(tx.saasSubscription.updateMany).toHaveBeenCalledWith({
      where: { id: 'sub-9' },
      data: { status: 'ACTIVE', currentPeriodStart: start, currentPeriodEnd: end },
    });
    expect(tx.school.update).toHaveBeenCalledWith({
      where: { id: 'school-9' },
      data: { status: 'ACTIVE', suspendedReason: null, suspendedAt: null },
    });
    expect(syncService.syncSchoolModules).toHaveBeenCalledWith('school-9');
  });

  it('createPaymentLink creates Zeny link once and reuses existing link idempotently', async () => {
    const { service, prisma, saAudit, zenyGateway } = buildMocks();
    const dueDate = new Date('2027-01-10T00:00:00.000Z');
    prisma.saasInvoice.findUnique.mockResolvedValueOnce({
      id: 'inv-z1',
      schoolId: 'school-1',
      invoiceNumber: 'INV-202612-0010',
      status: 'UNPAID',
      totalAmount: 550_000,
      dueDate,
      paymentProvider: 'MANUAL',
      externalPaymentId: null,
      paymentUrl: null,
      school: { name: 'SD Pusaka Nusantara', picEmail: 'pic@school.id', picPhone: '0812' },
    });
    zenyGateway.createCheckout.mockResolvedValueOnce({
      provider: 'ZENY',
      externalPaymentId: 'pl_test_123',
      paymentUrl: 'https://pay.usezeny.com/pl_test_123',
    });
    prisma.saasInvoice.update.mockResolvedValueOnce({
      id: 'inv-z1',
      invoiceNumber: 'INV-202612-0010',
      paymentProvider: 'ZENY',
      externalPaymentId: 'pl_test_123',
      paymentUrl: 'https://pay.usezeny.com/pl_test_123',
    });

    const created = await service.createPaymentLink('inv-z1', 'sa-1');
    expect(created).toEqual({
      id: 'inv-z1',
      invoiceNumber: 'INV-202612-0010',
      paymentProvider: 'ZENY',
      externalPaymentId: 'pl_test_123',
      paymentUrl: 'https://pay.usezeny.com/pl_test_123',
      reused: false,
    });
    expect(saAudit.log).toHaveBeenCalledTimes(1);

    prisma.saasInvoice.findUnique.mockResolvedValueOnce({
      id: 'inv-z1',
      schoolId: 'school-1',
      invoiceNumber: 'INV-202612-0010',
      status: 'UNPAID',
      totalAmount: 550_000,
      dueDate,
      paymentProvider: 'ZENY',
      externalPaymentId: 'pl_test_123',
      paymentUrl: 'https://pay.usezeny.com/pl_test_123',
      school: { name: 'SD Pusaka Nusantara', picEmail: 'pic@school.id', picPhone: '0812' },
    });
    const reused = await service.createPaymentLink('inv-z1', 'sa-1');
    expect(reused.reused).toBe(true);
    expect(zenyGateway.createCheckout).toHaveBeenCalledTimes(1);

    prisma.saasInvoice.findUnique.mockResolvedValueOnce({
      id: 'inv-paid',
      schoolId: 'school-1',
      invoiceNumber: 'INV-202612-0011',
      status: 'PAID',
      totalAmount: 550_000,
      dueDate,
      paymentProvider: 'ZENY',
      externalPaymentId: null,
      paymentUrl: null,
      school: { name: 'SD Pusaka Nusantara', picEmail: null, picPhone: null },
    });
    await expect(service.createPaymentLink('inv-paid', 'sa-1')).rejects.toThrow(
      BadRequestException,
    );
  });
});
