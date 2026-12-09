/**
 * Nén ảnh ngay trên trình duyệt trước khi upload (bắt buộc theo CLAUDE.md).
 *
 * Luồng: decode (createImageBitmap + `imageOrientation: 'from-image'` để xoay theo EXIF)
 * → thu nhỏ cạnh dài về `maxEdge` → encode WebP (~0.8) qua OffscreenCanvas/canvas
 * → nếu > 500 KB thì giảm chất lượng, rồi giảm kích thước → nếu trình duyệt không encode
 * được WebP (Safari cũ trả PNG) thì dùng JPEG.
 *
 * Phần logic (kích thước, vòng giảm chất lượng) là hàm thuần có test; phần DOM tách riêng.
 */

export const MAX_SOURCE_BYTES = 10 * 1024 * 1024;
export const TARGET_BYTES = 500 * 1024;
/** Giới hạn server cho một ảnh (đã nén). */
export const HARD_LIMIT_BYTES = 2 * 1024 * 1024;
export const HERO_MAX_EDGE = 1920;
export const PHOTO_MAX_EDGE = 1600;
/** Không thu nhỏ quá mức này khi cố đạt mục tiêu dung lượng. */
const MIN_EDGE = 900;

export type OutputType = 'image/webp' | 'image/jpeg';

export interface Size {
  width: number;
  height: number;
}

/** Thu nhỏ (không phóng to) để cạnh dài ≤ maxEdge, giữ tỉ lệ. */
export function fitWithin(width: number, height: number, maxEdge: number): Size {
  if (!(width > 0) || !(height > 0)) throw new Error('Kích thước ảnh không hợp lệ');
  const long = Math.max(width, height);
  if (long <= maxEdge) return { width: Math.round(width), height: Math.round(height) };
  const k = maxEdge / long;
  return { width: Math.max(1, Math.round(width * k)), height: Math.max(1, Math.round(height * k)) };
}

/** Kiểm tra file gốc. Trả thông báo lỗi tiếng Việt hoặc null. */
export function checkSourceFile(file: { size: number; type: string; name: string }): string | null {
  const isImage = file.type.startsWith('image/') || /\.(jpe?g|png|webp|avif|heic|heif|gif|bmp)$/i.test(file.name);
  if (!isImage) return `“${file.name}” không phải file ảnh.`;
  if (file.size > MAX_SOURCE_BYTES) {
    return `“${file.name}” nặng ${formatBytes(file.size)}, vượt giới hạn 10 MB cho ảnh gốc.`;
  }
  if (file.size === 0) return `“${file.name}” rỗng.`;
  return null;
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
}

/** Encode ảnh nguồn ở kích thước cho trước. Phần DOM – test thay bằng hàm giả. */
export type Encoder = (size: Size, type: OutputType, quality: number) => Promise<Blob>;

export interface EncodeResult {
  blob: Blob;
  width: number;
  height: number;
  type: OutputType;
  quality: number;
  attempts: number;
}

export interface BudgetOptions {
  maxEdge: number;
  targetBytes?: number;
  hardLimitBytes?: number;
  /** Đã biết trình duyệt không encode được WebP → dùng JPEG luôn. */
  webp?: boolean;
}

const QUALITIES = [0.8, 0.72, 0.64, 0.56];
const SHRINK = 0.82;

/**
 * Tìm bản encode nhỏ hơn `targetBytes`: thử WebP 0.8 → giảm chất lượng → thu nhỏ 18% mỗi vòng
 * (không dưới MIN_EDGE). Không đạt mục tiêu thì lấy bản nhỏ nhất, miễn ≤ hardLimit.
 */
export async function encodeWithinBudget(source: Size, encode: Encoder, opts: BudgetOptions): Promise<EncodeResult> {
  const target = opts.targetBytes ?? TARGET_BYTES;
  const hard = opts.hardLimitBytes ?? HARD_LIMIT_BYTES;
  let type: OutputType = opts.webp === false ? 'image/jpeg' : 'image/webp';
  let size = fitWithin(source.width, source.height, opts.maxEdge);
  let best: EncodeResult | null = null;
  let attempts = 0;

  for (let round = 0; round < 6; round++) {
    for (const q of QUALITIES) {
      attempts++;
      let blob = await encode(size, type, q);
      if (type === 'image/webp' && blob.type !== 'image/webp') {
        // Trình duyệt không hỗ trợ encode WebP (trả PNG) → chuyển hẳn sang JPEG.
        type = 'image/jpeg';
        attempts++;
        blob = await encode(size, type, q);
      }
      const res: EncodeResult = { blob, width: size.width, height: size.height, type, quality: q, attempts };
      if (!best || blob.size < best.blob.size) best = res;
      if (blob.size <= target) return res;
    }
    const long = Math.max(size.width, size.height);
    if (long <= MIN_EDGE) break;
    const nextEdge = Math.max(MIN_EDGE, Math.round(long * SHRINK));
    size = fitWithin(size.width, size.height, nextEdge);
  }
  if (best && best.blob.size <= hard) return { ...best, attempts };
  throw new Error('Không nén được ảnh xuống dưới 2 MB. Hãy thử ảnh khác.');
}

// ---------------------------------------------------------------------------
// Phần chạy trên trình duyệt
// ---------------------------------------------------------------------------

export interface CompressedImage extends EncodeResult {
  originalBytes: number;
}

type Drawable = ImageBitmap | HTMLImageElement;

async function decode(file: Blob): Promise<{ img: Drawable; width: number; height: number; close(): void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return { img: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() };
    } catch {
      /* Một số trình duyệt không nhận options / định dạng → thử <img> */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    // <img> tự xoay theo EXIF (image-orientation: from-image mặc định ở trình duyệt hiện đại).
    return { img, width: img.naturalWidth, height: img.naturalHeight, close: () => {} };
  } catch {
    throw new Error('Không đọc được ảnh này (định dạng chưa hỗ trợ, ví dụ HEIC trên Chrome). Hãy chọn ảnh JPEG/PNG.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

function makeEncoder(img: Drawable): Encoder {
  return async (size, type, quality) => {
    if (typeof OffscreenCanvas !== 'undefined') {
      const c = new OffscreenCanvas(size.width, size.height);
      const ctx = c.getContext('2d');
      if (ctx && 'convertToBlob' in c) {
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, size.width, size.height);
        return c.convertToBlob({ type, quality });
      }
    }
    const canvas = document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Trình duyệt không hỗ trợ canvas.');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, size.width, size.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, type, quality));
    canvas.width = canvas.height = 0; // giải phóng bộ nhớ sớm (iOS)
    if (!blob) throw new Error('Không nén được ảnh.');
    return blob;
  };
}

let webpSupported: boolean | undefined;

/** Nén một file ảnh. `maxEdge`: 1920 cho ảnh chính, 1600 cho ảnh khác. */
export async function compressImage(file: File | Blob, maxEdge: number): Promise<CompressedImage> {
  const named = file as File;
  const err = checkSourceFile({ size: file.size, type: file.type, name: named.name ?? 'ảnh' });
  if (err) throw new Error(err);
  const src = await decode(file);
  try {
    const res = await encodeWithinBudget({ width: src.width, height: src.height }, makeEncoder(src.img), {
      maxEdge,
      webp: webpSupported,
    });
    webpSupported = res.type === 'image/webp';
    return { ...res, originalBytes: file.size };
  } finally {
    src.close();
  }
}
