import { PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Matches,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { PaginationQueryDto } from '../../../../common/pagination/pagination.js';
import {
  PASSWORD_MIN_LENGTH,
  PASSWORD_PATTERN,
  PASSWORD_RULE_MESSAGE,
} from '../../../auth/session/password.js';
import { Trim } from '../../../../common/utils/transforms.js';

export class ListTeachersQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(['ACTIVE', 'INACTIVE'])
  status?: 'ACTIVE' | 'INACTIVE';

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class CreateTeacherDto {
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama guru wajib diisi' })
  @MaxLength(150)
  name!: string;

  @IsIn(['MALE', 'FEMALE'], { message: 'Jenis kelamin harus MALE atau FEMALE' })
  gender!: 'MALE' | 'FEMALE';

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(40)
  nip?: string | null;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(40)
  nuptk?: string | null;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(30)
  phone?: string | null;

  @IsOptional()
  @Trim()
  @IsEmail({}, { message: 'Format email tidak valid' })
  @MaxLength(120)
  email?: string | null;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(40)
  employmentType?: string | null;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  subjectSpecialty?: string | null;

  @IsOptional()
  @IsIn(['ACTIVE', 'INACTIVE'])
  status?: 'ACTIVE' | 'INACTIVE';
}

export class UpdateTeacherDto extends PartialType(CreateTeacherDto) {}

export class TeacherRoleAssignmentDto {
  @IsUUID('all')
  roleId!: string;

  @IsIn(['CLASSROOM'])
  scopeType!: 'CLASSROOM';

  @IsUUID('all')
  classroomId!: string;
}

export class ProvisionTeacherAccountDto {
  @IsOptional()
  @Trim()
  @IsEmail({}, { message: 'Format email tidak valid' })
  @MaxLength(120)
  email?: string;

  @IsOptional()
  @IsString()
  @MinLength(PASSWORD_MIN_LENGTH, { message: PASSWORD_RULE_MESSAGE })
  @Matches(PASSWORD_PATTERN, { message: PASSWORD_RULE_MESSAGE })
  @MaxLength(100)
  password?: string;

  @IsOptional()
  @IsArray()
  @IsUUID('all', { each: true })
  roleIds?: string[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TeacherRoleAssignmentDto)
  assignments?: TeacherRoleAssignmentDto[];
}
