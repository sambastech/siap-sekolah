import {
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { PaginationQueryDto } from '../../../../common/pagination/pagination.js';
import { YMD_RE } from '../../../../common/utils/dates.js';
import { Trim } from '../../../../common/utils/transforms.js';

export const SAFETY_CATEGORIES = [
  'PHYSICAL',
  'PSYCHOLOGICAL',
  'BULLYING',
  'SEXUAL',
  'DISCRIMINATION',
  'CYBER',
  'OTHER',
] as const;

export const SAFETY_STATUSES = [
  'RECEIVED',
  'IN_REVIEW',
  'COLLABORATIVE',
  'REFERRED',
  'CLOSED',
] as const;

export class CreateSafetyReportDto {
  @IsIn(SAFETY_CATEGORIES, { message: 'Jenis kejadian tidak valid' })
  category!: (typeof SAFETY_CATEGORIES)[number];

  @IsOptional()
  @Matches(YMD_RE, { message: 'Tanggal kejadian tidak valid' })
  incidentDate?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(200)
  location?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  involved?: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Ceritakan kejadiannya' })
  @MaxLength(5000)
  description!: string;

  @IsOptional()
  @IsBoolean()
  anonymous?: boolean;

  @IsOptional()
  @IsBoolean()
  againstPrincipal?: boolean;
}

export class ListSafetyQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn([...SAFETY_STATUSES, 'OPEN'])
  status?: (typeof SAFETY_STATUSES)[number] | 'OPEN';
}

export class SafetyActionDto {
  @IsIn(['REVIEW', 'COLLABORATIVE', 'REFER', 'NOTE'], { message: 'Tindakan tidak valid' })
  action!: 'REVIEW' | 'COLLABORATIVE' | 'REFER' | 'NOTE';

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(2000)
  note?: string;
}

export class SafetyConcludeDto {
  @IsIn(['PROVEN', 'NOT_PROVEN'], { message: 'Hasil tidak valid' })
  outcome!: 'PROVEN' | 'NOT_PROVEN';

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Kesimpulan wajib diisi' })
  @MaxLength(3000)
  conclusion!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(3000)
  recommendation?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(2000)
  recovery?: string;
}
