import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { Trim } from '../../../../common/utils/transforms.js';

export class CheckPpdbStatusDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nomor pendaftaran wajib diisi' })
  @MaxLength(40)
  registrationNo!: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Kode akses wajib diisi' })
  @MaxLength(20)
  accessCode!: string;
}
