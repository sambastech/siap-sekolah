import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import type { Access } from '../../access/permissions/access.js';

@Injectable()
export class RoleGrantService {
  constructor() {}

  assertCanGrantPermissions(access: Access, codes: string[]): void {
    const owned = new Set<string>(access.permissions);
    const unauthorized = codes.filter((c) => !owned.has(c));
    if (unauthorized.length > 0) {
      throw new ForbiddenException({
        code: 'PERMISSION_ESCALATION_FORBIDDEN',
        message: 'Tidak dapat memberikan izin yang tidak Anda miliki',
      });
    }
  }

  async verifyRolesForGrant(
    tx: Prisma.TransactionClient,
    access: Access,
    roleIds: string[],
  ): Promise<void> {
    if (roleIds.length === 0) return;
    const roles = await tx.role.findMany({
      where: { id: { in: roleIds }, schoolId: access.schoolId },
      include: {
        permissions: { include: { permission: { select: { code: true, moduleKey: true } } } },
      },
    });
    if (roles.length !== roleIds.length) {
      throw new NotFoundException('Salah satu role tidak ditemukan');
    }
    const activeModules = new Set<string>(access.modules);
    const activeCodes = roles.flatMap((r) =>
      r.permissions
        .filter((p) => activeModules.has(p.permission.moduleKey))
        .map((p) => p.permission.code),
    );
    this.assertCanGrantPermissions(access, activeCodes);
  }
}
