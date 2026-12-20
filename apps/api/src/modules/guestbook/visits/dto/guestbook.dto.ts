import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../../../common/pagination/pagination.js';
import { YMD_RE } from '../../../../common/utils/dates.js';
import { Trim } from '../../../../common/utils/transforms.js';

export class PublicGuestDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama wajib diisi' })
  @MaxLength(120)
  name!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(150)
  institution?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @Matches(/^[0-9+\-\s]{6,20}$/, { message: 'Nomor HP tidak valid' })
  phone?: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Keperluan wajib diisi' })
  @MaxLength(300)
  purpose!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(120)
  meetWith?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1, { message: 'Minimal 1 orang' })
  @Max(100)
  visitorCount?: number;

  @IsOptional()
  @IsString()
  @MaxLength(0, { message: 'Permintaan tidak valid' })
  website?: string;
}

export class GuestVisitDto extends PublicGuestDto {
  @IsOptional()
  @IsUUID('all', { message: 'Guru/pegawai tidak valid' })
  teacherId?: string | null;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class ListVisitsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsIn(['ALL', 'IN', 'OUT'])
  status?: 'ALL' | 'IN' | 'OUT';

  @IsOptional()
  @IsIn(['DESK', 'SELF'])
  source?: 'DESK' | 'SELF';

  @IsOptional()
  @Matches(YMD_RE, { message: 'Tanggal tidak valid' })
  from?: string;

  @IsOptional()
  @Matches(YMD_RE, { message: 'Tanggal tidak valid' })
  to?: string;
}

export class SearchHostsQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  q?: string;
}
