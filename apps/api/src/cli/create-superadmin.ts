import { PrismaPg } from '@prisma/adapter-pg';
import { env } from '../config/env.js';
import { PrismaClient } from '../generated/prisma/client.js';
import {
  generateTemporaryPassword,
  hashPassword,
  passwordPolicyError,
} from '../modules/auth/session/password.js';
import {
  buildOtpAuthUri,
  encryptSecret,
  generateTotpSecret,
} from '../modules/superadmin/shared/sa-totp.js';
import { parseCliArgs, UsageError } from './run.js';

const USAGE = `Pemakaian: pnpm sa:create --email <email> --name <nama> [--password <sandi>]`;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function main(): Promise<void> {
  const args = parseCliArgs({
    email: { type: 'string' },
    name: { type: 'string' },
    password: { type: 'string' },
  });

  const email = args.email?.trim().toLowerCase() ?? '';
  const name = args.name?.trim() ?? '';
  if (!email || !name) {
    throw new UsageError('Argumen wajib belum diisi: --email dan --name');
  }
  if (!EMAIL_RE.test(email)) {
    throw new UsageError(`Format email tidak valid: ${email}`);
  }

  const rawPassword = args.password?.trim() || generateTemporaryPassword(email);
  const policy = passwordPolicyError(rawPassword, { email });
  if (policy) {
    throw new UsageError(`Kata sandi tidak memenuhi syarat: ${policy}`);
  }

  const connectionString = env.MIGRATION_DATABASE_URL ?? env.DATABASE_URL;
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

  try {
    const existing = await prisma.superAdmin.findUnique({
      where: { email },
      select: { id: true },
    });
    const passwordHash = await hashPassword(rawPassword);
    const totpSecret = generateTotpSecret();
    const totpSecretEnc = encryptSecret(totpSecret);
    const otpAuthUri = buildOtpAuthUri(email, totpSecret);

    const record = await prisma.superAdmin.upsert({
      where: { email },
      create: {
        email,
        name,
        passwordHash,
        totpSecretEnc,
        totpEnabled: true,
        status: 'ACTIVE',
      },
      update: {
        name,
        passwordHash,
        totpSecretEnc,
        totpEnabled: true,
        status: 'ACTIVE',
      },
      select: { id: true, email: true, name: true },
    });

    if (existing) {
      await prisma.superAdminSession.deleteMany({ where: { superAdminId: record.id } });
    }

    console.log(existing ? 'Super Admin diperbarui.' : 'Super Admin dibuat.');
    console.log(`  ID          : ${record.id}`);
    console.log(`  Email       : ${record.email}`);
    console.log(`  Nama        : ${record.name}`);
    console.log('');
    console.log(`  Kata sandi  : ${rawPassword}`);
    console.log(`  TOTP Secret : ${totpSecret}`);
    console.log(`  OTPAuth URI : ${otpAuthUri}`);
    console.log('');
    console.log('  Catat sekarang: kredensial & TOTP secret ini hanya ditampilkan SEKALI.');
  } finally {
    await prisma.$disconnect();
  }
}

try {
  await main();
} catch (error) {
  if (error instanceof UsageError) {
    console.error(`${error.message}\n\n${USAGE}`);
  } else {
    console.error(error);
  }
  process.exitCode = 1;
}
