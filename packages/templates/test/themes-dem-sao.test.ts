import { describe, expect, it } from 'vitest';
import { listTemplates, minimalData, render, sampleData } from '../src/index';

describe('mẫu dem-sao', () => {
  it('đã đăng ký: kiểu mở fold, hiệu ứng sao, 2 bảng màu', () => {
    const t = listTemplates().find((x) => x.id === 'dem-sao')!;
    expect(t.cover.variant).toBe('fold');
    expect(t.ambient).toBe('stars');
    expect(t.palettes.map((p) => p.id)).toEqual(['xanh-dem', 'tim-than']);
  });
  it('render chòm sao, khung trăng, đếm ngược "đêm", mặt trong thiệp gấp', () => {
    const doc = render(sampleData('dem-sao'));
    expect(doc).toContain('sh-cover--fold');
    expect(doc).toContain('class="ds-cst"');
    expect(doc).toContain('class="ds-moon"');
    expect(doc).toContain('là tới đêm chung đôi');
    expect(doc).toContain('id="sh-schedule"');
  });
  it('bản tối thiểu: khối trăng thay ảnh, không có lịch trình/quà', () => {
    const doc = render(minimalData('dem-sao'));
    expect(doc).toContain('class="ds-moon"><div class="sh-hero-media sh-ph"');
    expect(doc).not.toContain('id="sh-schedule"');
    expect(doc).not.toContain('id="sh-gift"');
  });
});
