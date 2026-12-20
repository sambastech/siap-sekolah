import { PrismaPg } from '@prisma/adapter-pg';
import { parseArgs, type ParseArgsConfig } from 'node:util';
import { BootstrapError } from '../bootstrap/errors.js';
import { env } from '../config/env.js';
import { PrismaClient } from '../generated/prisma/client.js';

export async function runCli(
  usage: string,
  fn: (prisma: PrismaClient) => Promise<void>,
): Promise<void> {
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: env.MIGRATION_DATABASE_URL ?? env.DATABASE_URL }),
  });
  try {
    await fn(prisma);
  } catch (error) {
    if (error instanceof UsageError) console.error(`${error.message}\n\n${usage}`);
    else if (error instanceof BootstrapError) console.error(`Gagal: ${error.message}`);
    else console.error(error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

export class UsageError extends Error {}

export function parseCliArgs<T extends NonNullable<ParseArgsConfig['options']>>(options: T) {
  try {
    return parseArgs({ options, strict: true, allowPositionals: false }).values;
  } catch (error) {
    throw new UsageError(error instanceof Error ? error.message : String(error));
  }
}
