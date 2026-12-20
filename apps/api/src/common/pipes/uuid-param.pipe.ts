import { BadRequestException, Param, ParseUUIDPipe } from '@nestjs/common';

export const UuidParam = (name = 'id'): ParameterDecorator =>
  Param(
    name,
    new ParseUUIDPipe({
      errorHttpStatusCode: 400,
      exceptionFactory: () => new BadRequestException('Format ID tidak valid'),
    }),
  );
