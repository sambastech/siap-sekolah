import type { PrismaClient, SubscriptionStatus } from '../generated/prisma/client.js';
import { MODULES, type ModuleKey } from '../modules/access/permissions/permissions.js';
import { AuditService } from '../modules/audit/logs/audit.service.js';
import { endOfDayExclusive } from './dates.js';
import { BootstrapError } from './errors.js';
import { defaultModuleConfig } from './school.js';

export type SubscriptionAction =
  { type: 'extend'; to: string } | { type: 'suspend' } | { type: 'cancel' } | { type: 'activate' };

export interface SubscriptionState {
  status: SubscriptionStatus;
  startsAt: Date;
  endsAt: Date | null;
}

export interface SubscriptionChangeResult {
  schoolId: string;
  schoolName: string;
  moduleKey: ModuleKey;
  created: boolean;
  before: SubscriptionState | null;
  after: SubscriptionState;
  activeNow: boolean;
  moduleEnabled: boolean;
}

const PAID_MODULES = new Set<string>(MODULES.map((m) => m.key).filter((k) => k !== 'core'));

const stateOf = (s: SubscriptionState): SubscriptionState => ({
  status: s.status,
  startsAt: s.startsAt,
  endsAt: s.endsAt,
});

export async function changeSubscription(
  prisma: PrismaClient,
  input: { schoolSlug: string; moduleKey: string; action: SubscriptionAction },
): Promise<SubscriptionChangeResult> {
  if (input.moduleKey === 'core') {
    throw new BootstrapError('Modul core selalu aktif dan tidak memakai langganan');
  }
  if (!PAID_MODULES.has(input.moduleKey)) {
    throw new BootstrapError(
      `Modul tidak dikenal: ${input.moduleKey}. Pilihan: ${[...PAID_MODULES].join(', ')}`,
    );
  }
  const moduleKey = input.moduleKey as ModuleKey;
  const audit = new AuditService();

  return prisma.$transaction(async (tx) => {
    const school = await tx.school.findUnique({ where: { slug: input.schoolSlug.trim() } });
    if (!school)
      throw new BootstrapError(`Sekolah dengan slug "${input.schoolSlug}" tidak ditemukan`);
    const schoolId = school.id;
    await tx.$executeRaw`SELECT set_config('app.school_id', ${schoolId}, true)`;
    const now = new Date();

    const current = await tx.schoolSubscription.findFirst({
      where: { schoolId, moduleKey },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    });

    const action = input.action;
    const endsAtFor = (to: string) => endOfDayExclusive(to, school.timezone, '--extend-to');

    let created = false;
    let after: SubscriptionState;
    let subscriptionId: string;
    if (!current) {
      if (action.type === 'suspend' || action.type === 'cancel') {
        throw new BootstrapError(`Sekolah ini belum berlangganan modul ${moduleKey}`);
      }
      const endsAt = action.type === 'extend' ? endsAtFor(action.to) : null;
      if (endsAt && endsAt.getTime() <= now.getTime()) {
        throw new BootstrapError('--extend-to untuk langganan baru harus tanggal mendatang');
      }
      const row = await tx.schoolSubscription.create({
        data: { schoolId, moduleKey, status: 'ACTIVE', startsAt: now, endsAt },
      });
      subscriptionId = row.id;
      after = stateOf(row);
      created = true;
    } else {
      const data: { status?: SubscriptionStatus; endsAt?: Date } = {};
      if (action.type === 'extend') {
        data.endsAt = endsAtFor(action.to);
        if (data.endsAt.getTime() <= current.startsAt.getTime()) {
          throw new BootstrapError('--extend-to harus setelah tanggal mulai langganan');
        }
      } else if (action.type === 'suspend') data.status = 'SUSPENDED';
      else if (action.type === 'cancel') data.status = 'CANCELLED';
      else data.status = 'ACTIVE';
      subscriptionId = current.id;
      after = stateOf(await tx.schoolSubscription.update({ where: { id: current.id }, data }));
    }

    const moduleRow = await tx.schoolModule.upsert({
      where: { schoolId_moduleKey: { schoolId, moduleKey } },
      update: {},
      create: { schoolId, moduleKey, enabled: true, config: defaultModuleConfig(moduleKey) },
      select: { enabled: true },
    });

    const before = current ? stateOf(current) : null;
    await audit.log(tx, {
      schoolId,
      userId: null,
      action: 'system.subscription.update',
      entity: 'school_subscription',
      entityId: subscriptionId,
      before,
      after: { ...after, moduleKey, action: action.type },
    });

    const activeNow =
      after.status === 'ACTIVE' &&
      after.startsAt.getTime() <= now.getTime() &&
      (after.endsAt === null || after.endsAt.getTime() > now.getTime());

    return {
      schoolId,
      schoolName: school.name,
      moduleKey,
      created,
      before,
      after,
      activeNow,
      moduleEnabled: moduleRow.enabled,
    };
  });
}
