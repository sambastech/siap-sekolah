import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import {
  paginated,
  toPrismaPage,
  type PageParams,
  type Paginated,
} from '../../../common/pagination/index.js';
import { env } from '../../../config/env.js';
import type { Prisma, WaOutboxStatus } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { SaAuditService } from '../shared/sa-audit.service.js';
import { DEFAULT_WA_TEMPLATES } from '../shared/saas-defaults.js';
import {
  FonnteWaSender,
  LogWaSender,
  normalizeIndoPhone,
  type WaSenderPort,
} from './wa-sender.interface.js';

export const WA_BACKOFF_SECONDS = [60, 300, 900, 3600, 21600] as const;
const FLUSH_INTERVAL_MS = 60_000;

export function renderTemplate(bodyTemplate: string, variables: Record<string, string>): string {
  return bodyTemplate.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, key: string) =>
    Object.prototype.hasOwnProperty.call(variables, key) ? variables[key] : '',
  );
}

export function nextBackoffSeconds(attemptNumber: number): number {
  const index = Math.max(0, Math.min(attemptNumber - 1, WA_BACKOFF_SECONDS.length - 1));
  return WA_BACKOFF_SECONDS[index];
}

export interface EnqueueTemplateInput {
  schoolId?: string | null;
  phone: string;
  templateKey: string;
  variables: Record<string, string>;
}

export interface EnqueueRawInput {
  schoolId?: string | null;
  phone: string;
  text: string;
  templateKey?: string | null;
}

export interface FlushOutboxResult {
  claimed: number;
  sent: number;
  failed: number;
  mode: 'fonnte' | 'log';
}

interface ClaimedOutboxRow {
  id: string;
  phone: string;
  payload_text: string;
  attempts: number;
  max_attempts: number;
}

interface WaGatewaySetting {
  enabled?: boolean;
  provider?: string;
  senderName?: string;
}

@Injectable()
export class WaOutboxService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(WaOutboxService.name);
  private timer: NodeJS.Timeout | null = null;
  private flushing = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly saAudit: SaAuditService,
    private readonly fonnteSender: FonnteWaSender,
    private readonly logSender: LogWaSender,
  ) {}

  onModuleInit(): void {
    if (env.NODE_ENV === 'test') return;
    this.timer = setInterval(() => {
      void this.flushPendingSafe();
    }, FLUSH_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private async flushPendingSafe(): Promise<void> {
    if (this.flushing) return;
    this.flushing = true;
    try {
      const res = await this.flushPending(20);
      if (res.claimed > 0) {
        this.logger.log(
          `WA outbox flush (${res.mode}): claimed=${res.claimed} sent=${res.sent} failed=${res.failed}`,
        );
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      this.logger.warn(`WA outbox worker error: ${msg}`);
    } finally {
      this.flushing = false;
    }
  }

  private async resolveSender(): Promise<{
    sender: WaSenderPort;
    mode: 'fonnte' | 'log';
    enabled: boolean;
  }> {
    const settingRow = await this.prisma.appSetting.findUnique({ where: { key: 'wa_gateway' } });
    const raw =
      settingRow?.value && typeof settingRow.value === 'object'
        ? (settingRow.value as WaGatewaySetting)
        : {};
    const enabled = raw.enabled !== false;
    const hasToken = env.FONNTE_TOKEN.trim().length > 0;
    if (hasToken && enabled) {
      return { sender: this.fonnteSender, mode: 'fonnte', enabled };
    }
    return { sender: this.logSender, mode: 'log', enabled };
  }

  async enqueueTemplate(input: EnqueueTemplateInput): Promise<{ id: string }> {
    const tpl = await this.prisma.waTemplate.findUnique({ where: { key: input.templateKey } });
    let bodyTemplate: string;
    if (tpl) {
      if (!tpl.isActive) {
        throw new BadRequestException(`Template WhatsApp "${input.templateKey}" sedang nonaktif`);
      }
      bodyTemplate = tpl.bodyTemplate;
    } else {
      const fallback = DEFAULT_WA_TEMPLATES.find((t) => t.key === input.templateKey);
      if (!fallback) {
        throw new NotFoundException(`Template WhatsApp "${input.templateKey}" tidak ditemukan`);
      }
      bodyTemplate = fallback.bodyTemplate;
    }
    const text = renderTemplate(bodyTemplate, input.variables);
    return this.enqueueRaw({
      schoolId: input.schoolId,
      phone: input.phone,
      text,
      templateKey: input.templateKey,
    });
  }

  async enqueueRaw(input: EnqueueRawInput): Promise<{ id: string }> {
    const phone = normalizeIndoPhone(input.phone);
    if (!phone) {
      throw new BadRequestException('Nomor WhatsApp tujuan tidak valid');
    }
    const row = await this.prisma.waOutbox.create({
      data: {
        schoolId: input.schoolId ?? null,
        phone,
        templateKey: input.templateKey ?? null,
        payloadText: input.text,
        status: 'PENDING',
        attempts: 0,
        maxAttempts: 5,
        nextRetryAt: new Date(),
      },
      select: { id: true },
    });
    return { id: row.id };
  }

  async flushPending(limit = 20): Promise<FlushOutboxResult> {
    const safeLimit = Math.max(1, Math.min(100, Math.floor(limit)));
    const { sender, mode } = await this.resolveSender();

    const claimed = await this.prisma.$queryRaw<ClaimedOutboxRow[]>`
      WITH picked AS (
        SELECT id
        FROM wa_outbox
        WHERE (
          status IN ('PENDING', 'FAILED')
          AND attempts < max_attempts
          AND next_retry_at <= NOW()
        ) OR (
          status = 'SENDING'
          AND attempts < max_attempts
          AND updated_at < NOW() - INTERVAL '10 minutes'
        )
        ORDER BY next_retry_at ASC, created_at ASC
        LIMIT ${safeLimit}
        FOR UPDATE SKIP LOCKED
      )
      UPDATE wa_outbox w
      SET status = 'SENDING', updated_at = NOW()
      FROM picked
      WHERE w.id = picked.id
      RETURNING w.id::text AS id, w.phone, w.payload_text, w.attempts, w.max_attempts
    `;

    let sent = 0;
    let failed = 0;

    for (const row of claimed) {
      const nextAttempts = row.attempts + 1;
      try {
        const result = await sender.send(row.phone, row.payload_text);
        await this.prisma.waOutbox.update({
          where: { id: row.id },
          data: {
            status: 'SENT',
            attempts: nextAttempts,
            providerMessageId: result.providerMessageId,
            sentAt: new Date(),
            lastError: null,
          },
        });
        sent += 1;
      } catch (error) {
        const message = (error instanceof Error ? error.message : String(error)).slice(0, 1000);
        const delaySec = nextBackoffSeconds(nextAttempts);
        await this.prisma.waOutbox.update({
          where: { id: row.id },
          data: {
            status: 'FAILED',
            attempts: nextAttempts,
            nextRetryAt: new Date(Date.now() + delaySec * 1000),
            lastError: message,
          },
        });
        failed += 1;
      }
    }

    return { claimed: claimed.length, sent, failed, mode };
  }

  async listTemplates() {
    return this.prisma.waTemplate.findMany({ orderBy: { key: 'asc' } });
  }

  async updateTemplate(
    key: string,
    dto: { name?: string; bodyTemplate?: string; isActive?: boolean },
    actorId: string,
  ) {
    const existing = await this.prisma.waTemplate.findUnique({ where: { key } });
    if (!existing) throw new NotFoundException(`Template "${key}" tidak ditemukan`);

    const updated = await this.prisma.waTemplate.update({
      where: { key },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.bodyTemplate !== undefined ? { bodyTemplate: dto.bodyTemplate } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });
    await this.saAudit.log({
      superAdminId: actorId,
      action: 'saas.wa_template.update',
      entity: 'wa_template',
      entityId: updated.id,
      before: {
        name: existing.name,
        bodyTemplate: existing.bodyTemplate,
        isActive: existing.isActive,
      },
      after: { name: updated.name, bodyTemplate: updated.bodyTemplate, isActive: updated.isActive },
    });
    return updated;
  }

  async listOutbox(
    query: PageParams & { status?: WaOutboxStatus; schoolId?: string },
  ): Promise<Paginated<unknown>> {
    const where: Prisma.WaOutboxWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.schoolId ? { schoolId: query.schoolId } : {}),
    };
    const [rows, total] = await Promise.all([
      this.prisma.waOutbox.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        ...toPrismaPage(query),
        include: { school: { select: { id: true, name: true, slug: true } } },
      }),
      this.prisma.waOutbox.count({ where }),
    ]);
    return paginated(rows, total, query);
  }

  async retryOutbox(id: string, actorId: string) {
    const row = await this.prisma.waOutbox.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('Antrean pesan WhatsApp tidak ditemukan');

    const updated = await this.prisma.waOutbox.update({
      where: { id },
      data: {
        status: 'PENDING',
        attempts: 0,
        nextRetryAt: new Date(),
        lastError: null,
      },
    });
    await this.saAudit.log({
      superAdminId: actorId,
      schoolId: row.schoolId,
      action: 'saas.wa_outbox.retry',
      entity: 'wa_outbox',
      entityId: row.id,
      before: { status: row.status, attempts: row.attempts },
      after: { status: updated.status, attempts: updated.attempts },
    });
    return updated;
  }

  async sendTestMessage(phone: string, message: string | undefined, actorId: string) {
    const target = normalizeIndoPhone(phone);
    if (!target) throw new BadRequestException('Nomor tujuan WhatsApp tidak valid');

    const text =
      message?.trim() ||
      `Tes koneksi WhatsApp Gateway SIAP Sekolah (${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB).`;
    const { sender, mode } = await this.resolveSender();

    try {
      const result = await sender.send(target, text);
      const row = await this.prisma.waOutbox.create({
        data: {
          phone: target,
          templateKey: 'test_message',
          payloadText: text,
          status: 'SENT',
          attempts: 1,
          providerMessageId: result.providerMessageId,
          sentAt: new Date(),
        },
      });
      await this.saAudit.log({
        superAdminId: actorId,
        action: 'saas.wa.test',
        entity: 'wa_outbox',
        entityId: row.id,
        after: { phone: target, mode, status: 'SENT' },
      });
      return {
        ok: true,
        mode,
        phone: target,
        providerMessageId: result.providerMessageId,
        outboxId: row.id,
      };
    } catch (error) {
      const errMsg = (error instanceof Error ? error.message : String(error)).slice(0, 1000);
      await this.prisma.waOutbox.create({
        data: {
          phone: target,
          templateKey: 'test_message',
          payloadText: text,
          status: 'FAILED',
          attempts: 1,
          maxAttempts: 1,
          lastError: errMsg,
        },
      });
      throw new BadRequestException(`Gagal mengirim pesan uji WhatsApp: ${errMsg}`);
    }
  }

  async checkConnection() {
    const { mode, enabled } = await this.resolveSender();
    const configured = env.FONNTE_TOKEN.trim().length > 0;
    const status = configured
      ? await this.fonnteSender.checkConnection()
      : await this.logSender.checkConnection();
    return {
      ...status,
      mode,
      configured,
      enabled,
    };
  }
}
