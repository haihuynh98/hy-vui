import type { ImageRef, InvitationData } from '@wedding/shared';
import { sampleData } from '@wedding/templates';

/**
 * Ảnh cưới mặc định cho các bản xem trước ở trang chủ: cặp đôi giả tưởng do AI tạo (không phải người thật),
 * phục vụ từ chính builder (public/demo/couple.webp) – cùng ảnh dùng để chụp thumbnail mẫu.
 */
export function demoPhoto(alt = 'Minh và Lan'): ImageRef {
  const origin = typeof location === 'undefined' ? '' : location.origin; // iframe srcdoc cần URL tuyệt đối
  return { key: 'demo/couple.webp', url: `${origin}/demo/couple.webp`, width: 1200, height: 800, alt };
}

/** `sampleData` với ảnh chính và ảnh các album thay bằng ảnh cặp đôi demo (thư viện ảnh giữ nguyên). */
export function demoData(template: string): InvitationData {
  const d = sampleData(template);
  d.media.hero = demoPhoto();
  d.media.sessions = d.media.sessions.map((s) => ({ ...s, images: s.images.map((i) => demoPhoto(i.alt)) }));
  return d;
}
