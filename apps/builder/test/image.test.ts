import { describe, expect, it } from 'vitest';
import { checkSourceFile, encodeWithinBudget, fitWithin, formatBytes, type Encoder } from '../src/lib/image';

describe('fitWithin', () => {
  it('thu nhỏ theo cạnh dài, giữ tỉ lệ', () => {
    expect(fitWithin(6000, 4000, 1920)).toEqual({ width: 1920, height: 1280 });
    expect(fitWithin(3000, 4500, 1600)).toEqual({ width: 1067, height: 1600 });
  });
  it('không phóng to ảnh nhỏ', () => {
    expect(fitWithin(800, 600, 1920)).toEqual({ width: 800, height: 600 });
  });
  it('từ chối kích thước không hợp lệ', () => {
    expect(() => fitWithin(0, 100, 1600)).toThrow();
  });
});

describe('checkSourceFile', () => {
  it('nhận ảnh ≤ 10 MB', () => {
    expect(checkSourceFile({ name: 'a.jpg', type: 'image/jpeg', size: 9 * 1024 * 1024 })).toBeNull();
    expect(checkSourceFile({ name: 'IMG_1.HEIC', type: '', size: 3_000_000 })).toBeNull();
  });
  it('chặn file > 10 MB, file không phải ảnh, file rỗng', () => {
    expect(checkSourceFile({ name: 'big.jpg', type: 'image/jpeg', size: 11 * 1024 * 1024 })).toMatch(/10 MB/);
    expect(checkSourceFile({ name: 'x.pdf', type: 'application/pdf', size: 100 })).toMatch(/không phải file ảnh/);
    expect(checkSourceFile({ name: 'a.png', type: 'image/png', size: 0 })).toMatch(/rỗng/);
  });
});

describe('formatBytes', () => {
  it('định dạng kiểu Việt Nam', () => {
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(420 * 1024)).toBe('420 KB');
    expect(formatBytes(8.25 * 1024 * 1024)).toBe('8,3 MB');
  });
});

/** Encoder giả: dung lượng ~ pixel × chất lượng × hệ số; ghi lại các lần gọi. */
function fakeEncoder(bytesPerPixel: number, opts: { webp?: boolean } = {}) {
  const calls: { w: number; h: number; type: string; q: number }[] = [];
  const enc: Encoder = async (size, type, q) => {
    calls.push({ w: size.width, h: size.height, type, q });
    const outType = type === 'image/webp' && opts.webp === false ? 'image/png' : type;
    const n = Math.round(size.width * size.height * q * bytesPerPixel);
    return new Blob([new Uint8Array(n)], { type: outType });
  };
  return { enc, calls };
}

describe('encodeWithinBudget', () => {
  it('ảnh vừa: một lần WebP 0.8 là đạt', async () => {
    const { enc, calls } = fakeEncoder(0.15);
    const r = await encodeWithinBudget({ width: 4000, height: 3000 }, enc, { maxEdge: 1600 });
    expect(r.type).toBe('image/webp');
    expect(r.quality).toBe(0.8);
    expect([r.width, r.height]).toEqual([1600, 1200]);
    expect(r.blob.size).toBeLessThanOrEqual(500 * 1024);
    expect(calls).toHaveLength(1);
  });

  it('ảnh nhiều chi tiết: giảm chất lượng rồi giảm kích thước tới khi < 500 KB', async () => {
    const { enc, calls } = fakeEncoder(0.6);
    const r = await encodeWithinBudget({ width: 6000, height: 4000 }, enc, { maxEdge: 1920 });
    expect(r.blob.size).toBeLessThanOrEqual(500 * 1024);
    expect(calls[0]).toMatchObject({ w: 1920, h: 1280, q: 0.8 });
    expect(calls.some((c) => c.q < 0.8)).toBe(true);
    expect(r.width).toBeLessThan(1920);
    expect(Math.max(r.width, r.height)).toBeGreaterThanOrEqual(900);
  });

  it('trình duyệt không encode được WebP → chuyển JPEG', async () => {
    const { enc, calls } = fakeEncoder(0.15, { webp: false });
    const r = await encodeWithinBudget({ width: 2000, height: 1500 }, enc, { maxEdge: 1600 });
    expect(r.type).toBe('image/jpeg');
    expect(calls.map((c) => c.type)).toEqual(['image/webp', 'image/jpeg']);
  });

  it('đã biết không có WebP → dùng JPEG ngay', async () => {
    const { enc, calls } = fakeEncoder(0.15);
    const r = await encodeWithinBudget({ width: 2000, height: 1500 }, enc, { maxEdge: 1600, webp: false });
    expect(r.type).toBe('image/jpeg');
    expect(calls).toHaveLength(1);
  });

  it('không đạt mục tiêu nhưng ≤ 2 MB → lấy bản nhỏ nhất', async () => {
    const { enc } = fakeEncoder(2);
    const r = await encodeWithinBudget({ width: 1000, height: 1000 }, enc, { maxEdge: 1600 });
    expect(r.blob.size).toBeGreaterThan(500 * 1024);
    expect(r.blob.size).toBeLessThanOrEqual(2 * 1024 * 1024);
    expect(r.quality).toBe(0.56);
  });

  it('vượt 2 MB dù đã nén tối đa → báo lỗi', async () => {
    const { enc } = fakeEncoder(10);
    await expect(encodeWithinBudget({ width: 1000, height: 1000 }, enc, { maxEdge: 1600 })).rejects.toThrow(/2 MB/);
  });
});
