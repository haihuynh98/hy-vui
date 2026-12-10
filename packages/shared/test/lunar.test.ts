import { describe, expect, it } from 'vitest';
import { canChiYear, formatLunarDate, lunarTextFromIsoDate, solarToLunar } from '../src/lunar';

/**
 * Mốc kiểm tra lấy từ lịch vạn niên chính thức (lịch Tết do Nhà nước công bố, đối chiếu
 * bảng âm lịch của Hồ Ngọc Đức).
 */
describe('solarToLunar', () => {
  it.each([
    // Mùng 1 Tết các năm
    [[29, 1, 2025], { day: 1, month: 1, year: 2025, leap: false }],
    [[17, 2, 2026], { day: 1, month: 1, year: 2026, leap: false }],
    [[6, 2, 2027], { day: 1, month: 1, year: 2027, leap: false }],
    [[10, 2, 2024], { day: 1, month: 1, year: 2024, leap: false }],
    [[22, 1, 2023], { day: 1, month: 1, year: 2023, leap: false }],
    // Đêm giao thừa: 29 tháng Chạp Bính Ngọ (5/2/2027, tháng thiếu) và 29 tháng Chạp Ất Tỵ (16/2/2026)
    [[5, 2, 2027], { day: 29, month: 12, year: 2026, leap: false }],
    [[16, 2, 2026], { day: 29, month: 12, year: 2025, leap: false }],
    // Ngày cưới mẫu: 16/01/2027 = 09 tháng Chạp năm Bính Ngọ
    [[16, 1, 2027], { day: 9, month: 12, year: 2026, leap: false }],
    // Năm 2025 nhuận tháng Sáu: 25/7/2025 = mùng 1 tháng 6 nhuận, 23/8/2025 = mùng 1 tháng 7
    [[24, 7, 2025], { day: 30, month: 6, year: 2025, leap: false }],
    [[25, 7, 2025], { day: 1, month: 6, year: 2025, leap: true }],
    [[22, 8, 2025], { day: 29, month: 6, year: 2025, leap: true }],
    [[23, 8, 2025], { day: 1, month: 7, year: 2025, leap: false }],
    // Năm 2023 nhuận tháng Hai: 22/3/2023 = mùng 1 tháng 2 nhuận
    [[22, 3, 2023], { day: 1, month: 2, year: 2023, leap: true }],
    // Trung thu 2026 (rằm tháng Tám): 25/9/2026
    [[25, 9, 2026], { day: 15, month: 8, year: 2026, leap: false }],
    // Năm 1985 – năm lịch VN lệch lịch Trung Quốc (Tết VN 21/1/1985)
    [[21, 1, 1985], { day: 1, month: 1, year: 1985, leap: false }],
  ] as const)('%j → %j', ([d, m, y], expected) => {
    expect(solarToLunar(d, m, y)).toEqual(expected);
  });

  it('ngày không hợp lệ → null', () => {
    expect(solarToLunar(30, 2, 2026)).toBeNull();
    expect(solarToLunar(0, 1, 2026)).toBeNull();
    expect(solarToLunar(1, 13, 2026)).toBeNull();
    expect(solarToLunar(1, 1, 1800)).toBeNull();
    expect(solarToLunar(1.5, 1, 2026)).toBeNull();
  });

  it('mọi ngày 2024–2035: ngày 1..30, tháng 1..12, ngày tăng liên tục', () => {
    let prev = solarToLunar(31, 12, 2023)!;
    for (let t = Date.UTC(2024, 0, 1); t <= Date.UTC(2035, 11, 31); t += 86400_000) {
      const d = new Date(t);
      const l = solarToLunar(d.getUTCDate(), d.getUTCMonth() + 1, d.getUTCFullYear())!;
      expect(l.day).toBeGreaterThanOrEqual(1);
      expect(l.day).toBeLessThanOrEqual(30);
      if (l.day !== 1) expect(l.day).toBe(prev.day + 1);
      else expect([29, 30]).toContain(prev.day);
      prev = l;
    }
  });
});

describe('can chi và định dạng', () => {
  it('can chi năm', () => {
    expect(canChiYear(2024)).toBe('Giáp Thìn');
    expect(canChiYear(2025)).toBe('Ất Tỵ');
    expect(canChiYear(2026)).toBe('Bính Ngọ');
    expect(canChiYear(2027)).toBe('Đinh Mùi');
    expect(canChiYear(1984)).toBe('Giáp Tý');
  });

  it('formatLunarDate / lunarTextFromIsoDate', () => {
    expect(formatLunarDate({ day: 9, month: 12, year: 2026, leap: false })).toBe('09 tháng Chạp năm Bính Ngọ');
    expect(lunarTextFromIsoDate('2025-07-25')).toBe('01 tháng Sáu nhuận năm Ất Tỵ');
    expect(lunarTextFromIsoDate('2027-01-16T10:00:00+07:00')).toBe('09 tháng Chạp năm Bính Ngọ');
    expect(lunarTextFromIsoDate('2026-02-17')).toBe('01 tháng Giêng năm Bính Ngọ');
    expect(lunarTextFromIsoDate('')).toBe('');
    expect(lunarTextFromIsoDate('abc')).toBe('');
  });
});
