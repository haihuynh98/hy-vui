import { Hono } from 'hono';
import type { Context } from 'hono';
import { buildIcs, invitationIcsEvent, parseHost, parseReservedList } from '@wedding/shared';
import type { Env } from './env';
import { MAX_EVENT_BYTES, recordEvent } from './events';
import { buildingPage, expiredPage, homePage, notFoundPage, pendingPaymentPage } from './pages';

type AppEnv = { Bindings: Env };
type Ctx = Context<AppEnv>;

const NOINDEX = 'noindex';

/** Tên file media hợp lệ (khớp hợp đồng upload của API). */
const MEDIA_NAME_RE = /^[a-z0-9-]{1,40}\.(webp|avif|jpg|mp3)$/;

/**
 * CSP cho trang thiệp và trang hệ thống. Template là MỘT file HTML có script/style inline,
 * font từ Google Fonts, QR từ img.vietqr.io (ảnh https), GA4 (googletagmanager) khi có.
 * Cloudflare Web Analytics (tự chèn beacon static.cloudflareinsights.com, gửi về cloudflareinsights.com) được phép.
 * Ảnh/nhạc người dùng có thể là `https://…` bất kỳ (validator cho phép) nên img/media-src mở `https:`.
 * AdSense (banner cuối thiệp gói free) cần script/iframe/kết nối tới các host Google bên dưới
 * (theo hướng dẫn CSP của AdSense); thiệp trả phí không có thẻ quảng cáo nên không nạp gì.
 */
const ADS_SCRIPT =
  'https://pagead2.googlesyndication.com https://*.googlesyndication.com https://partner.googleadservices.com https://*.googleadservices.com https://tpc.googlesyndication.com https://www.googletagservices.com https://adservice.google.com https://*.adtrafficquality.google https://fundingchoicesmessages.google.com';
const ADS_FRAME =
  'https://googleads.g.doubleclick.net https://*.doubleclick.net https://tpc.googlesyndication.com https://*.googlesyndication.com https://www.google.com https://*.adtrafficquality.google https://fundingchoicesmessages.google.com';
const ADS_CONNECT =
  'https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.doubleclick.net https://*.adtrafficquality.google https://fundingchoicesmessages.google.com';

export function contentSecurityPolicy(builderOrigin?: string): string {
  const ancestors = ["'self'", builderOrigin].filter(Boolean).join(' ');
  return [
    "default-src 'none'",
    "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://static.cloudflareinsights.com " + ADS_SCRIPT,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    'font-src https://fonts.gstatic.com',
    "img-src 'self' data: blob: https:",
    "media-src 'self' blob: https:",
    "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://cloudflareinsights.com " + ADS_CONNECT,
    `frame-src ${ADS_FRAME}`,
    "manifest-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
    "object-src 'none'",
    `frame-ancestors ${ancestors}`,
  ].join('; ');
}

function securityHeaders(c: Ctx): void {
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  c.header('X-Robots-Tag', NOINDEX);
}

function htmlPage(c: Ctx, body: string, status: 200 | 404 | 410, cache = 'no-store'): Response {
  securityHeaders(c);
  c.header('Content-Security-Policy', contentSecurityPolicy(c.env.BUILDER_ORIGIN));
  c.header('Cache-Control', cache);
  return c.html(body, status);
}

/** Origin builder (chứa favicon Hỷ Vui): BUILDER_ORIGIN, không có thì domain gốc. */
function platformOrigin(env: Env): string {
  return (env.BUILDER_ORIGIN ?? '').trim().replace(/\/+$/, '') || `https://${env.ROOT_DOMAIN}`;
}

function renderNotFound(c: Ctx): Response {
  return htmlPage(c, notFoundPage(platformOrigin(c.env)), 404);
}

/** Icon trình duyệt tự xin ở gốc host (`/favicon.ico`, `/apple-touch-icon*.png`) → file của builder. */
const ICON_PATHS: Readonly<Record<string, string>> = {
  '/favicon.ico': '/favicon.ico',
  '/apple-touch-icon.png': '/apple-touch-icon.png',
  '/apple-touch-icon-precomposed.png': '/apple-touch-icon.png',
};

/**
 * Lấy Host của request. Ưu tiên header Host (thứ Cloudflare route nhận được),
 * fallback về hostname trong URL.
 */
function requestHost(c: Ctx): string {
  return c.req.header('host') ?? new URL(c.req.url).host;
}

function isPassthrough(env: Env): boolean {
  return (env.PASSTHROUGH_NON_INVITATION ?? '').trim().toLowerCase() === 'true';
}

function matchHost(c: Ctx) {
  return parseHost(requestHost(c), c.env.ROOT_DOMAIN, parseReservedList(c.env.EXTRA_RESERVED));
}

interface InvitationState {
  status: string;
  expires_at: number | null;
}

/**
 * Nhãn subdomain → thiệp. Nhãn là `code` ngẫu nhiên hoặc tên miền đặt riêng `slug` (gói trả phí).
 * Không có thiệp nào → trả nguyên nhãn làm `code` (các bước sau sẽ trả 404).
 */
async function resolveLabel(env: Env, label: string): Promise<{ code: string; slug: string | null }> {
  const row = await env.DB.prepare('SELECT code, slug FROM invitations WHERE code = ?1 OR slug = ?1 LIMIT 1')
    .bind(label)
    .first<{ code: string; slug: string | null }>();
  return row ?? { code: label, slug: null };
}

/** Trạng thái hiệu lực của thiệp: `active` đã quá `expires_at` → `expired`. */
async function lookup(env: Env, code: string): Promise<string | null> {
  const row = await env.DB.prepare('SELECT status, expires_at FROM invitations WHERE code = ?1')
    .bind(code)
    .first<InvitationState>();
  if (!row) return null;
  if (row.status === 'active' && row.expires_at !== null && row.expires_at <= Date.now()) return 'expired';
  return row.status;
}

/** Công tắc vị trí quảng cáo 3 (banner cuối thiệp free): `INVITATION_ADS=off` → gỡ khỏi HTML. */
function invitationAdsOff(env: Env): boolean {
  return (env.INVITATION_ADS ?? '').trim().toLowerCase() === 'off';
}

/** `<mã>.<domain>/` – trang thiệp theo trạng thái trong D1. */
async function serveInvitation(c: Ctx, code: string): Promise<Response> {
  const status = await lookup(c.env, code);
  if (status === 'expired') return htmlPage(c, expiredPage(c.env.BUILDER_ORIGIN, platformOrigin(c.env)), 410);
  if (status === 'building') return htmlPage(c, buildingPage(platformOrigin(c.env)), 200);
  if (status === 'pending_payment') return htmlPage(c, pendingPaymentPage(platformOrigin(c.env)), 200);
  if (status !== 'active') return renderNotFound(c);

  const adsOff = invitationAdsOff(c.env);
  // Công tắc tắt: không dùng If-None-Match, kẻo trình duyệt giữ bản cũ còn quảng cáo (304).
  const key = `sites/${code}/index.html`;
  const obj: R2ObjectBody | R2Object | null = adsOff
    ? await c.env.BUCKET.get(key)
    : await c.env.BUCKET.get(key, { onlyIf: c.req.raw.headers });
  if (!obj) return renderNotFound(c);
  securityHeaders(c);
  c.header('Content-Security-Policy', contentSecurityPolicy(c.env.BUILDER_ORIGIN));
  // Luôn hỏi lại (trạng thái có thể đổi khi hết hạn), dùng ETag để trả 304 rẻ.
  c.header('Cache-Control', 'no-cache');
  if (!('body' in obj)) {
    c.header('ETag', obj.httpEtag);
    return c.body(null, 304);
  }
  const body = (obj as R2ObjectBody).body;
  c.header('Content-Type', 'text/html; charset=utf-8');
  if (adsOff) {
    // Không gửi ETag: bản đã gỡ quảng cáo khác bản trong R2, bật lại công tắc phải thấy ngay.
    const stripped = new HTMLRewriter()
      .on('aside.sh-ad', {
        element(el) {
          el.remove();
        },
      })
      .transform(new Response(body));
    return c.body(stripped.body!, 200);
  }
  c.header('ETag', obj.httpEtag);
  return c.body(body, 200);
}

/**
 * `<mã>.<domain>/cal/<id-sự-kiện>.ics` – file lịch cho nút "Thêm vào lịch" (iPhone mở thẳng
 * bằng ứng dụng Lịch). Chỉ cho thiệp đang hiệu lực; sự kiện ẩn nút → 404.
 */
async function serveIcs(c: Ctx, code: string, eventId: string): Promise<Response> {
  const row = await c.env.DB.prepare('SELECT status, expires_at, data_json, slug FROM invitations WHERE code = ?1')
    .bind(code)
    .first<{ status: string; expires_at: number | null; data_json: string; slug: string | null }>();
  if (!row || row.status !== 'active' || (row.expires_at !== null && row.expires_at <= Date.now())) {
    return renderNotFound(c);
  }
  let data: unknown;
  try {
    data = JSON.parse(row.data_json);
  } catch {
    return renderNotFound(c);
  }
  const ev = invitationIcsEvent(data as Parameters<typeof invitationIcsEvent>[0], code, eventId, `https://${row.slug || code}.${c.env.ROOT_DOMAIN}`);
  if (!ev) return renderNotFound(c);
  return c.body(buildIcs(ev), 200, {
    'Content-Type': 'text/calendar; charset=utf-8',
    'Content-Disposition': `inline; filename="${eventId}.ics"`,
    'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': NOINDEX,
  });
}

/** `<mã>.<domain>/media/<mã>/<file>` – ảnh/nhạc từ R2, hỗ trợ Range (mp3) và cache dài. */
async function serveMedia(c: Ctx, code: string, pathCode: string, file: string): Promise<Response> {
  if (pathCode !== code || !MEDIA_NAME_RE.test(file)) return renderNotFound(c);
  const status = await lookup(c.env, code);
  // Bản nháp cũng cần media (builder xem trước); thiệp hết hạn/không tồn tại thì không phục vụ.
  if (status === null || status === 'expired') return renderNotFound(c);

  let obj: R2Object | R2ObjectBody | null;
  try {
    obj = await c.env.BUCKET.get(`media/${code}/${file}`, {
      range: c.req.raw.headers,
      onlyIf: c.req.raw.headers,
    });
  } catch {
    // Range không hợp lệ.
    c.header('Content-Range', 'bytes */*');
    return c.body(null, 416);
  }
  if (!obj) return renderNotFound(c);

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set('ETag', obj.httpEtag);
  headers.set('Accept-Ranges', 'bytes');
  // Tên file do builder sinh (kèm hậu tố ngẫu nhiên): đổi ảnh = đổi tên → cache dài an toàn.
  headers.set('Cache-Control', 'public, max-age=31536000');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Robots-Tag', NOINDEX);
  headers.set('Cross-Origin-Resource-Policy', 'cross-origin');
  // Builder đọc ảnh cưới vào canvas để vẽ ảnh thiệp gửi Zalo (ảnh vốn công khai, không kèm cookie).
  headers.set('Access-Control-Allow-Origin', '*');
  if (!('body' in obj)) return new Response(null, { status: 304, headers });

  const range = obj.range as { offset?: number; length?: number; suffix?: number } | undefined;
  if (range && c.req.header('Range')) {
    let start: number;
    let length: number;
    if (range.suffix !== undefined) {
      length = Math.min(range.suffix, obj.size);
      start = obj.size - length;
    } else {
      start = range.offset ?? 0;
      length = range.length ?? obj.size - start;
    }
    headers.set('Content-Range', `bytes ${start}-${start + length - 1}/${obj.size}`);
    headers.set('Content-Length', String(length));
    return new Response(obj.body, { status: 206, headers });
  }
  headers.set('Content-Length', String(obj.size));
  return new Response(obj.body, { status: 200, headers });
}

export const app = new Hono<AppEnv>();

/** Domain cũ chứa Host (nếu có), ví dụ `hyvui.com`. */
function legacyDomainOf(env: Env, host: string): string | null {
  const h = host.toLowerCase().replace(/:\d+$/, '').replace(/\.$/, '');
  for (const d of parseReservedList(env.LEGACY_DOMAINS)) {
    if (h === d || h.endsWith(`.${d}`)) return d;
  }
  return null;
}

/**
 * Domain cũ (đã chuyển nền tảng sang ROOT_DOMAIN): thiệp, builder, API được chuyển hướng
 * sang domain mới, giữ nguyên path + query. Mọi Host khác của domain cũ (domain gốc, www,
 * subdomain dịch vụ khác) vẫn passthrough về origin như trước.
 */
app.all('*', async (c, next) => {
  const host = requestHost(c);
  const legacy = legacyDomainOf(c.env, host);
  if (!legacy) return next();
  const url = new URL(c.req.url);
  const tail = `${url.pathname}${url.search}`;
  const root = c.env.ROOT_DOMAIN;
  const label = host.toLowerCase().replace(/:\d+$/, '').slice(0, -(legacy.length + 1));
  if (label && label === (c.env.LEGACY_BUILDER_LABEL ?? '').trim().toLowerCase()) {
    return c.redirect(`https://${root}${tail}`, 301);
  }
  if (label === 'api') return c.redirect(`https://api.${root}${tail}`, 308);
  const m = parseHost(host, legacy, parseReservedList(c.env.EXTRA_RESERVED));
  if (m.kind === 'invitation') return c.redirect(`https://${m.code}.${root}${tail}`, 301);
  return fetch(c.req.raw);
});

/**
 * Chế độ passthrough (domain dùng chung với website có sẵn):
 * Host không phải thiệp → chuyển nguyên request về origin, với MỌI method.
 * Subrequest `fetch()` tới cùng zone không kích hoạt lại Worker nên không lặp.
 * Đặt trước kiểm tra 405 để website gốc vẫn nhận POST/PUT… như bình thường.
 * (`songhy.<domain>` và `api.<domain>` có route riêng cụ thể hơn – Worker songhy-web/songhy-api.)
 */
app.all('*', async (c, next) => {
  if (isPassthrough(c.env) && matchHost(c).kind !== 'invitation') return fetch(c.req.raw);
  return next();
});

/** Beacon tracking của template (`navigator.sendBeacon('/__ev')`) → bộ đếm `event_hits`. */
app.post('/__ev', async (c) => {
  const match = matchHost(c);
  if (match.kind !== 'invitation') return renderNotFound(c);
  const len = Number(c.req.header('Content-Length') ?? '0');
  if (len > MAX_EVENT_BYTES) return c.body(null, 204);
  const body = await c.req.text();
  const task = (async () => {
    try {
      await recordEvent(c.env, {
        code: (await resolveLabel(c.env, match.code)).code,
        body,
        ip: c.req.header('CF-Connecting-IP') ?? '',
        ua: c.req.header('User-Agent'),
      });
    } catch (err) {
      console.error('event_record_failed', err);
    }
  })();
  try {
    c.executionCtx.waitUntil(task);
  } catch {
    // Không có ExecutionContext (app.request trong test) → chờ luôn.
    await task;
  }
  return c.body(null, 204);
});

app.all('*', async (c, next) => {
  if (c.req.method !== 'GET' && c.req.method !== 'HEAD') {
    return c.text('Method Not Allowed', 405, { Allow: 'GET, HEAD' });
  }
  return next();
});

app.get('*', async (c) => {
  const match = matchHost(c);
  const path = new URL(c.req.url).pathname;

  const icon = ICON_PATHS[path];
  if (icon && (match.kind === 'invitation' || match.kind === 'root')) {
    c.header('Cache-Control', 'public, max-age=86400');
    return c.redirect(`${platformOrigin(c.env)}${icon}`, 301);
  }

  switch (match.kind) {
    case 'invitation': {
      const { code, slug } = await resolveLabel(c.env, match.code);
      if (path === '/') {
        // Thiệp đã có tên miền đặt riêng: link mã ngẫu nhiên cũ chuyển về tên mới.
        if (slug && match.code !== slug) {
          return c.redirect(`https://${slug}.${c.env.ROOT_DOMAIN}/${new URL(c.req.url).search}`, 301);
        }
        return serveInvitation(c, code);
      }
      const media = /^\/media\/([^/]+)\/([^/]+)$/.exec(path);
      if (media) return serveMedia(c, code, media[1]!, media[2]!);
      const cal = /^\/cal\/([a-z0-9-]{1,40})\.ics$/.exec(path);
      if (cal) return serveIcs(c, code, cal[1]!);
      return renderNotFound(c);
    }

    case 'root': {
      // Chỉ tới được đây khi KHÔNG bật passthrough (domain dành riêng cho nền tảng).
      // www.<domain> → domain gốc (builder có Custom Domain riêng ở domain gốc).
      const u = new URL(c.req.url);
      if (requestHost(c).toLowerCase().startsWith('www.')) {
        return c.redirect(`https://${c.env.ROOT_DOMAIN}${u.pathname}${u.search}`, 301);
      }
      if (path === '/') return c.html(homePage(c.env.ROOT_DOMAIN, platformOrigin(c.env)));
      return renderNotFound(c);
    }

    case 'invalid':
    case 'foreign':
    default:
      return renderNotFound(c);
  }
});
