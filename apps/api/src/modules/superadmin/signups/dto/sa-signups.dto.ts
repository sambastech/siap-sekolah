import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../../../common/pagination/pagination.js';
import { Trim } from '../../../../common/utils/transforms.js';
import { BillingCycle, SignupStatus } from '../../../../generated/prisma/enums.js';

const LowerTrim = (): PropertyDecorator =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  );

const QueryBoolean = (): PropertyDecorator =>
  Transform(({ value }: { value: unknown }) => {
    if (value === true || value === 'true' || value === '1') return true;
    if (value === false || value === 'false' || value === '0') return false;
    return undefined;
  });

export class ListSignupsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(SignupStatus)
  status?: SignupStatus;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @QueryBoolean()
  @IsBoolean()
  needDomainAssistance?: boolean;
}

export class ApproveSignupDto {
  @IsOptional()
  @IsUUID()
  planId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(365)
  trialDays?: number;

  @IsOptional()
  @LowerTrim()
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Slug hanya boleh huruf kecil, angka, dan tanda hubung',
  })
  @MaxLength(60)
  slug?: string;

  @IsOptional()
  @IsEnum(BillingCycle)
  billingCycle?: BillingCycle;

  @IsOptional()
  @IsIn(['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura'])
  timezone?: string;

  @IsOptional()
  @LowerTrim()
  @IsEmail({}, { message: 'Email admin tidak valid' })
  @MaxLength(150)
  adminEmail?: string;

  @IsOptional()
  @IsBoolean()
  notifyWa?: boolean;
}

export class RejectSignupDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Alasan penolakan wajib diisi' })
  @MaxLength(500)
  rejectionReason!: string;
}

export class BulkRejectSignupsDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @IsUUID(undefined, { each: true })
  ids!: string[];

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Alasan penolakan wajib diisi' })
  @MaxLength(500)
  rejectionReason!: string;
}
