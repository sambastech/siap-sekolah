import { Transform } from 'class-transformer';
import { IsString, Matches, ValidateIf } from 'class-validator';

export const DOMAIN_PATTERN =
  /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

export class SetSchoolDomainDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string'
      ? value
          .trim()
          .toLowerCase()
          .replace(/^https?:\/\//, '')
          .replace(/\/.*$/, '')
          .replace(/\.$/, '') || null
      : value,
  )
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @Matches(DOMAIN_PATTERN, {
    message: 'Format domain tidak valid, contoh: www.namasekolahanda.sch.id',
  })
  domain!: string | null;
}
