import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { PaginationQueryDto } from '../../../../common/pagination/index.js';
import { Trim } from '../../../../common/utils/transforms.js';

export class PpdbDocumentItemDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  url?: string;

  @IsOptional()
  @IsBoolean()
  checked?: boolean;
}

export class ListPpdbApplicantsDto extends PaginationQueryDto {
  @IsOptional()
  @IsUUID('all')
  periodId?: string;

  @IsOptional()
  @IsUUID('all')
  trackId?: string;

  @IsOptional()
  @IsIn([
    'SUBMITTED',
    'REVISION_NEEDED',
    'VERIFIED',
    'ACCEPTED',
    'WAITLIST',
    'REJECTED',
    'ENROLLED',
    'WITHDRAWN',
  ])
  status?:
    | 'SUBMITTED'
    | 'REVISION_NEEDED'
    | 'VERIFIED'
    | 'ACCEPTED'
    | 'WAITLIST'
    | 'REJECTED'
    | 'ENROLLED'
    | 'WITHDRAWN';

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class CreatePpdbApplicantDto {
  @IsUUID('all', { message: 'Gelombang SPMB wajib dipilih' })
  periodId!: string;

  @IsOptional()
  @IsUUID('all')
  trackId?: string;

  @IsOptional()
  @IsUUID('all')
  majorId?: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama lengkap wajib diisi' })
  @MaxLength(150)
  fullName!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(20)
  nisn?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(20)
  nik?: string;

  @IsIn(['MALE', 'FEMALE'], { message: 'Jenis kelamin harus MALE atau FEMALE' })
  gender!: 'MALE' | 'FEMALE';

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  birthPlace?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  birthDate?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(40)
  religion?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(400)
  address?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(30)
  phone?: string;

  @IsOptional()
  @Trim()
  @IsEmail({}, { message: 'Format email tidak valid' })
  @MaxLength(120)
  email?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(150)
  previousSchool?: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama orang tua/wali wajib diisi' })
  @MaxLength(150)
  guardianName!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(30)
  guardianPhone?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(50)
  guardianRelation?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(80)
  guardianOccupation?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PpdbDocumentItemDto)
  documents?: PpdbDocumentItemDto[];
}

export class ReviewPpdbApplicantDto {
  @IsIn([
    'SUBMITTED',
    'REVISION_NEEDED',
    'VERIFIED',
    'ACCEPTED',
    'WAITLIST',
    'REJECTED',
    'WITHDRAWN',
  ])
  status!:
    | 'SUBMITTED'
    | 'REVISION_NEEDED'
    | 'VERIFIED'
    | 'ACCEPTED'
    | 'WAITLIST'
    | 'REJECTED'
    | 'WITHDRAWN';

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  score?: number;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  statusNote?: string;
}

export class EnrollPpdbApplicantDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'NIS siswa baru wajib diisi' })
  @MaxLength(40)
  nis!: string;

  @IsOptional()
  @IsUUID('all')
  classroomId?: string;
}
