import type { Prisma } from '../../generated/prisma/client.js';
import type { Access } from '../../modules/access/permissions/access.js';
import type { PermissionCode } from '../../modules/access/permissions/permissions.js';

export function studentScopeWhere(access: Access, code: PermissionCode): Prisma.StudentWhereInput {
  const scope = access.scopeFor(code);
  if (scope.all) return {};
  return {
    enrollments: {
      some: {
        status: 'ACTIVE',
        academicYear: { isActive: true },
        classroomId: { in: [...scope.classroomIds] },
      },
    },
  };
}

export const activeClassSelect = {
  where: { status: 'ACTIVE' as const, academicYear: { isActive: true } },
  select: { classroomId: true, classroom: { select: { name: true } } },
  take: 1,
} satisfies Prisma.Student$enrollmentsArgs;
