import { changeSubscription, type SubscriptionAction } from '../bootstrap/subscription.js';
import { parseCliArgs, runCli, UsageError } from './run.js';

const USAGE = `Pemakaian: node dist/cli/subscription.js --school <slug> --module <key>
  (--extend-to YYYY-MM-DD | --suspend | --cancel | --activate)

  --extend-to: tanggal terakhir aktif (inklusif, waktu sekolah); status tidak diubah.
  --suspend / --cancel: status SUSPENDED / CANCELLED (modul langsung tidak aktif).
  --activate: status ACTIVE (membuat langganan tanpa batas bila belum ada).`;

const fmt = (d: Date | null) => (d ? d.toISOString() : 'tanpa batas');

await runCli(USAGE, async (prisma) => {
  const args = parseCliArgs({
    school: { type: 'string' },
    module: { type: 'string' },
    'extend-to': { type: 'string' },
    suspend: { type: 'boolean' },
    cancel: { type: 'boolean' },
    activate: { type: 'boolean' },
  });
  if (!args.school || !args.module) throw new UsageError('--school dan --module wajib diisi');

  const actions: SubscriptionAction[] = [];
  if (args['extend-to'] !== undefined) actions.push({ type: 'extend', to: args['extend-to'] });
  if (args.suspend) actions.push({ type: 'suspend' });
  if (args.cancel) actions.push({ type: 'cancel' });
  if (args.activate) actions.push({ type: 'activate' });
  if (actions.length !== 1) {
    throw new UsageError('Pilih tepat satu: --extend-to, --suspend, --cancel, atau --activate');
  }

  const r = await changeSubscription(prisma, {
    schoolSlug: args.school,
    moduleKey: args.module,
    action: actions[0],
  });
  console.log(`Langganan ${r.moduleKey} untuk ${r.schoolName} ${r.created ? 'dibuat' : 'diubah'}.`);
  if (r.before) {
    console.log(`  Sebelum : ${r.before.status}, berakhir ${fmt(r.before.endsAt)}`);
  }
  console.log(`  Sesudah : ${r.after.status}, berakhir ${fmt(r.after.endsAt)}`);
  console.log(`  Aktif sekarang: ${r.activeNow ? 'ya' : 'tidak'}`);
  if (!r.moduleEnabled) {
    console.log('  Catatan: modul dinonaktifkan admin sekolah (Pengaturan → Modul).');
  }
});
