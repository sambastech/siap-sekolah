import type { PrismaClient } from '../generated/prisma/client.js';
import { DEFAULT_ROLES } from '../modules/access/permissions/default-roles.js';
import { MODULES, PERMISSIONS } from '../modules/access/permissions/permissions.js';
import { BootstrapError } from './errors.js';

export interface CatalogRegistry {
  modules: readonly { key: string; name: string }[];
  permissions: readonly { code: string; moduleKey: string; label: string }[];
  defaultRoles: readonly { systemKey: string; name: string; permissions: readonly string[] }[];
}

export const CODE_REGISTRY: CatalogRegistry = {
  modules: MODULES,
  permissions: PERMISSIONS,
  defaultRoles: DEFAULT_ROLES,
};

export interface CatalogSyncSummary {
  modulesAdded: string[];
  modulesUpdated: string[];
  permissionsAdded: string[];
  permissionsUpdated: string[];
  permissionsRemoved: string[];
  adminRoles: number;
  adminGrantsAdded: number;
  defaultRoleGrantsAdded: number;
  systemRolesCreated: string[];
  systemRolesSkipped: string[];
}

function validateRegistry(registry: CatalogRegistry): void {
  const moduleKeys = new Set(registry.modules.map((m) => m.key));
  const codes = new Set<string>();
  for (const p of registry.permissions) {
    if (!moduleKeys.has(p.moduleKey)) {
      throw new BootstrapError(`Izin ${p.code} memakai modul tak dikenal "${p.moduleKey}"`);
    }
    if (codes.has(p.code)) throw new BootstrapError(`Izin ganda di registri: ${p.code}`);
    codes.add(p.code);
  }
}

export async function syncCatalog(
  prisma: PrismaClient,
  registry: CatalogRegistry = CODE_REGISTRY,
): Promise<CatalogSyncSummary> {
  validateRegistry(registry);

  return prisma.$transaction(
    async (tx) => {
      const summary: CatalogSyncSummary = {
        modulesAdded: [],
        modulesUpdated: [],
        permissionsAdded: [],
        permissionsUpdated: [],
        permissionsRemoved: [],
        adminRoles: 0,
        adminGrantsAdded: 0,
        defaultRoleGrantsAdded: 0,
        systemRolesCreated: [],
        systemRolesSkipped: [],
      };

      const existingModules = new Map(
        (await tx.module.findMany()).map((m) => [m.key, m.name] as const),
      );
      for (const m of registry.modules) {
        const name = existingModules.get(m.key);
        if (name === undefined) {
          await tx.module.create({ data: { key: m.key, name: m.name } });
          summary.modulesAdded.push(m.key);
        } else if (name !== m.name) {
          await tx.module.update({ where: { key: m.key }, data: { name: m.name } });
          summary.modulesUpdated.push(m.key);
        }
      }

      const existingPerms = new Map((await tx.permission.findMany()).map((p) => [p.code, p]));
      for (const p of registry.permissions) {
        const row = existingPerms.get(p.code);
        if (!row) {
          await tx.permission.create({
            data: { code: p.code, moduleKey: p.moduleKey, label: p.label },
          });
          summary.permissionsAdded.push(p.code);
        } else if (row.moduleKey !== p.moduleKey || row.label !== p.label) {
          await tx.permission.update({
            where: { code: p.code },
            data: { moduleKey: p.moduleKey, label: p.label },
          });
          summary.permissionsUpdated.push(p.code);
        }
      }

      const known = new Set(registry.permissions.map((p) => p.code));
      summary.permissionsRemoved = [...existingPerms.keys()].filter((c) => !known.has(c)).sort();
      if (summary.permissionsRemoved.length > 0) {
        await tx.rolePermission.deleteMany({
          where: { permission: { code: { in: summary.permissionsRemoved } } },
        });
        await tx.permission.deleteMany({ where: { code: { in: summary.permissionsRemoved } } });
      }

      const permissionRows = await tx.permission.findMany({ select: { id: true, code: true } });
      const idByCode = new Map(permissionRows.map((p) => [p.code, p.id]));

      const adminRoles = await tx.role.findMany({
        where: { systemKey: 'admin' },
        select: { id: true },
      });
      summary.adminRoles = adminRoles.length;
      if (adminRoles.length > 0) {
        const granted = await tx.rolePermission.createMany({
          data: adminRoles.flatMap((r) =>
            permissionRows.map((p) => ({ roleId: r.id, permissionId: p.id })),
          ),
          skipDuplicates: true,
        });
        summary.adminGrantsAdded = granted.count;
      }

      const schools = await tx.school.findMany({ select: { id: true } });
      for (const def of registry.defaultRoles) {
        if (def.systemKey === 'admin') continue;
        const have = new Set(
          (
            await tx.role.findMany({
              where: { systemKey: def.systemKey },
              select: { schoolId: true },
            })
          ).map((r) => r.schoolId),
        );
        for (const school of schools) {
          if (have.has(school.id)) continue;
          const nameTaken = await tx.role.findFirst({
            where: { schoolId: school.id, name: def.name },
            select: { id: true },
          });
          if (nameTaken) {
            summary.systemRolesSkipped.push(`${school.id}:${def.systemKey}`);
            continue;
          }
          await tx.role.create({
            data: {
              schoolId: school.id,
              name: def.name,
              systemKey: def.systemKey,
              isSystem: true,
              permissions: {
                create: def.permissions.map((code) => ({ permissionId: idByCode.get(code)! })),
              },
            },
          });
          summary.systemRolesCreated.push(`${school.id}:${def.systemKey}`);
        }
      }

      const added = new Set(summary.permissionsAdded);
      for (const def of registry.defaultRoles) {
        if (def.systemKey === 'admin') continue;
        const newCodes = def.permissions.filter((c) => added.has(c));
        if (newCodes.length === 0) continue;
        const roles = await tx.role.findMany({
          where: { systemKey: def.systemKey },
          select: { id: true },
        });
        if (roles.length === 0) continue;
        const granted = await tx.rolePermission.createMany({
          data: roles.flatMap((r) =>
            newCodes.map((code) => ({ roleId: r.id, permissionId: idByCode.get(code)! })),
          ),
          skipDuplicates: true,
        });
        summary.defaultRoleGrantsAdded += granted.count;
      }

      return summary;
    },
    { timeout: 60_000, maxWait: 10_000 },
  );
}

export function formatCatalogSummary(s: CatalogSyncSummary): string {
  const list = (xs: string[]) => (xs.length ? ` (${xs.join(', ')})` : '');
  return [
    'Sinkron katalog selesai.',
    `  Modul           : ${s.modulesAdded.length} ditambah${list(s.modulesAdded)}, ${s.modulesUpdated.length} diperbarui${list(s.modulesUpdated)}`,
    `  Izin            : ${s.permissionsAdded.length} ditambah${list(s.permissionsAdded)}, ${s.permissionsUpdated.length} diperbarui${list(s.permissionsUpdated)}, ${s.permissionsRemoved.length} dihapus${list(s.permissionsRemoved)}`,
    `  Role admin      : ${s.adminRoles} sekolah, ${s.adminGrantsAdded} izin baru diberikan`,
    `  Role sistem lain: ${s.defaultRoleGrantsAdded} izin baru diberikan`,
    `  Role sistem baru: ${s.systemRolesCreated.length} dibuat${list(s.systemRolesCreated)}, ${s.systemRolesSkipped.length} dilewati (nama bentrok)${list(s.systemRolesSkipped)}`,
  ].join('\n');
}
