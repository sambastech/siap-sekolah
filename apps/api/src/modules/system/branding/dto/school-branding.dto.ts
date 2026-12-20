import { IsIn, IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import {
  INSTITUTION_TYPES,
  type InstitutionType,
} from '../../../../common/school/institution-type.js';
import { Trim } from '../../../../common/utils/transforms.js';

export class UpdateSchoolBrandingDto {
  @IsOptional()
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama sekolah tidak boleh kosong' })
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(32)
  npsn?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(7)
  primaryColor?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(7)
  accentColor?: string | null;

  @IsOptional()
  @IsIn(['Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura'], {
    message: 'Zona waktu harus Asia/Jakarta (WIB), Asia/Makassar (WITA), atau Asia/Jayapura (WIT)',
  })
  timezone?: string;

  @IsOptional()
  @IsIn(INSTITUTION_TYPES, { message: 'Jenis satuan pendidikan tidak dikenal' })
  institutionType?: InstitutionType;
}
