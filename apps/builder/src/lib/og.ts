/**
 * Ảnh chia sẻ (og:image) 1200×630 JPEG – vẽ trên trình duyệt bằng chính hàm `drawOgCard`
 * của @wedding/templates (script seed dùng cùng hàm trong Node).
 *
 * Font: chèn `<link>` Google Fonts (css2, có subset vietnamese) rồi `document.fonts.load()`
 * đúng font + chuỗi cần vẽ trước khi vẽ – canvas không tự chờ font.
 */
import type { InvitationData } from '@wedding/shared';
import {
  cssFont,
  drawOgCard,
  googleFontCssUrl,
  ogCardModel,
  ogFontRequests,
  OG_HEIGHT,
  OG_WIDTH,
  type OgCardModel,
} from '@wedding/templates';

/** Mục tiêu dung lượng (Zalo/Facebook tải nhanh, R2 nhẹ). */
export const OG_TARGET_BYTES = 200 * 1024;
const FONT_TIMEOUT_MS = 8000;

function withTimeout<T>(p: Promise<T>, ms: number, what: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`Hết thời gian chờ ${what}`)), ms);
    p.then(
      (v) => (clearTimeout(t), resolve(v)),
      (e) => (clearTimeout(t), reject(e)),
    );
  });
}

function ensureStylesheet(href: string): Promise<void> {
  const existing = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]')).find((l) => l.href === href);
  if (existing?.sheet) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const link = existing ?? document.createElement('link');
    link.addEventListener('load', () => resolve(), { once: true });
    link.addEventListener('error', () => reject(new Error(`Không tải được font ${href}`)), { once: true });
    if (!existing) {
      link.rel = 'stylesheet';
      link.href = href;
      document.head.appendChild(link);
    }
  });
}

/** Nạp mọi font ảnh OG cần (cho đúng các ký tự sẽ vẽ, kể cả dấu tiếng Việt). */
export async function loadOgFonts(model: OgCardModel, extraText = ''): Promise<void> {
  const text = [extraText, model.kicker, model.kicker.toLocaleUpperCase('vi'), model.groom, model.bride, model.groom.toLocaleUpperCase('vi'), model.bride.toLocaleUpperCase('vi'), model.date, model.lunar, '&…·0123456789'].join(' ');
  await withTimeout(
    Promise.all(
      ogFontRequests(model).map(async (req) => {
        await ensureStylesheet(googleFontCssUrl(req));
        const font = cssFont(req.font, 40);
        const faces = await document.fonts.load(font, req.text ?? text);
        if (!faces.some((f) => f.status === 'loaded')) throw new Error(`Font ${req.font.family} chưa sẵn sàng`);
      }),
    ),
    FONT_TIMEOUT_MS,
    'font',
  );
}

function toBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Trình duyệt không xuất được JPEG'))), 'image/jpeg', quality),
  );
}

/** Vẽ ảnh OG cho dữ liệu thiệp (đã điền trường hệ thống, ví dụ `toPreviewData`). */
export async function renderOgJpeg(data: InvitationData): Promise<Blob> {
  const model = ogCardModel(data);
  await loadOgFonts(model);
  const canvas = document.createElement('canvas');
  canvas.width = OG_WIDTH;
  canvas.height = OG_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Không có canvas 2D');
  drawOgCard(ctx, model);
  let blob = await toBlob(canvas, 0.85);
  if (blob.size > OG_TARGET_BYTES) blob = await toBlob(canvas, 0.72);
  return blob;
}

/** Tên file theo nội dung: `og-<10 hex>.jpg` (khớp `[a-z0-9-]{1,40}\.jpg` của API). */
export async function ogFileName(blob: Blob): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  const hex = Array.from(new Uint8Array(digest).slice(0, 5), (b) => b.toString(16).padStart(2, '0')).join('');
  return `og-${hex}.jpg`;
}
