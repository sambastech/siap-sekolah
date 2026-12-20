import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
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
import { DisciplineSeverity } from '../../../../generated/prisma/enums.js';

export class RuleDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama pelanggaran wajib diisi' })
  @MaxLength(150)
  name!: string;

  @IsEnum(DisciplineSeverity)
  severity!: DisciplineSeverity;

  @Type(() => Number)
  @IsInt({ message: 'Poin harus bilangan bulat' })
  @Min(1)
  @Max(1000)
  points!: number;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(300)
  description?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ListRulesQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsIn(['ACTIVE', 'INACTIVE', 'ALL'])
  status?: 'ACTIVE' | 'INACTIVE' | 'ALL';
}

export class CreateRecordDto {
  @IsUUID()
  studentId!: string;

  @IsUUID()
  ruleId!: string;

  @IsOptional()
  @IsDateString({ strict: true })
  occurredAt?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  location?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(1000)
  description?: string;
}

export class VoidRecordDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Alasan pembatalan wajib diisi' })
  @MaxLength(300)
  reason!: string;
}

export class ListRecordsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsUUID()
  studentId?: string;

  @IsOptional()
  @IsUUID()
  classroomId?: string;

  @IsOptional()
  @IsUUID()
  ruleId?: string;

  @IsOptional()
  @IsEnum(DisciplineSeverity)
  severity?: DisciplineSeverity;

  @IsOptional()
  @IsIn(['VALID', 'VOID', 'ALL'])
  status?: 'VALID' | 'VOID' | 'ALL';

  @IsOptional()
  @Matches(YMD_RE)
  from?: string;

  @IsOptional()
  @Matches(YMD_RE)
  to?: string;
}

export class ListStudentPointsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsUUID()
  classroomId?: string;

  @IsOptional()
  @IsIn(['ALL', 'WITH_POINTS', 'THRESHOLD'])
  filter?: 'ALL' | 'WITH_POINTS' | 'THRESHOLD';
}

export class CreateNoteDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Tindakan wajib diisi' })
  @MaxLength(150)
  action!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

export class SearchStudentsQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  q?: string;
}
