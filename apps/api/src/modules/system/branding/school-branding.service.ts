import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import {
  toInstitutionType,
  type InstitutionType,
} from '../../../common/school/institution-type.js';
import { UpdateSchoolBrandingDto } from './dto/school-branding.dto.js';

export const MAX_LOGO_BYTES = 512 * 1024;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export interface SchoolBrandingView {
  id: string;
  name: string;
  npsn: string | null;
  timezone: string;
  logoUrl: string | null;
  primaryColor: string | null;
  accentColor: string | null;
  institutionType: InstitutionType;
}

export interface UploadedLogoFile {
  originalname: string;
  size: number;
  buffer: Buffer;
}

export function detectImageMime(buf: Buffer): 'image/png' | 'image/jpeg' | 'image/webp' | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return 'image/png';
  }
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

function normalizeColor(raw: string | null | undefined, label: string): string | null | undefined {
  if (raw === undefined) return undefined;
  if (raw === null || raw.trim() === '') return null;
  const trimmed = raw.trim();
  if (!HEX_COLOR_RE.test(trimmed)) {
    throw new BadRequestException(`${label} harus berformat hex #RRGGBB (contoh: #1e3a8a)`);
  }
  return trimmed.toLowerCase();
}

@Injectable()
export class SchoolBrandingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async getBranding(access: Access): Promise<SchoolBrandingView> {
    const school = await this.prisma.school.findUniqueOrThrow({
      where: { id: access.schoolId },
      select: {
        id: true,
        name: true,
        npsn: true,
        timezone: true,
        logoUrl: true,
        primaryColor: true,
        accentColor: true,
        institutionType: true,
      },
    });
    return { ...school, institutionType: toInstitutionType(school.institutionType) };
  }

  async updateBranding(access: Access, dto: UpdateSchoolBrandingDto): Promise<SchoolBrandingView> {
    const primaryColor = normalizeColor(dto.primaryColor, 'Warna utama');
    const accentColor = normalizeColor(dto.accentColor, 'Warna aksen');

    return this.prisma.$transaction(async (tx) => {
      const before = await tx.school.findUniqueOrThrow({
        where: { id: access.schoolId },
        select: {
          id: true,
          name: true,
          npsn: true,
          timezone: true,
          logoUrl: true,
          primaryColor: true,
          accentColor: true,
          institutionType: true,
        },
      });

      const updated = await tx.school.update({
        where: { id: access.schoolId },
        data: {
          ...(dto.name !== undefined ? { name: dto.name } : {}),
          ...(dto.npsn !== undefined ? { npsn: dto.npsn || null } : {}),
          ...(dto.timezone !== undefined ? { timezone: dto.timezone } : {}),
          ...(primaryColor !== undefined ? { primaryColor } : {}),
          ...(accentColor !== undefined ? { accentColor } : {}),
          ...(dto.institutionType !== undefined ? { institutionType: dto.institutionType } : {}),
        },
        select: {
          id: true,
          name: true,
          npsn: true,
          timezone: true,
          logoUrl: true,
          primaryColor: true,
          accentColor: true,
          institutionType: true,
        },
      });

      await this.audit.logAccess(tx, access, {
        action: 'system.school.branding_update',
        entity: 'school',
        entityId: access.schoolId,
        before: {
          name: before.name,
          npsn: before.npsn,
          timezone: before.timezone,
          primaryColor: before.primaryColor,
          accentColor: before.accentColor,
          institutionType: before.institutionType,
        },
        after: {
          name: updated.name,
          npsn: updated.npsn,
          timezone: updated.timezone,
          primaryColor: updated.primaryColor,
          accentColor: updated.accentColor,
          institutionType: updated.institutionType,
        },
      });

      return { ...updated, institutionType: toInstitutionType(updated.institutionType) };
    });
  }

  async uploadLogo(
    access: Access,
    file: UploadedLogoFile | undefined,
  ): Promise<{ logoUrl: string }> {
    if (!file || !file.buffer || file.buffer.length === 0) {
      throw new BadRequestException('File logo wajib diunggah');
    }
    if (file.size > MAX_LOGO_BYTES || file.buffer.length > MAX_LOGO_BYTES) {
      throw new BadRequestException('Ukuran file logo maksimal 512 KB');
    }

    const mime = detectImageMime(file.buffer);
    if (!mime) {
      throw new BadRequestException('Format logo harus PNG, JPG, atau WebP yang valid');
    }

    const logoUrl = `data:${mime};base64,${file.buffer.toString('base64')}`;

    await this.prisma.$transaction(async (tx) => {
      await tx.school.update({
        where: { id: access.schoolId },
        data: { logoUrl },
      });

      await this.audit.logAccess(tx, access, {
        action: 'system.school.logo_upload',
        entity: 'school',
        entityId: access.schoolId,
        after: { mime, size: file.buffer.length },
      });
    });

    return { logoUrl };
  }

  async deleteLogo(access: Access): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.school.update({
        where: { id: access.schoolId },
        data: { logoUrl: null },
      });

      await this.audit.logAccess(tx, access, {
        action: 'system.school.logo_delete',
        entity: 'school',
        entityId: access.schoolId,
      });
    });
  }
}
