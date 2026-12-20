import { PartialType } from '@nestjs/swagger';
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
  @Matches(
    /^(https?:\/\/\S+|\/api\/public\/blog\/media\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[a-z0-9_-]+\.(?:png|jpg|webp))$/i,
    { message: 'URL gambar sampul harus diawali http(s):// atau media upload sekolah' },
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
