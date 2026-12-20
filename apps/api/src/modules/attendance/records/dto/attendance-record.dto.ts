import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { AttendanceStatus } from '../../../../generated/prisma/enums.js';
import { Trim } from '../../../../common/utils/transforms.js';
import { YMD_RE } from '../../../../common/utils/dates.js';

export class AttendanceRecordDto {
  @IsUUID('all')
  studentId!: string;

  @IsEnum(AttendanceStatus, { message: 'Status absensi tidak valid' })
  status!: AttendanceStatus;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(200, { message: 'Catatan maksimal 200 karakter' })
  note?: string | null;
}

export class SaveAttendanceDayDto {
  @IsArray()
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => AttendanceRecordDto)
  records!: AttendanceRecordDto[];
}

export class ListAttendanceClassroomsQueryDto {
  @IsOptional()
  @Matches(YMD_RE, { message: 'Tanggal harus berformat YYYY-MM-DD' })
  date?: string;
}
