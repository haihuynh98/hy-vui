import { describe, expect, it } from 'vitest';
import { listTemplates, minimalData, render, sampleData } from '../src/index';

describe('mẫu nhat-binh', () => {
  it('mẫu mới, đứng đầu thư viện, mở kiểu hai vạt áo (doors), 3 bảng màu', () => {
    const t = listTemplates()[0]!;
    expect(t.id).toBe('nhat-binh');
    expect(t.isNew).toBe(true);
    expect(t.cover.variant).toBe('doors');
    expect(t.palettes.length).toBe(3);
  });
  it('mỗi hoạ tiết chỉ nhúng một lần (dùng lại qua biến CSS)', () => {
    const doc = render(sampleData('nhat-binh'));
    expect(doc.match(/data:image\/svg\+xml/g)).toHaveLength(4);
    expect(doc).toContain('class="nb-collar"');
    expect(doc.match(/class="nb-couple"/g)).toHaveLength(1);
    for (const m of doc.matchAll(/<use href="#([^"]+)"/g)) expect(doc).toContain(`id="${m[1]}"`);
    expect(doc).toContain('class="nb-robe nb-end"');
  });
  it('bản tối thiểu: chữ lồng thay ảnh, không có khối cảm ơn rỗng', () => {
    const d = minimalData('nhat-binh');
    d.thanks = '';
    const doc = render(d);
    expect(doc).toContain('sh-ph nb-mono"');
    expect(doc).not.toContain('class="nb-robe nb-end"');
  });
});
