import { IsDateString, IsOptional, IsUUID } from 'class-validator';
import { PeriodQueryDto } from '../../../../common/dto/period-query.dto.js';
import { PaginationQueryDto } from '../../../../common/pagination/pagination.js';

export class StatementQueryDto extends PeriodQueryDto {}

export class LedgerQueryDto extends StatementQueryDto {
  @IsOptional()
  @IsUUID()
  classroomId?: string;
}

export class LedgerListQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsDateString({ strict: true })
  from?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  to?: string;

  @IsOptional()
  @IsUUID()
  classroomId?: string;
}
