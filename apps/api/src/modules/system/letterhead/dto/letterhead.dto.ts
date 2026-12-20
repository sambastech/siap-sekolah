import { IsEmail, IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { BlankToNull } from '../../../../common/utils/transforms.js';

export const LOGO_SIDES = ['left', 'right'] as const;
export type LogoSide = (typeof LOGO_SIDES)[number];

export class LogoSideParamDto {
  @IsIn(LOGO_SIDES, { message: 'Posisi logo harus left atau right' })
  side!: LogoSide;
}

export class UpdateLetterheadDto {
  @IsOptional()
  @BlankToNull()
  @IsString()
  @MaxLength(120)
  parentAgency?: string | null;

  @IsOptional()
  @BlankToNull()
  @IsString()
  @MaxLength(120)
  department?: string | null;

  @IsOptional()
  @BlankToNull()
  @IsString()
  @MaxLength(120)
  schoolName?: string | null;

  @IsOptional()
  @BlankToNull()
  @IsString()
  @MaxLength(60)
  accreditation?: string | null;

  @IsOptional()
  @BlankToNull()
  @IsString()
  @MaxLength(255)
  address?: string | null;

  @IsOptional()
  @BlankToNull()
  @Matches(/^[0-9]{5}$/, { message: 'Kode pos harus 5 digit angka' })
  postalCode?: string | null;

  @IsOptional()
  @BlankToNull()
  @IsString()
  @MaxLength(40)
  phone?: string | null;

  @IsOptional()
  @BlankToNull()
  @IsEmail({}, { message: 'Format email tidak valid' })
  @MaxLength(120)
  email?: string | null;

  @IsOptional()
  @BlankToNull()
  @IsString()
  @MaxLength(120)
  website?: string | null;

  @IsOptional()
  @BlankToNull()
  @IsString()
  @MaxLength(60)
  signCity?: string | null;

  @IsOptional()
  @BlankToNull()
  @IsString()
  @MaxLength(120)
  principalName?: string | null;

  @IsOptional()
  @BlankToNull()
  @Matches(/^[0-9 ]{1,30}$/, { message: 'NIP hanya boleh berisi angka dan spasi' })
  principalNip?: string | null;
}
