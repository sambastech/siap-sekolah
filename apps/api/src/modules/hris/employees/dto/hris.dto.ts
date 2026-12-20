import { Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { PaginationQueryDto } from '../../../../common/pagination/pagination.js';
import { YMD_RE } from '../../../../common/utils/dates.js';
import { BlankToNull, Trim } from '../../../../common/utils/transforms.js';
import {
  EmployeeCategory,
  HrisAssignmentStatus,
  HrisAssignmentType,
} from '../../../../generated/prisma/enums.js';

const DATE_MSG = { message: 'Tanggal harus berformat YYYY-MM-DD' };

export class ListEmployeesQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsIn(['TEACHER', 'STAFF', 'UNSET'])
  category?: 'TEACHER' | 'STAFF' | 'UNSET';

  @IsOptional()
  @IsIn(['ACTIVE', 'INACTIVE'])
  status?: 'ACTIVE' | 'INACTIVE';
}

export class UpdateEmployeeProfileDto {
  @IsEnum(EmployeeCategory)
  category!: EmployeeCategory;

  @IsOptional()
  @Trim()
  @BlankToNull()
  @IsString()
  @MaxLength(100)
  position?: string | null;

  @IsOptional()
  @Trim()
  @BlankToNull()
  @IsString()
  @MaxLength(100)
  birthPlace?: string | null;

  @IsOptional()
  @BlankToNull()
  @ValidateIf((_, v) => v !== null)
  @Matches(YMD_RE, DATE_MSG)
  birthDate?: string | null;

  @IsOptional()
  @BlankToNull()
  @ValidateIf((_, v) => v !== null)
  @Matches(YMD_RE, DATE_MSG)
  joinDate?: string | null;

  @IsOptional()
  @Trim()
  @BlankToNull()
  @IsString()
  @MaxLength(100)
  lastEducation?: string | null;

  @IsOptional()
  @Trim()
  @BlankToNull()
  @IsString()
  @MaxLength(300)
  address?: string | null;
}

export class ListAssignmentsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(HrisAssignmentType)
  type?: HrisAssignmentType;

  @IsOptional()
  @IsEnum(HrisAssignmentStatus)
  status?: HrisAssignmentStatus;

  @IsOptional()
  @IsUUID()
  teacherId?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class CreateAssignmentDto {
  @IsUUID()
  teacherId!: string;

  @IsEnum(HrisAssignmentType)
  type!: HrisAssignmentType;

  @ValidateIf((o: CreateAssignmentDto) => o.type === 'HOMEROOM')
  @IsUUID('all', { message: 'Kelas wajib dipilih untuk wali kelas' })
  classroomId?: string;

  @ValidateIf((o: CreateAssignmentDto) => o.type === 'DUTY')
  @Type(() => Number)
  @IsInt({ message: 'Hari piket wajib dipilih' })
  @Min(1)
  @Max(7)
  weekday?: number;

  @ValidateIf((o: CreateAssignmentDto) => o.type === 'OTHER')
  @Trim()
  @IsString()
  @Matches(/\S/, { message: 'Nama tugas wajib diisi' })
  @MaxLength(100)
  title?: string;

  @IsOptional()
  @Matches(YMD_RE, DATE_MSG)
  startDate?: string;

  @IsOptional()
  @BlankToNull()
  @ValidateIf((_, v) => v !== null)
  @Matches(YMD_RE, DATE_MSG)
  endDate?: string | null;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(300)
  note?: string;
}

export class EndAssignmentDto {
  @IsOptional()
  @Matches(YMD_RE, DATE_MSG)
  endDate?: string;
}
