import { ApiError } from './errors';

export interface RateRule {
  /** Số lần tối đa trong một cửa sổ. */
  limit: number;
  /** Độ dài cửa sổ (giây). */
  windowSec: number;
}

/** Các hạn mức dùng trong API. */
export const RATE = {
  draftsPerIpHour: { limit: 10, windowSec: 3600 },
  draftsPerIpDay: { limit: 30, windowSec: 86400 },
  otpPerIpHour: { limit: 10, windowSec: 3600 },
  otpPerDraftHour: { limit: 5, windowSec: 3600 },
  otpPerEmailHour: { limit: 5, windowSec: 3600 },
  verifyPerIpHour: { limit: 30, windowSec: 3600 },
  publishPerIpDay: { limit: 10, windowSec: 86400 },
  uploadPerIpHour: { limit: 300, windowSec: 3600 },
  savePerIpHour: { limit: 1200, windowSec: 3600 },
  subdomainCheckPerIpHour: { limit: 300, windowSec: 3600 },
  orderPerIpHour: { limit: 20, windowSec: 3600 },
  orderStatusPerIpHour: { limit: 3000, windowSec: 3600 },
} satisfies Record<string, RateRule>;

/**
 * Rate limit cửa sổ cố định trên D1 (bảng `rate_limits`).
 * Tăng bộ đếm rồi so với hạn mức; vượt → ApiError 429 kèm `Retry-After`.
 */
export async function hitRateLimit(db: D1Database, key: string, rule: RateRule, now = Date.now()): Promise<void> {
  const windowMs = rule.windowSec * 1000;
  const windowStart = Math.floor(now / windowMs) * windowMs;
  const row = await db
    .prepare(
      `INSERT INTO rate_limits (key, window_start, count) VALUES (?1, ?2, 1)
       ON CONFLICT (key, window_start) DO UPDATE SET count = count + 1
       RETURNING count`,
    )
    .bind(key, windowStart)
    .first<{ count: number }>();
  if ((row?.count ?? 0) > rule.limit) {
    const retryAfter = Math.max(1, Math.ceil((windowStart + windowMs - now) / 1000));
    throw new ApiError(
      429,
      'rate_limited',
      'Bạn thao tác quá nhanh, vui lòng thử lại sau.',
      { retryAfter },
      { 'Retry-After': String(retryAfter) },
    );
  }
}

/** Xoá bộ đếm cũ hơn 2 ngày (gọi thỉnh thoảng trong waitUntil). */
export async function pruneRateLimits(db: D1Database, now = Date.now()): Promise<void> {
  await db.prepare('DELETE FROM rate_limits WHERE window_start < ?1').bind(now - 2 * 86400_000).run();
}
