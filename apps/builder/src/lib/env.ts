/** Cấu hình công khai đọc từ `import.meta.env` (xem `.env.development` / `.env.production`). */

const env = import.meta.env;

/** Gốc API, không có `/` cuối. */
export const API_BASE: string = String(
  env.VITE_API_BASE || (env.PROD ? 'https://api.hitechviet.vn' : 'http://localhost:8788'),
).replace(/\/+$/, '');

/** Sitekey Turnstile. `off` = bỏ qua (chỉ dùng với mock server khi không có mạng). */
export const TURNSTILE_SITE_KEY: string = String(env.VITE_TURNSTILE_SITE_KEY || '1x00000000000000000000AA');

/** Domain gốc của thiệp: `<mã>.<SITE_DOMAIN>`. */
export const SITE_DOMAIN: string = String(env.VITE_SITE_DOMAIN || 'hitechviet.vn');

/**
 * Origin phục vụ `/media/<mã>/…` cho khung xem trước, `{code}` thay bằng mã thiệp.
 * Rỗng → giữ đường dẫn tương đối (Vite dev server proxy `/media` sang API/mock).
 */
export const MEDIA_ORIGIN: string = String(env.VITE_MEDIA_ORIGIN ?? '');

/** Link thiệp đã xuất bản. */
export function invitationUrl(code: string): string {
  return `https://${code}.${SITE_DOMAIN}`;
}
