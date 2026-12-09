import { Hono } from 'hono';
import type { Context } from 'hono';
import { isValidInvitationCode, parseHost } from '@wedding/shared';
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

export const app = new Hono<AppEnv>();

app.all('*', async (c, next) => {
  if (c.req.method !== 'GET' && c.req.method !== 'HEAD') {
    return c.text('Method Not Allowed', 405, { Allow: 'GET, HEAD' });
  }
  return next();
});

app.get('*', (c) => {
  const match = parseHost(requestHost(c), c.env.ROOT_DOMAIN);
  const path = new URL(c.req.url).pathname;

  switch (match.kind) {
    case 'invitation':
      // Trên subdomain thiệp chỉ có trang "/" ở giai đoạn 0.
      // (Giai đoạn 1 sẽ phục vụ thêm asset tĩnh của thiệp nếu cần.)
      if (path !== '/') return renderNotFound(c);
      return renderInvitation(c, match.code);

    case 'root': {
      if (path === '/') return c.html(homePage(c.env.ROOT_DOMAIN));
      // Phương án dự phòng (plan mục 4): <ROOT_DOMAIN>/t/<mã>
      const fallback = /^\/t\/([^/]+)\/?$/.exec(path);
      if (fallback) {
        // Mã thiệp chỉ gồm ASCII nên không cần decodeURIComponent (tránh lỗi với % hỏng).
        const code = (fallback[1] ?? '').toLowerCase();
        if (isValidInvitationCode(code)) return renderInvitation(c, code);
      }
      return renderNotFound(c);
    }

    case 'invalid':
    case 'foreign':
    default:
      return renderNotFound(c);
  }
});
