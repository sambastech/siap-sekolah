import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsIn,
  IsISO8601,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { PaginationQueryDto } from '../../../../common/pagination/index.js';
import {
  SaasInvoiceStatus,
  SaasSubscriptionStatus,
  type Prisma,
} from '../../../../generated/prisma/client.js';
import { DAY_MS } from '../../../platform/insights/analytics-months.js';
import { DEFAULT_APP_SETTINGS } from '../../shared/saas-defaults.js';

export class CreateSaasInvoiceDto {
  @IsUUID()
  schoolId!: string;

  @IsOptional()
  @IsUUID()
  subscriptionId?: string;

  @IsISO8601()
  periodStart!: string;

  @IsISO8601()
  periodEnd!: string;

  @IsOptional()
  @IsISO8601()
  dueDate?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  subtotal!: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  ppnRate?: number;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  idempotencyKey?: string;

  @IsOptional()
  @IsBoolean()
  sendWa?: boolean;

  @IsOptional()
  @IsIn(['MANUAL', 'ZENY'])
  paymentProvider?: 'MANUAL' | 'ZENY';
}

export class MarkInvoicePaidDto {
  @IsOptional()
  @IsISO8601()
  paidAt?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  paymentMethod?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  paymentNotes?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  paymentProofPath?: string;
}

export class VoidInvoiceDto {
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason!: string;
}

export class ListInvoicesQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(SaasInvoiceStatus)
  status?: SaasInvoiceStatus;

  @IsOptional()
  @IsUUID()
  schoolId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}

export class ListSubscriptionsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(SaasSubscriptionStatus)
  status?: SaasSubscriptionStatus;

  @IsOptional()
  @IsUUID()
  planId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}

export interface BillingSettings {
  ppnRate: number;
  graceDays: number;
  invoicePrefix: string;
  autoSuspend: boolean;
  bankName: string;
  bankAccountNumber: string;
  bankAccountName: string;
  companyName: string;
  companyAddress: string;
}

export interface InvoiceAmounts {
  subtotal: number;
  ppnRate: number;
  ppnAmount: number;
  totalAmount: number;
}

export interface DailyBillingResult {
  invoicesCreated: number;
  remindersQueued: number;
  markedPastDue: number;
  suspendedCount: number;
  domainAlerts: number;
}

export function computeInvoiceAmounts(subtotal: number, ppnRate: number): InvoiceAmounts {
  const cleanSub = Math.max(0, Math.round(subtotal));
  const cleanRate = Math.max(0, Math.min(100, Number(ppnRate) || 0));
  const ppnAmount = Math.round((cleanSub * cleanRate) / 100);
  return { subtotal: cleanSub, ppnRate: cleanRate, ppnAmount, totalAmount: cleanSub + ppnAmount };
}

export function resolveBillingSettings(rawValue: unknown): BillingSettings {
  const def = DEFAULT_APP_SETTINGS.billing as BillingSettings;
  const raw =
    rawValue && typeof rawValue === 'object' ? (rawValue as Partial<BillingSettings>) : {};
  const str = (v: unknown, fb: string) => (typeof v === 'string' && v.trim() ? v.trim() : fb);
  return {
    ppnRate: typeof raw.ppnRate === 'number' ? raw.ppnRate : def.ppnRate,
    graceDays: typeof raw.graceDays === 'number' ? raw.graceDays : def.graceDays,
    invoicePrefix: str(raw.invoicePrefix, def.invoicePrefix).toUpperCase(),
    autoSuspend: typeof raw.autoSuspend === 'boolean' ? raw.autoSuspend : def.autoSuspend,
    bankName: str(raw.bankName, def.bankName),
    bankAccountNumber: str(raw.bankAccountNumber, def.bankAccountNumber),
    bankAccountName: str(raw.bankAccountName, def.bankAccountName),
    companyName: str(raw.companyName, def.companyName),
    companyAddress: str(raw.companyAddress, def.companyAddress),
  };
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

export function addMonths(date: Date, months: number): Date {
  const d = new Date(date.getTime());
  d.setUTCMonth(d.getUTCMonth() + months);
  return d;
}

export function formatIdr(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`;
}

export function formatDateId(date: Date): string {
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  });
}

export function subPrice(sub: {
  billingCycle: 'MONTHLY' | 'YEARLY';
  priceAmount: unknown;
  plan: { monthlyPrice: unknown; yearlyPrice: unknown };
}): number {
  const override = Number(sub.priceAmount);
  if (override > 0) return override;
  return Number(sub.billingCycle === 'YEARLY' ? sub.plan.yearlyPrice : sub.plan.monthlyPrice);
}

export function isUniqueError(error: unknown, fieldHint?: string): boolean {
  if (!error || typeof error !== 'object' || (error as { code?: unknown }).code !== 'P2002') {
    return false;
  }
  if (!fieldHint) return true;
  return JSON.stringify((error as { meta?: unknown }).meta ?? '')
    .toLowerCase()
    .includes(fieldHint.toLowerCase());
}

export function invoiceCreatedVars(
  school: { name: string; picName: string | null },
  invoiceNumber: string,
  total: number,
  dueDate: Date,
  s: BillingSettings,
): Record<string, string> {
  return {
    school_name: school.name,
    pic_name: school.picName || 'Admin Sekolah',
    invoice_number: invoiceNumber,
    total: formatIdr(total),
    due_date: formatDateId(dueDate),
    bank_info: `${s.bankName} ${s.bankAccountNumber} a.n. ${s.bankAccountName}`,
  };
}

export function dueReminderVars(
  school: { name: string; picName: string | null },
  invoiceNumber: string,
  total: number,
  dueDate: Date,
): Record<string, string> {
  return {
    school_name: school.name,
    pic_name: school.picName || 'Admin Sekolah',
    invoice_number: invoiceNumber,
    total: formatIdr(total),
    due_date: formatDateId(dueDate),
  };
}

export function suspendedVars(
  school: { name: string; picName: string | null },
  reason: string,
): Record<string, string> {
  return {
    school_name: school.name,
    pic_name: school.picName || 'Admin Sekolah',
    reason,
  };
}

export function domainExpiringVars(school: {
  name: string;
  customDomain: string;
  customDomainExpiresAt: Date;
}): Record<string, string> {
  return {
    school_name: school.name,
    custom_domain: school.customDomain,
    expires_at: formatDateId(school.customDomainExpiresAt),
  };
}

export function pickReminderKey(dueDate: Date, now: Date): string | null {
  const daysLeft = Math.ceil((dueDate.getTime() - now.getTime()) / DAY_MS);
  if (daysLeft <= 1) return 'billing_remind_h1';
  if (daysLeft <= 3) return 'billing_remind_h3';
  if (daysLeft <= 7) return 'billing_remind_h7';
  return null;
}

export function buildInvoiceWhere(query: ListInvoicesQueryDto): Prisma.SaasInvoiceWhereInput {
  const s = query.search?.trim();
  return {
    ...(query.status ? { status: query.status } : {}),
    ...(query.schoolId ? { schoolId: query.schoolId } : {}),
    ...(s
      ? {
          OR: [
            { invoiceNumber: { contains: s, mode: 'insensitive' } },
            { school: { name: { contains: s, mode: 'insensitive' } } },
          ],
        }
      : {}),
  };
}

export function buildSubscriptionWhere(
  query: ListSubscriptionsQueryDto,
): Prisma.SaasSubscriptionWhereInput {
  const s = query.search?.trim();
  return {
    ...(query.status ? { status: query.status } : {}),
    ...(query.planId ? { planId: query.planId } : {}),
    ...(s
      ? {
          school: {
            OR: [
              { name: { contains: s, mode: 'insensitive' } },
              { slug: { contains: s, mode: 'insensitive' } },
            ],
          },
        }
      : {}),
  };
}

export const SCHOOL_PIC_SELECT = { id: true, name: true, picName: true, picPhone: true } as const;

export const INVOICE_LIST_INCLUDE = {
  school: { select: { ...SCHOOL_PIC_SELECT, slug: true } },
  subscription: {
    select: { id: true, billingCycle: true, plan: { select: { code: true, name: true } } },
  },
} as const;

export const INVOICE_DETAIL_INCLUDE = {
  school: {
    select: {
      ...SCHOOL_PIC_SELECT,
      slug: true,
      npsn: true,
      institutionType: true,
      customDomain: true,
      picEmail: true,
    },
  },
  subscription: {
    select: {
      id: true,
      billingCycle: true,
      status: true,
      plan: { select: { id: true, code: true, name: true } },
    },
  },
  markedPaidBySa: { select: { id: true, name: true, email: true } },
  paymentEvents: { orderBy: { processedAt: 'desc' as const }, take: 10 },
} as const;

export const SUBSCRIPTION_LIST_INCLUDE = {
  school: {
    select: { id: true, name: true, slug: true, status: true, isDemo: true, picPhone: true },
  },
  plan: { select: { id: true, code: true, name: true, maxStudents: true } },
} as const;

export function buildInvoiceCreateData(
  invoiceNumber: string,
  dto: CreateSaasInvoiceDto,
  amounts: InvoiceAmounts,
  dueDate: Date,
  provider: 'MANUAL' | 'ZENY',
  idempotencyKey: string,
): Prisma.SaasInvoiceUncheckedCreateInput {
  return {
    invoiceNumber,
    schoolId: dto.schoolId,
    subscriptionId: dto.subscriptionId ?? null,
    periodStart: new Date(dto.periodStart),
    periodEnd: new Date(dto.periodEnd),
    ...amounts,
    status: 'UNPAID',
    dueDate,
    paymentProvider: provider,
    idempotencyKey,
  };
}

export function buildMarkPaidData(
  dto: MarkInvoicePaidDto,
  paidAt: Date,
  actorId?: string | null,
  rawWebhookPayload?: Prisma.InputJsonValue,
): Prisma.SaasInvoiceUncheckedUpdateManyInput {
  return {
    status: 'PAID',
    paidAt,
    paymentMethod: dto.paymentMethod ?? 'TRANSFER',
    paymentNotes: dto.paymentNotes ?? null,
    paymentProofPath: dto.paymentProofPath ?? undefined,
    markedPaidBySaId: actorId ?? null,
    ...(rawWebhookPayload !== undefined ? { rawWebhookPayload } : {}),
  };
}

export function buildRenewalInvoiceDto(
  sub: {
    id: string;
    schoolId: string;
    billingCycle: 'MONTHLY' | 'YEARLY';
    priceAmount: unknown;
    currentPeriodEnd: Date;
    plan: { monthlyPrice: unknown; yearlyPrice: unknown };
  },
  idempotencyKey: string,
): CreateSaasInvoiceDto {
  const nextEnd = addMonths(sub.currentPeriodEnd, sub.billingCycle === 'YEARLY' ? 12 : 1);
  return {
    schoolId: sub.schoolId,
    subscriptionId: sub.id,
    periodStart: sub.currentPeriodEnd.toISOString(),
    periodEnd: nextEnd.toISOString(),
    dueDate: sub.currentPeriodEnd.toISOString(),
    subtotal: subPrice(sub),
    idempotencyKey,
    sendWa: true,
  };
}

export function toPaymentLinkResult(
  inv: {
    id: string;
    invoiceNumber: string;
    paymentProvider: string;
    externalPaymentId: string | null;
    paymentUrl: string | null;
  },
  reused: boolean,
) {
  return {
    id: inv.id,
    invoiceNumber: inv.invoiceNumber,
    paymentProvider: inv.paymentProvider,
    externalPaymentId: inv.externalPaymentId,
    paymentUrl: inv.paymentUrl,
    reused,
  };
}

export type DueReminderTuple<S> = [S, Date, string, number];

export function collectDueReminders<S>(
  unpaid: Array<{ school: S; dueDate: Date; invoiceNumber: string; totalAmount: unknown }>,
  trials: Array<{
    school: S;
    currentPeriodEnd: Date;
    billingCycle: 'MONTHLY' | 'YEARLY';
    priceAmount: unknown;
    plan: { monthlyPrice: unknown; yearlyPrice: unknown };
  }>,
): Array<DueReminderTuple<S>> {
  return [
    ...unpaid.map((i): DueReminderTuple<S> => [
      i.school,
      i.dueDate,
      i.invoiceNumber,
      Number(i.totalAmount),
    ]),
    ...trials.map((t): DueReminderTuple<S> => [t.school, t.currentPeriodEnd, 'TRIAL', subPrice(t)]),
  ];
}
