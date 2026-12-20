import { Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { PaginationQueryDto } from '../../../../common/pagination/pagination.js';
import { YMD_RE } from '../../../../common/utils/dates.js';
import { Trim } from '../../../../common/utils/transforms.js';
import { InventoryCondition } from '../../../../generated/prisma/enums.js';

const MONEY_RE = /^\d{1,12}(\.\d{1,2})?$/;

export class LocationDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama lokasi wajib diisi' })
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(300)
  description?: string;
}

export class ItemDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(40)
  code?: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama barang wajib diisi' })
  @MaxLength(150)
  name!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(80)
  category?: string;

  @IsOptional()
  @IsUUID('all', { message: 'Lokasi tidak valid' })
  locationId?: string | null;

  @Type(() => Number)
  @IsInt({ message: 'Jumlah harus bilangan bulat' })
  @Min(1, { message: 'Jumlah minimal 1' })
  @Max(100_000)
  quantity!: number;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(20)
  unit?: string;

  @IsEnum(InventoryCondition, { message: 'Kondisi tidak valid' })
  condition!: InventoryCondition;

  @IsOptional()
  @Matches(YMD_RE, { message: 'Tanggal perolehan tidak valid' })
  acquiredAt?: string;

  @IsOptional()
  @IsString()
  @Matches(MONEY_RE, { message: 'Harga perolehan harus angka valid' })
  acquisitionCost?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(80)
  fundingSource?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  note?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(300)
  changeNote?: string;
}

export class DisposeItemDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Alasan penghapusan wajib diisi' })
  @MaxLength(300)
  reason!: string;
}

export class ListItemsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsUUID('all')
  locationId?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(80)
  category?: string;

  @IsOptional()
  @IsEnum(InventoryCondition)
  condition?: InventoryCondition;

  @IsOptional()
  @IsIn(['ACTIVE', 'DISPOSED', 'ALL'])
  status?: 'ACTIVE' | 'DISPOSED' | 'ALL';
}
