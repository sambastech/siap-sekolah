import { Type } from 'class-transformer';
import {
  IsArray,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { PaginationQueryDto } from '../../../../common/pagination/pagination.js';
import {
  ApprovalStatus,
  PaymentMethod,
  PaymentStatus,
} from '../../../../generated/prisma/enums.js';
import { Trim } from '../../../../common/utils/transforms.js';

const MONEY_REGEX = /^\d+(\.\d{1,2})?$/;

export class PaymentAllocationInputDto {
  @IsUUID()
  invoiceId!: string;

  @Trim()
  @IsString()
  @Matches(MONEY_REGEX, { message: 'Nominal alokasi harus angka valid' })
  amount!: string;
}

export class CreatePaymentDto {
  @IsUUID()
  studentId!: string;

  @Trim()
  @IsString()
  @Matches(MONEY_REGEX, { message: 'Nominal pembayaran harus angka valid' })
  amount!: string;

  @IsEnum(PaymentMethod)
  method!: PaymentMethod;

  @IsOptional()
  @IsDateString({ strict: true })
  paidAt?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(300)
  note?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PaymentAllocationInputDto)
  allocations?: PaymentAllocationInputDto[];
}

export class VoidPaymentDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Alasan pembatalan wajib diisi' })
  @MaxLength(300)
  reason!: string;
}

export class DecideApprovalDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(300)
  note?: string;
}

export class ListPaymentsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsUUID()
  studentId?: string;

  @IsOptional()
  @IsEnum(PaymentStatus)
  status?: PaymentStatus;

  @IsOptional()
  @IsEnum(PaymentMethod)
  method?: PaymentMethod;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class ListApprovalsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(ApprovalStatus)
  status?: ApprovalStatus;
}
