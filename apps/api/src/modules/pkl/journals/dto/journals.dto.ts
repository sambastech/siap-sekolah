import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { PklJournalStatus } from '../../../../generated/prisma/client.js';
import { ListPklQueryDto } from '../../partners/dto/partners.dto.js';

export class ListPklJournalsQueryDto extends ListPklQueryDto {
  @IsOptional()
  @IsUUID()
  placementId?: string;

  @IsOptional()
  @IsUUID()
  periodId?: string;

  @IsOptional()
  @IsEnum(PklJournalStatus)
  status?: PklJournalStatus;
}

export class ReviewPklJournalDto {
  @IsEnum(PklJournalStatus)
  status!: PklJournalStatus;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  teacherComment?: string;
}

export class BulkReviewPklJournalDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @IsUUID(undefined, { each: true })
  ids!: string[];

  @IsEnum(PklJournalStatus)
  status!: PklJournalStatus;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  teacherComment?: string;
}

export class SavePortalPklJournalDto {
  @IsDateString()
  journalDate!: string;

  @IsString()
  @MaxLength(2000)
  activity!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
