import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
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
import { BlankToNull, Trim } from '../../../../common/utils/transforms.js';

const PRIORITIES = ['NORMAL', 'URGENT', 'VERY_URGENT'] as const;
const SECURITIES = ['PUBLIC', 'LIMITED', 'CONFIDENTIAL'] as const;
const DATE_MSG = { message: 'Tanggal harus berformat YYYY-MM-DD' };

export class ClassificationDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Kode wajib diisi' })
  @MaxLength(20)
  code!: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama wajib diisi' })
  @MaxLength(150)
  name!: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class IncomingLetterDto {
  @Matches(YMD_RE, DATE_MSG)
  receivedOn!: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nomor surat wajib diisi' })
  @MaxLength(100)
  letterNumber!: string;

  @IsOptional()
  @BlankToNull()
  @Matches(YMD_RE, DATE_MSG)
  letterDate?: string | null;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Pengirim wajib diisi' })
  @MaxLength(200)
  sender!: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Perihal wajib diisi' })
  @MaxLength(300)
  subject!: string;

  @IsOptional()
  @BlankToNull()
  @IsString()
  @MaxLength(2000)
  summary?: string | null;

  @IsOptional()
  @BlankToNull()
  @IsUUID('all', { message: 'Klasifikasi tidak valid' })
  classificationId?: string | null;

  @IsOptional()
  @IsIn(PRIORITIES)
  priority?: (typeof PRIORITIES)[number];

  @IsOptional()
  @IsIn(SECURITIES)
  security?: (typeof SECURITIES)[number];
}

export class ListLettersQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  year?: number;

  @IsOptional()
  @IsIn(['OPEN', 'DONE', 'ISSUED', 'CANCELLED'])
  status?: 'OPEN' | 'DONE' | 'ISSUED' | 'CANCELLED';

  @IsOptional()
  @IsUUID()
  classificationId?: string;
}

export class IncomingStatusDto {
  @IsIn(['OPEN', 'DONE'])
  status!: 'OPEN' | 'DONE';
}

export class DispositionDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'Pilih minimal satu penerima' })
  @ArrayMaxSize(20)
  @IsUUID('all', { each: true, message: 'Penerima tidak valid' })
  toSchoolUserIds!: string[];

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Instruksi wajib diisi' })
  @MaxLength(1000)
  instruction!: string;

  @IsOptional()
  @BlankToNull()
  @Matches(YMD_RE, DATE_MSG)
  dueOn?: string | null;
}

export class DispositionResponseDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Laporan tindak lanjut wajib diisi' })
  @MaxLength(2000)
  response!: string;
}

export class ListDispositionsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(['PENDING', 'READ', 'DONE', 'ACTIVE'])
  status?: 'PENDING' | 'READ' | 'DONE' | 'ACTIVE';
}

export class OutgoingLetterDto {
  @Matches(YMD_RE, DATE_MSG)
  letterDate!: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Tujuan surat wajib diisi' })
  @MaxLength(300)
  recipient!: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Perihal wajib diisi' })
  @MaxLength(300)
  subject!: string;

  @IsOptional()
  @BlankToNull()
  @IsString()
  @MaxLength(20000)
  body?: string | null;

  @IsOptional()
  @BlankToNull()
  @IsString()
  @MaxLength(100)
  attachmentNote?: string | null;

  @IsOptional()
  @BlankToNull()
  @IsUUID('all', { message: 'Klasifikasi tidak valid' })
  classificationId?: string | null;

  @IsOptional()
  @BlankToNull()
  @IsUUID('all', { message: 'Template tidak valid' })
  templateId?: string | null;

  @IsOptional()
  @IsIn(SECURITIES)
  security?: (typeof SECURITIES)[number];
}

export class CancelLetterDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Alasan pembatalan wajib diisi' })
  @MaxLength(300)
  reason!: string;
}

export class LetterTemplateDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama template wajib diisi' })
  @MaxLength(100)
  name!: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Perihal wajib diisi' })
  @MaxLength(300)
  subject!: string;

  @IsString()
  @IsNotEmpty({ message: 'Isi template wajib diisi' })
  @MaxLength(20000)
  body!: string;

  @IsIn(['NONE', 'STUDENT', 'TEACHER'])
  audience!: 'NONE' | 'STUDENT' | 'TEACHER';

  @IsOptional()
  @BlankToNull()
  @IsUUID('all', { message: 'Klasifikasi tidak valid' })
  classificationId?: string | null;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class RenderTemplateDto {
  @IsUUID('all', { message: 'Template tidak valid' })
  templateId!: string;

  @IsOptional()
  @IsUUID()
  studentId?: string;

  @IsOptional()
  @IsUUID()
  teacherId?: string;

  @IsOptional()
  @BlankToNull()
  @Matches(YMD_RE, DATE_MSG)
  letterDate?: string | null;
}
