import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../../../common/pagination/pagination.js';
import { Trim } from '../../../../common/utils/transforms.js';
import type { CbtQuestionType } from '../../../../generated/prisma/client.js';
import { QUESTION_TYPES } from '../../questions/cbt-question-types.js';

export class QuestionDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Mapel wajib diisi' })
  @MaxLength(100)
  subject!: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Pertanyaan wajib diisi' })
  @MaxLength(4000)
  prompt!: string;

  @IsIn(QUESTION_TYPES, { message: 'Jenis soal tidak valid' })
  type!: CbtQuestionType;

  @IsObject()
  content!: Record<string, unknown>;

  @IsObject()
  answerKey!: Record<string, unknown>;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  points?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ListQuestionsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  subject?: string;

  @IsOptional()
  @IsIn(['ACTIVE', 'INACTIVE', 'ALL'])
  status?: 'ACTIVE' | 'INACTIVE' | 'ALL';
}

export class ExamDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Judul ujian wajib diisi' })
  @MaxLength(150)
  title!: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Mapel wajib diisi' })
  @MaxLength(100)
  subject!: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'Pilih minimal satu kelas' })
  @ArrayMaxSize(100)
  @IsUUID('all', { each: true, message: 'Kelas tidak valid' })
  classroomIds!: string[];

  @IsDateString({}, { message: 'Waktu mulai tidak valid' })
  startsAt!: string;

  @IsDateString({}, { message: 'Waktu selesai tidak valid' })
  endsAt!: string;

  @Type(() => Number)
  @IsInt({ message: 'Durasi harus bilangan bulat' })
  @Min(1, { message: 'Durasi minimal 1 menit' })
  @Max(600)
  durationMinutes!: number;

  @IsOptional()
  @IsBoolean()
  shuffleQuestions?: boolean;

  @IsOptional()
  @IsBoolean()
  shuffleOptions?: boolean;

  @IsOptional()
  @IsBoolean()
  showScore?: boolean;

  @IsOptional()
  @IsBoolean()
  partialCredit?: boolean;
}

export class ExamQuestionsDto {
  @IsArray()
  @ArrayMaxSize(200)
  @IsUUID('all', { each: true, message: 'Soal tidak valid' })
  questionIds!: string[];
}

export class ListExamsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsIn(['ALL', 'DRAFT', 'UPCOMING', 'OPEN', 'CLOSED'])
  status?: 'ALL' | 'DRAFT' | 'UPCOMING' | 'OPEN' | 'CLOSED';
}

export class SaveAnswersDto {
  @IsObject()
  answers!: Record<string, unknown>;
}

export class RenameSubjectDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Mapel asal wajib diisi' })
  @MaxLength(100)
  from!: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama mapel baru wajib diisi' })
  @MaxLength(100)
  to!: string;
}

export class GradeEssaysDto {
  @IsObject()
  grades!: Record<string, unknown>;
}
