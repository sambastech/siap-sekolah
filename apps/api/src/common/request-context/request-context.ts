import { AsyncLocalStorage } from 'node:async_hooks';
import type { NextFunction, Request, Response } from 'express';

export type HostMode = 'central' | 'subdomain' | 'custom';

export interface RequestMeta {
  ip: string | null;
  userAgent: string | null;
  schoolId: string | null;
  hostSchoolId: string | null;
  hostMode: HostMode;
  inRlsTx: boolean;
}

const storage = new AsyncLocalStorage<RequestMeta>();

export function requestContext(req: Request, _res: Response, next: NextFunction): void {
  storage.run(
    {
      ip: req.ip ?? null,
      userAgent: req.get('user-agent')?.slice(0, 500) ?? null,
      schoolId: null,
      hostSchoolId: null,
      hostMode: 'central',
      inRlsTx: false,
    },
    next,
  );
}

export function currentRequestMeta(): RequestMeta | undefined {
  return storage.getStore();
}

export function currentSchoolId(): string | null {
  return storage.getStore()?.schoolId ?? null;
}

export function currentHostSchoolId(): string | null {
  return storage.getStore()?.hostSchoolId ?? null;
}

export function isInRlsTx(): boolean {
  return storage.getStore()?.inRlsTx ?? false;
}

export function setCurrentSchoolId(schoolId: string | null): void {
  const store = storage.getStore();
  if (store) store.schoolId = schoolId;
}

export function setHostContext(hostMode: HostMode, hostSchoolId: string | null): void {
  const store = storage.getStore();
  if (store) {
    store.hostMode = hostMode;
    store.hostSchoolId = hostSchoolId;
    if (hostSchoolId) store.schoolId = hostSchoolId;
  }
}

export function runWithSchoolContext<T>(
  schoolId: string | null,
  fn: () => Promise<T>,
  inRlsTx = false,
): Promise<T> {
  const parent = storage.getStore();
  return storage.run(
    {
      ip: parent?.ip ?? null,
      userAgent: parent?.userAgent ?? null,
      schoolId,
      hostSchoolId: parent?.hostSchoolId ?? null,
      hostMode: parent?.hostMode ?? 'central',
      inRlsTx,
    },
    fn,
  );
}
