import { PartialType } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../../common/pagination/pagination.js';
import { Trim } from '../../../../common/utils/transforms.js';

export class CreateClassroomDto {
  @IsUUID()
  academicYearId!: string;

  @IsUUID()
  gradeLevelId!: string;

  @IsOptional()
  @IsUUID()
  majorId?: string | null;

  @IsOptional()
  @IsUUID()
  homeroomTeacherId?: string | null;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;
}

class ClassroomFieldsDto {
  @IsUUID()
  gradeLevelId!: string;

  @IsOptional()
  @IsUUID()
  majorId?: string | null;

  @IsOptional()
  @IsUUID()
  homeroomTeacherId?: string | null;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;
}

export class UpdateClassroomDto extends PartialType(ClassroomFieldsDto) {}

export class ListClassroomsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsUUID()
  academicYearId?: string;

  @IsOptional()
  @IsUUID()
  gradeLevelId?: string;

  @IsOptional()
  @IsUUID()
  majorId?: string;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class CopyClassroomsDto {
  @IsUUID()
  sourceAcademicYearId!: string;

  @IsUUID()
  targetAcademicYearId!: string;

  @IsOptional()
  @IsBoolean()
  includeHomeroomTeacher?: boolean;
}
