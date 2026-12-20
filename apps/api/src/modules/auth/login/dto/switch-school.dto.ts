import { IsUUID } from 'class-validator';

export class SwitchSchoolDto {
  @IsUUID()
  schoolId!: string;
}
