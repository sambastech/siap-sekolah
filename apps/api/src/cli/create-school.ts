import { bootstrapSchool } from '../bootstrap/school.js';
import { parseCliArgs, runCli, UsageError } from './run.js';

const USAGE = `Pemakaian: node dist/cli/create-school.js --name <nama> --slug <slug> --timezone <IANA>
  --modules core,finance[,blog] --admin-email <email> --admin-name <nama>
  [--npsn <8 digit>] [--institution-type tk|sd|smp|sma|smk|ra|mi|mts|ma|mak]
  [--starts-at YYYY-MM-DD] [--ends-at YYYY-MM-DD] [--custom-domain <domain>]

  --ends-at bersifat inklusif (langganan aktif sampai akhir hari itu, waktu sekolah).`;

await runCli(USAGE, async (prisma) => {
  const args = parseCliArgs({
    name: { type: 'string' },
    slug: { type: 'string' },
    timezone: { type: 'string' },
    npsn: { type: 'string' },
    'institution-type': { type: 'string' },
    modules: { type: 'string' },
    'admin-email': { type: 'string' },
    'admin-name': { type: 'string' },
    'starts-at': { type: 'string' },
    'ends-at': { type: 'string' },
    'custom-domain': { type: 'string' },
  });
  const required = ['name', 'slug', 'timezone', 'modules', 'admin-email', 'admin-name'] as const;
  const missing = required.filter((k) => !args[k]);
  if (missing.length > 0) {
    throw new UsageError(`Argumen wajib belum diisi: ${missing.map((k) => `--${k}`).join(', ')}`);
  }

  const result = await bootstrapSchool(prisma, {
    name: args.name!,
    slug: args.slug!,
    timezone: args.timezone!,
    npsn: args.npsn,
    institutionType: args['institution-type'],
    modules: args
      .modules!.split(',')
      .map((m) => m.trim())
      .filter(Boolean),
    adminEmail: args['admin-email']!,
    adminName: args['admin-name']!,
    startsAt: args['starts-at'],
    endsAt: args['ends-at'],
    customDomain: args['custom-domain'],
  });

  console.log('Sekolah dibuat.');
  console.log(`  Sekolah   : ${result.name} (slug ${result.slug}, id ${result.schoolId})`);
  console.log(`  Modul     : ${result.modules.join(', ')}`);
  console.log(
    `  Langganan : mulai ${result.startsAt.toISOString()}, ` +
      `berakhir ${result.endsAt ? `${result.endsAt.toISOString()} (eksklusif)` : 'tanpa batas'}`,
  );
  console.log(`  Admin     : ${result.adminEmail}`);
  console.log('');
  console.log(`  Kata sandi sementara: ${result.temporaryPassword}`);
  console.log('  Catat sekarang: sandi ini hanya ditampilkan SEKALI dan wajib diganti saat masuk.');
});
