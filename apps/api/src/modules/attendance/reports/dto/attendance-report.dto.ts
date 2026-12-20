import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsUUID, Matches, Max, Min } from 'class-validator';
import { YM_RE, YMD_RE } from '../../../../common/utils/dates.js';

export class MonthlyReportQueryDto {
  @IsUUID('all')
  classroomId!: string;

  @Matches(YM_RE, { message: 'Bulan harus berformat YYYY-MM' })
  month!: string;
}

export class StudentReportQueryDto {
  @Matches(YMD_RE, { message: 'Tanggal harus berformat YYYY-MM-DD' })
  from!: string;

  @Matches(YMD_RE, { message: 'Tanggal harus berformat YYYY-MM-DD' })
  to!: string;
}

export class AttendanceDashboardQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(31)
  minAbsent?: number;
}
