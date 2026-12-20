import { PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsEmail,
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { PaginationQueryDto } from '../../../../common/pagination/pagination.js';
import { Gender, GuardianRelation, StudentStatus } from '../../../../generated/prisma/enums.js';
import { BlankToNull, Trim } from '../../../../common/utils/transforms.js';

export class GuardianInputDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string;

  @IsOptional()
  @BlankToNull()
  @IsString()
  @MaxLength(30)
  phone?: string | null;

  @IsOptional()
  @BlankToNull()
  @IsEmail()
  @MaxLength(150)
  email?: string | null;
}

export class NewGuardianDto extends GuardianInputDto {
  @IsEnum(GuardianRelation)
  relation!: GuardianRelation;
}

export class CreateStudentDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  nis!: string;

  @IsOptional()
  @BlankToNull()
  @IsString()
  @MaxLength(30)
  nisn?: string | null;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string;

  @IsEnum(Gender)
  gender!: Gender;

  @IsOptional()
  @IsDateString({ strict: true })
  birthDate?: string | null;

  @IsOptional()
  @IsUUID()
  classroomId?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  enrollmentStartDate?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => NewGuardianDto)
  guardians?: NewGuardianDto[];
}

class StudentFieldsDto {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  nis!: string;

  @IsOptional()
  @BlankToNull()
  @IsString()
  @MaxLength(30)
  nisn?: string | null;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  name!: string;

  @IsEnum(Gender)
  gender!: Gender;

  @IsOptional()
  @IsDateString({ strict: true })
  birthDate?: string | null;

  @IsEnum(StudentStatus)
  status!: StudentStatus;
}

export class UpdateStudentDto extends PartialType(StudentFieldsDto) {}

export class ListStudentsQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsUUID()
  classroomId?: string;

  @IsOptional()
  @IsEnum(StudentStatus)
  status?: StudentStatus;

  @IsOptional()
  @IsUUID()
  academicYearId?: string;
}

export class CreateEnrollmentDto {
  @IsUUID()
  classroomId!: string;

  @IsDateString({ strict: true })
  startDate!: string;
}

export class PromotionCandidatesQueryDto {
  @IsUUID()
  classroomId!: string;
}

export class PromotionClassroomsQueryDto {
  @IsUUID()
  academicYearId!: string;
}

export class BulkPromoteStudentsDto {
  @IsUUID()
  sourceClassroomId!: string;

  @IsIn(['PROMOTE', 'TRANSFER', 'GRADUATE'])
  mode!: 'PROMOTE' | 'TRANSFER' | 'GRADUATE';

  @ValidateIf((o: BulkPromoteStudentsDto) => o.mode !== 'GRADUATE')
  @IsUUID()
  targetClassroomId?: string;

  @IsDateString({ strict: true })
  startDate!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(500)
  @IsUUID(undefined, { each: true })
  studentIds!: string[];
}

export class LinkGuardianDto {
  @IsUUID()
  guardianId!: string;

  @IsEnum(GuardianRelation)
  relation!: GuardianRelation;
}

export class CreateGuardianDto extends GuardianInputDto {}

export class UpdateGuardianDto extends PartialType(GuardianInputDto) {}

export class ListGuardiansQueryDto extends PaginationQueryDto {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  search?: string;
}
