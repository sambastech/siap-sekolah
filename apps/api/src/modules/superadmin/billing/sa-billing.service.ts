import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { paginated, toPrismaPage, type Paginated } from '../../../common/pagination/index.js';
import { env } from '../../../config/env.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { WIB_OFFSET_MS } from '../../platform/insights/analytics-months.js';
import { SaSubscriptionSyncService } from '../plans/sa-subscription-sync.service.js';
import { SaAuditService } from '../shared/sa-audit.service.js';
import { WaOutboxService } from '../whatsapp/wa-outbox.service.js';
import * as h from './dto/sa-billing.dto.js';
import { ZenyPaymentGateway } from './payment-gateway.port.js';

export {
  computeInvoiceAmounts,
  type BillingSettings,
  type DailyBillingResult,
  type InvoiceAmounts,
} from './dto/sa-billing.dto.js';

const SCHEDULER_CHECK_MS = 60 * 60 * 1000;
const AUTO_SUSPEND_REASON = 'Langganan melewati masa tenggang';
const NON_DEMO = { isDemo: false } as const;

type SchoolPic = { id: string; name: string; picName: string | null; picPhone: string | null };

@Injectable()
export class SaBillingService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SaBillingService.name);
  private timer: NodeJS.Timeout | null = null;
  private lastRunWibDate: string | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly saAudit: SaAuditService,
    private readonly waOutbox: WaOutboxService,
    private readonly syncService: SaSubscriptionSyncService,
    private readonly zenyGateway: ZenyPaymentGateway,
  ) {}

  onModuleInit(): void {
    if (env.NODE_ENV === 'test') return;
    this.timer = setInterval(() => void this.tickDailyScheduler(), SCHEDULER_CHECK_MS);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private async tickDailyScheduler(): Promise<void> {
    const now = new Date();
    const wib = new Date(now.getTime() + WIB_OFFSET_MS);
    const wibDate = wib.toISOString().slice(0, 10);
    if (wib.getUTCHours() < 7 || this.lastRunWibDate === wibDate) return;
    this.lastRunWibDate = wibDate;
    try {
      const res = await this.runDailyBillingCycle(now);
      this.logger.log(`Daily billing (${wibDate}): ${JSON.stringify(res)}`);
    } catch (err) {
      this.lastRunWibDate = null;
      this.logger.error(`Daily billing error: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  async getBillingSettings(): Promise<h.BillingSettings> {
    const row = await this.prisma.appSetting.findUnique({ where: { key: 'billing' } });
    return h.resolveBillingSettings(row?.value);
  }

  async generateInvoiceNumber(now = new Date(), prefixOverride?: string): Promise<string> {
    const prefix = prefixOverride ?? (await this.getBillingSettings()).invoicePrefix;
    const wib = new Date(now.getTime() + WIB_OFFSET_MS);
    const ym = `${wib.getUTCFullYear()}${String(wib.getUTCMonth() + 1).padStart(2, '0')}`;
    const base = `${prefix}-${ym}-`;
    const latest = await this.prisma.saasInvoice.findFirst({
      where: { invoiceNumber: { startsWith: base } },
      orderBy: { invoiceNumber: 'desc' },
      select: { invoiceNumber: true },
    });
    const lastSeq = latest ? Number(latest.invoiceNumber.slice(base.length)) : 0;
    const nextSeq = Number.isFinite(lastSeq) && lastSeq >= 0 ? lastSeq + 1 : 1;
    return `${base}${String(nextSeq).padStart(4, '0')}`;
  }

  async createInvoice(dto: h.CreateSaasInvoiceDto, actorId?: string | null) {
    const key =
      dto.idempotencyKey?.trim() ||
      `manual:${dto.schoolId}:${dto.periodStart}:${dto.periodEnd}:${randomUUID()}`;
    const existing = await this.prisma.saasInvoice.findUnique({ where: { idempotencyKey: key } });
    if (existing) return existing;

    const school = await this.prisma.school.findUnique({
      where: { id: dto.schoolId },
      select: { ...h.SCHOOL_PIC_SELECT, picEmail: true },
    });
    if (!school) throw new NotFoundException('Sekolah tidak ditemukan');

    const cfg = await this.getBillingSettings();
    const amounts = h.computeInvoiceAmounts(dto.subtotal, dto.ppnRate ?? cfg.ppnRate);
    const dueDate = dto.dueDate ? new Date(dto.dueDate) : h.addDays(new Date(), 7);
    const provider = dto.paymentProvider ?? 'MANUAL';

    let created = null;
    for (let i = 0; i < 3; i++) {
      const no = await this.generateInvoiceNumber(new Date(), cfg.invoicePrefix);
      try {
        const data = h.buildInvoiceCreateData(no, dto, amounts, dueDate, provider, key);
        created = await this.prisma.saasInvoice.create({ data });
        break;
      } catch (err) {
        if (h.isUniqueError(err, 'idempotency')) {
          const dup = await this.prisma.saasInvoice.findUnique({ where: { idempotencyKey: key } });
          if (dup) return dup;
        }
        if (h.isUniqueError(err, 'invoice_number') && i < 2) continue;
        throw err;
      }
    }
    if (!created) throw new BadRequestException('Gagal menghasilkan nomor invoice unik');

    if (provider === 'ZENY' && env.ZENY_SECRET_KEY.trim()) {
      const ck = await this.zenyGateway.createCheckout({
        id: created.id,
        invoiceNumber: created.invoiceNumber,
        totalAmount: amounts.totalAmount,
        schoolName: school.name,
        picEmail: school.picEmail,
        picPhone: school.picPhone,
        dueDate,
      });
      created = await this.prisma.saasInvoice.update({
        where: { id: created.id },
        data: { externalPaymentId: ck.externalPaymentId, paymentUrl: ck.paymentUrl },
      });
    }

    if (dto.sendWa !== false && school.picPhone) {
      const vars = h.invoiceCreatedVars(
        school,
        created.invoiceNumber,
        amounts.totalAmount,
        dueDate,
        cfg,
      );
      await this.tryWa(school.id, school.picPhone, 'invoice_created', vars);
    }
    await this.saAudit.log({
      superAdminId: actorId ?? null,
      schoolId: school.id,
      action: 'saas.invoice.create',
      entity: 'saas_invoice',
      entityId: created.id,
      after: { invoiceNumber: created.invoiceNumber, totalAmount: amounts.totalAmount },
    });
    return created;
  }

  async markPaid(
    invoiceId: string,
    dto: h.MarkInvoicePaidDto,
    actorId?: string | null,
    rawWebhook?: Prisma.InputJsonValue,
  ) {
    const result = await this.prisma.$transaction(async (tx) => {
      const inv = await tx.saasInvoice.findUnique({
        where: { id: invoiceId },
        include: { school: { select: { id: true, status: true } } },
      });
      if (!inv) throw new NotFoundException('Invoice tidak ditemukan');
      if (inv.status === 'VOID') throw new BadRequestException('Invoice VOID tidak dapat dilunasi');
      if (inv.status === 'PAID') return { invoice: inv, schoolId: inv.schoolId, alreadyPaid: true };

      const paidAt = dto.paidAt ? new Date(dto.paidAt) : new Date();
      const { count } = await tx.saasInvoice.updateMany({
        where: { id: invoiceId, status: { notIn: ['PAID', 'VOID'] } },
        data: h.buildMarkPaidData(dto, paidAt, actorId, rawWebhook),
      });
      if (count === 0) {
        const cur = await tx.saasInvoice.findUniqueOrThrow({ where: { id: invoiceId } });
        if (cur.status === 'PAID')
          return { invoice: cur, schoolId: cur.schoolId, alreadyPaid: true };
        throw new BadRequestException('Status invoice berubah sebelum sempat ditandai lunas');
      }

      await tx.saasSubscription.updateMany({
        where: inv.subscriptionId ? { id: inv.subscriptionId } : { schoolId: inv.schoolId },
        data: {
          status: 'ACTIVE',
          currentPeriodStart: inv.periodStart,
          currentPeriodEnd: inv.periodEnd,
        },
      });
      if (inv.school.status === 'SUSPENDED') {
        await tx.school.update({
          where: { id: inv.schoolId },
          data: { status: 'ACTIVE', suspendedReason: null, suspendedAt: null },
        });
      }

      const fresh = await tx.saasInvoice.findUniqueOrThrow({ where: { id: invoiceId } });
      await this.saAudit.log(
        {
          superAdminId: actorId ?? null,
          schoolId: inv.schoolId,
          action: 'saas.invoice.mark_paid',
          entity: 'saas_invoice',
          entityId: invoiceId,
          before: { status: inv.status },
          after: {
            status: 'PAID',
            paidAt: paidAt.toISOString(),
            paymentMethod: fresh.paymentMethod,
          },
        },
        tx,
      );
      return { invoice: fresh, schoolId: inv.schoolId, alreadyPaid: false };
    });

    if (!result.alreadyPaid) await this.syncService.syncSchoolModules(result.schoolId);
    return { invoice: result.invoice, alreadyPaid: result.alreadyPaid };
  }

  async voidInvoice(invoiceId: string, reason: string, actorId: string) {
    const inv = await this.prisma.saasInvoice.findUnique({ where: { id: invoiceId } });
    if (!inv) throw new NotFoundException('Invoice tidak ditemukan');
    if (inv.status === 'PAID') throw new BadRequestException('Invoice lunas tidak dapat di-VOID');
    if (inv.status === 'VOID') return inv;

    const updated = await this.prisma.saasInvoice.update({
      where: { id: invoiceId },
      data: { status: 'VOID', paymentNotes: reason.trim() },
    });
    await this.saAudit.log({
      superAdminId: actorId,
      schoolId: inv.schoolId,
      action: 'saas.invoice.void',
      entity: 'saas_invoice',
      entityId: invoiceId,
      before: { status: inv.status },
      after: { status: 'VOID', reason: reason.trim() },
    });
    return updated;
  }

  async remindInvoice(invoiceId: string, actorId: string) {
    const inv = await this.prisma.saasInvoice.findUnique({
      where: { id: invoiceId },
      include: { school: { select: h.SCHOOL_PIC_SELECT } },
    });
    if (!inv) throw new NotFoundException('Invoice tidak ditemukan');
    if (inv.status !== 'UNPAID')
      throw new BadRequestException('Pengingat hanya untuk invoice UNPAID');
    if (!inv.school.picPhone) throw new BadRequestException('Nomor WhatsApp PIC belum diisi');

    const cfg = await this.getBillingSettings();
    const vars = h.invoiceCreatedVars(
      inv.school,
      inv.invoiceNumber,
      Number(inv.totalAmount),
      inv.dueDate,
      cfg,
    );
    const outbox = await this.waOutbox.enqueueTemplate({
      schoolId: inv.schoolId,
      phone: inv.school.picPhone,
      templateKey: 'invoice_created',
      variables: vars,
    });
    await this.saAudit.log({
      superAdminId: actorId,
      schoolId: inv.schoolId,
      action: 'saas.invoice.remind',
      entity: 'saas_invoice',
      entityId: invoiceId,
      after: { outboxId: outbox.id },
    });
    return { queued: true, outboxId: outbox.id };
  }

  async createPaymentLink(invoiceId: string, actorId?: string | null) {
    const inv = await this.prisma.saasInvoice.findUnique({
      where: { id: invoiceId },
      include: { school: { select: { name: true, picEmail: true, picPhone: true } } },
    });
    if (!inv) throw new NotFoundException('Invoice tidak ditemukan');
    if (inv.status !== 'UNPAID') {
      throw new BadRequestException('Link pembayaran hanya untuk invoice UNPAID');
    }
    if (inv.paymentUrl) return h.toPaymentLinkResult(inv, true);

    const ck = await this.zenyGateway.createCheckout({
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      totalAmount: Number(inv.totalAmount),
      schoolName: inv.school.name,
      picEmail: inv.school.picEmail,
      picPhone: inv.school.picPhone,
      dueDate: inv.dueDate,
    });
    if (!ck.paymentUrl) {
      throw new BadRequestException('Payment gateway tidak mengembalikan URL pembayaran');
    }
    const updated = await this.prisma.saasInvoice.update({
      where: { id: inv.id },
      data: {
        paymentProvider: ck.provider,
        externalPaymentId: ck.externalPaymentId,
        paymentUrl: ck.paymentUrl,
      },
    });
    await this.saAudit.log({
      superAdminId: actorId ?? null,
      schoolId: inv.schoolId,
      action: 'saas.invoice.payment_link',
      entity: 'saas_invoice',
      entityId: inv.id,
      after: { paymentProvider: updated.paymentProvider, paymentUrl: updated.paymentUrl },
    });
    return h.toPaymentLinkResult(updated, false);
  }

  async listInvoices(query: h.ListInvoicesQueryDto): Promise<Paginated<unknown>> {
    const where = h.buildInvoiceWhere(query);
    const [rows, total] = await Promise.all([
      this.prisma.saasInvoice.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        ...toPrismaPage(query),
        include: h.INVOICE_LIST_INCLUDE,
      }),
      this.prisma.saasInvoice.count({ where }),
    ]);
    return paginated(rows, total, query);
  }

  async getInvoiceDetail(id: string) {
    const [invoice, billingInfo] = await Promise.all([
      this.prisma.saasInvoice.findUnique({ where: { id }, include: h.INVOICE_DETAIL_INCLUDE }),
      this.getBillingSettings(),
    ]);
    if (!invoice) throw new NotFoundException('Invoice tidak ditemukan');
    return { ...invoice, billingInfo };
  }

  async listSubscriptions(query: h.ListSubscriptionsQueryDto): Promise<Paginated<unknown>> {
    const where = h.buildSubscriptionWhere(query);
    const [rows, total] = await Promise.all([
      this.prisma.saasSubscription.findMany({
        where,
        orderBy: { currentPeriodEnd: 'asc' },
        ...toPrismaPage(query),
        include: h.SUBSCRIPTION_LIST_INCLUDE,
      }),
      this.prisma.saasSubscription.count({ where }),
    ]);
    const enriched = await Promise.all(
      rows.map(async (sub) => ({
        ...sub,
        activeStudents: await this.prisma.forSchool(sub.schoolId, (tx) =>
          tx.student.count({ where: { schoolId: sub.schoolId, status: 'ACTIVE' } }),
        ),
      })),
    );
    return paginated(enriched, total, query);
  }

  async runDailyBillingCycle(now = new Date()): Promise<h.DailyBillingResult> {
    const cfg = await this.getBillingSettings();
    const since7d = h.addDays(now, -7);
    const in7d = h.addDays(now, 7);
    const res: h.DailyBillingResult = {
      invoicesCreated: 0,
      remindersQueued: 0,
      markedPastDue: 0,
      suspendedCount: 0,
      domainAlerts: 0,
    };

    // 1. Auto-generate renewal invoice 7 days before currentPeriodEnd
    const renewing = await this.prisma.saasSubscription.findMany({
      where: { status: 'ACTIVE', school: NON_DEMO, currentPeriodEnd: { lte: in7d } },
      include: { plan: true },
    });
    for (const sub of renewing) {
      const key = `renewal:${sub.id}:${sub.currentPeriodEnd.toISOString()}`;
      const dup = await this.prisma.saasInvoice.findUnique({
        where: { idempotencyKey: key },
        select: { id: true },
      });
      if (dup) continue;
      await this.createInvoice(h.buildRenewalInvoiceDto(sub, key));
      res.invoicesCreated += 1;
    }

    // 2. H-7, H-3, H-1 WA reminders for UNPAID invoices & expiring TRIAL subs
    const [unpaid, trials] = await Promise.all([
      this.prisma.saasInvoice.findMany({
        where: { status: 'UNPAID', school: NON_DEMO, dueDate: { gte: now, lte: in7d } },
        include: { school: { select: h.SCHOOL_PIC_SELECT } },
      }),
      this.prisma.saasSubscription.findMany({
        where: { status: 'TRIAL', school: NON_DEMO, currentPeriodEnd: { gte: now, lte: in7d } },
        include: {
          school: { select: h.SCHOOL_PIC_SELECT },
          plan: { select: { monthlyPrice: true, yearlyPrice: true } },
        },
      }),
    ]);
    for (const [school, due, label, amt] of h.collectDueReminders(unpaid, trials)) {
      const tpl = school.picPhone ? h.pickReminderKey(due, now) : null;
      if (!tpl || (await this.hasWaSince(school.id, tpl, since7d))) continue;
      if (
        await this.tryWa(
          school.id,
          school.picPhone!,
          tpl,
          h.dueReminderVars(school, label, amt, due),
        )
      ) {
        res.remindersQueued += 1;
      }
    }

    const pastDue = await this.prisma.saasSubscription.updateMany({
      where: {
        status: { in: ['ACTIVE', 'TRIAL'] },
        school: NON_DEMO,
        currentPeriodEnd: { lt: now },
      },
      data: { status: 'PAST_DUE' },
    });
    res.markedPastDue = pastDue.count;

    if (cfg.autoSuspend) {
      const overdue = await this.prisma.saasSubscription.findMany({
        where: { status: 'PAST_DUE', autoSuspend: true, school: NON_DEMO },
        include: { school: { select: h.SCHOOL_PIC_SELECT } },
      });
      for (const sub of overdue) {
        if (
          now.getTime() <= h.addDays(sub.currentPeriodEnd, sub.graceDays ?? cfg.graceDays).getTime()
        )
          continue;
        await this.suspendSub(sub.id, sub.school, now);
        res.suspendedCount += 1;
      }
    }

    const domains = await this.prisma.school.findMany({
      where: {
        ...NON_DEMO,
        customDomain: { not: null },
        customDomainExpiresAt: { not: null, lte: h.addDays(now, 30) },
      },
      select: {
        id: true,
        name: true,
        customDomain: true,
        customDomainExpiresAt: true,
        picPhone: true,
      },
    });
    for (const s of domains) {
      if (!s.picPhone || !s.customDomain || !s.customDomainExpiresAt) continue;
      if (await this.hasWaSince(s.id, 'domain_expiring', since7d)) continue;
      const vars = h.domainExpiringVars({
        name: s.name,
        customDomain: s.customDomain,
        customDomainExpiresAt: s.customDomainExpiresAt,
      });
      if (await this.tryWa(s.id, s.picPhone, 'domain_expiring', vars)) res.domainAlerts += 1;
    }
    return res;
  }

  private async suspendSub(subId: string, school: SchoolPic, now: Date): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.saasSubscription.update({ where: { id: subId }, data: { status: 'SUSPENDED' } });
      await tx.school.update({
        where: { id: school.id },
        data: { status: 'SUSPENDED', suspendedReason: AUTO_SUSPEND_REASON, suspendedAt: now },
      });
      await this.saAudit.log(
        {
          schoolId: school.id,
          action: 'saas.subscription.auto_suspend',
          entity: 'saas_subscription',
          entityId: subId,
          before: { status: 'PAST_DUE' },
          after: { status: 'SUSPENDED', reason: AUTO_SUSPEND_REASON },
        },
        tx,
      );
    });
    await this.syncService.syncSchoolModules(school.id);
    if (school.picPhone) {
      await this.tryWa(
        school.id,
        school.picPhone,
        'school_suspended',
        h.suspendedVars(school, AUTO_SUSPEND_REASON),
      );
    }
  }

  private async hasWaSince(schoolId: string, templateKey: string, since: Date): Promise<boolean> {
    return (
      (await this.prisma.waOutbox.findFirst({
        where: { schoolId, templateKey, createdAt: { gte: since } },
        select: { id: true },
      })) !== null
    );
  }

  private async tryWa(
    schoolId: string,
    phone: string,
    templateKey: string,
    variables: Record<string, string>,
  ): Promise<boolean> {
    try {
      await this.waOutbox.enqueueTemplate({ schoolId, phone, templateKey, variables });
      return true;
    } catch (err) {
      this.logger.warn(
        `Skip WA ${templateKey}: ${err instanceof Error ? err.message : String(err)}`,
      );
      return false;
    }
  }
}
