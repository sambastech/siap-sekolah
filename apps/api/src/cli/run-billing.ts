import { attachRlsExtension, type PrismaService } from '../prisma/prisma.service.js';
import { ZenyPaymentGateway } from '../modules/superadmin/billing/payment-gateway.port.js';
import { SaBillingService } from '../modules/superadmin/billing/sa-billing.service.js';
import { SaSubscriptionSyncService } from '../modules/superadmin/plans/sa-subscription-sync.service.js';
import { SaAuditService } from '../modules/superadmin/shared/sa-audit.service.js';
import { WaOutboxService } from '../modules/superadmin/whatsapp/wa-outbox.service.js';
import { FonnteWaSender, LogWaSender } from '../modules/superadmin/whatsapp/wa-sender.interface.js';
import { parseCliArgs, runCli, UsageError } from './run.js';

const USAGE = `Pemakaian: pnpm saas:billing [--date YYYY-MM-DD]

  Menjalankan siklus billing harian SaaS secara idempoten:
  1. Generate invoice perpanjangan H-7 sebelum currentPeriodEnd
  2. Antrekan pengingat WA H-7, H-3, H-1 (invoice UNPAID & trial)
  3. Ubah langganan kedaluwarsa menjadi PAST_DUE
  4. Auto-suspend sekolah melewati masa tenggang (graceDays)
  5. Pengingat domain .sch.id berakhir <= 30 hari`;

await runCli(USAGE, async (rawPrisma) => {
  const args = parseCliArgs({
    date: { type: 'string' },
  });

  let now = new Date();
  if (args.date) {
    const parsed = new Date(args.date);
    if (Number.isNaN(parsed.getTime())) {
      throw new UsageError(`Format --date tidak valid: ${args.date}`);
    }
    now = parsed;
  }

  const prisma = attachRlsExtension(rawPrisma) as unknown as PrismaService;
  const saAudit = new SaAuditService(prisma);
  const waOutbox = new WaOutboxService(prisma, saAudit, new FonnteWaSender(), new LogWaSender());
  const syncService = new SaSubscriptionSyncService(prisma, saAudit);
  const zenyGateway = new ZenyPaymentGateway();
  const billing = new SaBillingService(prisma, saAudit, waOutbox, syncService, zenyGateway);

  const res = await billing.runDailyBillingCycle(now);
  console.log(`Siklus billing harian selesai (${now.toISOString()}):`);
  console.log(`  Invoice perpanjangan dibuat : ${res.invoicesCreated}`);
  console.log(`  Pengingat WA diantrekan     : ${res.remindersQueued}`);
  console.log(`  Ditandai PAST_DUE           : ${res.markedPastDue}`);
  console.log(`  Ditangguhkan otomatis       : ${res.suspendedCount}`);
  console.log(`  Peringatan domain .sch.id   : ${res.domainAlerts}`);
});
