import { BadRequestException, Injectable } from '@nestjs/common';
import { leaderTitle, toInstitutionType } from '../../../common/school/institution-type.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import {
  detectImageMime,
  MAX_LOGO_BYTES,
  type UploadedLogoFile,
} from '../branding/school-branding.service.js';
import type { LogoSide, UpdateLetterheadDto } from './dto/letterhead.dto.js';

const TEXT_FIELDS = [
  'parentAgency',
  'department',
  'schoolName',
  'accreditation',
  'address',
  'postalCode',
  'phone',
  'email',
  'website',
  'signCity',
  'principalName',
  'principalNip',
] as const;

type TextField = (typeof TEXT_FIELDS)[number];
type TextValues = Record<TextField, string | null>;

export interface LetterheadSettings extends TextValues {
  leftLogoUrl: string | null;
  rightLogoUrl: string | null;
}

export interface LetterheadView extends TextValues {
  schoolName: string;
  npsn: string | null;
  leftLogoUrl: string | null;
  rightLogoUrl: string | null;
  principalTitle: string;
}

export interface LetterheadAdminView {
  settings: LetterheadSettings;
  defaults: { schoolName: string; npsn: string | null; logoUrl: string | null };
  resolved: LetterheadView;
}

const EMPTY_SETTINGS: LetterheadSettings = {
  parentAgency: null,
  department: null,
  schoolName: null,
  accreditation: null,
  address: null,
  postalCode: null,
  phone: null,
  email: null,
  website: null,
  signCity: null,
  principalName: null,
  principalNip: null,
  leftLogoUrl: null,
  rightLogoUrl: null,
};

const LOGO_COLUMN = { left: 'leftLogoUrl', right: 'rightLogoUrl' } as const;

function pickText(s: LetterheadSettings): TextValues {
  return Object.fromEntries(TEXT_FIELDS.map((k) => [k, s[k]])) as TextValues;
}

@Injectable()
export class LetterheadService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private async load(schoolId: string): Promise<LetterheadAdminView> {
    const school = await this.prisma.school.findUniqueOrThrow({
      where: { id: schoolId },
      select: {
        name: true,
        npsn: true,
        logoUrl: true,
        institutionType: true,
        letterhead: true,
      },
    });
    const settings: LetterheadSettings = { ...EMPTY_SETTINGS };
    if (school.letterhead) {
      for (const k of Object.keys(EMPTY_SETTINGS) as (keyof LetterheadSettings)[]) {
        settings[k] = school.letterhead[k];
      }
    }
    return {
      settings,
      defaults: { schoolName: school.name, npsn: school.npsn, logoUrl: school.logoUrl },
      resolved: {
        ...pickText(settings),
        schoolName: settings.schoolName ?? school.name,
        npsn: school.npsn,
        leftLogoUrl: settings.leftLogoUrl ?? school.logoUrl,
        rightLogoUrl: settings.rightLogoUrl,
        principalTitle: leaderTitle(toInstitutionType(school.institutionType)),
      },
    };
  }

  async resolved(schoolId: string): Promise<LetterheadView> {
    return (await this.load(schoolId)).resolved;
  }

  admin(access: Access): Promise<LetterheadAdminView> {
    return this.load(access.schoolId);
  }

  async update(access: Access, dto: UpdateLetterheadDto): Promise<LetterheadAdminView> {
    const data: Partial<TextValues> = {};
    for (const k of TEXT_FIELDS) {
      if (dto[k] !== undefined) data[k] = dto[k];
    }
    const before = await this.load(access.schoolId);
    await this.prisma.$transaction(async (tx) => {
      await tx.schoolLetterhead.upsert({
        where: { schoolId: access.schoolId },
        create: { schoolId: access.schoolId, ...data },
        update: data,
      });
      await this.audit.logAccess(tx, access, {
        action: 'system.letterhead.update',
        entity: 'school_letterhead',
        entityId: access.schoolId,
        before: pickText(before.settings),
        after: { ...pickText(before.settings), ...data },
      });
    });
    return this.load(access.schoolId);
  }

  async uploadLogo(
    access: Access,
    side: LogoSide,
    file: UploadedLogoFile | undefined,
  ): Promise<LetterheadAdminView> {
    if (!file?.buffer?.length) throw new BadRequestException('File logo wajib diunggah');
    if (file.size > MAX_LOGO_BYTES || file.buffer.length > MAX_LOGO_BYTES) {
      throw new BadRequestException('Ukuran file logo maksimal 512 KB');
    }
    const mime = detectImageMime(file.buffer);
    if (!mime) throw new BadRequestException('Format logo harus PNG, JPG, atau WebP yang valid');
    const url = `data:${mime};base64,${file.buffer.toString('base64')}`;
    await this.setLogo(access, side, url, { mime, size: file.buffer.length });
    return this.load(access.schoolId);
  }

  async deleteLogo(access: Access, side: LogoSide): Promise<LetterheadAdminView> {
    await this.setLogo(access, side, null, null);
    return this.load(access.schoolId);
  }

  private async setLogo(
    access: Access,
    side: LogoSide,
    url: string | null,
    meta: { mime: string; size: number } | null,
  ): Promise<void> {
    const column = LOGO_COLUMN[side];
    await this.prisma.$transaction(async (tx) => {
      await tx.schoolLetterhead.upsert({
        where: { schoolId: access.schoolId },
        create: { schoolId: access.schoolId, [column]: url },
        update: { [column]: url },
      });
      await this.audit.logAccess(tx, access, {
        action: url ? 'system.letterhead.logo_upload' : 'system.letterhead.logo_delete',
        entity: 'school_letterhead',
        entityId: access.schoolId,
        after: { side, ...(meta ?? {}) },
      });
    });
  }
}
