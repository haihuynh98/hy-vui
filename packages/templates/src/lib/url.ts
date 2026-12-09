import { isHttpsUrl, isSafeMediaUrl } from '@wedding/shared';

export interface UrlPolicy {
  /** Chế độ xem trước của wizard: cho phép thêm `blob:` và `data:image/*;base64` (ảnh chưa upload). */
  preview?: boolean;
  /** Origin tuyệt đối (vd `https://lan-minh.hitechviet.vn`) để đổi `/media/…` thành URL tuyệt đối (og:image). */
  baseUrl?: string;
}

const BLOB_RE = /^blob:https?:\/\/[A-Za-z0-9.:[\]-]+\/[A-Za-z0-9-]+$/;
const DATA_IMG_RE = /^data:image\/(?:png|jpe?g|webp|avif|gif);base64,[A-Za-z0-9+/=]+$/;
const DATA_AUDIO_RE = /^data:audio\/(?:mpeg|mp3|mp4|aac|ogg|wav);base64,[A-Za-z0-9+/=]+$/;

/**
 * Trả URL an toàn cho src/href của ảnh/nhạc, hoặc `null` nếu bị chặn
 * (`javascript:`, `data:text/html`, `http:`, đường dẫn lạ…).
 */
export function sanitizeMediaUrl(url: unknown, policy: UrlPolicy = {}): string | null {
  if (typeof url !== 'string') return null;
  const u = url.trim();
  if (isSafeMediaUrl(u)) return u;
  if (policy.preview && (BLOB_RE.test(u) || DATA_IMG_RE.test(u) || DATA_AUDIO_RE.test(u))) return u;
  return null;
}

/** URL liên kết ngoài (Google Maps…): chỉ https. */
export function sanitizeLinkUrl(url: unknown): string | null {
  if (typeof url !== 'string') return null;
  const u = url.trim();
  return isHttpsUrl(u) ? u : null;
}

/** Chuẩn hoá baseUrl: chỉ nhận `http(s)://host[:port]` (bỏ path, bỏ `/` cuối). */
export function normalizeBaseUrl(baseUrl: string | undefined): string | null {
  if (!baseUrl) return null;
  const m = /^(https?:\/\/[A-Za-z0-9.-]+(?::\d{1,5})?)\/?$/.exec(baseUrl.trim());
  return m ? m[1]! : null;
}

/** URL tuyệt đối (cho og:image): `/media/…` + baseUrl, hoặc https giữ nguyên. */
export function absoluteUrl(url: string | null, baseUrl: string | null): string | null {
  if (!url) return null;
  if (url.startsWith('https://')) return url;
  if (url.startsWith('/') && baseUrl) return baseUrl + url;
  return null;
}
