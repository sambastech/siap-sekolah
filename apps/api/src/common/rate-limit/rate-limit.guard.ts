import {
  type CanActivate,
  type ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import {
  RATE_LIMIT_KEY,
  SKIP_RATE_LIMIT_KEY,
  type RateLimitKeyBy,
  type RateLimitRule,
} from './rate-limit.decorator.js';

interface Bucket {
  count: number;
  resetAt: number;
}

const DEFAULT_RULE: RateLimitRule = {
  limit: 200,
  ttlSeconds: 60,
  keyBy: 'user',
};

const MAX_STORE_ENTRIES = 20_000;
const TRIM_TARGET = Math.floor(MAX_STORE_ENTRIES * 0.8);

@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly store = new Map<string, Bucket>();
  private lastCleanupAt = Date.now();

  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    if (context.getType() !== 'http') return true;

    const req = context.switchToHttp().getRequest<Request>();
    const res = context.switchToHttp().getResponse<Response>();

    if (process.env.NODE_ENV === 'test' && req.headers['x-test-enforce-rate-limit'] !== '1') {
      return true;
    }

    const skipped = this.reflector.getAllAndOverride<boolean>(SKIP_RATE_LIMIT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (skipped) return true;

    const rule =
      this.reflector.getAllAndOverride<RateLimitRule>(RATE_LIMIT_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? DEFAULT_RULE;

    const now = Date.now();
    this.maybeCleanup(now);

    const route = (req as { route?: unknown }).route as { path?: unknown } | undefined;
    const routePath = typeof route?.path === 'string' ? route.path : req.path;
    const routeId = `${req.method}:${req.baseUrl}${routePath}`;

    const extra = rule.secondary
      ? Array.isArray(rule.secondary)
        ? rule.secondary
        : [rule.secondary]
      : [];
    extra.forEach((sub, i) => {
      const subKey = `${routeId}:s${i}:${this.resolveIdentity(req, sub.keyBy)}`;
      const result = this.consume(subKey, sub.limit, sub.ttlSeconds, now);
      if (result.exceeded) this.throwTooMany(res, result.retryAfterSeconds);
    });

    const primaryKey = `${routeId}:p:${this.resolveIdentity(req, rule.keyBy ?? 'user')}`;
    const primary = this.consume(primaryKey, rule.limit, rule.ttlSeconds, now);

    res.setHeader('X-RateLimit-Limit', String(rule.limit));
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, rule.limit - primary.count)));

    if (primary.exceeded) {
      this.throwTooMany(res, primary.retryAfterSeconds);
    }

    return true;
  }

  private resolveIdentity(req: Request, keyBy: RateLimitKeyBy): string {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    if (keyBy === 'ip') return `ip:${ip}`;
    if (keyBy === 'ip_email') return `ipe:${ip}:${this.accountOf(req)}`;
    if (keyBy === 'account') return `acc:${this.accountOf(req) || `ip:${ip}`}`;
    const sessions = req as Request & {
      authSession?: { userId?: string };
      studentSession?: { studentAccountId?: string };
    };
    if (sessions.authSession?.userId) return `u:${sessions.authSession.userId}`;
    if (sessions.studentSession?.studentAccountId) {
      return `st:${sessions.studentSession.studentAccountId}`;
    }
    return `ip:${ip}`;
  }

  private accountOf(req: Request): string {
    const body = req.body as Record<string, unknown> | undefined;
    const raw = typeof body?.email === 'string' ? body.email : body?.identifier;
    return typeof raw === 'string' ? raw.trim().toLowerCase().slice(0, 200) : '';
  }

  private consume(
    key: string,
    limit: number,
    ttlSeconds: number,
    now: number,
  ): { count: number; exceeded: boolean; retryAfterSeconds: number } {
    const existing = this.store.get(key);
    if (!existing || existing.resetAt <= now) {
      const resetAt = now + ttlSeconds * 1000;
      this.store.set(key, { count: 1, resetAt });
      return { count: 1, exceeded: false, retryAfterSeconds: ttlSeconds };
    }

    existing.count += 1;
    const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return {
      count: existing.count,
      exceeded: existing.count > limit,
      retryAfterSeconds,
    };
  }

  private throwTooMany(res: Response, retryAfterSeconds: number): never {
    res.setHeader('Retry-After', String(retryAfterSeconds));
    throw new HttpException(
      {
        code: 'TOO_MANY_REQUESTS',
        message: `Terlalu banyak permintaan. Silakan coba lagi dalam ${retryAfterSeconds} detik.`,
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }

  private maybeCleanup(now: number): void {
    if (now - this.lastCleanupAt < 60_000 && this.store.size < MAX_STORE_ENTRIES) return;
    this.lastCleanupAt = now;
    for (const [key, bucket] of this.store.entries()) {
      if (bucket.resetAt <= now) {
        this.store.delete(key);
      }
    }
    if (this.store.size <= MAX_STORE_ENTRIES) return;
    for (const [key, bucket] of this.store.entries()) {
      if (this.store.size <= TRIM_TARGET) return;
      if (bucket.count <= 1) this.store.delete(key);
    }
    for (const key of this.store.keys()) {
      if (this.store.size <= TRIM_TARGET) return;
      this.store.delete(key);
    }
  }
}
