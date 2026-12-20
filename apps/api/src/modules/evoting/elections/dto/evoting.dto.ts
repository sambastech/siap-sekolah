import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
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

export class ElectionDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Judul pemilihan wajib diisi' })
  @MaxLength(150)
  title!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsDateString({}, { message: 'Waktu mulai tidak valid' })
  startsAt!: string;

  @IsDateString({}, { message: 'Waktu selesai tidak valid' })
  endsAt!: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(50)
  @IsUUID('all', { each: true, message: 'Tingkat tidak valid' })
  gradeLevelIds?: string[];

  @IsOptional()
  @IsBoolean()
  showResultToVoters?: boolean;
}

export class CandidateDto {
  @Type(() => Number)
  @IsInt({ message: 'Nomor urut harus bilangan bulat' })
  @Min(1)
  @Max(99)
  number!: number;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama kandidat wajib diisi' })
  @MaxLength(150)
  name!: string;

  @IsOptional()
  @IsUUID('all', { message: 'Siswa tidak valid' })
  studentId?: string | null;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(1000)
  vision?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(3000)
  mission?: string;
}

export class ListElectionsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsIn(['ALL', 'DRAFT', 'UPCOMING', 'OPEN', 'CLOSED'])
  status?: 'ALL' | 'DRAFT' | 'UPCOMING' | 'OPEN' | 'CLOSED';
}

export class CastVoteDto {
  @IsUUID('all', { message: 'Kandidat tidak valid' })
  candidateId!: string;
}
