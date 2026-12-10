import { describe, expect, it } from 'vitest';
import { listTemplates, minimalData, render, sampleData } from '../src/index';

const ID = 'ruou-vang';

describe(`mẫu ${ID}`, () => {
  it('đã đăng ký, kiểu mở doors, 2 bảng màu', () => {
    const t = listTemplates().find((x) => x.id === ID);
    expect(t?.cover.variant).toBe('doors');
    expect(t?.palettes.length).toBe(2);
  });
  it('render đủ khối riêng: khối đỏ rượu, thực đơn, hoạ tiết dùng lại bằng <use>', () => {
    const doc = render(sampleData(ID));
    expect(doc).toContain('sh-cover--doors');
    expect(doc).toContain('rv-band');
    expect(doc).toContain('rv-menu-card');
    expect(doc).toContain('<symbol id="rv-r"');
    expect(doc).toContain('<use href="#rv-b"/>');
    expect(doc.match(/id="sh-gift"/g)?.length).toBe(1);
    expect(doc.match(/id="sh-thanks"/g)?.length).toBe(1);
  });
  it('bảng màu thứ hai thay biến màu', () => {
    const p = listTemplates().find((x) => x.id === ID)!.palettes[1]!;
    expect(render({ ...sampleData(ID), palette: p.id })).toContain(`--bg:${p.colors.bg}`);
  });
  it('bản tối thiểu không vỡ, ẩn khối thiếu dữ liệu', () => {
    const doc = render(minimalData(ID));
    expect(doc).toContain('sh-hero-media sh-ph');
    expect(doc).not.toContain('class="rv-menu-card"');
    expect(doc).not.toContain('id="sh-gift"');
  });
});
