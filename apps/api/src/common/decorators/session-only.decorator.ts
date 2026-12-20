import { SetMetadata } from '@nestjs/common';

export const SESSION_ONLY_KEY = 'access:sessionOnly';

export const SessionOnly = (): MethodDecorator & ClassDecorator =>
  SetMetadata(SESSION_ONLY_KEY, true);
