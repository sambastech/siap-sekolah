import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Trim } from '../../../../common/utils/transforms.js';
import { TermClassQueryDto } from './academic.dto.js';

export const EXTRA_PREDICATES = ['SB', 'B', 'C', 'K'] as const;

export class ExtracurricularDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama ekstrakurikuler wajib diisi' })
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(150)
  coachName?: string | null;

  @IsOptional()
  @IsBoolean()
  isMandatory?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ExtracurricularMemberRowDto {
  @IsUUID('all', { message: 'Siswa tidak valid' })
  studentId!: string;

  @IsBoolean()
  member!: boolean;

  @IsOptional()
  @IsIn([...EXTRA_PREDICATES, null], { message: 'Predikat tidak valid' })
  predicate?: (typeof EXTRA_PREDICATES)[number] | null;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  description?: string | null;
}

export class SaveExtracurricularMembersDto extends TermClassQueryDto {
  @IsArray()
  @ArrayMaxSize(200)
  @ValidateNested({ each: true })
  @Type(() => ExtracurricularMemberRowDto)
  rows!: ExtracurricularMemberRowDto[];
}
