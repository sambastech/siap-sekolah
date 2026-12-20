import { PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';
import { PaginationQueryDto } from '../../../../common/pagination/pagination.js';
import { DiscountType, FeeRecurrence } from '../../../../generated/prisma/enums.js';
import { Trim } from '../../../../common/utils/transforms.js';

const MONEY_REGEX = /^\d+(\.\d{1,2})?$/;

export class CreateFeeTypeDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  code!: string;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @IsEnum(FeeRecurrence)
  recurrence!: FeeRecurrence;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateFeeTypeDto extends PartialType(CreateFeeTypeDto) {}

export class ListFeeTypesQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsEnum(FeeRecurrence)
  recurrence?: FeeRecurrence;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  isActive?: boolean;
}

export class CreateFeeRuleDto {
  @IsUUID()
  feeTypeId!: string;

  @IsUUID()
  academicYearId!: string;

  @IsOptional()
  @IsUUID()
  classroomId?: string | null;

  @IsOptional()
  @IsUUID()
  gradeLevelId?: string | null;

  @IsOptional()
  @IsUUID()
  majorId?: string | null;

  @Trim()
  @IsString()
  @Matches(MONEY_REGEX, { message: 'Nominal harus angka non-negatif maksimal 2 desimal' })
  amount!: string;
}

export class UpdateFeeRuleDto {
  @IsOptional()
  @IsUUID()
  classroomId?: string | null;

  @IsOptional()
  @IsUUID()
  gradeLevelId?: string | null;

  @IsOptional()
  @IsUUID()
  majorId?: string | null;

  @IsOptional()
  @Trim()
  @IsString()
  @Matches(MONEY_REGEX, { message: 'Nominal harus angka non-negatif maksimal 2 desimal' })
  amount?: string;
}

export class ListFeeRulesQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsUUID()
  feeTypeId?: string;

  @IsOptional()
  @IsUUID()
  academicYearId?: string;

  @IsOptional()
  @IsUUID()
  classroomId?: string;

  @IsOptional()
  @IsUUID()
  gradeLevelId?: string;

  @IsOptional()
  @IsUUID()
  majorId?: string;
}

export class CreateDiscountDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @IsEnum(DiscountType)
  type!: DiscountType;

  @Trim()
  @IsString()
  @Matches(MONEY_REGEX, { message: 'Nilai diskon harus angka non-negatif maksimal 2 desimal' })
  value!: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateDiscountDto extends PartialType(CreateDiscountDto) {}

export class ListDiscountsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class CreateStudentDiscountDto {
  @IsUUID()
  studentId!: string;

  @IsUUID()
  discountId!: string;

  @IsOptional()
  @IsUUID()
  feeTypeId?: string | null;

  @IsUUID()
  academicYearId!: string;
}

export class ListStudentDiscountsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsUUID()
  studentId?: string;

  @IsOptional()
  @IsUUID()
  academicYearId?: string;

  @IsOptional()
  @IsUUID()
  discountId?: string;
}
