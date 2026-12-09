/**
 * Đổi URL ảnh/nhạc đã upload (`/media/<mã>/<tên>`) thành URL hiển thị được trong khung xem trước:
 * - file vừa upload trong phiên này → blob: (không cần tải lại);
 * - còn lại → `MEDIA_ORIGIN` của thiệp (production: `https://<mã>.hitechviet.vn`), hoặc giữ
 *   đường dẫn tương đối khi dev (Vite proxy `/media`).
 */
import { MEDIA_ORIGIN } from './env';

const blobs = new Map<string, string>();

export function rememberBlob(mediaUrl: string, blob: Blob): string {
  const old = blobs.get(mediaUrl);
  if (old) URL.revokeObjectURL(old);
  const u = URL.createObjectURL(blob);
  blobs.set(mediaUrl, u);
  return u;
}

export function forgetBlob(mediaUrl: string): void {
  const u = blobs.get(mediaUrl);
  if (u) URL.revokeObjectURL(u);
  blobs.delete(mediaUrl);
}

/** URL dùng cho <img> trong form (thumbnail) và trong xem trước. */
export function displayUrl(url: string, code: string | undefined): string {
  const b = blobs.get(url);
  if (b) return b;
  if (url.startsWith('/media/') && MEDIA_ORIGIN && code) return MEDIA_ORIGIN.replace('{code}', code) + url;
  return url;
}
