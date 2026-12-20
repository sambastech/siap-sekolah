import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsNumber,
  IsIn,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { WEBSITE_LAYOUT_PRESETS, type WebsiteLayoutPreset } from '../website-config.js';
import { BlankToNull, Trim } from '../../../../common/utils/transforms.js';

export class WebsiteHighlightItemDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  title!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(300)
  description?: string;
}

export class WebsiteProgramItemDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  title!: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(300)
  description?: string;

  @IsOptional()
  @BlankToNull()
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    { message: 'URL gambar program harus diawali http:// atau https://' },
  )
  @MaxLength(500)
  imageUrl?: string | null;
}

export class UpdateWebsiteSettingsDto {
  @IsOptional()
  @IsIn(WEBSITE_LAYOUT_PRESETS)
  layoutPreset?: WebsiteLayoutPreset;

  @IsOptional()
  @Trim()
  @Matches(/^#[0-9a-fA-F]{6}$/, { message: 'Warna primer harus format hex 6 digit (#rrggbb)' })
  primaryColor?: string;

  @IsOptional()
  @Trim()
  @Matches(/^#[0-9a-fA-F]{6}$/, { message: 'Warna aksen harus format hex 6 digit (#rrggbb)' })
  accentColor?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(160)
  tagline?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(160)
  heroTitle?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  heroSubtitle?: string;

  @IsOptional()
  @BlankToNull()
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    { message: 'URL gambar hero harus diawali http:// atau https://' },
  )
  @MaxLength(500)
  heroImageUrl?: string | null;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(120)
  principalName?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(80)
  principalTitle?: string;

  @IsOptional()
  @BlankToNull()
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    { message: 'URL foto kepala sekolah harus diawali http:// atau https://' },
  )
  @MaxLength(500)
  principalPhotoUrl?: string | null;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(5000)
  principalMessage?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(1000)
  vision?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(15)
  @IsString({ each: true })
  @MaxLength(300, { each: true })
  missions?: string[];

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(400)
  address?: string;

  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsNumber({ maxDecimalPlaces: 6 }, { message: 'Latitude harus angka' })
  @Min(-90, { message: 'Latitude antara -90 dan 90' })
  @Max(90, { message: 'Latitude antara -90 dan 90' })
  latitude?: number | null;

  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsNumber({ maxDecimalPlaces: 6 }, { message: 'Longitude harus angka' })
  @Min(-180, { message: 'Longitude antara -180 dan 180' })
  @Max(180, { message: 'Longitude antara -180 dan 180' })
  longitude?: number | null;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(60)
  phone?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(120)
  email?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(6)
  @ValidateNested({ each: true })
  @Type(() => WebsiteHighlightItemDto)
  highlights?: WebsiteHighlightItemDto[];

  @IsOptional()
  @IsObject()
  majorMedia?: Record<string, { imageUrl?: string | null; summary?: string }>;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(60)
  programsTitle?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @ValidateNested({ each: true })
  @Type(() => WebsiteProgramItemDto)
  programs?: WebsiteProgramItemDto[];

  @IsOptional()
  @IsString()
  @MaxLength(40_000)
  customHtml?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20_000)
  customCss?: string;

  @IsOptional()
  @IsString()
  @MaxLength(15_000)
  customHeaderHtml?: string;

  @IsOptional()
  @IsString()
  @MaxLength(15_000)
  customFooterHtml?: string;

  @IsOptional()
  @ValidateIf((_o, v) => v !== null)
  @IsString()
  @MaxLength(80)
  activeCommunityThemeId?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  installedThemes?: Record<string, unknown>[];
}
