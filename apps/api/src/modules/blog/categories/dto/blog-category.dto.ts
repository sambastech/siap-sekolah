import { PartialType } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { Trim } from '../../../../common/utils/transforms.js';

export class CreateBlogCategoryDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama kategori wajib diisi' })
  @MaxLength(80)
  name!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  slug?: string;
}

export class UpdateBlogCategoryDto extends PartialType(CreateBlogCategoryDto) {}
