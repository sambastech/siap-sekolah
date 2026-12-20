import { PartialType } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsString, Max, MaxLength, Min } from 'class-validator';
import { Trim } from '../../../../common/utils/transforms.js';

export class CreateGradeLevelDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  name!: string;

  @IsInt()
  @Min(1)
  @Max(100)
  order!: number;
}

export class UpdateGradeLevelDto extends PartialType(CreateGradeLevelDto) {}

export class CreateMajorDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  code!: string;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;
}

export class UpdateMajorDto extends PartialType(CreateMajorDto) {}
