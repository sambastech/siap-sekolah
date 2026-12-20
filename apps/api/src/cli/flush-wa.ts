import { attachRlsExtension, type PrismaService } from '../prisma/prisma.service.js';
import { SaAuditService } from '../modules/superadmin/shared/sa-audit.service.js';
import { WaOutboxService } from '../modules/superadmin/whatsapp/wa-outbox.service.js';
import { FonnteWaSender, LogWaSender } from '../modules/superadmin/whatsapp/wa-sender.interface.js';
import { parseCliArgs, runCli, UsageError } from './run.js';

const USAGE = `Pemakaian: pnpm saas:wa-flush [--limit <jumlah>]

  Mengirim antrean pesan WhatsApp PENDING/FAILED yang siap dikirim (default limit 50).`;

await runCli(USAGE, async (rawPrisma) => {
  const args = parseCliArgs({
    limit: { type: 'string' },
  });

  let limit = 50;
  if (args.limit !== undefined) {
    const parsed = Number(args.limit);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
      throw new UsageError('--limit harus bilangan bulat antara 1 sampai 100');
    }
    limit = parsed;
  }

  const prisma = attachRlsExtension(rawPrisma) as unknown as PrismaService;
  const saAudit = new SaAuditService(prisma);
  const waOutbox = new WaOutboxService(prisma, saAudit, new FonnteWaSender(), new LogWaSender());

  const res = await waOutbox.flushPending(limit);
  console.log(`WA outbox flush selesai (mode=${res.mode}):`);
  console.log(`  Diambil  : ${res.claimed}`);
  console.log(`  Terkirim : ${res.sent}`);
  console.log(`  Gagal    : ${res.failed}`);
});
