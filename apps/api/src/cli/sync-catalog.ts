import { formatCatalogSummary, syncCatalog } from '../bootstrap/catalog.js';
import { ensureSaasDefaults } from '../modules/superadmin/shared/saas-defaults.js';
import { parseCliArgs, runCli } from './run.js';

const USAGE = 'Pemakaian: node dist/cli/sync-catalog.js';

await runCli(USAGE, async (prisma) => {
  parseCliArgs({});
  console.log(formatCatalogSummary(await syncCatalog(prisma)));
  await ensureSaasDefaults(prisma);
  console.log('Default paket SaaS, template WA, dan app_settings tersinkron.');
});
