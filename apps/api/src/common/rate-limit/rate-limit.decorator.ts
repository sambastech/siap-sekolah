import { SetMetadata } from '@nestjs/common';

export const RATE_LIMIT_KEY = 'rate_limit_rule';
export const SKIP_RATE_LIMIT_KEY = 'skip_rate_limit';

export type RateLimitKeyBy = 'ip' | 'user' | 'ip_email' | 'account';

export interface RateLimitSubRule {
  limit: number;
  ttlSeconds: number;
  keyBy: RateLimitKeyBy;
}

export interface RateLimitRule {
  limit: number;
  ttlSeconds: number;
  keyBy?: RateLimitKeyBy;
  secondary?: RateLimitSubRule | RateLimitSubRule[];
}

export const RateLimit = (rule: RateLimitRule) => SetMetadata(RATE_LIMIT_KEY, rule);
export const SkipRateLimit = () => SetMetadata(SKIP_RATE_LIMIT_KEY, true);
