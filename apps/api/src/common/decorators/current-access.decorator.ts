import {
  createParamDecorator,
  InternalServerErrorException,
  type ExecutionContext,
} from '@nestjs/common';
import type { Request } from 'express';
import type { Access } from '../../modules/access/permissions/access.js';

export const CurrentAccess = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): Access => {
    const access = ctx.switchToHttp().getRequest<Request>().access;
    if (!access) throw new InternalServerErrorException('Akses tidak tersedia');
    return access;
  },
);
