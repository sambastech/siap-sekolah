import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { SuperAdminStatus } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import {
  generateTemporaryPassword,
  hashPassword,
  passwordPolicyError,
} from '../../auth/session/password.js';
import { SaAuditService } from '../shared/sa-audit.service.js';
import type { SuperAdminSessionContext } from '../shared/sa-auth.types.js';
import { buildOtpAuthUri, encryptSecret, generateTotpSecret } from '../shared/sa-totp.js';

const ACCOUNT_SELECT = {
  id: true,
  email: true,
  name: true,
  totpEnabled: true,
  status: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

export interface SaAccountView {
  id: string;
  email: string;
  name: string;
  totpEnabled: boolean;
  status: SuperAdminStatus;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSaAccountInput {
  email: string;
  name: string;
  password?: string;
}

export interface UpdateSaAccountInput {
  name?: string;
  status?: SuperAdminStatus;
}

export interface CreatedSaAccountResult {
  account: SaAccountView;
  temporaryPassword: string;
  totpSecret: string;
  otpAuthUri: string;
}

function toView(row: {
  id: string;
  email: string;
  name: string;
  totpEnabled: boolean;
  status: SuperAdminStatus;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}): SaAccountView {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    totpEnabled: row.totpEnabled,
    status: row.status,
    lastLoginAt: row.lastLoginAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

@Injectable()
export class SaAccountsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: SaAuditService,
  ) {}

  async list(): Promise<SaAccountView[]> {
    const rows = await this.prisma.superAdmin.findMany({
      orderBy: { createdAt: 'asc' },
      select: ACCOUNT_SELECT,
    });
    return rows.map(toView);
  }

  async create(
    dto: CreateSaAccountInput,
    actor: SuperAdminSessionContext,
  ): Promise<CreatedSaAccountResult> {
    const email = dto.email.trim().toLowerCase();
    const name = dto.name.trim();
    const existing = await this.prisma.superAdmin.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('Email Super Admin sudah terdaftar');
    }

    const rawPassword = dto.password?.trim() || generateTemporaryPassword(email);
    const policy = passwordPolicyError(rawPassword, { email });
    if (policy) {
      throw new BadRequestException({
        code: 'WEAK_PASSWORD',
        message: policy,
        details: [{ field: 'password', messages: [policy] }],
      });
    }

    const passwordHash = await hashPassword(rawPassword);
    const totpSecret = generateTotpSecret();
    const totpSecretEnc = encryptSecret(totpSecret);
    const otpAuthUri = buildOtpAuthUri(email, totpSecret);

    const created = await this.prisma.$transaction(async (tx) => {
      const row = await tx.superAdmin.create({
        data: {
          email,
          name,
          passwordHash,
          totpSecretEnc,
          totpEnabled: true,
          status: 'ACTIVE',
        },
        select: ACCOUNT_SELECT,
      });
      await this.audit.log(
        {
          superAdminId: actor.superAdminId,
          action: 'sa.account.create',
          entity: 'super_admin',
          entityId: row.id,
          after: { email: row.email, name: row.name, status: row.status, totpEnabled: true },
        },
        tx,
      );
      return row;
    });

    return {
      account: toView(created),
      temporaryPassword: rawPassword,
      totpSecret,
      otpAuthUri,
    };
  }

  async update(
    id: string,
    dto: UpdateSaAccountInput,
    actor: SuperAdminSessionContext,
  ): Promise<SaAccountView> {
    const existing = await this.prisma.superAdmin.findUnique({
      where: { id },
      select: ACCOUNT_SELECT,
    });
    if (!existing) {
      throw new NotFoundException('Akun Super Admin tidak ditemukan');
    }

    if (id === actor.superAdminId && dto.status === 'INACTIVE') {
      throw new BadRequestException('Tidak dapat menonaktifkan akun Anda sendiri');
    }

    if (dto.status === 'INACTIVE' && existing.status === 'ACTIVE') {
      const activeCount = await this.prisma.superAdmin.count({ where: { status: 'ACTIVE' } });
      if (activeCount <= 1) {
        throw new BadRequestException('Minimal harus ada satu Super Admin aktif');
      }
    }

    const nextName = dto.name !== undefined ? dto.name.trim() : existing.name;
    const nextStatus = dto.status ?? existing.status;

    const updated = await this.prisma.$transaction(async (tx) => {
      const row = await tx.superAdmin.update({
        where: { id },
        data: { name: nextName, status: nextStatus },
        select: ACCOUNT_SELECT,
      });
      if (nextStatus === 'INACTIVE') {
        await tx.superAdminSession.deleteMany({ where: { superAdminId: id } });
      }
      await this.audit.log(
        {
          superAdminId: actor.superAdminId,
          action: 'sa.account.update',
          entity: 'super_admin',
          entityId: id,
          before: { name: existing.name, status: existing.status },
          after: { name: row.name, status: row.status },
        },
        tx,
      );
      return row;
    });

    return toView(updated);
  }

  async remove(id: string, actor: SuperAdminSessionContext): Promise<void> {
    if (id === actor.superAdminId) {
      throw new BadRequestException('Tidak dapat menghapus akun Anda sendiri');
    }

    const existing = await this.prisma.superAdmin.findUnique({
      where: { id },
      select: ACCOUNT_SELECT,
    });
    if (!existing) {
      throw new NotFoundException('Akun Super Admin tidak ditemukan');
    }

    if (existing.status === 'ACTIVE') {
      const activeCount = await this.prisma.superAdmin.count({ where: { status: 'ACTIVE' } });
      if (activeCount <= 1) {
        throw new BadRequestException('Tidak dapat menghapus Super Admin aktif terakhir');
      }
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.superAdmin.delete({ where: { id } });
      await this.audit.log(
        {
          superAdminId: actor.superAdminId,
          action: 'sa.account.delete',
          entity: 'super_admin',
          entityId: id,
          before: { email: existing.email, name: existing.name, status: existing.status },
        },
        tx,
      );
    });
  }

  async resetPassword(
    id: string,
    actor: SuperAdminSessionContext,
  ): Promise<{ temporaryPassword: string }> {
    const existing = await this.prisma.superAdmin.findUnique({
      where: { id },
      select: { id: true, email: true },
    });
    if (!existing) {
      throw new NotFoundException('Akun Super Admin tidak ditemukan');
    }

    const temporaryPassword = generateTemporaryPassword(existing.email);
    const passwordHash = await hashPassword(temporaryPassword);

    await this.prisma.$transaction(async (tx) => {
      await tx.superAdmin.update({ where: { id }, data: { passwordHash } });
      const revoked = await tx.superAdminSession.deleteMany({ where: { superAdminId: id } });
      await this.audit.log(
        {
          superAdminId: actor.superAdminId,
          action: 'sa.account.reset_password',
          entity: 'super_admin',
          entityId: id,
          after: { revokedSessions: revoked.count },
        },
        tx,
      );
    });

    return { temporaryPassword };
  }

  async resetTotp(
    id: string,
    actor: SuperAdminSessionContext,
  ): Promise<{ totpSecret: string; otpAuthUri: string }> {
    const existing = await this.prisma.superAdmin.findUnique({
      where: { id },
      select: { id: true, email: true },
    });
    if (!existing) {
      throw new NotFoundException('Akun Super Admin tidak ditemukan');
    }

    const totpSecret = generateTotpSecret();
    const totpSecretEnc = encryptSecret(totpSecret);
    const otpAuthUri = buildOtpAuthUri(existing.email, totpSecret);

    await this.prisma.$transaction(async (tx) => {
      await tx.superAdmin.update({
        where: { id },
        data: { totpSecretEnc, totpEnabled: true },
      });
      const revoked = await tx.superAdminSession.deleteMany({ where: { superAdminId: id } });
      await this.audit.log(
        {
          superAdminId: actor.superAdminId,
          action: 'sa.account.reset_totp',
          entity: 'super_admin',
          entityId: id,
          after: { revokedSessions: revoked.count },
        },
        tx,
      );
    });

    return { totpSecret, otpAuthUri };
  }
}
