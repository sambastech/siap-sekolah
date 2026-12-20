import { Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsEmail,
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Matches,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { MembershipStatus } from '../../../../generated/prisma/enums.js';
import {
  PASSWORD_MIN_LENGTH,
  PASSWORD_PATTERN,
  PASSWORD_RULE_MESSAGE,
} from '../../../auth/session/password.js';
import { Trim } from '../../../../common/utils/transforms.js';

export class RoleAssignmentDto {
  @IsUUID('all')
  roleId!: string;

  @IsIn(['SCHOOL', 'CLASSROOM'], { message: 'Scope harus SCHOOL atau CLASSROOM' })
  scopeType!: 'SCHOOL' | 'CLASSROOM';

  @ValidateIf((o: RoleAssignmentDto) => o.scopeType === 'CLASSROOM')
  @IsUUID('all', { message: 'Kelas wajib dipilih untuk scope CLASSROOM' })
  classroomId?: string;
}

export class CreateSystemUserDto {
  @Trim()
  @IsEmail({}, { message: 'Format email tidak valid' })
  @MaxLength(150)
  email!: string;

  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'Nama wajib diisi' })
  @MaxLength(150)
  name!: string;

  @IsOptional()
  @IsString()
  @MinLength(PASSWORD_MIN_LENGTH, { message: PASSWORD_RULE_MESSAGE })
  @Matches(PASSWORD_PATTERN, { message: PASSWORD_RULE_MESSAGE })
  @MaxLength(100)
  password?: string;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsUUID('all', { each: true })
  roleIds?: string[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RoleAssignmentDto)
  assignments?: RoleAssignmentDto[];
}

export class UpdateSystemUserDto {
  @IsOptional()
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name?: string;

  @IsOptional()
  @IsEnum(MembershipStatus)
  status?: MembershipStatus;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsUUID('all', { each: true })
  roleIds?: string[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RoleAssignmentDto)
  assignments?: RoleAssignmentDto[];
}
