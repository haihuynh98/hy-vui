import { describe, expect, it } from 'vitest';
import { ogFileName, OG_TARGET_BYTES } from '../src/lib/og';

describe('ảnh chia sẻ (builder)', () => {
  it('tên file theo nội dung, khớp quy tắc tên media của API', async () => {
    const a = await ogFileName(new Blob([new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3])]));
    const b = await ogFileName(new Blob([new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 4])]));
    expect(a).toMatch(/^og-[0-9a-f]{10}\.jpg$/);
    expect(a).toMatch(/^[a-z0-9-]{1,40}\.(webp|avif|jpg|mp3)$/);
    expect(a).not.toBe(b);
    expect(await ogFileName(new Blob([new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3])]))).toBe(a);
  });

  it('mục tiêu dung lượng < 200 KB', () => {
    expect(OG_TARGET_BYTES).toBe(200 * 1024);
  });
});
