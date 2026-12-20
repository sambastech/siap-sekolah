import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { PaginationQueryDto } from '../../../../common/pagination/index.js';
import { MODULE_KEYS, PAID_MODULE_KEYS, type ModuleKey } from '../../../access/permissions/permissions.js';
import { Trim } from '../../../../common/utils/transforms.js';

export class UpdatePlatformSubscriptionDto {
  @IsIn(PAID_MODULE_KEYS, {
    message: 'Modul tidak dikenal',
  })
  moduleKey!: ModuleKey;

  @IsIn(['activate', 'extend', 'suspend', 'cancel'])
  action!: 'activate' | 'extend' | 'suspend' | 'cancel';

  @ValidateIf((o: UpdatePlatformSubscriptionDto) => o.action === 'extend')
  @IsDateString({ strict: true }, { message: 'Tanggal berakhir harus berformat YYYY-MM-DD' })
  to?: string;
}

export class ListPlatformInvoicesDto extends PaginationQueryDto {
  @IsOptional()
  @IsUUID('all', { message: 'schoolId harus UUID valid' })
  schoolId?: string;

  @IsOptional()
  @IsIn(['UNPAID', 'PARTIAL', 'PAID', 'VOID'])
  status?: 'UNPAID' | 'PARTIAL' | 'PAID' | 'VOID';

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class CreatePlatformInvoiceItemDto {
  @IsIn(MODULE_KEYS, {
    message: 'Modul tidak dikenal',
  })
  moduleKey!: ModuleKey;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Deskripsi item wajib diisi' })
  @MaxLength(200)
  description!: string;

  @Type(() => Number)
  @IsNumber({}, { message: 'Nominal harus berupa angka' })
  @Min(1, { message: 'Nominal minimal 1' })
  amount!: number;
}

export class CreatePlatformInvoiceDto {
  @IsUUID('all', { message: 'Sekolah wajib dipilih' })
  schoolId!: string;

  @IsDateString({ strict: true }, { message: 'Tanggal mulai periode harus berformat YYYY-MM-DD' })
  periodStart!: string;

  @IsDateString({ strict: true }, { message: 'Tanggal akhir periode harus berformat YYYY-MM-DD' })
  periodEnd!: string;

  @IsDateString({ strict: true }, { message: 'Tanggal jatuh tempo harus berformat YYYY-MM-DD' })
  dueDate!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  notes?: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'Minimal harus ada 1 item modul' })
  @ValidateNested({ each: true })
  @Type(() => CreatePlatformInvoiceItemDto)
  items!: CreatePlatformInvoiceItemDto[];
}

export class RecordPlatformPaymentDto {
  @Type(() => Number)
  @IsNumber({}, { message: 'Nominal pembayaran harus berupa angka' })
  @Min(1, { message: 'Nominal pembayaran minimal 1' })
  amount!: number;

  @IsIn(['TRANSFER', 'VA', 'QRIS', 'CASH', 'OTHER'], {
    message: 'Metode pembayaran tidak valid',
  })
  method!: 'TRANSFER' | 'VA' | 'QRIS' | 'CASH' | 'OTHER';

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  referenceNo?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  paidAt?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  notes?: string;

  @IsOptional()
  @IsBoolean()
  activateSubscriptions?: boolean;
}

export class VoidPlatformInvoiceDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Alasan pembatalan wajib diisi' })
  @MaxLength(300)
  reason!: string;
}

export class ModulePriceItemDto {
  @IsIn(MODULE_KEYS, { message: 'Modul tidak dikenal' })
  moduleKey!: ModuleKey;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'Harga harus angka' })
  @Min(0, { message: 'Harga tidak boleh negatif' })
  monthlyPrice!: number;
}

export class UpdateModulePricesDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ModulePriceItemDto)
  items!: ModulePriceItemDto[];
}
