import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../../../common/pagination/pagination.js';
import { Trim } from '../../../../common/utils/transforms.js';

export const ALUMNI_ACTIVITIES = [
  'WORKING',
  'STUDYING',
  'ENTREPRENEUR',
  'SEEKING',
  'OTHER',
] as const;
export const ALUMNI_REQUEST_KINDS = ['LEGALIZATION', 'GRADUATION_LETTER', 'OTHER'] as const;
export const ALUMNI_REQUEST_STATUSES = [
  'SUBMITTED',
  'PROCESSING',
  'READY',
  'DONE',
  'REJECTED',
] as const;

export class AlumniYearQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Tahun lulus tidak valid' })
  @Min(1990)
  @Max(2100)
  year?: number;
}

export class ListAlumniQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Tahun lulus tidak valid' })
  @Min(1990)
  @Max(2100)
  year?: number;

  @IsOptional()
  @IsUUID('all', { message: 'Jurusan tidak valid' })
  majorId?: string;

  @IsOptional()
  @IsIn([...ALUMNI_ACTIVITIES, 'NONE'], { message: 'Status tidak valid' })
  activity?: (typeof ALUMNI_ACTIVITIES)[number] | 'NONE';

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class SaveTracerDto {
  @IsIn(ALUMNI_ACTIVITIES, { message: 'Kegiatan tidak valid' })
  activity!: (typeof ALUMNI_ACTIVITIES)[number];

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(150)
  institution?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(150)
  position?: string;

  @IsOptional()
  @IsBoolean()
  relevant?: boolean;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(30)
  phone?: string;

  @IsOptional()
  @Trim()
  @IsEmail({}, { message: 'Email tidak valid' })
  @MaxLength(150)
  email?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class CreateAlumniRequestDto {
  @IsIn(ALUMNI_REQUEST_KINDS, { message: 'Jenis permohonan tidak valid' })
  kind!: (typeof ALUMNI_REQUEST_KINDS)[number];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20, { message: 'Maksimal 20 lembar' })
  copies?: number;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Keperluan wajib diisi' })
  @MaxLength(300)
  purpose!: string;
}

export class ListAlumniRequestsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(ALUMNI_REQUEST_STATUSES)
  status?: (typeof ALUMNI_REQUEST_STATUSES)[number];
}

export class UpdateAlumniRequestDto {
  @IsIn(ALUMNI_REQUEST_STATUSES, { message: 'Status tidak valid' })
  status!: (typeof ALUMNI_REQUEST_STATUSES)[number];

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(300)
  staffNote?: string;
}
