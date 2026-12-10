import { describe, expect, it } from 'vitest';
import { listTemplates, minimalData, render, sampleData } from '../src/index';

const ID = 'bao-hy';

describe(`mẫu ${ID}`, () => {
  it('đã đăng ký, kiểu mở fold, không hiệu ứng rơi, 2 bảng màu', () => {
    const t = listTemplates().find((x) => x.id === ID);
    expect(t?.cover.variant).toBe('fold');
    expect(t?.ambient).toBe('none');
    expect(t?.palettes.length).toBe(2);
  });
  it('render đủ khối riêng: măng-sét, tờ lịch xé, phiếu mừng, rao vặt', () => {
    const doc = render(sampleData(ID));
    expect(doc).toContain('sh-cover--fold');
    expect(doc).toContain('bh-cv-title');
    expect(doc).toContain('class="bh-mast"');
    expect(doc).toContain('class="bh-leaf"');
    expect(doc).toContain('Mở phong bì mừng');
    expect(doc).toContain('class="bh-ad"');
    expect(doc.match(/id="sh-thanks"/g)?.length).toBe(1);
  });
  it('bảng màu thứ hai thay biến màu', () => {
    const p = listTemplates().find((x) => x.id === ID)!.palettes[1]!;
    expect(render({ ...sampleData(ID), palette: p.id })).toContain(`--bg:${p.colors.bg}`);
  });
  it('bản tối thiểu không vỡ, vẫn có tờ lịch, ẩn rao vặt', () => {
    const doc = render(minimalData(ID));
    expect(doc).toContain('sh-hero-media sh-ph');
    expect(doc).toContain('class="bh-leaf"');
    expect(doc).not.toContain('class="bh-ad"');
    expect(doc).not.toContain('id="sh-gift"');
  });
});
