import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PklPlacementStatus } from '../../../../generated/prisma/client.js';
import { ListPklQueryDto } from '../../partners/dto/partners.dto.js';

export class ListPklPlacementsQueryDto extends ListPklQueryDto {
  @IsOptional()
  @IsUUID()
  periodId?: string;

  @IsOptional()
  @IsUUID()
  partnerId?: string;

  @IsOptional()
  @IsEnum(PklPlacementStatus)
  status?: PklPlacementStatus;
}

export class CreatePklPlacementDto {
  @IsUUID()
  periodId!: string;

  @IsUUID()
  partnerId!: string;

  @IsUUID()
  studentId!: string;

  @IsOptional()
  @IsUUID()
  teacherId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  mentorName?: string;

  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;

  @IsOptional()
  @IsEnum(PklPlacementStatus)
  status?: PklPlacementStatus;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class CreateBulkPklPlacementDto {
  @IsUUID()
  periodId!: string;

  @IsUUID()
  partnerId!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @IsUUID(undefined, { each: true })
  studentIds!: string[];

  @IsOptional()
  @IsUUID()
  teacherId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  mentorName?: string;

  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;

  @IsOptional()
  @IsEnum(PklPlacementStatus)
  status?: PklPlacementStatus;
}

export class UpdatePklPlacementDto {
  @IsOptional()
  @IsUUID()
  partnerId?: string;

  @IsOptional()
  @IsUUID()
  teacherId?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  mentorName?: string;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsEnum(PklPlacementStatus)
  status?: PklPlacementStatus;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class GradePklPlacementDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  schoolScore?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  industryScore?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}
