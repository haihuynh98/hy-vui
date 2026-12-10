import { describe, expect, it } from 'vitest';
import { listTemplates, minimalData, render, sampleData } from '../src/index';

describe('mẫu chia-doi', () => {
  it('đã đăng ký: layout split, kiểu mở doors', () => {
    const t = listTemplates().find((x) => x.id === 'chia-doi')!;
    expect(t.layout).toBe('split');
    expect(t.cover.variant).toBe('doors');
  });
  it('cột ảnh đổi theo mục: mỗi khoá ảnh có section tương ứng', () => {
    const doc = render(sampleData('chia-doi'));
    expect(doc).toContain('sh-layout-split');
    const imgs = [...doc.matchAll(/data-sh-split="([a-z]+)"/g)].map((m) => m[1]);
    expect(imgs).toEqual(['hero', 'invitation', 'schedule', 'sessions', 'gallery']);
    for (const k of imgs) expect(doc).toContain(`data-sh-split-key="${k}"`);
  });
  it('không có ảnh: chỉ một ô thay thế, chữ lồng ở giữa', () => {
    const doc = render(minimalData('chia-doi'));
    expect([...doc.matchAll(/data-sh-split="/g)]).toHaveLength(1);
    expect(doc).toContain('cd-over--mono');
  });
});
