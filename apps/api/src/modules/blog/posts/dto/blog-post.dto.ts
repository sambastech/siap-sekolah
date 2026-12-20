import { PartialType } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  MaxLength,
} from 'class-validator';
import { PaginationQueryDto } from '../../../../common/pagination/pagination.js';
import { PostStatus } from '../../../../generated/prisma/enums.js';
import { BlankToNull, Trim } from '../../../../common/utils/transforms.js';

export class CreateBlogPostDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Judul berita wajib diisi' })
  @MaxLength(200)
  title!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(140)
  slug?: string;

  @IsOptional()
  @IsUUID()
  categoryId?: string | null;

  @IsOptional()
  @BlankToNull()
  @IsString()
  @MaxLength(400)
  excerpt?: string | null;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Isi berita wajib diisi' })
  @MaxLength(50000)
  content!: string;

  @IsOptional()
  @BlankToNull()
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    { message: 'URL gambar sampul harus diawali http:// atau https://' },
  )
  @MaxLength(500)
  coverImageUrl?: string | null;

  @IsOptional()
  @IsBoolean()
  isPinned?: boolean;
}

export class UpdateBlogPostDto extends PartialType(CreateBlogPostDto) {}

export class ListBlogPostsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsEnum(PostStatus)
  status?: PostStatus;

  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;
}
