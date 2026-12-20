import { Type } from 'class-transformer';
import {
  IsBoolean,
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
  ValidateIf,
} from 'class-validator';
import { PaginationQueryDto } from '../../../../common/pagination/pagination.js';
import { YMD_RE } from '../../../../common/utils/dates.js';
import { Trim } from '../../../../common/utils/transforms.js';
import { LibraryBorrowerType } from '../../../../generated/prisma/enums.js';

export class BookDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Kode buku wajib diisi' })
  @MaxLength(40)
  code!: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Judul wajib diisi' })
  @MaxLength(200)
  title!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(150)
  author?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(150)
  publisher?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1000)
  @Max(2100)
  publishYear?: number;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(20)
  isbn?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(80)
  category?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(40)
  shelf?: string;

  @Type(() => Number)
  @IsInt({ message: 'Jumlah eksemplar harus bilangan bulat' })
  @Min(0)
  @Max(10_000)
  copies!: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ListBooksQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(80)
  category?: string;

  @IsOptional()
  @IsIn(['ACTIVE', 'INACTIVE', 'ALL'])
  status?: 'ACTIVE' | 'INACTIVE' | 'ALL';
}

export class CreateLoanDto {
  @IsUUID()
  bookId!: string;

  @IsEnum(LibraryBorrowerType)
  borrowerType!: LibraryBorrowerType;

  @ValidateIf((o: CreateLoanDto) => o.borrowerType === 'STUDENT')
  @IsUUID()
  studentId?: string;

  @ValidateIf((o: CreateLoanDto) => o.borrowerType === 'TEACHER')
  @IsUUID()
  teacherId?: string;

  @IsOptional()
  @Matches(YMD_RE, { message: 'Tanggal harus berformat YYYY-MM-DD' })
  dueDate?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(300)
  note?: string;
}

export class ReturnLoanDto {
  @IsOptional()
  @IsBoolean()
  lost?: boolean;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(300)
  note?: string;
}

export class ListLoansQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsIn(['BORROWED', 'RETURNED', 'LOST', 'OVERDUE', 'ALL'])
  status?: 'BORROWED' | 'RETURNED' | 'LOST' | 'OVERDUE' | 'ALL';

  @IsOptional()
  @IsEnum(LibraryBorrowerType)
  borrowerType?: LibraryBorrowerType;

  @IsOptional()
  @IsUUID()
  bookId?: string;

  @IsOptional()
  @Matches(YMD_RE)
  from?: string;

  @IsOptional()
  @Matches(YMD_RE)
  to?: string;
}

export class SearchBorrowersQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  q?: string;

  @IsOptional()
  @IsEnum(LibraryBorrowerType)
  type?: LibraryBorrowerType;
}
