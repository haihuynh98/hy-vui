import { Hono } from 'hono';
import type { Context } from 'hono';
import {
  isValidInvitationCode,
  normalizeHost,
  parseHost,
  parseReservedList,
} from '@wedding/shared';
import type { HostMatch } from '@wedding/shared';
import type { Env } from './env';
import { homePage, invitationHelloPage, notFoundPage } from './pages';

type AppEnv = { Bindings: Env };

const NOINDEX = 'noindex';

/**
 * Lấy Host của request. Ưu tiên header Host (thứ Cloudflare route nhận được),
 * fallback về hostname trong URL.
 */
function requestHost(c: Context<AppEnv>): string {
  return c.req.header('host') ?? new URL(c.req.url).host;
}

function renderInvitation(c: Context<AppEnv>, code: string) {
  // Giai đoạn 1: tra D1 (c.env.DB) theo trạng thái active / pending_payment / expired
  // rồi trả sites/<mã>/index.html từ R2 (c.env.BUCKET).
  c.header('X-Robots-Tag', NOINDEX);
  c.header('Cache-Control', 'no-store');
  return c.html(invitationHelloPage(code));
}

function renderNotFound(c: Context<AppEnv>) {
  c.header('X-Robots-Tag', NOINDEX);
  return c.html(notFoundPage(), 404);
}

function isPassthrough(env: Env): boolean {
  return (env.PASSTHROUGH_NON_INVITATION ?? '').trim().toLowerCase() === 'true';
}

/** Host chính của nền tảng (ví dụ "songhy.hitechviet.vn"), đã chuẩn hoá; rỗng nếu không cấu hình. */
function platformHost(env: Env): string {
  return normalizeHost(env.PLATFORM_HOST);
}

/**
 * Phân loại request:
 * - `platform`: Host = PLATFORM_HOST → trang chủ nền tảng + fallback /t/<mã>;
 * - còn lại theo `parseHost` (root / invitation / invalid / foreign).
 */
type RequestMatch = { kind: 'platform' } | HostMatch;

function matchRequest(c: Context<AppEnv>): RequestMatch {
  const host = requestHost(c);
  const platform = platformHost(c.env);
  if (platform && normalizeHost(host) === platform) return { kind: 'platform' };
  return parseHost(host, c.env.ROOT_DOMAIN, parseReservedList(c.env.EXTRA_RESERVED));
}

/** Trang chủ + đường dẫn dự phòng `/t/<mã>` (plan mục 4). */
function renderHomeOrFallback(c: Context<AppEnv>, path: string) {
  if (path === '/') return c.html(homePage(c.env.ROOT_DOMAIN));
  const fallback = /^\/t\/([^/]+)\/?$/.exec(path);
  if (fallback) {
    // Mã thiệp chỉ gồm ASCII nên không cần decodeURIComponent (tránh lỗi với % hỏng).
    const code = (fallback[1] ?? '').toLowerCase();
    if (isValidInvitationCode(code, parseReservedList(c.env.EXTRA_RESERVED))) {
      return renderInvitation(c, code);
    }
  }
  return renderNotFound(c);
}

export const app = new Hono<AppEnv>();

/**
 * Chế độ passthrough (domain dùng chung với website có sẵn):
 * Host không phải thiệp và không phải PLATFORM_HOST → chuyển nguyên request về origin,
 * với MỌI method. Subrequest `fetch()` tới cùng zone không kích hoạt lại Worker nên không lặp.
 * Đặt trước kiểm tra 405 để website gốc vẫn nhận POST/PUT… như bình thường.
 */
app.all('*', async (c, next) => {
  if (isPassthrough(c.env)) {
    const kind = matchRequest(c).kind;
    if (kind !== 'invitation' && kind !== 'platform') return fetch(c.req.raw);
  }
  return next();
});

app.all('*', async (c, next) => {
  if (c.req.method !== 'GET' && c.req.method !== 'HEAD') {
    return c.text('Method Not Allowed', 405, { Allow: 'GET, HEAD' });
  }
  return next();
});

app.get('*', (c) => {
  const match = matchRequest(c);
  const path = new URL(c.req.url).pathname;

  switch (match.kind) {
    case 'platform':
      return renderHomeOrFallback(c, path);

    case 'invitation':
      // Trên subdomain thiệp chỉ có trang "/" ở giai đoạn 0.
      // (Giai đoạn 1 sẽ phục vụ thêm asset tĩnh của thiệp nếu cần.)
      if (path !== '/') return renderNotFound(c);
      return renderInvitation(c, match.code);

    case 'root':
      // Chỉ tới được đây khi KHÔNG bật passthrough (domain dành riêng cho nền tảng).
      // Nếu đã có PLATFORM_HOST thì domain gốc không phục vụ /t/<mã> để tránh trùng nội dung.
      if (platformHost(c.env)) return path === '/' ? c.html(homePage(c.env.ROOT_DOMAIN)) : renderNotFound(c);
      return renderHomeOrFallback(c, path);

    case 'invalid':
    case 'foreign':
    default:
      return renderNotFound(c);
  }
});
