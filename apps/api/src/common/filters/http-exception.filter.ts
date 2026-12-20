import {
  Catch,
  HttpException,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import type { Response } from 'express';
import { Prisma } from '../../generated/prisma/client.js';
import { errorBody, type ErrorBody } from './error-body.js';

const STATUS_CODES: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  415: 'UNSUPPORTED_MEDIA_TYPE',
  422: 'UNPROCESSABLE_ENTITY',
  429: 'TOO_MANY_REQUESTS',
  503: 'SERVICE_UNAVAILABLE',
};
const VALIDATION_MESSAGE = 'Data tidak valid';
const INTERNAL: ErrorBody = errorBody('INTERNAL_ERROR', 'Terjadi kesalahan pada server');

interface Mapped {
  status: number;
  body: ErrorBody;
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null;
}

function fromHttpException(ex: HttpException): Mapped {
  const status = ex.getStatus();
  let code = STATUS_CODES[status] ?? `HTTP_${status}`;
  let message = ex.message;
  let details: unknown[] | undefined;
  const res = ex.getResponse();
  if (isRecord(res)) {
    if (typeof res.code === 'string') code = res.code;
    if (Array.isArray(res.details)) details = res.details as unknown[];
    if (Array.isArray(res.message)) {
      message = VALIDATION_MESSAGE;
      details ??= res.message as unknown[];
    } else if (typeof res.message === 'string') {
      message = res.message;
    }
  } else if (typeof res === 'string') {
    message = res;
  }
  if (status === 404 && /^Cannot (GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS) /.test(message)) {
    message = 'Endpoint tidak ditemukan';
  }
  return { status, body: errorBody(code, message, details) };
}

function isInvalidUuidError(err: unknown): boolean {
  const seen = new Set<unknown>();
  const visit = (e: unknown): boolean => {
    if (!isRecord(e) || seen.has(e)) return false;
    seen.add(e);
    if (e.code === '22P02' || e.kind === 'InvalidInputValue') return true;
    return [e.meta, e.cause, e.originalCode, e.driverAdapterError].some(visit);
  };
  return visit(err);
}

function uniqueViolationDetail(err: Prisma.PrismaClientKnownRequestError): Record<string, unknown> {
  const target = err.meta?.target;
  if (target !== undefined) return { fields: target };
  const cause = (err.meta?.driverAdapterError as { cause?: { constraint?: unknown } } | undefined)
    ?.cause;
  const constraint = cause?.constraint as { fields?: unknown; index?: unknown } | undefined;
  if (constraint?.fields !== undefined) return { fields: constraint.fields };
  return constraint?.index !== undefined ? { constraint: constraint.index } : {};
}

function fromPrisma(err: Prisma.PrismaClientKnownRequestError): Mapped | undefined {
  switch (err.code) {
    case 'P2002':
      return {
        status: 409,
        body: errorBody('CONFLICT', 'Data sudah ada', [uniqueViolationDetail(err)]),
      };
    case 'P2025':
      return { status: 404, body: errorBody('NOT_FOUND', 'Data tidak ditemukan') };
    case 'P2003':
      return {
        status: 409,
        body: errorBody('CONFLICT', 'Data masih dipakai atau referensi tidak valid'),
      };
    default:
      return undefined;
  }
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost): void {
    const res = host.switchToHttp().getResponse<Response>();
    const mapped = this.map(exception);
    res.status(mapped.status).json(mapped.body);
  }

  private map(exception: unknown): Mapped {
    if (exception instanceof HttpException) return fromHttpException(exception);
    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      const known = fromPrisma(exception);
      if (known) return known;
    }
    if (isInvalidUuidError(exception)) {
      return { status: 400, body: errorBody('BAD_REQUEST', 'Format ID tidak valid') };
    }
    const stack = exception instanceof Error ? exception.stack : String(exception);
    this.logger.error('Unhandled exception', stack);
    return { status: 500, body: INTERNAL };
  }
}
