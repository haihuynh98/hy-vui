import { describe, expect, it } from 'vitest';
import { listTemplates, minimalData, render, sampleData } from '../src/index';

const ID = 'cuon-phim';

describe(`mẫu ${ID}`, () => {
  it('đã đăng ký, kiểu mở film, 2 bảng màu', () => {
    const t = listTemplates().find((x) => x.id === ID);
    expect(t?.cover.variant).toBe('film');
    expect(t?.palettes.length).toBe(2);
  });
  it('render đủ khối riêng: phụ đề, vé mời, dải credits, nút Bỏ qua', () => {
    const doc = render(sampleData(ID));
    expect(doc).toContain('sh-cover--film');
    expect(doc).toContain('data-sh-skip');
    expect(doc).toContain('class="cp-sub"');
    expect(doc).toContain('class="cp-ticket"');
    expect(doc).toContain('cp-band');
    expect(doc).toContain('Xé vé để mở');
    expect(doc.match(/id="sh-thanks"/g)?.length).toBe(1);
  });
  it('bảng màu thứ hai thay biến màu', () => {
    const p = listTemplates().find((x) => x.id === ID)!.palettes[1]!;
    expect(render({ ...sampleData(ID), palette: p.id })).toContain(`--bg:${p.colors.bg}`);
  });
  it('bản tối thiểu không vỡ, ẩn khối thiếu dữ liệu', () => {
    const doc = render(minimalData(ID));
    expect(doc).toContain('sh-hero-media sh-ph');
    expect(doc).not.toContain('id="sh-schedule"');
    expect(doc).not.toContain('id="sh-gift"');
  });
});
