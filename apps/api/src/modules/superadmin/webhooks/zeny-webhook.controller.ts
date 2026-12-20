import { BadRequestException, Controller, HttpCode, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { Public } from '../../../common/decorators/public.decorator.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { ZenyPaymentGateway } from '../billing/payment-gateway.port.js';
import { SaBillingService } from '../billing/sa-billing.service.js';

interface WebhookRequest extends Request {
  rawBody?: Buffer | string;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isDuplicateEventError(error: unknown): boolean {
  return Boolean(
    error && typeof error === 'object' && (error as { code?: unknown }).code === 'P2002',
  );
}

@Public()
@Controller('webhooks')
export class ZenyWebhookController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly zeny: ZenyPaymentGateway,
    private readonly billing: SaBillingService,
  ) {}

  @Post('zeny')
  @HttpCode(200)
  async handleZenyWebhook(@Req() req: WebhookRequest) {
    const rawBody =
      req.rawBody ?? (typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {}));
    const event = this.zeny.verifyWebhook(rawBody, req.headers);

    const existingEvent = await this.prisma.saasPaymentEvent.findUnique({
      where: { externalEventId: event.externalEventId },
      select: { id: true },
    });
    if (existingEvent) {
      return { ok: true, duplicate: true };
    }

    let invoice =
      event.invoiceId && UUID_RE.test(event.invoiceId)
        ? await this.prisma.saasInvoice.findUnique({ where: { id: event.invoiceId } })
        : null;
    if (!invoice && event.externalPaymentId) {
      invoice = await this.prisma.saasInvoice.findFirst({
        where: { externalPaymentId: event.externalPaymentId },
      });
    }

    if (event.eventType === 'payment.paid' && invoice) {
      if (
        event.amount === null ||
        Math.round(event.amount) !== Math.round(Number(invoice.totalAmount))
      ) {
        throw new BadRequestException('Nominal pembayaran webhook tidak sesuai total invoice');
      }
    }

    try {
      await this.prisma.saasPaymentEvent.create({
        data: {
          provider: event.provider,
          externalEventId: event.externalEventId,
          invoiceId: invoice?.id ?? null,
          eventType: event.eventType,
          payload: event.rawPayload as Prisma.InputJsonValue,
        },
      });
    } catch (error) {
      if (isDuplicateEventError(error)) {
        return { ok: true, duplicate: true };
      }
      throw error;
    }

    if (event.eventType !== 'payment.paid' || !invoice) {
      return { ok: true, ignored: true };
    }

    const res = await this.billing.markPaid(
      invoice.id,
      {
        paidAt: event.paidAt?.toISOString(),
        paymentMethod: event.paymentMethod ?? 'ZENY',
        paymentNotes: `Zeny webhook ${event.externalEventId}`,
      },
      null,
      event.rawPayload as Prisma.InputJsonValue,
    );

    return {
      ok: true,
      invoiceId: invoice.id,
      status: res.invoice.status,
      duplicate: res.alreadyPaid,
    };
  }
}
