import { IsIn, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../../common/pagination/index.js';
import { Trim } from '../../../../common/utils/transforms.js';

export const ACTIVITY_SOURCES = ['all', 'platform', 'school'] as const;
export type ActivitySource = (typeof ACTIVITY_SOURCES)[number];

const YMD = /^\d{4}-\d{2}-\d{2}$/;

export class ListPlatformActivityDto extends PaginationQueryDto {
  @IsOptional()
  @IsUUID('all', { message: 'schoolId harus UUID valid' })
  schoolId?: string;

  @IsOptional()
  @IsUUID('all', { message: 'userId harus UUID valid' })
  userId?: string;

  @IsOptional()
  @IsIn(ACTIVITY_SOURCES, { message: 'Sumber aktivitas tidak dikenal' })
  source?: ActivitySource;

  @IsOptional()
  @Trim()
  @Matches(/^[a-z_]{1,40}$/, { message: 'Modul tidak valid' })
  module?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(120)
  action?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(80)
  entity?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  entityId?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  actor?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(64)
  ip?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  location?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @Matches(YMD, { message: 'Format tanggal harus YYYY-MM-DD' })
  from?: string;

  @IsOptional()
  @Matches(YMD, { message: 'Format tanggal harus YYYY-MM-DD' })
  to?: string;
}
