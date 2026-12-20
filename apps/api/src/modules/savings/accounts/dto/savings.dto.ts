import {
  IsDateString,
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';
import { PaginationQueryDto } from '../../../../common/pagination/pagination.js';
import { Trim } from '../../../../common/utils/transforms.js';
import { YMD_RE } from '../../../../common/utils/dates.js';
import {
  PaymentMethod,
  PaymentStatus,
  SavingsTransactionType,
} from '../../../../generated/prisma/enums.js';

const MONEY_RE = /^\d{1,12}(\.\d{1,2})?$/;

export class CreateSavingsTransactionDto {
  @IsUUID()
  studentId!: string;

  @IsEnum(SavingsTransactionType)
  type!: SavingsTransactionType;

  @Trim()
  @IsString()
  @Matches(MONEY_RE, { message: 'Nominal harus angka valid (maks. 12 digit)' })
  amount!: string;

  @IsEnum(PaymentMethod)
  method!: PaymentMethod;

  @IsOptional()
  @IsDateString({ strict: true })
  occurredAt?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(300)
  note?: string;
}

export class VoidSavingsTransactionDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Alasan pembatalan wajib diisi' })
  @MaxLength(300)
  reason!: string;
}

export const ACCOUNT_FILTERS = ['ALL', 'ACTIVE', 'CLOSED', 'NONE'] as const;
export type AccountFilter = (typeof ACCOUNT_FILTERS)[number];

export class ListSavingsAccountsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsUUID()
  classroomId?: string;

  @IsOptional()
  @IsIn(ACCOUNT_FILTERS)
  status?: AccountFilter;
}

export class ListSavingsTransactionsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsUUID()
  studentId?: string;

  @IsOptional()
  @IsEnum(SavingsTransactionType)
  type?: SavingsTransactionType;

  @IsOptional()
  @IsEnum(PaymentMethod)
  method?: PaymentMethod;

  @IsOptional()
  @IsEnum(PaymentStatus)
  status?: PaymentStatus;

  @IsOptional()
  @IsUUID()
  recordedById?: string;

  @IsOptional()
  @Matches(YMD_RE, { message: 'Tanggal awal harus YYYY-MM-DD' })
  from?: string;

  @IsOptional()
  @Matches(YMD_RE, { message: 'Tanggal akhir harus YYYY-MM-DD' })
  to?: string;
}
