import { ApiError } from './errors';

/** Tên file media theo hợp đồng: `[a-z0-9-]{1,40}\.(webp|avif|jpg|mp3)`. */
export const MEDIA_NAME_RE = /^[a-z0-9-]{1,40}\.(webp|avif|jpg|mp3)$/;

export type MediaKind = 'image' | 'audio';

interface MediaType {
  ext: string;
  contentType: string;
  kind: MediaKind;
  maxBytes: number;
}

const MB = 1024 * 1024;

export const MEDIA_TYPES: Readonly<Record<string, MediaType>> = {
  webp: { ext: 'webp', contentType: 'image/webp', kind: 'image', maxBytes: 2 * MB },
  avif: { ext: 'avif', contentType: 'image/avif', kind: 'image', maxBytes: 2 * MB },
  jpg: { ext: 'jpg', contentType: 'image/jpeg', kind: 'image', maxBytes: 2 * MB },
  mp3: { ext: 'mp3', contentType: 'audio/mpeg', kind: 'audio', maxBytes: 8 * MB },
};

/**
 * Ảnh chia sẻ (og:image) do builder vẽ: `og-<hash>.jpg`. Không tính vào hạn mức ảnh
 * (builder tự xoá file og cũ sau khi đã lưu file mới vào bản nháp).
 */
export function isOgMediaName(name: string): boolean {
  return /^og-[a-z0-9-]{1,37}\.jpg$/.test(name);
}

/** Tối đa mỗi thiệp: 31 ảnh + 1 nhạc + 2 ảnh chia sẻ `og-*.jpg` (cũ + mới trong lúc thay). */
export const MEDIA_MAX = { image: 31, audio: 1, og: 2 } as const;

/** Số byte đầu cần đọc để nhận dạng loại file. */
const SNIFF_BYTES = 32;

function ascii(b: Uint8Array, from: number, len: number): string {
  let s = '';
  for (let i = from; i < from + len && i < b.length; i++) s += String.fromCharCode(b[i]!);
  return s;
}

/** Kiểm tra magic bytes khớp loại file khai báo. */
export function matchesMagic(ext: string, b: Uint8Array): boolean {
  switch (ext) {
    case 'jpg':
      return b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    case 'webp':
      return ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP';
    case 'avif': {
      // ISO-BMFF: [size:4]["ftyp"][major brand:4][minor:4][compatible brands…]
      if (ascii(b, 4, 4) !== 'ftyp') return false;
      const boxSize = ((b[0]! << 24) | (b[1]! << 16) | (b[2]! << 8) | b[3]!) >>> 0;
      const end = Math.min(b.length, boxSize || b.length);
      for (let i = 8; i + 4 <= end; i += 4) {
        if (i === 12) continue; // minor version
        const brand = ascii(b, i, 4);
        if (brand === 'avif' || brand === 'avis') return true;
      }
      return false;
    }
    case 'mp3':
      // Thẻ ID3v2 hoặc frame sync MPEG (11 bit 1).
      return ascii(b, 0, 3) === 'ID3' || (b.length >= 2 && b[0] === 0xff && (b[1]! & 0xe0) === 0xe0);
    default:
      return false;
  }
}

function concat(a: Uint8Array, b: Uint8Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(a.length + b.length);
  out.set(a);
  out.set(b, a.length);
  return out;
}

/**
 * Kiểm tra magic bytes rồi stream body thẳng vào R2 (không đệm cả file trong bộ nhớ).
 * `FixedLengthStream` bảo đảm số byte thực tế = Content-Length đã kiểm tra hạn mức.
 */
export async function streamToR2(
  bucket: R2Bucket,
  key: string,
  body: ReadableStream<Uint8Array>,
  length: number,
  type: MediaType,
): Promise<void> {
  const reader = body.getReader();
  let head: Uint8Array<ArrayBuffer> = new Uint8Array(0);
  while (head.length < SNIFF_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    head = concat(head, value);
  }
  if (!matchesMagic(type.ext, head)) {
    await reader.cancel().catch(() => {});
    throw new ApiError(415, 'invalid_file', `Nội dung file không đúng định dạng ${type.ext.toUpperCase()}.`);
  }
  if (head.length > length) {
    await reader.cancel().catch(() => {});
    throw new ApiError(400, 'length_mismatch', 'Kích thước file không khớp Content-Length.');
  }

  const { readable, writable } = new FixedLengthStream(length);
  const pump = (async () => {
    const writer = writable.getWriter();
    try {
      await writer.write(head);
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        await writer.write(value);
      }
      await writer.close();
    } catch (e) {
      await writer.abort(e).catch(() => {});
      throw e;
    }
  })();

  try {
    await Promise.all([
      bucket.put(key, readable, {
        httpMetadata: { contentType: type.contentType, cacheControl: 'public, max-age=31536000' },
      }),
      pump,
    ]);
  } catch {
    throw new ApiError(400, 'upload_failed', 'Tải file lên không thành công (kích thước không khớp hoặc bị ngắt).');
  }
}
