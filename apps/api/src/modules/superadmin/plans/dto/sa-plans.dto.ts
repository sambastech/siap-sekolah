import { Transform, Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import {
  INSTITUTION_TYPES,
  type InstitutionType,
} from '../../../../common/school/institution-type.js';
import { BlankToNull, Trim } from '../../../../common/utils/transforms.js';
import { BillingCycle } from '../../../../generated/prisma/enums.js';
import { MODULE_KEYS } from '../../../access/permissions/permissions.js';
import { DOMAIN_PATTERN } from '../../../domains/school-domains/dto/domain.dto.js';

const LowerTrim = (): PropertyDecorator =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  );

const DomainTransform = (): PropertyDecorator =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string'
      ? value
          .trim()
          .toLowerCase()
          .replace(/^https?:\/\//, '')
          .replace(/\/.*$/, '')
          .replace(/\.$/, '') || null
      : value,
  );

export class CreatePlanDto {
  @LowerTrim()
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Kode paket hanya boleh huruf kecil, angka, dan tanda hubung',
  })
  @MaxLength(50)
  code!: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama paket wajib diisi' })
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  description?: string;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  monthlyPrice!: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  yearlyPrice!: number;

  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  maxStudents?: number | null;

  @IsArray()
  @ArrayUnique()
  @IsIn(MODULE_KEYS, { each: true, message: 'Modul tidak dikenal' })
  includedModules!: string[];

  @IsOptional()
  @IsBoolean()
  allowCustomDomain?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(365)
  trialDays?: number;

  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdatePlanDto {
  @IsOptional()
  @LowerTrim()
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Kode paket hanya boleh huruf kecil, angka, dan tanda hubung',
  })
  @MaxLength(50)
  code?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  monthlyPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  yearlyPrice?: number;

  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  maxStudents?: number | null;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsIn(MODULE_KEYS, { each: true, message: 'Modul tidak dikenal' })
  includedModules?: string[];

  @IsOptional()
  @IsBoolean()
  allowCustomDomain?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(365)
  trialDays?: number;

  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  syncActiveSchools?: boolean;
}

export class PublicSignupDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  website?: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama sekolah wajib diisi' })
  @MaxLength(150)
  schoolName!: string;

  @IsOptional()
  @BlankToNull()
  @ValidateIf((_o, v) => v !== null)
  @IsString()
  @Matches(/^\d{8}$/, { message: 'NPSN harus 8 digit angka' })
  npsn?: string | null;

  @IsOptional()
  @IsIn(INSTITUTION_TYPES, { message: 'Jenis satuan pendidikan tidak dikenal' })
  institutionType?: InstitutionType;

  @LowerTrim()
  @IsString()
  @MinLength(3, { message: 'Subdomain minimal 3 karakter' })
  @MaxLength(60)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Subdomain hanya boleh huruf kecil, angka, dan tanda hubung',
  })
  desiredSlug!: string;

  @IsOptional()
  @DomainTransform()
  @ValidateIf((_o, v) => v !== null)
  @IsString()
  @Matches(DOMAIN_PATTERN, {
    message: 'Format domain tidak valid, contoh: sman1.sch.id',
  })
  desiredCustomDomain?: string | null;

  @IsOptional()
  @IsBoolean()
  needDomainAssistance?: boolean;

  @IsOptional()
  @BlankToNull()
  @IsString()
  @MaxLength(120)
  city?: string | null;

  @IsOptional()
  @BlankToNull()
  @IsString()
  @MaxLength(500)
  address?: string | null;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama PIC wajib diisi' })
  @MaxLength(150)
  picName!: string;

  @LowerTrim()
  @IsEmail({}, { message: 'Email PIC tidak valid' })
  @MaxLength(150)
  picEmail!: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nomor WhatsApp PIC wajib diisi' })
  @Matches(/^[0-9+\-\s()]{8,25}$/, { message: 'Nomor WhatsApp PIC tidak valid' })
  picPhone!: string;

  @IsOptional()
  @BlankToNull()
  @ValidateIf((_o, v) => v !== null)
  @IsUUID()
  planId?: string | null;

  @IsOptional()
  @IsEnum(BillingCycle)
  billingCycle?: BillingCycle;

  @IsOptional()
  @BlankToNull()
  @IsString()
  @MaxLength(1000)
  notes?: string | null;
}
