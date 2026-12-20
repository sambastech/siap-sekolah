import { Injectable } from '@nestjs/common';
import argon2 from 'argon2';
import { buildWorkbookBuffer, readFirstSheetRows } from '../../../common/excel/excel.util.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import {
  PASSWORD_MIN_LENGTH,
  PASSWORD_PATTERN,
  PASSWORD_RULE_MESSAGE,
} from '../../auth/session/password.js';
import type { ExcelImportResult } from '../../core/students/students-excel.service.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Injectable()
export class UsersExcelService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async buildUsersTemplate(access: Access): Promise<Buffer> {
    const roles = await this.prisma.role.findMany({
      where: { schoolId: access.schoolId },
      select: { name: true, isSystem: true, systemKey: true },
      orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
    });

    const sampleRole = roles.find((r) => r.systemKey !== 'admin')?.name ?? roles[0]?.name ?? 'Staf';

    return buildWorkbookBuffer([
      {
        name: 'Data Pengguna',
        columns: [
          { header: 'nama', key: 'nama', width: 26 },
          { header: 'email', key: 'email', width: 30 },
          { header: 'password_awal', key: 'password_awal', width: 20 },
          { header: 'role', key: 'role', width: 26 },
        ],
        rows: [
          {
            nama: 'Contoh Staf TU',
            email: 'staf.contoh@sekolah.sch.id',
            password_awal: 'SandiAwal123',
            role: sampleRole,
          },
        ],
      },
      {
        name: 'Referensi Role',
        columns: [
          { header: 'Nama Role', key: 'name', width: 26 },
          { header: 'Tipe', key: 'type', width: 16 },
        ],
        rows: roles.map((r) => ({
          name: r.name,
          type: r.isSystem ? 'Bawaan' : 'Kustom',
        })),
      },
      {
        name: 'Petunjuk',
        columns: [
          { header: 'Kolom', key: 'col', width: 20 },
          { header: 'Wajib', key: 'req', width: 12 },
          { header: 'Keterangan', key: 'desc', width: 64 },
        ],
        rows: [
          { col: 'nama', req: 'Ya', desc: 'Nama lengkap pengguna/staf.' },
          { col: 'email', req: 'Ya', desc: 'Alamat email aktif yang unik (belum terdaftar).' },
          {
            col: 'password_awal',
            req: 'Ya',
            desc: `Kata sandi awal minimal ${PASSWORD_MIN_LENGTH} karakter, kombinasi huruf dan angka. Pengguna wajib mengganti sandi saat login pertama.`,
          },
          {
            col: 'role',
            req: 'Ya',
            desc: 'Nama role sesuai sheet "Referensi Role". Jika lebih dari satu, pisahkan dengan koma (,).',
          },
        ],
      },
    ]);
  }

  async exportUsersExcel(access: Access): Promise<Buffer> {
    const members = await this.prisma.schoolUser.findMany({
      where: { schoolId: access.schoolId },
      include: {
        user: { select: { email: true, name: true, mustChangePassword: true } },
        roles: { include: { role: { select: { name: true } } } },
      },
      orderBy: { createdAt: 'asc' },
    });

    return buildWorkbookBuffer([
      {
        name: 'Daftar Pengguna',
        columns: [
          { header: 'Nama', key: 'name', width: 26 },
          { header: 'Email', key: 'email', width: 30 },
          { header: 'Role', key: 'roles', width: 28 },
          { header: 'Status', key: 'status', width: 14 },
          { header: 'Wajib Ganti Sandi', key: 'mustChange', width: 18 },
          { header: 'Tanggal Dibuat', key: 'createdAt', width: 18 },
        ],
        rows: members.map((m) => ({
          name: m.user.name,
          email: m.user.email,
          roles: m.roles.map((r) => r.role.name).join(', '),
          status: m.status === 'ACTIVE' ? 'Aktif' : 'Nonaktif',
          mustChange: m.user.mustChangePassword ? 'Ya' : 'Tidak',
          createdAt: m.createdAt.toISOString().slice(0, 10),
        })),
      },
    ]);
  }

  async importUsersExcel(
    access: Access,
    buffer: Buffer,
    dryRun: boolean,
  ): Promise<ExcelImportResult> {
    const { rows } = await readFirstSheetRows(buffer, 1000);
    if (rows.length === 0) {
      return {
        dryRun,
        totalRows: 0,
        validCount: 0,
        importedCount: 0,
        errors: [{ row: 2, message: 'Tidak ada baris data pada sheet pertama' }],
      };
    }

    const schoolRoles = await this.prisma.role.findMany({
      where: { schoolId: access.schoolId },
      include: {
        permissions: { include: { permission: { select: { code: true, moduleKey: true } } } },
      },
    });

    const ownedPerms = new Set<string>(access.permissions);
    const activeModules = new Set<string>(access.modules);
    const roleByName = new Map<string, { id: string; name: string; grantable: boolean }>();

    for (const r of schoolRoles) {
      const activeCodes = r.permissions
        .filter((p) => activeModules.has(p.permission.moduleKey))
        .map((p) => p.permission.code);
      const grantable = activeCodes.every((c) => ownedPerms.has(c));
      roleByName.set(r.name.trim().toLowerCase(), { id: r.id, name: r.name, grantable });
    }

    const errors: { row: number; message: string }[] = [];
    const seenEmails = new Set<string>();
    const parsed: {
      rowNumber: number;
      name: string;
      email: string;
      password: string;
      roleIds: string[];
    }[] = [];

    for (const r of rows) {
      const name = (r.values['nama'] ?? r.values['name'] ?? '').trim();
      const email = (r.values['email'] ?? '').trim().toLowerCase();
      const password = (r.values['password_awal'] ?? r.values['password'] ?? '').trim();
      const roleRaw = (r.values['role'] ?? r.values['roles'] ?? '').trim();

      const rowErrors: string[] = [];
      if (!name) rowErrors.push('Nama wajib diisi');
      if (!email) {
        rowErrors.push('Email wajib diisi');
      } else if (!EMAIL_RE.test(email)) {
        rowErrors.push(`Format email "${email}" tidak valid`);
      } else if (seenEmails.has(email)) {
        rowErrors.push(`Email "${email}" duplikat di dalam file`);
      }
      if (!password) {
        rowErrors.push('Password awal wajib diisi');
      } else if (password.length < PASSWORD_MIN_LENGTH || !PASSWORD_PATTERN.test(password)) {
        rowErrors.push(PASSWORD_RULE_MESSAGE);
      }

      const roleIds: string[] = [];
      if (!roleRaw) {
        rowErrors.push('Role wajib diisi');
      } else {
        const names = roleRaw
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        for (const rn of names) {
          const found = roleByName.get(rn.toLowerCase());
          if (!found) {
            rowErrors.push(`Role "${rn}" tidak ditemukan di sekolah ini`);
          } else if (!found.grantable) {
            rowErrors.push(`Role "${found.name}" memiliki izin di luar hak akses Anda`);
          } else if (!roleIds.includes(found.id)) {
            roleIds.push(found.id);
          }
        }
      }

      if (rowErrors.length > 0) {
        errors.push({ row: r.rowNumber, message: rowErrors.join('; ') });
        continue;
      }

      seenEmails.add(email);
      parsed.push({ rowNumber: r.rowNumber, name, email, password, roleIds });
    }

    if (parsed.length > 0) {
      const existingUsers = await this.prisma.user.findMany({
        where: { email: { in: parsed.map((p) => p.email) } },
        select: { email: true },
      });
      const existingSet = new Set(existingUsers.map((u) => u.email.toLowerCase()));
      for (const p of parsed) {
        if (existingSet.has(p.email)) {
          errors.push({ row: p.rowNumber, message: `Email "${p.email}" sudah terdaftar` });
        }
      }
    }

    const errorRows = new Set(errors.map((e) => e.row));
    const validRows = parsed.filter((p) => !errorRows.has(p.rowNumber));

    if (dryRun || errors.length > 0 || validRows.length === 0) {
      return {
        dryRun,
        totalRows: rows.length,
        validCount: validRows.length,
        importedCount: 0,
        errors: errors.sort((a, b) => a.row - b.row),
      };
    }

    const hashedRows: ((typeof validRows)[number] & { passwordHash: string })[] = [];
    for (let i = 0; i < validRows.length; i += 4) {
      const batch = await Promise.all(
        validRows.slice(i, i + 4).map(async (row) => ({
          ...row,
          passwordHash: await argon2.hash(row.password, { type: argon2.argon2id }),
        })),
      );
      hashedRows.push(...batch);
    }

    await this.prisma.$transaction(
      async (tx) => {
        for (const row of hashedRows) {
          const user = await tx.user.create({
            data: {
              email: row.email,
              name: row.name,
              passwordHash: row.passwordHash,
              status: 'ACTIVE',
              mustChangePassword: true,
            },
          });
          await tx.schoolUser.create({
            data: {
              schoolId: access.schoolId,
              userId: user.id,
              status: 'ACTIVE',
              roles: {
                create: row.roleIds.map((roleId) => ({
                  schoolId: access.schoolId,
                  roleId,
                  scopeType: 'SCHOOL',
                  scopeId: null,
                })),
              },
            },
          });
        }

        await this.audit.logAccess(tx, access, {
          action: 'system.user.import',
          entity: 'school_user',
          entityId: access.schoolId,
          after: { importedCount: hashedRows.length },
        });
      },
      { timeout: 60_000 },
    );

    return {
      dryRun: false,
      totalRows: rows.length,
      validCount: hashedRows.length,
      importedCount: hashedRows.length,
      errors: [],
    };
  }
}
