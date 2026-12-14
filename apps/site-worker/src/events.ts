/**
 * Bộ đếm sự kiện nội bộ: beacon `POST /__ev` từ runtime của template → bảng `event_hits` (D1).
 *
 * Lọc rác phía server:
 * - chỉ nhận tên sự kiện trong danh sách `TRACK_EVENTS`, body ≤ 2 KB, mã thiệp trong body khớp Host;
 * - bỏ User-Agent rỗng / bot / crawler xem trước link (Zalo, Facebook…);
 * - chỉ đếm cho thiệp đang hiệu lực;
 * - mỗi khách (ẩn danh, theo ngày) tối đa `MAX_PER_VISITOR_DAY` lần cho một sự kiện.
 * Mọi request hợp lệ hay không đều trả 204 để không lộ thông tin cho kẻ dò.
 */
import { isTrackEvent, vnDay } from '@wedding/shared';
import type { Env } from './env';

export const MAX_EVENT_BYTES = 2048;
export const MAX_PER_VISITOR_DAY = 20;

const BOT_UA_RE =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|facebookcatalog|zalo.*(bot|link)|headless|lighthouse|pingdom|uptime|monitor|curl|wget|python|go-http|java\/|okhttp|axios|node-fetch|httpclient|scrapy|phantom|puppeteer|playwright|selenium/i;

export function isBotUserAgent(ua: string | undefined | null): boolean {
  if (!ua || ua.length < 10) return true;
  return BOT_UA_RE.test(ua);
}

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Khoá khách ẩn danh: đổi theo ngày và theo thiệp, không lưu IP. */
export async function visitorKey(env: Env, day: string, code: string, ip: string, ua: string): Promise<string> {
  const salt = env.VISITOR_SALT || env.ROOT_DOMAIN;
  return (await sha256Hex(`${day}|${code}|${ip}|${ua}|${salt}`)).slice(0, 32);
}

export interface EventRequest {
  code: string;
  body: string;
  ip: string;
  ua: string | undefined;
  now?: number;
}

/** Ghi một sự kiện. Trả `true` khi đã đếm (dùng cho test), `false` khi bị lọc. */
export async function recordEvent(env: Env, req: EventRequest): Promise<boolean> {
  if (req.body.length === 0 || req.body.length > MAX_EVENT_BYTES) return false;
  if (isBotUserAgent(req.ua)) return false;

  let parsed: unknown;
  try {
    parsed = JSON.parse(req.body);
  } catch {
    return false;
  }
  if (!parsed || typeof parsed !== 'object') return false;
  const { e, c } = parsed as { e?: unknown; c?: unknown };
  if (!isTrackEvent(e) || c !== req.code) return false;

  const now = req.now ?? Date.now();
  const row = await env.DB.prepare('SELECT status, expires_at FROM invitations WHERE code = ?1')
    .bind(req.code)
    .first<{ status: string; expires_at: number | null }>();
  if (!row || row.status !== 'active' || (row.expires_at !== null && row.expires_at <= now)) return false;

  const day = vnDay(now);
  const visitor = await visitorKey(env, day, req.code, req.ip, req.ua ?? '');
  await env.DB.prepare(
    `INSERT INTO event_hits (code, day, event, visitor, n) VALUES (?1, ?2, ?3, ?4, 1)
     ON CONFLICT (code, day, event, visitor) DO UPDATE SET n = n + 1 WHERE n < ?5`,
  )
    .bind(req.code, day, e, visitor, MAX_PER_VISITOR_DAY)
    .run();
  return true;
}
