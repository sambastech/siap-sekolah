import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { PaginationQueryDto } from '../../../../common/pagination/index.js';
import { MODULE_KEYS } from '../../../access/permissions/permissions.js';
import {
  INSTITUTION_TYPES,
  type InstitutionType,
} from '../../../../common/school/institution-type.js';
import { Trim } from '../../../../common/utils/transforms.js';

export class ListPlatformSchoolsDto extends PaginationQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsIn(INSTITUTION_TYPES, { message: 'Jenis satuan pendidikan tidak dikenal' })
  institutionType?: InstitutionType;
}

export class CreatePlatformSchoolDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama sekolah wajib diisi' })
  @MaxLength(120)
  name!: string;

  @Trim()
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Slug hanya boleh huruf kecil, angka, dan tanda hubung',
  })
  @MaxLength(60)
  slug!: string;

  @IsIn(['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura'], {
    message: 'Zona waktu harus Asia/Jakarta, Asia/Makassar, atau Asia/Jayapura',
  })
  timezone!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @Matches(/^\d{8}$/, { message: 'NPSN harus 8 digit angka' })
  npsn?: string;

  @IsOptional()
  @IsIn(INSTITUTION_TYPES, { message: 'Jenis satuan pendidikan tidak dikenal' })
  institutionType?: InstitutionType;

  @IsArray()
  @ArrayMinSize(1)
  @IsIn(MODULE_KEYS, { each: true, message: 'Modul tidak dikenal' })
  modules!: string[];

  @Trim()
  @IsEmail({}, { message: 'Email admin tidak valid' })
  adminEmail!: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama admin wajib diisi' })
  @MaxLength(120)
  adminName!: string;

  @IsOptional()
  @IsDateString({ strict: true })
  startsAt?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  endsAt?: string;
}

export class UpdatePlatformSchoolDto {
  @IsOptional()
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama sekolah wajib diisi' })
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'Slug hanya boleh huruf kecil, angka, dan tanda hubung',
  })
  @MaxLength(60)
  slug?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @Matches(/^(\d{8})?$/, { message: 'NPSN harus 8 digit angka' })
  npsn?: string;

  @IsOptional()
  @IsIn(['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura'], {
    message: 'Zona waktu harus Asia/Jakarta, Asia/Makassar, atau Asia/Jayapura',
  })
  timezone?: string;

  @IsOptional()
  @IsIn(INSTITUTION_TYPES, { message: 'Jenis satuan pendidikan tidak dikenal' })
  institutionType?: InstitutionType;

  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsNumber({ maxDecimalPlaces: 6 }, { message: 'Latitude harus angka' })
  @Min(-90, { message: 'Latitude antara -90 dan 90' })
  @Max(90, { message: 'Latitude antara -90 dan 90' })
  latitude?: number | null;

  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsNumber({ maxDecimalPlaces: 6 }, { message: 'Longitude harus angka' })
  @Min(-180, { message: 'Longitude antara -180 dan 180' })
  @Max(180, { message: 'Longitude antara -180 dan 180' })
  longitude?: number | null;
}

export class SuspendPlatformSchoolDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Alasan penangguhan wajib diisi' })
  @MaxLength(300)
  reason!: string;
}
