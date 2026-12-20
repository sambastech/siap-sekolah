import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Trim } from '../../../../common/utils/transforms.js';

export class SubjectDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Kode mapel wajib diisi' })
  @MaxLength(20)
  code!: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama mapel wajib diisi' })
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(60)
  group?: string;

  @Type(() => Number)
  @IsInt({ message: 'KKM harus bilangan bulat' })
  @Min(0)
  @Max(100)
  kkm!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(999)
  sortOrder?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ClassSubjectsQueryDto {
  @IsUUID('all', { message: 'Kelas tidak valid' })
  classroomId!: string;
}

export class AddClassSubjectsDto {
  @IsUUID('all', { message: 'Kelas tidak valid' })
  classroomId!: string;

  @IsArray()
  @ArrayMaxSize(60)
  @IsUUID('all', { each: true, message: 'Mapel tidak valid' })
  subjectIds!: string[];
}

export class UpdateClassSubjectDto {
  @IsOptional()
  @IsUUID('all', { message: 'Guru tidak valid' })
  teacherId?: string | null;

  @Type(() => Number)
  @IsInt({ message: 'KKM harus bilangan bulat' })
  @Min(0)
  @Max(100)
  kkm!: number;
}

export class TermClassQueryDto {
  @IsUUID('all', { message: 'Kelas tidak valid' })
  classroomId!: string;

  @IsUUID('all', { message: 'Semester tidak valid' })
  termId!: string;
}

export class GradeSheetQueryDto {
  @IsUUID('all', { message: 'Mapel kelas tidak valid' })
  classSubjectId!: string;

  @IsUUID('all', { message: 'Semester tidak valid' })
  termId!: string;
}

export class GradeImportQueryDto extends GradeSheetQueryDto {
  @IsOptional()
  @IsIn(['true', 'false'])
  dryRun?: string;
}

export class GradeRowDto {
  @IsUUID('all')
  studentId!: string;

  @IsOptional()
  @Type(() => Number)
  @Min(0, { message: 'Nilai minimal 0' })
  @Max(100, { message: 'Nilai maksimal 100' })
  knowledge?: number | null;

  @IsOptional()
  @Type(() => Number)
  @Min(0, { message: 'Nilai minimal 0' })
  @Max(100, { message: 'Nilai maksimal 100' })
  skill?: number | null;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  description?: string | null;
}

export class SaveGradesDto extends GradeSheetQueryDto {
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => GradeRowDto)
  rows!: GradeRowDto[];
}

export class StudentReportQueryDto {
  @IsUUID('all', { message: 'Siswa tidak valid' })
  studentId!: string;

  @IsUUID('all', { message: 'Semester tidak valid' })
  termId!: string;
}

export class HomeroomNoteDto extends StudentReportQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(1000)
  homeroomNote?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(2000)
  cocurricular?: string;
}

export class PublishReportCardsDto extends TermClassQueryDto {}

export class UnpublishReportCardDto extends StudentReportQueryDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Alasan wajib diisi' })
  @MaxLength(300)
  reason!: string;
}

export class AssignmentsQueryDto {
  @IsOptional()
  @IsUUID('all', { message: 'Kelas tidak valid' })
  classroomId?: string;
}
