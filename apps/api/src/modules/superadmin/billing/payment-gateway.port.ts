import { createHmac, timingSafeEqual } from 'node:crypto';
import {
  BadRequestException,
  Injectable,
  NotImplementedException,
  UnauthorizedException,
} from '@nestjs/common';
import { env } from '../../../config/env.js';

export type PaymentProviderName = 'MANUAL' | 'ZENY';

export interface CheckoutInvoiceInput {
  id: string;
  invoiceNumber: string;
  totalAmount: number;
  schoolName: string;
  picEmail?: string | null;
  picPhone?: string | null;
  dueDate: Date;
}

export interface CheckoutResult {
  provider: PaymentProviderName;
  externalPaymentId: string | null;
  paymentUrl: string | null;
}

export interface VerifiedWebhookEvent {
  provider: PaymentProviderName;
  externalEventId: string;
  eventType: string;
  invoiceId: string | null;
  externalPaymentId: string | null;
  amount: number | null;
  paymentMethod: string | null;
  paidAt: Date | null;
  rawPayload: Record<string, unknown>;
}

export interface PaymentGatewayPort {
  readonly provider: PaymentProviderName;
  createCheckout(invoice: CheckoutInvoiceInput): Promise<CheckoutResult>;
  verifyWebhook(
    rawBody: string | Buffer,
    headers: Record<string, string | string[] | undefined>,
  ): VerifiedWebhookEvent;
}

export function signZenyWebhookPayload(
  rawBody: string | Buffer,
  secret: string,
  timestamp?: string | number,
): string {
  const buf = typeof rawBody === 'string' ? Buffer.from(rawBody, 'utf8') : rawBody;
  const hmac = createHmac('sha256', secret);
  if (timestamp !== undefined && String(timestamp).trim() !== '') {
    hmac.update(`${String(timestamp).trim()}.`);
  }
  return hmac.update(buf).digest('hex');
}

export function verifyZenyHmacSignature(
  rawBody: string | Buffer,
  signatureHeader: string | undefined,
  secret: string,
  timestamp?: string | number,
): boolean {
  if (!secret || !signatureHeader) return false;
  const normalized = signatureHeader
    .trim()
    .replace(/^sha256=/i, '')
    .toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(normalized)) return false;

  const expected = signZenyWebhookPayload(rawBody, secret, timestamp).toLowerCase();
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(normalized, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

function getHeaderCaseInsensitive(
  headers: Record<string, string | string[] | undefined>,
  candidates: string[],
): string | undefined {
  for (const [key, val] of Object.entries(headers)) {
    if (!candidates.includes(key.toLowerCase())) continue;
    if (Array.isArray(val)) return val[0];
    if (typeof val === 'string' && val.trim()) return val;
  }
  return undefined;
}

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function strOrNull(val: unknown): string | null {
  if (typeof val === 'string' && val.trim()) return val.trim();
  return null;
}

function numOrNull(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const n = Number(val);
    return Number.isFinite(n) ? n : null;
  }
  if (isRecord(val) && 'value' in val) {
    return numOrNull(val.value);
  }
  return null;
}

function dateOrNull(val: unknown): Date | null {
  if (typeof val !== 'string' || !val.trim()) return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
}

@Injectable()
export class ManualTransferGateway implements PaymentGatewayPort {
  readonly provider = 'MANUAL' as const;

  createCheckout(): Promise<CheckoutResult> {
    return Promise.resolve({
      provider: 'MANUAL',
      externalPaymentId: null,
      paymentUrl: null,
    });
  }

  verifyWebhook(): VerifiedWebhookEvent {
    throw new NotImplementedException('ManualTransferGateway tidak mendukung webhook otomatis');
  }
}

interface ZenyCheckoutResponse {
  id?: string;
  url?: string;
  paymentId?: string;
  paymentUrl?: string;
  checkoutUrl?: string;
  message?: string;
  data?: {
    id?: string;
    url?: string;
    paymentId?: string;
    paymentUrl?: string;
    checkoutUrl?: string;
  };
}

@Injectable()
export class ZenyPaymentGateway implements PaymentGatewayPort {
  readonly provider = 'ZENY' as const;
  private secretKeyOverride?: string;
  private webhookSecretOverride?: string;

  static withSecrets(secretKey: string, webhookSecret: string): ZenyPaymentGateway {
    const gw = new ZenyPaymentGateway();
    gw.secretKeyOverride = secretKey;
    gw.webhookSecretOverride = webhookSecret;
    return gw;
  }

  async createCheckout(invoice: CheckoutInvoiceInput): Promise<CheckoutResult> {
    const secretKey = (this.secretKeyOverride ?? env.ZENY_SECRET_KEY).trim();
    if (!secretKey) {
      throw new NotImplementedException(
        'ZENY_SECRET_KEY belum dikonfigurasi untuk checkout online',
      );
    }

    const baseUrl = (env.ZENY_API_BASE_URL || 'https://api.usezeny.com')
      .replace(/\/+$/, '')
      .replace(/\/api\/merchant\/v1$/i, '');
    const expiresAt =
      invoice.dueDate.getTime() > Date.now() + 5 * 60 * 1000
        ? invoice.dueDate
        : new Date(Date.now() + 24 * 60 * 60 * 1000);
    const res = await fetch(`${baseUrl}/api/merchant/v1/payment-links`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `inv-${invoice.id}`,
      },
      body: JSON.stringify({
        name: `Tagihan ${invoice.invoiceNumber} - ${invoice.schoolName}`.slice(0, 120),
        reference: invoice.id,
        description: `Langganan SIAP Sekolah (${invoice.invoiceNumber})`,
        amount: {
          value: String(Math.round(invoice.totalAmount)),
          currency: 'IDR',
        },
        instruments: [],
        maxPayments: 1,
        expiresAt: expiresAt.toISOString(),
      }),
      signal: AbortSignal.timeout(15_000),
    });

    const parsed = (await res.json().catch(() => ({}))) as ZenyCheckoutResponse;
    if (!res.ok) {
      throw new BadRequestException(parsed.message || `Zeny checkout gagal (HTTP ${res.status})`);
    }
    const payload = parsed.data ?? parsed;
    return {
      provider: 'ZENY',
      externalPaymentId: strOrNull(payload.id ?? payload.paymentId),
      paymentUrl: strOrNull(payload.url ?? payload.paymentUrl ?? payload.checkoutUrl),
    };
  }

  verifyWebhook(
    rawBody: string | Buffer,
    headers: Record<string, string | string[] | undefined>,
  ): VerifiedWebhookEvent {
    const secret = (
      this.webhookSecretOverride ??
      (env.ZENY_WEBHOOK_SECRET || process.env.ZENY_WEBHOOK_SECRET || '')
    ).trim();
    if (!secret) {
      throw new UnauthorizedException('ZENY_WEBHOOK_SECRET belum dikonfigurasi');
    }

    const officialSig = getHeaderCaseInsensitive(headers, ['webhook-signature']);
    const timestampHeader = getHeaderCaseInsensitive(headers, ['webhook-timestamp']);
    const legacySig = getHeaderCaseInsensitive(headers, [
      'x-zeny-signature',
      'x-webhook-signature',
      'x-signature',
    ]);

    if (officialSig !== undefined) {
      const tsNum = Number(timestampHeader);
      if (
        !timestampHeader ||
        !Number.isFinite(tsNum) ||
        Math.abs(Date.now() / 1000 - tsNum) > 300
      ) {
        throw new UnauthorizedException('Webhook-Timestamp Zeny tidak valid atau kedaluwarsa');
      }
      if (!verifyZenyHmacSignature(rawBody, officialSig, secret, timestampHeader)) {
        throw new UnauthorizedException('Tanda tangan HMAC webhook Zeny tidak valid');
      }
    } else if (!verifyZenyHmacSignature(rawBody, legacySig, secret)) {
      throw new UnauthorizedException('Tanda tangan HMAC webhook Zeny tidak valid');
    }

    let parsed: unknown;
    try {
      const text = typeof rawBody === 'string' ? rawBody : rawBody.toString('utf8');
      parsed = JSON.parse(text);
    } catch {
      throw new BadRequestException('Payload JSON webhook Zeny tidak valid');
    }
    if (!isRecord(parsed)) {
      throw new BadRequestException('Payload webhook Zeny harus berupa objek JSON');
    }

    const dataNode = isRecord(parsed.data) ? parsed.data : parsed;
    const obj = isRecord(dataNode.object) ? dataNode.object : dataNode;
    const externalEventId = strOrNull(
      parsed.id ??
        parsed.eventId ??
        parsed.externalEventId ??
        getHeaderCaseInsensitive(headers, ['webhook-id']),
    );
    const eventType = strOrNull(
      parsed.type ??
        parsed.event ??
        parsed.eventType ??
        getHeaderCaseInsensitive(headers, ['webhook-event']),
    );
    if (!externalEventId || !eventType) {
      throw new BadRequestException('Webhook Zeny wajib menyertakan id event dan tipe event');
    }

    return {
      provider: 'ZENY',
      externalEventId,
      eventType,
      invoiceId: strOrNull(
        obj.reference ?? obj.invoiceId ?? obj.referenceId ?? obj.merchantOrderId,
      ),
      externalPaymentId: strOrNull(
        obj.id ?? obj.paymentId ?? obj.externalPaymentId ?? obj.transactionId,
      ),
      amount: numOrNull(obj.amountReceived ?? obj.amount ?? obj.paidAmount ?? obj.totalAmount),
      paymentMethod: strOrNull(obj.instrument ?? obj.paymentMethod ?? obj.channel) ?? 'ZENY',
      paidAt: dateOrNull(obj.paidAt ?? parsed.createdAt ?? parsed.timestamp),
      rawPayload: parsed,
    };
  }
}
