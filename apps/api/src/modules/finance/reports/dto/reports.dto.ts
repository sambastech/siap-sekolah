import { IsDateString, IsOptional, IsUUID } from 'class-validator';
import { PaginationQueryDto } from '../../../../common/pagination/pagination.js';

export class ArrearsQueryDto {
  @IsOptional()
  @IsUUID()
  classroomId?: string;
}

export class ArrearsListQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsUUID()
  classroomId?: string;
}

export class IncomeQueryDto {
  @IsOptional()
  @IsDateString({ strict: true })
  from?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  to?: string;
}
