import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { PaginationQueryDto } from '../../../../common/pagination/pagination.js';
import { InvoiceStatus } from '../../../../generated/prisma/enums.js';
import { Trim } from '../../../../common/utils/transforms.js';

export class InvoiceItemInputDto {
  @IsUUID()
  feeTypeId!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(30)
  period?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(200)
  description?: string;
}

export class CreateInvoiceDto {
  @IsUUID()
  studentId!: string;

  @IsOptional()
  @IsUUID()
  academicYearId?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  issueDate?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  dueDate?: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => InvoiceItemInputDto)
  items!: InvoiceItemInputDto[];
}

export class BulkCreateInvoicesDto {
  @IsUUID()
  feeTypeId!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(30)
  period?: string;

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

  @IsOptional()
  @IsDateString({ strict: true })
  issueDate?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  dueDate?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(200)
  description?: string;
}

export class VoidInvoiceDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Alasan pembatalan wajib diisi' })
  @MaxLength(300)
  reason!: string;
}

export class BulkVoidInvoicesDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'Pilih minimal 1 tagihan' })
  @ArrayMaxSize(200, { message: 'Maksimal 200 tagihan sekaligus' })
  @IsUUID(undefined, { each: true })
  invoiceIds!: string[];

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Alasan pembatalan wajib diisi' })
  @MaxLength(300)
  reason!: string;
}

export class ListInvoicesQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(InvoiceStatus)
  status?: InvoiceStatus;

  @IsOptional()
  @IsUUID()
  studentId?: string;

  @IsOptional()
  @IsUUID()
  classroomId?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(30)
  period?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;
}
