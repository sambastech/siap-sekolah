import { BadRequestException, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { PrismaService } from '../../../prisma/prisma.service.js';
import { dec, round2, ZERO, type Decimal } from '../shared/money.js';
import { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';

const moneyStringSchema = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/, 'Nominal harus angka non-negatif maksimal 2 desimal');

export const financeConfigSchema = z.object({
  allowInstallment: z.boolean().default(true),
  minInstallment: moneyStringSchema.default('50000'),
  autoAllocate: z.boolean().default(true),
  dueDay: z.number().int().min(1).max(28).default(10),
  lateFee: z
    .object({
      type: z.enum(['NONE', 'FLAT', 'DAILY']).default('NONE'),
      amount: moneyStringSchema.default('0'),
    })
    .default({ type: 'NONE', amount: '0' }),
  methods: z
    .array(z.enum(['CASH', 'TRANSFER']))
    .min(1)
    .default(['CASH', 'TRANSFER']),
  voidRequiresApproval: z.boolean().default(true),
  allowSelfVoidApproval: z.boolean().default(false),
  invoiceNumberFormat: z.string().trim().min(3).max(60).default('INV/{YYYY}/{MM}/{0001}'),
  receiptNumberFormat: z.string().trim().min(3).max(60).default('KW/{YYYY}/{0001}'),
});

export type FinanceConfig = z.infer<typeof financeConfigSchema>;

export const DEFAULT_FINANCE_CONFIG: FinanceConfig = financeConfigSchema.parse({});

export function parseFinanceConfig(raw: unknown): FinanceConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_FINANCE_CONFIG;
  const parsed = financeConfigSchema.safeParse(raw);
  return parsed.success ? parsed.data : DEFAULT_FINANCE_CONFIG;
}

export function calculateLateFee(config: FinanceConfig['lateFee'], daysOverdue: number): Decimal {
  if (daysOverdue <= 0 || config.type === 'NONE') return ZERO;
  const rate = dec(config.amount);
  if (config.type === 'FLAT') return round2(rate);
  return round2(rate.mul(daysOverdue));
}

@Injectable()
export class FinanceConfigService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async getForSchool(schoolId: string): Promise<FinanceConfig> {
    const mod = await this.prisma.schoolModule.findUnique({
      where: { schoolId_moduleKey: { schoolId, moduleKey: 'finance' } },
      select: { config: true },
    });
    return parseFinanceConfig(mod?.config);
  }

  async updateForSchool(access: Access, body: unknown): Promise<FinanceConfig> {
    const parsed = financeConfigSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Pengaturan keuangan tidak valid',
        details: parsed.error.issues.map((i) => ({
          field: i.path.join('.') || 'config',
          messages: [i.message],
        })),
      });
    }

    const nextConfig = parsed.data;
    const before = await this.getForSchool(access.schoolId);

    await this.prisma.$transaction(async (tx) => {
      await tx.schoolModule.update({
        where: { schoolId_moduleKey: { schoolId: access.schoolId, moduleKey: 'finance' } },
        data: { config: nextConfig },
      });
      await this.audit.logAccess(tx, access, {
        action: 'finance.settings.update',
        entity: 'school_module',
        entityId: 'finance',
        before,
        after: nextConfig,
      });
    });

    return nextConfig;
  }
}
