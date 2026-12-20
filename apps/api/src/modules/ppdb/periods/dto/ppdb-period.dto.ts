import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Max,
  Min,
} from 'class-validator';
import { Trim } from '../../../../common/utils/transforms.js';

const TRACK_KINDS = ['DOMICILE', 'AFFIRMATION', 'ACHIEVEMENT', 'TRANSFER', 'OTHER'] as const;

export class SpmbPresetDto {
  @Type(() => Number)
  @IsInt({ message: 'Daya tampung harus bilangan bulat' })
  @Min(1, { message: 'Daya tampung minimal 1' })
  @Max(10000)
  capacity!: number;
}

export class CreatePpdbPeriodDto {
  @IsUUID('all', { message: 'Tahun ajaran wajib dipilih' })
  academicYearId!: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama gelombang wajib diisi' })
  @MaxLength(120)
  name!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsDateString({ strict: true }, { message: 'Tanggal mulai harus berformat YYYY-MM-DD' })
  registrationStart!: string;

  @IsDateString({ strict: true }, { message: 'Tanggal selesai harus berformat YYYY-MM-DD' })
  registrationEnd!: string;

  @IsOptional()
  @IsDateString({ strict: true }, { message: 'Tanggal pengumuman harus berformat YYYY-MM-DD' })
  announcementDate?: string;

  @IsOptional()
  @IsIn(['DRAFT', 'OPEN', 'CLOSED', 'ARCHIVED'])
  status?: 'DRAFT' | 'OPEN' | 'CLOSED' | 'ARCHIVED';

  @IsOptional()
  @IsBoolean()
  isPublicOpen?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  requirements?: string[];
}

export class UpdatePpdbPeriodDto {
  @IsOptional()
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  registrationStart?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  registrationEnd?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  announcementDate?: string | null;

  @IsOptional()
  @IsIn(['DRAFT', 'OPEN', 'CLOSED', 'ARCHIVED'])
  status?: 'DRAFT' | 'OPEN' | 'CLOSED' | 'ARCHIVED';

  @IsOptional()
  @IsBoolean()
  isPublicOpen?: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  requirements?: string[];
}

export class CreatePpdbTrackDto {
  @IsUUID('all', { message: 'Gelombang wajib dipilih' })
  periodId!: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama jalur wajib diisi' })
  @MaxLength(80)
  name!: string;

  @IsOptional()
  @IsIn(TRACK_KINDS)
  kind?: (typeof TRACK_KINDS)[number];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  quota?: number;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(300)
  description?: string;
}

export class UpdatePpdbTrackDto {
  @IsOptional()
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name?: string;

  @IsOptional()
  @IsIn(TRACK_KINDS)
  kind?: (typeof TRACK_KINDS)[number];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  quota?: number | null;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(300)
  description?: string | null;
}
