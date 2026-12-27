import { describe, expect, it } from 'vitest';
import { cardFileName, cardQr } from '../src/lib/card';

describe('ảnh thiệp gửi Zalo (builder)', () => {
  it('ma trận QR có ô định vị ở ba góc', () => {
    const q = cardQr('https://minh-lan.hyvui.com');
    for (const [r, c] of [[0, 0], [0, q.size - 7], [q.size - 7, 0]] as const) {
      expect(q.isDark(r, c)).toBe(true);
      expect(q.isDark(r + 1, c + 1)).toBe(false);
      expect(q.isDark(r + 3, c + 3)).toBe(true);
    }
  });

  it('tên file theo mã thiệp', () => {
    expect(cardFileName('ab12cd3', 'invite')).toBe('thiep-ab12cd3-moi-cuoi.jpg');
    expect(cardFileName('ab12cd3', 'details')).toBe('thiep-ab12cd3-lich-trinh.jpg');
  });
});
