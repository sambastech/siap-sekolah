import { IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { Trim } from '../../../../common/utils/transforms.js';
import { YMD_RE } from '../../../../common/utils/dates.js';

export class CreateHolidayDto {
  @Matches(YMD_RE, { message: 'Tanggal harus berformat YYYY-MM-DD' })
  date!: string;

  @IsOptional()
  @Matches(YMD_RE, { message: 'Tanggal selesai harus berformat YYYY-MM-DD' })
  endDate?: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama hari libur wajib diisi' })
  @MaxLength(120)
  name!: string;
}

export class ListHolidaysQueryDto {
  @IsOptional()
  @Matches(YMD_RE, { message: 'Tanggal harus berformat YYYY-MM-DD' })
  from?: string;

  @IsOptional()
  @Matches(YMD_RE, { message: 'Tanggal harus berformat YYYY-MM-DD' })
  to?: string;
}
