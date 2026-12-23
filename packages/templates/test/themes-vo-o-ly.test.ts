import { describe, expect, it } from 'vitest';
import { listTemplates, minimalData, render, sampleData } from '../src/index';

describe('mẫu vo-o-ly', () => {
  it('đã đăng ký: bìa vở (fold), 3 bảng màu', () => {
    const t = listTemplates().find((x) => x.id === 'vo-o-ly')!;
    expect(t.cover.variant).toBe('fold');
    expect(t.palettes.length).toBe(3);
  });
  it('có nhãn vở, tranh đôi uyên ương và biểu tượng riêng cho từng lễ', () => {
    const doc = render(sampleData('vo-o-ly'));
    expect(doc).toContain('NHÃN VỞ');
    expect(doc.match(/class="ol-ride"/g)).toHaveLength(1);
    const icons = [...doc.matchAll(/<svg class="ol-ic".*?<\/svg>/g)].map((m) => m[0]);
    expect(icons).toHaveLength(3);
    expect(new Set(icons).size).toBe(3);
  });
  it('không có ảnh: vẫn có tranh vẽ, không dán khung ảnh trống', () => {
    const doc = render(minimalData('vo-o-ly'));
    expect(doc).toContain('class="ol-ride"');
    expect(doc).not.toContain('class="ol-photo"');
  });
});
