import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { YMD_RE } from '../../../../common/utils/dates.js';
import { Trim } from '../../../../common/utils/transforms.js';

export const STAFF_STATUSES = [
  'PRESENT',
  'LATE',
  'SICK',
  'PERMIT',
  'LEAVE',
  'DUTY',
  'ABSENT',
] as const;
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

export class StaffDayQueryDto {
  @Matches(YMD_RE, { message: 'Tanggal tidak valid' })
  date!: string;
}

export class StaffMonthQueryDto {
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, { message: 'Bulan tidak valid' })
  month!: string;
}

export class StaffAttendanceRowDto {
  @IsUUID('all', { message: 'Pegawai tidak valid' })
  teacherId!: string;

  @IsOptional()
  @IsIn([...STAFF_STATUSES, null], { message: 'Status tidak valid' })
  status?: (typeof STAFF_STATUSES)[number] | null;

  @IsOptional()
  @Matches(HHMM, { message: 'Jam masuk tidak valid (HH:MM)' })
  checkIn?: string | null;

  @IsOptional()
  @Matches(HHMM, { message: 'Jam pulang tidak valid (HH:MM)' })
  checkOut?: string | null;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(300)
  note?: string | null;
}

export class SaveStaffDayDto extends StaffDayQueryDto {
  @IsArray()
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => StaffAttendanceRowDto)
  rows!: StaffAttendanceRowDto[];
}
