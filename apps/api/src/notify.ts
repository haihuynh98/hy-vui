/**
 * Báo cho chủ nền tảng qua Telegram: thiệp mới publish + tổng kết mỗi sáng.
 *
 * Cần 2 secret: `TELEGRAM_BOT_TOKEN` (từ @BotFather) và `TELEGRAM_CHAT_ID`. Thiếu một trong hai → không gửi gì.
 * Lỗi mạng/Telegram chỉ ghi log, không bao giờ làm hỏng việc build thiệp.
 * Không gửi email, SĐT, số tài khoản của khách – chỉ mã thiệp, mẫu, gói, tên gọi ngắn của cô dâu chú rể.
 */
import { vnDay } from '@wedding/shared';
import type { Env } from './env';

export const TELEGRAM_API = 'https://api.telegram.org';

/** Escape cho parse_mode HTML của Telegram. */
export function tgEscape(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export async function sendTelegram(env: Env, html: string): Promise<boolean> {
  const token = env.TELEGRAM_BOT_TOKEN;
  const chatId = env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return false;
  try {
    const res = await fetch(`${TELEGRAM_API}/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: html, parse_mode: 'HTML', disable_web_page_preview: true }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      console.error(`[telegram] HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
      return false;
    }
    return true;
  } catch (e) {
    console.error('[telegram] lỗi gửi:', e);
    return false;
  }
}

function shortName(data: unknown, side: 'bride' | 'groom'): string {
  const couple = (data as { couple?: Record<string, { shortName?: unknown; fullName?: unknown }> } | null)?.couple;
  const p = couple?.[side];
  const name = typeof p?.shortName === 'string' && p.shortName ? p.shortName : typeof p?.fullName === 'string' ? p.fullName : '';
  return name.slice(0, 40);
}

function vnDate(ms: number): string {
  const [y, m, d] = vnDay(ms).split('-');
  return `${d}/${m}/${y}`;
}

export interface PublishedInfo {
  code: string;
  slug?: string | null;
  plan: string;
  template: string;
  expiresAt: number | null;
  data: unknown;
}

/** Nội dung tin "thiệp mới publish". */
export function publishedMessage(env: Env, p: PublishedInfo): string {
  const groom = shortName(p.data, 'groom');
  const bride = shortName(p.data, 'bride');
  const couple = groom || bride ? `${tgEscape(groom || '?')} &amp; ${tgEscape(bride || '?')}` : '(chưa có tên)';
  const url = `https://${p.slug || p.code}.${env.ROOT_DOMAIN}`;
  return [
    `🎉 <b>Thiệp mới publish</b>: ${couple}`,
    `Mã: <code>${tgEscape(p.code)}</code> · mẫu ${tgEscape(p.template)} · gói ${p.plan === 'paid' ? 'trả phí' : 'miễn phí'}`,
    p.expiresAt ? `Hết hạn: ${vnDate(p.expiresAt)}` : '',
    url,
  ]
    .filter(Boolean)
    .join('\n');
}

export async function notifyPublished(env: Env, p: PublishedInfo): Promise<void> {
  await sendTelegram(env, publishedMessage(env, p));
}

const DAY_MS = 86400_000;
const VN_OFFSET_MS = 7 * 3600_000;

/** Mốc [start, end) theo ms của ngày `YYYY-MM-DD` giờ Việt Nam. */
function vnDayRange(day: string): [number, number] {
  const start = Date.parse(`${day}T00:00:00Z`) - VN_OFFSET_MS;
  return [start, start + DAY_MS];
}

export interface DailySummary {
  day: string;
  drafts: number;
  published: number;
  views: number;
  visitors: number;
  active: number;
  newCodes: string[];
}

/** Số liệu của ngày hôm trước (giờ Việt Nam) so với `now`. */
export async function dailySummary(env: Env, now = Date.now()): Promise<DailySummary> {
  const day = vnDay(now - DAY_MS);
  const [start, end] = vnDayRange(day);
  const one = async (sql: string, ...binds: unknown[]) =>
    (await env.DB.prepare(sql).bind(...binds).first<{ n: number | null }>())?.n ?? 0;
  const drafts = await one('SELECT COUNT(*) AS n FROM invitations WHERE created_at >= ?1 AND created_at < ?2', start, end);
  const pub = await env.DB.prepare(
    'SELECT code, slug FROM invitations WHERE published_at >= ?1 AND published_at < ?2 ORDER BY published_at LIMIT 20',
  )
    .bind(start, end)
    .all<{ code: string; slug: string | null }>();
  const published = await one(
    'SELECT COUNT(*) AS n FROM invitations WHERE published_at >= ?1 AND published_at < ?2',
    start,
    end,
  );
  const views = await one(`SELECT SUM(n) AS n FROM event_hits WHERE day = ?1 AND event = 'invitation_view'`, day);
  const visitors = await one(`SELECT COUNT(*) AS n FROM event_hits WHERE day = ?1 AND event = 'invitation_view'`, day);
  const active = await one(
    `SELECT COUNT(*) AS n FROM invitations WHERE status = 'active' AND (expires_at IS NULL OR expires_at > ?1)`,
    now,
  );
  return { day, drafts, published, views, visitors, active, newCodes: pub.results.map((r) => r.slug || r.code) };
}

export function summaryMessage(env: Env, s: DailySummary): string {
  const [y, m, d] = s.day.split('-');
  const lines = [
    `📊 <b>Hỷ Vui – ngày ${d}/${m}/${y}</b>`,
    `Bản nháp mới: ${s.drafts}`,
    `Thiệp publish: ${s.published}`,
    `Lượt xem thiệp: ${s.views} (${s.visitors} khách)`,
    `Thiệp đang chạy: ${s.active}`,
  ];
  if (s.newCodes.length) {
    lines.push('', ...s.newCodes.map((c) => `• https://${c}.${env.ROOT_DOMAIN}`));
  }
  return lines.join('\n');
}

/** Cron mỗi sáng (wrangler.jsonc `triggers.crons`). */
export async function sendDailySummary(env: Env, now = Date.now()): Promise<void> {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return;
  await sendTelegram(env, summaryMessage(env, await dailySummary(env, now)));
}
