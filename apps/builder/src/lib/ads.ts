/**
 * Quảng cáo Google AdSense trên builder (hyvui.com).
 *
 * CÔNG TẮC: đổi `true` → `false` rồi merge vào main (GitHub Actions tự deploy, ~3 phút).
 * - `vignetteAfterPublish` (vị trí 1): tạo thiệp free xong → nút "Xem thiệp của bạn" là link thật
 *   (tải lại trang), để Google có thể chèn quảng cáo toàn màn hình (vignette) giữa hai trang.
 *   Cần bật Auto ads cho hyvui.com trong AdSense, CHỈ để định dạng "Quảng cáo xen kẽ (vignette)".
 * - `readyBanner` (vị trí 2): banner trên khối "Lượt xem thiệp" ở màn "Thiệp đã sẵn sàng" (mọi gói).
 *
 * Vị trí 3 (banner cuối trang thiệp free) bật/tắt bằng var `INVITATION_ADS` của Worker songhy-site.
 */
export const ADS = {
  vignetteAfterPublish: true,
  readyBanner: true,
} as const;

export const ADSENSE_CLIENT = 'ca-pub-9251020604377610';
/** Ad unit hiển thị (responsive) cho banner màn "Thiệp đã sẵn sàng". */
export const READY_BANNER_SLOT = '8685530871';

let loaded = false;

/** Khoá sessionStorage giữ phần `#…` đã gỡ khỏi URL, để tải lại tab vẫn mở được link sửa thiệp. */
export function stashedHashKey(pathname: string): string {
  return `hyvui-hash:${pathname}`;
}

/**
 * Nạp adsbygoogle.js một lần. Trước khi nạp, gỡ phần `#<editToken>` khỏi thanh địa chỉ để
 * script quảng cáo không đọc được mã bí mật của link sửa thiệp. Mã được cất vào sessionStorage
 * của tab (WizardApp đọc lại khi tải lại trang); link sửa hiển thị trên màn hình vẫn đủ mã.
 */
export function loadAdSense(): void {
  if (loaded || typeof document === 'undefined' || !import.meta.env.PROD) return;
  loaded = true;
  if (window.location.hash) {
    try {
      sessionStorage.setItem(stashedHashKey(window.location.pathname), window.location.hash.slice(1));
    } catch {
      /* chế độ riêng tư: bỏ qua */
    }
    window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
  }
  const s = document.createElement('script');
  s.async = true;
  s.crossOrigin = 'anonymous';
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`;
  document.head.appendChild(s);
}
