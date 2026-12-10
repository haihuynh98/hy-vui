import { describe, expect, it } from 'vitest';
import { listTemplates, minimalData, render, sampleData } from '../src/index';

describe('mẫu editorial', () => {
  it('đã đăng ký, kiểu mở classic, 2 bảng màu, font có tiếng Việt', () => {
    const t = listTemplates().find((x) => x.id === 'editorial');
    expect(t?.cover.variant).toBe('classic');
    expect(t?.palettes.length).toBe(2);
    expect(t?.fonts).not.toContain('Inter Tight');
  });

  it('bìa tạp chí + mục đánh số liên tục', () => {
    const doc = render(sampleData('editorial'));
    expect(doc).toContain('class="ed-mast"');
    expect(doc).toContain('Mở số đặc biệt');
    const nums = [...doc.matchAll(/<span class="ed-no">(\d\d)<\/span>/g)].map((m) => m[1]);
    expect(nums).toEqual(['01', '02', '03', '04', '05', '06', '07']);
  });

  it('bản tối thiểu: số mục không nhảy cóc, vẫn có ảnh thay thế', () => {
    const doc = render(minimalData('editorial'));
    const nums = [...doc.matchAll(/<span class="ed-no">(\d\d)<\/span>/g)].map((m) => m[1]);
    expect(nums).toEqual(['01', '02']);
    expect(doc).toContain('sh-hero-media sh-ph');
    expect(doc).toContain('ed-cv-img sh-ph');
  });
});
