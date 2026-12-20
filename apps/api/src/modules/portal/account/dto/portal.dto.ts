import { IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { Trim } from '../../../../common/utils/transforms.js';

export class PortalLoginDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'NISN atau NIS wajib diisi' })
  @MaxLength(50)
  identifier!: string;

  @IsString()
  @IsNotEmpty({ message: 'Kata sandi wajib diisi' })
  @MaxLength(128)
  password!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(80)
  schoolSlug?: string;
}

export class PortalChangePasswordDto {
  @IsString()
  @IsNotEmpty({ message: 'Kata sandi saat ini wajib diisi' })
  @MaxLength(128)
  currentPassword!: string;

  @IsString()
  @IsNotEmpty({ message: 'Kata sandi baru wajib diisi' })
  @MaxLength(128)
  newPassword!: string;
}

export class PortalAttendanceQueryDto {
  @IsOptional()
  @Matches(/^\d{4}-\d{2}$/, { message: 'Bulan harus berformat YYYY-MM' })
  month?: string;
}
