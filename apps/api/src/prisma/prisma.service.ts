import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  currentSchoolId,
  isInRlsTx,
  runWithSchoolContext,
} from '../common/request-context/request-context.js';
import { env } from '../config/env.js';
import { Prisma, PrismaClient } from '../generated/prisma/client.js';

function toDelegateKey(modelName: string): string {
  return modelName.charAt(0).toLowerCase() + modelName.slice(1);
}

type TransactionFn<R> = (tx: Prisma.TransactionClient) => Promise<R>;
type InteractiveTx = <R>(
  fn: TransactionFn<R>,
  options?: { maxWait?: number; timeout?: number; isolationLevel?: Prisma.TransactionIsolationLevel },
) => Promise<R>;

export interface RlsClientHelpers {
  forSchool: <T>(schoolId: string, fn: TransactionFn<T>) => Promise<T>;
  lookupSessionSchool: (tokenHash: string) => Promise<string | null>;
  lookupStudentSessionSchool: (tokenHash: string) => Promise<string | null>;
  lookupUserFirstSchool: (userId: string) => Promise<string | null>;
  lookupUserSchoolIds: (userId: string) => Promise<string[]>;
  lookupStudentAccountSchoolIds: (identifier: string) => Promise<string[]>;
}

export function attachRlsExtension<T extends PrismaClient>(
  rawClient: T,
  lifecycle?: { onModuleInit: () => Promise<void>; onModuleDestroy: () => Promise<void> },
): T & RlsClientHelpers {
  const runRawTx: InteractiveTx = (fn, options) => rawClient.$transaction(fn, options);

  const extended = rawClient.$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          const schoolId = currentSchoolId();
          if (!schoolId || isInRlsTx()) {
            return query(args);
          }
          const delegateKey = toDelegateKey(model);
          return runRawTx(async (tx) => {
            await tx.$executeRaw`SELECT set_config('app.school_id', ${schoolId}, true)`;
            return runWithSchoolContext(
              schoolId,
              () => {
                const delegate = (
                  tx as unknown as Record<string, Record<string, (a: unknown) => Promise<unknown>>>
                )[delegateKey];
                return delegate[operation](args);
              },
              true,
            );
          });
        },
      },
      async $queryRaw({ args, query }): Promise<unknown> {
        const schoolId = currentSchoolId();
        if (!schoolId || isInRlsTx()) return query(args) as Promise<unknown>;
        return runRawTx(async (tx) => {
          await tx.$executeRaw`SELECT set_config('app.school_id', ${schoolId}, true)`;
          return runWithSchoolContext(
            schoolId,
            async () => {
              const fn = tx.$queryRaw.bind(tx) as (...a: unknown[]) => Promise<unknown>;
              return fn(...(Array.isArray(args) ? args : [args]));
            },
            true,
          );
        });
      },
      async $executeRaw({ args, query }): Promise<unknown> {
        const schoolId = currentSchoolId();
        if (!schoolId || isInRlsTx()) return query(args) as Promise<unknown>;
        return runRawTx(async (tx) => {
          await tx.$executeRaw`SELECT set_config('app.school_id', ${schoolId}, true)`;
          return runWithSchoolContext(
            schoolId,
            async () => {
              const fn = tx.$executeRaw.bind(tx) as (...a: unknown[]) => Promise<unknown>;
              return fn(...(Array.isArray(args) ? args : [args]));
            },
            true,
          );
        });
      },
    },
  });

  const helpers: RlsClientHelpers = {
    forSchool: <R>(schoolId: string, fn: TransactionFn<R>): Promise<R> =>
      runRawTx(async (tx) => {
        await tx.$executeRaw`SELECT set_config('app.school_id', ${schoolId}, true)`;
        return runWithSchoolContext(schoolId, () => fn(tx), true);
      }),
    lookupSessionSchool: async (tokenHash: string): Promise<string | null> => {
      const rows = await rawClient.$queryRaw<{ school_id: string | null }[]>(
        Prisma.sql`SELECT app_lookup_session_school(${tokenHash}) AS school_id`,
      );
      return rows[0]?.school_id ?? null;
    },
    lookupStudentSessionSchool: async (tokenHash: string): Promise<string | null> => {
      const rows = await rawClient.$queryRaw<{ school_id: string | null }[]>(
        Prisma.sql`SELECT app_lookup_student_session_school(${tokenHash}) AS school_id`,
      );
      return rows[0]?.school_id ?? null;
    },
    lookupUserFirstSchool: async (userId: string): Promise<string | null> => {
      const rows = await rawClient.$queryRaw<{ school_id: string | null }[]>(
        Prisma.sql`SELECT app_lookup_user_first_school(${userId}::uuid) AS school_id`,
      );
      return rows[0]?.school_id ?? null;
    },
    lookupUserSchoolIds: async (userId: string): Promise<string[]> => {
      const rows = await rawClient.$queryRaw<{ school_id: string }[]>(
        Prisma.sql`SELECT school_id FROM app_lookup_user_schools(${userId}::uuid)`,
      );
      return rows.map((r) => r.school_id);
    },
    lookupStudentAccountSchoolIds: async (identifier: string): Promise<string[]> => {
      const rows = await rawClient.$queryRaw<{ school_id: string }[]>(
        Prisma.sql`SELECT school_id FROM app_lookup_student_schools(${identifier})`,
      );
      return rows.map((r) => r.school_id);
    },
  };

  return new Proxy(extended, {
    get(target, prop, receiver): unknown {
      if (prop === 'onModuleInit' && lifecycle) return lifecycle.onModuleInit;
      if (prop === 'onModuleDestroy' && lifecycle) return lifecycle.onModuleDestroy;
      if (prop === 'forSchool') return helpers.forSchool;
      if (prop === 'lookupSessionSchool') return helpers.lookupSessionSchool;
      if (prop === 'lookupStudentSessionSchool') return helpers.lookupStudentSessionSchool;
      if (prop === 'lookupUserFirstSchool') return helpers.lookupUserFirstSchool;
      if (prop === 'lookupUserSchoolIds') return helpers.lookupUserSchoolIds;
      if (prop === 'lookupStudentAccountSchoolIds') return helpers.lookupStudentAccountSchoolIds;
      if (prop === '$transaction') {
        return (arg: unknown, options?: unknown): unknown => {
          const schoolId = currentSchoolId();
          if (typeof arg === 'function' && schoolId && !isInRlsTx()) {
            const cb = arg as TransactionFn<unknown>;
            return runRawTx(async (tx) => {
              await tx.$executeRaw`SELECT set_config('app.school_id', ${schoolId}, true)`;
              return runWithSchoolContext(schoolId, () => cb(tx), true);
            }, options as Parameters<InteractiveTx>[1]);
          }
          const baseTx = rawClient.$transaction.bind(rawClient) as (a: unknown, o?: unknown) => unknown;
          return baseTx(arg, options);
        };
      }
      return Reflect.get(target, prop, receiver);
    },
  }) as unknown as T & RlsClientHelpers;
}

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy, RlsClientHelpers
{
  declare forSchool: RlsClientHelpers['forSchool'];
  declare lookupSessionSchool: RlsClientHelpers['lookupSessionSchool'];
  declare lookupStudentSessionSchool: RlsClientHelpers['lookupStudentSessionSchool'];
  declare lookupUserFirstSchool: RlsClientHelpers['lookupUserFirstSchool'];
  declare lookupUserSchoolIds: RlsClientHelpers['lookupUserSchoolIds'];
  declare lookupStudentAccountSchoolIds: RlsClientHelpers['lookupStudentAccountSchoolIds'];

  constructor() {
    super({ adapter: new PrismaPg({ connectionString: env.DATABASE_URL }) });
    const connectFn = super.$connect.bind(this);
    const disconnectFn = super.$disconnect.bind(this);
    return attachRlsExtension(this, {
      onModuleInit: async () => {
        await connectFn();
      },
      onModuleDestroy: async () => {
        await disconnectFn();
      },
    });
  }

  async onModuleInit(): Promise<void> {
    await super.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await super.$disconnect();
  }
}
