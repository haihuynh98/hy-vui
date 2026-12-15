import { describe, expect, it } from 'vitest';
import { checkCustomSubdomain, slugify, suggestCustomSubdomains } from '../src/slug';

describe('slugify', () => {
  it('bỏ dấu tiếng Việt, đ → d, ký tự lạ → gạch nối', () => {
    expect(slugify('Nguyễn Đức Minh & Lan')).toBe('nguyen-duc-minh-lan');
    expect(slugify('  Hoà -- Bình!! ')).toBe('hoa-binh');
    expect(slugify('xn--abc')).toBe('xn-abc');
  });
});

describe('checkCustomSubdomain', () => {
  it('chấp nhận tên hợp lệ sau chuẩn hoá', () => {
    expect(checkCustomSubdomain('Minh Lan')).toEqual({ ok: true, slug: 'minh-lan' });
  });
  it('từ chối quá ngắn, quá dài, từ khoá dành riêng', () => {
    expect(checkCustomSubdomain('ab')).toMatchObject({ ok: false, reason: 'too_short' });
    expect(checkCustomSubdomain('a'.repeat(33))).toMatchObject({ ok: false, reason: 'too_long' });
    expect(checkCustomSubdomain('Admin')).toMatchObject({ ok: false, reason: 'reserved' });
    expect(checkCustomSubdomain('shop', new Set(['shop']))).toMatchObject({ ok: false, reason: 'reserved' });
  });
});

describe('suggestCustomSubdomains', () => {
  it('ghép tên chú rể + cô dâu, thêm năm và ngày cưới', () => {
    const s = suggestCustomSubdomains({
      groom: { fullName: 'Trần Đức Minh', shortName: 'Minh' },
      bride: { fullName: 'Nguyễn Ngọc Lan', shortName: '' },
      weddingDate: '2026-11-12',
    });
    expect(s).toEqual(['minh-lan', 'lan-minh', 'minhlan', 'minh-lan-2026', 'minh-lan-1211']);
  });
  it('thiếu tên → rỗng; một tên vẫn gợi ý', () => {
    expect(suggestCustomSubdomains(undefined)).toEqual([]);
    expect(suggestCustomSubdomains({ groom: { shortName: 'Tùng' } })).toEqual(['tung', 'cuoi-tung']);
  });
});
