import { Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { env } from '../../../config/env.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { AuthSession } from '../../auth/session/auth-session.js';
import type { Access, AccessScope, PermissionScope } from './access.js';
import { MODULES, PERMISSIONS, type ModuleKey, type PermissionCode } from './permissions.js';

const PERMISSION_MODULE = new Map<string, ModuleKey>(PERMISSIONS.map((p) => [p.code, p.moduleKey]));
const MODULE_KEYS = new Set<string>(MODULES.map((m) => m.key));
const PAID_MODULE_KEYS = MODULES.map((m) => m.key).filter((k) => k !== 'core');

export function permissionModule(code: string): ModuleKey | undefined {
  return PERMISSION_MODULE.get(code);
}

interface AssignmentRow {
  assignment_id: string;
  scope_type: AccessScope['type'];
  scope_id: string | null;
  code: string | null;
}

@Injectable()
export class AccessService {
  constructor(private readonly prisma: PrismaService) {}

  async activeModules(schoolId: string, now = new Date()): Promise<ReadonlySet<ModuleKey>> {
    return new Set<ModuleKey>(['core', ...(await this.paidModules(schoolId, now))]);
  }

  private async paidModules(schoolId: string, now: Date): Promise<ModuleKey[]> {
    const rows = await this.prisma.schoolModule.findMany({
      where: {
        schoolId,
        enabled: true,
        moduleKey: { in: PAID_MODULE_KEYS },
        ...(env.SELF_HOSTED
          ? {}
          : {
              module: {
                subscriptions: {
                  some: {
                    schoolId,
                    status: 'ACTIVE',
                    startsAt: { lte: now },
                    OR: [{ endsAt: null }, { endsAt: { gt: now } }],
                  },
                },
              },
            }),
      },
      select: { moduleKey: true },
    });
    return rows.map((r) => r.moduleKey).filter((k): k is ModuleKey => MODULE_KEYS.has(k));
  }

  async forRequest(req: Request): Promise<Access> {
    if (req.access) return req.access;
    if (!req.authSession) throw new UnauthorizedException('Sesi tidak valid atau sudah berakhir');
    req.access = await this.build(req.authSession);
    return req.access;
  }

  private hrisAssignmentRows(schoolId: string, userId: string): Promise<AssignmentRow[]> {
    return this.prisma.$queryRaw<AssignmentRow[]>`
      SELECT 'hris:' || a.id::text AS assignment_id,
             CASE WHEN a.type = 'HOMEROOM' THEN 'CLASSROOM' ELSE 'SCHOOL' END AS scope_type,
             CASE WHEN a.type = 'HOMEROOM' THEN a.classroom_id::text END AS scope_id,
             p.code
      FROM hris_assignments a
      JOIN teachers t ON t.id = a.teacher_id AND t.school_id = a.school_id AND t.status = 'ACTIVE'
      JOIN schools s ON s.id = a.school_id
      JOIN roles r ON r.school_id = a.school_id
        AND r.system_key = CASE WHEN a.type = 'HOMEROOM' THEN 'homeroom' ELSE 'duty_teacher' END
      LEFT JOIN role_permissions rp ON rp.role_id = r.id
      LEFT JOIN permissions p ON p.id = rp.permission_id
      WHERE a.school_id = ${schoolId}::uuid AND t.user_id = ${userId}::uuid
        AND a.status = 'ACTIVE' AND a.type IN ('HOMEROOM', 'DUTY')
        AND (a.type <> 'HOMEROOM' OR a.classroom_id IS NOT NULL)
        AND a.start_date <= (now() AT TIME ZONE s.timezone)::date
        AND (a.end_date IS NULL OR a.end_date >= (now() AT TIME ZONE s.timezone)::date)
        AND (a.type <> 'DUTY'
          OR a.weekday = EXTRACT(ISODOW FROM (now() AT TIME ZONE s.timezone))::int)`;
  }

  async build(session: AuthSession): Promise<Access> {
    const { schoolId, schoolUserId } = session;
    const now = new Date();

    const [rows, hrisRows, schoolModules, school] = await Promise.all([
      this.prisma.$queryRaw<AssignmentRow[]>`
        SELECT sur.id::text AS assignment_id, sur.scope_type::text AS scope_type,
               sur.scope_id::text AS scope_id, p.code
        FROM school_user_roles sur
        JOIN roles r ON r.id = sur.role_id AND r.school_id = ${schoolId}::uuid
        LEFT JOIN role_permissions rp ON rp.role_id = r.id
        LEFT JOIN permissions p ON p.id = rp.permission_id
        WHERE sur.school_user_id = ${schoolUserId}::uuid AND sur.school_id = ${schoolId}::uuid`,
      this.hrisAssignmentRows(schoolId, session.userId),
      this.paidModules(schoolId, now),
      this.prisma.school.findUnique({ where: { id: schoolId }, select: { status: true } }),
    ]);

    const schoolSuspended = school?.status === 'SUSPENDED';
    const modules = new Set<ModuleKey>(schoolSuspended ? [] : ['core']);
    if (!schoolSuspended) {
      for (const m of schoolModules) modules.add(m);
    }

    const permissions = new Set<PermissionCode>();
    const scopes = new Map<string, AccessScope>();
    const permissionScopes = new Map<PermissionCode, { all: boolean; classroomIds: Set<string> }>();
    const allRows = modules.has('hris') ? [...rows, ...hrisRows] : rows;
    for (const row of allRows) {
      scopes.set(row.assignment_id, { type: row.scope_type, id: row.scope_id });
      const moduleKey = row.code === null ? undefined : PERMISSION_MODULE.get(row.code);
      if (moduleKey && modules.has(moduleKey)) {
        const code = row.code as PermissionCode;
        permissions.add(code);
        let entry = permissionScopes.get(code);
        if (!entry) {
          entry = { all: false, classroomIds: new Set() };
          permissionScopes.set(code, entry);
        }
        if (row.scope_type === 'SCHOOL') entry.all = true;
        else if (row.scope_type === 'CLASSROOM' && row.scope_id)
          entry.classroomIds.add(row.scope_id);
      }
    }
    const none: PermissionScope = Object.freeze({ all: false, classroomIds: new Set<string>() });
    const scopeFor = (code: PermissionCode): PermissionScope => permissionScopes.get(code) ?? none;

    return Object.freeze({
      userId: session.userId,
      schoolId,
      schoolUserId,
      permissions,
      modules,
      schoolSuspended,
      scopes: Object.freeze([...scopes.values()]),
      has: (code: PermissionCode) => permissions.has(code),
      scopeFor,
      canAccessClassroom: (code: PermissionCode, classroomId: string) => {
        const scope = scopeFor(code);
        return scope.all || scope.classroomIds.has(classroomId);
      },
    });
  }
}
