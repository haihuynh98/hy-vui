/**
 * Ảnh thiệp dọc để gửi Zalo hoặc in – vẽ trên trình duyệt bằng `drawCard` của @wedding/templates.
 * Ảnh chỉ nằm trên máy người dùng, không upload lên đâu.
 */
import type { InvitationData } from '@wedding/shared';
import {
  CARD_HEIGHT,
  CARD_KINDS,
  CARD_WIDTH,
  cardModel,
  cardText,
  drawCard,
  type CardKind,
  type CardPhoto,
  type CardQr,
} from '@wedding/templates';
import qrcode from 'qrcode-generator';
import { loadOgFonts } from './og';

/** 2160×3024 px: in khổ 5×7 inch vẫn nét. */
const SCALE = 2;
const PHOTO_TIMEOUT_MS = 10_000;

export interface CardImage {
  kind: CardKind;
  blob: Blob;
}

export interface CardSet {
  images: CardImage[];
  /** Thiệp có ảnh cưới nhưng không tải được → ảnh vẽ không kèm ảnh cưới. */
  photoFailed: boolean;
}

/** Ma trận QR của link thiệp. */
export function cardQr(url: string): CardQr {
  const q = qrcode(0, 'M');
  q.addData(url);
  q.make();
  return { size: q.getModuleCount(), isDark: (r, c) => q.isDark(r, c) };
}

export function cardFileName(code: string, kind: CardKind): string {
  return `thiep-${code}-${kind === 'invite' ? 'moi-cuoi' : 'lich-trinh'}.jpg`;
}

/**
 * Tải ảnh cưới thành blob rồi mới vẽ: canvas nhận ảnh khác domain trực tiếp sẽ bị khoá, không xuất
 * file được. `?anh-thiep` tránh bản cache cũ của trình duyệt chưa có header CORS.
 */
async function loadPhoto(url: string): Promise<{ photo: CardPhoto; release: () => void }> {
  const src = url.startsWith('blob:') ? url : `${url}${url.includes('?') ? '&' : '?'}anh-thiep`;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), PHOTO_TIMEOUT_MS);
  let blob: Blob;
  try {
    const res = await fetch(src, { signal: ctl.signal, credentials: 'omit' });
    if (!res.ok) throw new Error(`Ảnh cưới lỗi ${res.status}`);
    blob = await res.blob();
  } finally {
    clearTimeout(timer);
  }
  const objectUrl = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = objectUrl;
    await image.decode();
    return {
      photo: { image, width: image.naturalWidth, height: image.naturalHeight },
      release: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (e) {
    URL.revokeObjectURL(objectUrl);
    throw e;
  }
}

/** Vẽ cả bộ ảnh. `data.media.hero.url` phải là URL tải được (đã qua `displayUrl`). */
export async function renderCards(data: InvitationData, url: string): Promise<CardSet> {
  const model = cardModel(data, url);
  const heroUrl = data.media.hero?.url;
  const [, loaded] = await Promise.all([
    loadOgFonts(model, cardText(model)),
    heroUrl ? loadPhoto(heroUrl).catch(() => null) : null,
  ]);
  const qr = cardQr(url);
  const images: CardImage[] = [];
  try {
    for (const kind of CARD_KINDS) {
      const canvas = document.createElement('canvas');
      canvas.width = CARD_WIDTH * SCALE;
      canvas.height = CARD_HEIGHT * SCALE;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Không có canvas 2D');
      ctx.scale(SCALE, SCALE);
      ctx.imageSmoothingQuality = 'high';
      drawCard(ctx, model, kind, qr, loaded?.photo ?? null);
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.9));
      // Trả bộ nhớ ngay – Safari iOS giữ canvas lớn khá lâu.
      canvas.width = canvas.height = 0;
      if (!blob) throw new Error('Trình duyệt không xuất được ảnh');
      images.push({ kind, blob });
    }
  } finally {
    loaded?.release();
  }
  return { images, photoFailed: !!heroUrl && !loaded };
}
