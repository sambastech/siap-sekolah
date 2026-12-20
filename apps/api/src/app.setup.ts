import type { INestApplication } from '@nestjs/common';
import type { Application, NextFunction, Request, Response } from 'express';
import { errorBody, UNSUPPORTED_MEDIA_TYPE_MESSAGE } from './common/filters/error-body.js';
import { AllExceptionsFilter } from './common/filters/http-exception.filter.js';
import { requestContext } from './common/request-context/request-context.js';
import { createValidationPipe } from './common/pipes/validation.pipe.js';

const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function sameOriginGuard(req: Request, res: Response, next: NextFunction): void {
  if (req.path.startsWith('/api/webhooks/')) {
    next();
    return;
  }
  if (MUTATING.has(req.method) && req.path.startsWith('/api/')) {
    const site = req.headers['sec-fetch-site'];
    const origin = req.headers.origin;
    let crossOrigin = site === 'cross-site' || site === 'same-site';
    if (!crossOrigin && origin && origin !== 'null') {
      try {
        crossOrigin = new URL(origin).host !== req.headers.host;
      } catch {
        crossOrigin = true;
      }
    }
    if (crossOrigin) {
      res.status(403).json(errorBody('FORBIDDEN', 'Permintaan lintas situs ditolak'));
      return;
    }
  }
  next();
}

export function jsonOnlyGuard(req: Request, res: Response, next: NextFunction): void {
  const hasBody =
    Number(req.headers['content-length'] ?? 0) > 0 ||
    req.headers['transfer-encoding'] !== undefined;
  if (MUTATING.has(req.method) && req.path.startsWith('/api/') && hasBody) {
    const type = (req.headers['content-type'] ?? '').split(';')[0]?.trim().toLowerCase();
    const isAllowedMultipart =
      type === 'multipart/form-data' &&
      (req.path.endsWith('/import') ||
        req.path.endsWith('/logo') ||
        req.path.endsWith('/documents') ||
        req.path.endsWith('/media') ||
        req.path.endsWith('/proof')) &&
      req.headers['x-requested-with'] === 'XMLHttpRequest';
    if (type !== 'application/json' && !isAllowedMultipart) {
      res.status(415).json(errorBody('UNSUPPORTED_MEDIA_TYPE', UNSUPPORTED_MEDIA_TYPE_MESSAGE));
      return;
    }
  }
  next();
}

export function configureApp(app: INestApplication): void {
  (app.getHttpAdapter().getInstance() as Application).set(
    'trust proxy',
    'loopback, linklocal, uniquelocal',
  );
  app.use(requestContext);
  app.setGlobalPrefix('api');
  app.use(sameOriginGuard);
  app.use(jsonOnlyGuard);
  app.useGlobalPipes(createValidationPipe());
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();
}
