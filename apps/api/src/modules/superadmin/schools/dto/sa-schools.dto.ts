import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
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
  ValidateIf,
} from 'class-validator';
import { PaginationQueryDto } from '../../../../common/pagination/pagination.js';
import {
  INSTITUTION_TYPES,
  type InstitutionType,
} from '../../../../common/school/institution-type.js';
import { BlankToNull, Trim } from '../../../../common/utils/transforms.js';
import {
  BillingCycle,
  SaasSubscriptionStatus,
  SchoolStatus,
} from '../../../../generated/prisma/enums.js';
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

const TZ_CHOICES = ['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura'] as const;

export class ListSaSchoolsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(SchoolStatus)
  status?: SchoolStatus;

  @IsOptional()
  @IsEnum(SaasSubscriptionStatus)
  subscriptionStatus?: SaasSubscriptionStatus;

  @IsOptional()
  @IsUUID()
  planId?: string;

  @IsOptional()
  @IsIn(INSTITUTION_TYPES)
  institutionType?: InstitutionType;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class CreateSaSchoolDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama sekolah wajib diisi' })
  @MaxLength(150)
  name!: string;

  @LowerTrim()
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Slug hanya boleh huruf kecil, angka, dan tanda hubung',
  })
  @MaxLength(60)
  slug!: string;

  @IsOptional()
  @IsIn(TZ_CHOICES)
  timezone?: string;

  @IsOptional()
  @BlankToNull()
  @ValidateIf((_o, v) => v !== null)
  @IsString()
  @Matches(/^\d{8}$/, { message: 'NPSN harus 8 digit angka' })
  npsn?: string | null;

  @IsOptional()
  @IsIn(INSTITUTION_TYPES)
  institutionType?: InstitutionType;

  @IsOptional()
  @BlankToNull()
  @IsString()
  @MaxLength(150)
  picName?: string | null;

  @IsOptional()
  @BlankToNull()
  @IsString()
  @MaxLength(30)
  picPhone?: string | null;

  @IsOptional()
  @BlankToNull()
  @ValidateIf((_o, v) => v !== null)
  @LowerTrim()
  @IsEmail()
  @MaxLength(150)
  picEmail?: string | null;

  @IsOptional()
  @BlankToNull()
  @ValidateIf((_o, v) => v !== null)
  @IsUUID()
  organizationId?: string | null;

  @IsOptional()
  @IsBoolean()
  isDemo?: boolean;

  @LowerTrim()
  @IsEmail({}, { message: 'Email admin tidak valid' })
  @MaxLength(150)
  adminEmail!: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama admin wajib diisi' })
  @MaxLength(150)
  adminName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  adminPassword?: string;

  @IsOptional()
  @IsUUID()
  planId?: string;

  @IsOptional()
  @IsEnum(BillingCycle)
  billingCycle?: BillingCycle;

  @IsOptional()
  @IsIn(['TRIAL', 'ACTIVE'])
  subscriptionStatus?: 'TRIAL' | 'ACTIVE';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(365)
  trialDays?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1825)
  periodDays?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  priceAmount?: number;

  @IsOptional()
  @IsBoolean()
  notifyWa?: boolean;
}

export class UpdateSaSchoolDto {
  @IsOptional()
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name?: string;

  @IsOptional()
  @LowerTrim()
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Slug hanya boleh huruf kecil, angka, dan tanda hubung',
  })
  @MaxLength(60)
  slug?: string;

  @IsOptional()
  @BlankToNull()
  @ValidateIf((_o, v) => v !== null)
  @IsString()
  @Matches(/^\d{8}$/, { message: 'NPSN harus 8 digit angka' })
  npsn?: string | null;

  @IsOptional()
  @IsIn(INSTITUTION_TYPES)
  institutionType?: InstitutionType;

  @IsOptional()
  @IsIn(TZ_CHOICES)
  timezone?: string;

  @IsOptional()
  @BlankToNull()
  @IsString()
  @MaxLength(150)
  picName?: string | null;

  @IsOptional()
  @BlankToNull()
  @IsString()
  @MaxLength(30)
  picPhone?: string | null;

  @IsOptional()
  @BlankToNull()
  @ValidateIf((_o, v) => v !== null)
  @LowerTrim()
  @IsEmail()
  @MaxLength(150)
  picEmail?: string | null;

  @IsOptional()
  @BlankToNull()
  @ValidateIf((_o, v) => v !== null)
  @IsUUID()
  organizationId?: string | null;

  @IsOptional()
  @IsBoolean()
  isDemo?: boolean;
}

export class SuspendSaSchoolDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Alasan penangguhan wajib diisi' })
  @MaxLength(300)
  reason!: string;

  @IsOptional()
  @IsBoolean()
  notifyWa?: boolean;
}

export class UpdateSaSubscriptionDto {
  @IsOptional()
  @IsUUID()
  planId?: string;

  @IsOptional()
  @IsEnum(BillingCycle)
  billingCycle?: BillingCycle;

  @IsOptional()
  @IsEnum(SaasSubscriptionStatus)
  status?: SaasSubscriptionStatus;

  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  priceAmount?: number;

  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @Type(() => Number)
  @IsInt()
  @Min(1)
  maxStudentsOverride?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(90)
  graceDays?: number;

  @IsOptional()
  @IsBoolean()
  autoSuspend?: boolean;

  @IsOptional()
  @IsDateString()
  currentPeriodEnd?: string;
}

export class ExtendSaSubscriptionDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1825)
  days?: number;

  @IsOptional()
  @IsDateString()
  until?: string;
}

export class SetModuleOverrideDto {
  @IsIn(['GRANT', 'REVOKE', 'AUTO'])
  mode!: 'GRANT' | 'REVOKE' | 'AUTO';
}

export class UpdateSaDomainDto {
  @IsOptional()
  @DomainTransform()
  @ValidateIf((_o, v) => v !== null)
  @IsString()
  @Matches(DOMAIN_PATTERN, {
    message: 'Format domain tidak valid, contoh: sman1.sch.id',
  })
  customDomain?: string | null;

  @IsOptional()
  @BlankToNull()
  @IsString()
  @MaxLength(120)
  customDomainRegistrar?: string | null;

  @IsOptional()
  @BlankToNull()
  @ValidateIf((_o, v) => v !== null)
  @IsDateString()
  customDomainExpiresAt?: string | null;

  @IsOptional()
  @IsBoolean()
  customDomainManagedBySa?: boolean;
}
