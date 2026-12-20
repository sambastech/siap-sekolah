import type { Server } from 'node:http';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { PermissionCode } from '../src/modules/access/permissions/permissions.js';
import { createSchool, createSession, createUser } from './factories.js';

export interface ErrBody {
  error: { code: string; message: string; details?: unknown[] };
}

export const errOf = (res: request.Response): ErrBody['error'] => (res.body as ErrBody).error;

export async function signedIn(
  permissions: PermissionCode[] = ['core.student.read'],
  school?: Awaited<ReturnType<typeof createSchool>>,
) {
  const s = school ?? (await createSchool());
  const created = await createUser({ school: s, permissions });
  const { cookie } = await createSession({ user: created.user, school: s });
  return { school: s, cookie, ...created };
}

export const httpOf = (app: INestApplication): Server => app.getHttpServer() as Server;
