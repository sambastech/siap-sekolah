import { PrismaPg } from '@prisma/adapter-pg';
import { z } from 'zod';
import { formatCatalogSummary, syncCatalog } from '../src/bootstrap/catalog.js';
import { bootstrapSchool } from '../src/bootstrap/school.js';
import { assertSeedTarget } from '../src/bootstrap/seed-guard.js';
import { env } from '../src/config/env.js';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { MODULES } from '../src/modules/access/permissions/permissions.js';
import { hashPassword } from '../src/modules/auth/session/password.js';

const seedEnvSchema = z.object({
  SEED_ADMIN_EMAIL: z.string().trim().toLowerCase().pipe(z.email()),
  SEED_ADMIN_PASSWORD: z.string().min(1),
});

const SCHOOL = {
  name: 'SMK Contoh',
  slug: 'smk-contoh',
  timezone: 'Asia/Jakarta',
  primaryColor: '#1e3a8a',
  accentColor: '#fbbf24',
};

function readSeedEnv(): z.infer<typeof seedEnvSchema> {
  const result = seedEnvSchema.safeParse(process.env);
  if (!result.success) {
    const details = result.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD wajib diisi dengan benar: ${details}`);
  }
  return result.data;
}

async function main(): Promise<void> {
  const dbName = assertSeedTarget('seed', env);
  const seedEnv = readSeedEnv();

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: env.MIGRATION_DATABASE_URL ?? env.DATABASE_URL }),
  });
  try {
    console.log(`Seed ke database "${dbName}".`);
    console.log(formatCatalogSummary(await syncCatalog(prisma)));

    const existing = await prisma.school.findFirst({
      where: { OR: [{ slug: SCHOOL.slug }, { name: SCHOOL.name }] },
    });
    if (existing) {
      console.log(`  Sekolah     : ${SCHOOL.name} (${existing.id}) sudah ada`);
      if (process.env.DEMO_MODE === 'true') {
        const passwordHash = await hashPassword(seedEnv.SEED_ADMIN_PASSWORD);
        const existingAdmin = await prisma.user.findUnique({
          where: { email: seedEnv.SEED_ADMIN_EMAIL },
        });
        if (existingAdmin) {
          await prisma.user.update({
            where: { id: existingAdmin.id },
            data: { passwordHash, status: 'ACTIVE', mustChangePassword: false },
          });
          console.log(`  Admin demo  : ${seedEnv.SEED_ADMIN_EMAIL} (sandi disinkronkan)`);
        }
      }
      return;
    }

    const result = await bootstrapSchool(prisma, {
      name: SCHOOL.name,
      slug: SCHOOL.slug,
      timezone: SCHOOL.timezone,
      modules: MODULES.map((m) => m.key),
      adminEmail: seedEnv.SEED_ADMIN_EMAIL,
      adminName: 'Admin Sekolah',
      adminPassword: seedEnv.SEED_ADMIN_PASSWORD,
    });
    await prisma.school.update({
      where: { id: result.schoolId },
      data: { primaryColor: SCHOOL.primaryColor, accentColor: SCHOOL.accentColor },
    });
    console.log(`  Sekolah     : ${SCHOOL.name} (${result.schoolId}) dibuat`);
    console.log(`  Admin       : ${result.adminEmail} dibuat`);
    console.log(`  Modul       : ${result.modules.join(', ')}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
