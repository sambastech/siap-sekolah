import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Injectable, type OnModuleDestroy } from '@nestjs/common';

const ANALYTICS_ROOT = path.resolve(process.cwd(), 'storage', 'analytics');
const RETENTION_DAYS = 30;
const MAX_DAILY_VISITOR_HASHES = 10_000;
const FLUSH_DELAY_MS = 5_000;
const BOT_UA_PATTERN = /bot|crawler|spider|slurp|bingpreview|headlesschrome|lighthouse/i;

interface DailyMetric {
  views: number;
  visitors: number;
}

interface PersistedAnalytics {
  totalViews: number;
  daily: Record<string, DailyMetric>;
  todayDate: string;
  todayVisitorHashes: string[];
  postViews: Record<string, number>;
}

interface SchoolAnalyticsState {
  totalViews: number;
  daily: Record<string, DailyMetric>;
  todayDate: string;
  todayVisitorHashes: Set<string>;
  postViews: Record<string, number>;
  dirty: boolean;
}

export interface BlogAnalyticsSummary {
  totalViews: number;
  todayViews: number;
  todayVisitors: number;
  last7DaysViews: number;
  last7DaysVisitors: number;
  last30DaysViews: number;
  last30DaysVisitors: number;
  dailyChart: { date: string; views: number; visitors: number }[];
  postViews: Record<string, number>;
}

function getJakartaDateString(date = new Date()): string {
  return date.toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' });
}

function shiftDateString(baseDate: string, offsetDays: number): string {
  const [y, m, d] = baseDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offsetDays));
  return dt.toISOString().slice(0, 10);
}

function sanitizeSchoolId(schoolId: string): string {
  return schoolId.replace(/[^a-zA-Z0-9_-]/g, '_');
}

export function buildVisitorHash(ip?: string, userAgent?: string): string | null {
  if (userAgent && BOT_UA_PATTERN.test(userAgent)) {
    return null;
  }
  const raw = `${ip ?? 'unknown'}|${userAgent ?? 'unknown'}`;
  return crypto.createHash('sha256').update(raw).digest('hex').slice(0, 16);
}

@Injectable()
export class BlogAnalyticsStore implements OnModuleDestroy {
  private readonly cache = new Map<string, SchoolAnalyticsState>();
  private readonly flushTimers = new Map<string, NodeJS.Timeout>();

  onModuleDestroy(): void {
    for (const timer of this.flushTimers.values()) {
      clearTimeout(timer);
    }
    this.flushTimers.clear();

    for (const [schoolId, state] of this.cache.entries()) {
      if (state.dirty) {
        this.writeToDisk(schoolId, state);
      }
    }
  }

  recordVisit(schoolId: string, visitorHash: string | null, postId?: string): void {
    if (!visitorHash) return;

    const state = this.getOrLoad(schoolId);
    const today = getJakartaDateString();
    this.rolloverIfNeeded(state, today);

    state.totalViews += 1;
    const dayEntry = state.daily[today] ?? { views: 0, visitors: 0 };
    dayEntry.views += 1;

    if (
      !state.todayVisitorHashes.has(visitorHash) &&
      state.todayVisitorHashes.size < MAX_DAILY_VISITOR_HASHES
    ) {
      state.todayVisitorHashes.add(visitorHash);
      dayEntry.visitors += 1;
    }

    state.daily[today] = dayEntry;

    if (postId) {
      state.postViews[postId] = (state.postViews[postId] ?? 0) + 1;
    }

    state.dirty = true;
    this.scheduleFlush(schoolId);
  }

  getPostViewCount(schoolId: string, postId: string): number {
    const state = this.getOrLoad(schoolId);
    return state.postViews[postId] ?? 0;
  }

  getSummary(schoolId: string): BlogAnalyticsSummary {
    const state = this.getOrLoad(schoolId);
    const today = getJakartaDateString();
    this.rolloverIfNeeded(state, today);

    const dailyChart: { date: string; views: number; visitors: number }[] = [];
    let last7DaysViews = 0;
    let last7DaysVisitors = 0;
    let last30DaysViews = 0;
    let last30DaysVisitors = 0;

    for (let offset = -(RETENTION_DAYS - 1); offset <= 0; offset += 1) {
      const date = shiftDateString(today, offset);
      const entry = state.daily[date] ?? { views: 0, visitors: 0 };
      dailyChart.push({ date, views: entry.views, visitors: entry.visitors });
      last30DaysViews += entry.views;
      last30DaysVisitors += entry.visitors;
      if (offset >= -6) {
        last7DaysViews += entry.views;
        last7DaysVisitors += entry.visitors;
      }
    }

    const todayEntry = state.daily[today] ?? { views: 0, visitors: 0 };

    return {
      totalViews: state.totalViews,
      todayViews: todayEntry.views,
      todayVisitors: todayEntry.visitors,
      last7DaysViews,
      last7DaysVisitors,
      last30DaysViews,
      last30DaysVisitors,
      dailyChart,
      postViews: { ...state.postViews },
    };
  }

  private getOrLoad(schoolId: string): SchoolAnalyticsState {
    const existing = this.cache.get(schoolId);
    if (existing) return existing;

    const today = getJakartaDateString();
    const filePath = path.join(ANALYTICS_ROOT, `${sanitizeSchoolId(schoolId)}.json`);
    let state: SchoolAnalyticsState = {
      totalViews: 0,
      daily: {},
      todayDate: today,
      todayVisitorHashes: new Set(),
      postViews: {},
      dirty: false,
    };

    try {
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, 'utf8');
        const parsed = JSON.parse(raw) as Partial<PersistedAnalytics>;
        state = {
          totalViews: typeof parsed.totalViews === 'number' ? parsed.totalViews : 0,
          daily: parsed.daily && typeof parsed.daily === 'object' ? parsed.daily : {},
          todayDate: typeof parsed.todayDate === 'string' ? parsed.todayDate : today,
          todayVisitorHashes: new Set(
            Array.isArray(parsed.todayVisitorHashes) ? parsed.todayVisitorHashes : [],
          ),
          postViews:
            parsed.postViews && typeof parsed.postViews === 'object' ? parsed.postViews : {},
          dirty: false,
        };
        this.rolloverIfNeeded(state, today);
      }
    } catch {}

    this.cache.set(schoolId, state);
    return state;
  }

  private rolloverIfNeeded(state: SchoolAnalyticsState, today: string): void {
    if (state.todayDate === today) return;

    state.todayDate = today;
    state.todayVisitorHashes = new Set();

    const cutoff = shiftDateString(today, -RETENTION_DAYS);
    for (const dateKey of Object.keys(state.daily)) {
      if (dateKey < cutoff) {
        delete state.daily[dateKey];
      }
    }
    state.dirty = true;
  }

  private scheduleFlush(schoolId: string): void {
    if (this.flushTimers.has(schoolId)) return;

    const timer = setTimeout(() => {
      this.flushTimers.delete(schoolId);
      const state = this.cache.get(schoolId);
      if (state?.dirty) {
        this.writeToDisk(schoolId, state);
      }
    }, FLUSH_DELAY_MS);
    timer.unref();
    this.flushTimers.set(schoolId, timer);
  }

  private writeToDisk(schoolId: string, state: SchoolAnalyticsState): void {
    try {
      fs.mkdirSync(ANALYTICS_ROOT, { recursive: true });
      const filePath = path.join(ANALYTICS_ROOT, `${sanitizeSchoolId(schoolId)}.json`);
      const payload: PersistedAnalytics = {
        totalViews: state.totalViews,
        daily: state.daily,
        todayDate: state.todayDate,
        todayVisitorHashes: Array.from(state.todayVisitorHashes),
        postViews: state.postViews,
      };
      fs.writeFileSync(filePath, JSON.stringify(payload), 'utf8');
      state.dirty = false;
    } catch {}
  }
}
