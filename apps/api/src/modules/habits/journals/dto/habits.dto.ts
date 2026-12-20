import { IsObject, IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';
import { YMD_RE } from '../../../../common/utils/dates.js';
import { Trim } from '../../../../common/utils/transforms.js';

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

export class HabitMonthQueryDto {
  @Matches(MONTH, { message: 'Bulan tidak valid' })
  month!: string;
}

export class HabitClassQueryDto extends HabitMonthQueryDto {
  @IsUUID('all', { message: 'Kelas tidak valid' })
  classroomId!: string;
}

export class SaveHabitEntryDto {
  @Matches(YMD_RE, { message: 'Tanggal tidak valid' })
  date!: string;

  @IsObject({ message: 'Isian kebiasaan tidak valid' })
  habits!: Record<string, boolean>;

  @IsOptional()
  @Matches(HHMM, { message: 'Jam bangun tidak valid (HH:MM)' })
  wakeTime?: string | null;

  @IsOptional()
  @Matches(HHMM, { message: 'Jam tidur tidak valid (HH:MM)' })
  sleepTime?: string | null;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  note?: string | null;
}

export class HabitCommentDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  teacherNote?: string | null;
}
