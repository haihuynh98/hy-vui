/**
 * GA4 cho builder (hyvui.com). Bật khi có `VITE_GA4_ID` (ví dụ `G-XXXXXXX`), không có thì không nạp gì.
 *
 * Bảo mật: link sửa thiệp là `/edit/<mã>#<editToken>` – KHÔNG để gtag tự đọc `location.href`.
 * Tắt page_view tự động, tự gửi `page_location` đã bỏ hash + query và che mã thiệp (`/edit/:code`).
 */

const GA_RE = /^G-[A-Z0-9]{4,20}$/;

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

/** Đường dẫn an toàn để gửi GA: bỏ hash/query, che mã thiệp. */
export function sanitizePath(pathname: string): string {
  return pathname.replace(/^\/edit\/[^/]+/, '/edit/:code') || '/';
}

let enabled = false;
let lastPath = '';

function pageView(): void {
  if (!enabled || !window.gtag) return;
  const path = sanitizePath(window.location.pathname);
  if (path === lastPath) return;
  lastPath = path;
  window.gtag('event', 'page_view', {
    page_path: path,
    page_location: `${window.location.origin}${path}`,
    page_title: document.title,
  });
}

/** Gọi một lần khi khởi động app. */
export function initAnalytics(id: string | undefined): void {
  if (enabled || !id || !GA_RE.test(id) || typeof window === 'undefined') return;
  enabled = true;
  window.dataLayer = window.dataLayer || [];
  // eslint-disable-next-line prefer-rest-params
  window.gtag = function gtag() {
    // gtag.js cần đúng đối tượng `arguments`.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  } as Gtag;
  window.gtag('js', new Date());
  window.gtag('config', id, {
    send_page_view: false,
    page_location: `${window.location.origin}${sanitizePath(window.location.pathname)}`,
    page_referrer: document.referrer.replace(/#.*$/, ''),
  });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(s);

  pageView();
  const onNav = () => setTimeout(pageView, 0);
  window.addEventListener('popstate', onNav);
  window.addEventListener('songhy:navigate', onNav);
}

/**
 * Sự kiện funnel của builder: `draft_create`, `otp_send`, `otp_verified`, `invitation_publish`.
 * Không gửi dữ liệu cá nhân (email, tên) – chỉ tham số kỹ thuật như `template`.
 */
export function trackBuilder(name: string, params: Record<string, string | number> = {}): void {
  if (!enabled || !window.gtag) return;
  try {
    window.gtag('event', name, params);
  } catch {
    // bỏ qua
  }
}
