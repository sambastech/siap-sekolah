import { createParamDecorator, SetMetadata, type ExecutionContext } from '@nestjs/common';
import type { CookieOptions, Request, Response } from 'express';
import { env } from '../../../config/env.js';
import type { ModuleKey } from '../../access/permissions/permissions.js';

export const STUDENT_SESSION_COOKIE = 'student_sid';

export const PORTAL_MODULE_KEY = 'portal:requiredModule';

export const RequirePortalModule = (key: ModuleKey) => SetMetadata(PORTAL_MODULE_KEY, key);

export const PORTAL_ALUMNI_KEY = 'portal:allowAlumni';

export const AllowAlumni = () => SetMetadata(PORTAL_ALUMNI_KEY, true);

export interface StudentSessionContext {
  sessionId: string;
  studentAccountId: string;
  studentId: string;
  schoolId: string;
  mustChangePassword: boolean;
  alumni: boolean;
  modules: ReadonlySet<ModuleKey>;
}

export interface StudentRequest extends Request {
  studentSession?: StudentSessionContext;
}

function baseOptions(): CookieOptions {
  return { httpOnly: true, sameSite: 'lax', secure: env.NODE_ENV === 'production', path: '/' };
}

export function setStudentSessionCookie(res: Response, token: string, expires: Date): void {
  res.cookie(STUDENT_SESSION_COOKIE, token, { ...baseOptions(), expires });
}

export function clearStudentSessionCookie(res: Response): void {
  res.clearCookie(STUDENT_SESSION_COOKIE, baseOptions());
}

export const CurrentStudent = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): StudentSessionContext => {
    const req = ctx.switchToHttp().getRequest<StudentRequest>();
    if (!req.studentSession) {
      throw new Error('StudentSessionGuard must run before @CurrentStudent()');
    }
    return req.studentSession;
  },
);
