import { describe, expect, it } from 'vitest';
import { listTemplates, minimalData, render, sampleData } from '../src/index';

describe('mẫu vuon-tranh', () => {
  it('đã đăng ký: cổng vườn (doors), hiệu ứng lá', () => {
    const t = listTemplates().find((x) => x.id === 'vuon-tranh')!;
    expect(t.cover.variant).toBe('doors');
    expect(t.ambient).toBe('leaves');
    expect(t.palettes.length).toBe(2);
  });
  it('phong cảnh vẽ nét khai báo một lần, nhành lá và cảnh kết dùng lại bằng <use>', () => {
    const doc = render(sampleData('vuon-tranh'));
    expect(doc.match(/id="vt-land"/g)).toHaveLength(1);
    expect(doc.match(/id="vt-sp"/g)).toHaveLength(1);
    expect(doc).toContain('<use href="#vt-sp"/>');
    expect(doc).toContain('<use href="#vt-land"/>');
    expect(doc).toContain('class="vt-frame"');
  });
  it('không có ảnh: chỉ còn minh hoạ, không khung tranh trống', () => {
    const doc = render(minimalData('vuon-tranh'));
    expect(doc).toContain('class="vt-land"');
    expect(doc).not.toContain('class="vt-frame"');
  });
});
