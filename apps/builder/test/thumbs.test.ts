import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { listTemplates, render } from '@wedding/templates';

describe('thumbnail mẫu thiệp', () => {
  it('mỗi mẫu có ảnh public/template-thumbs/<mẫu>.webp (chạy scripts/gen-template-thumbs.mjs khi thêm mẫu)', () => {
    const missing = listTemplates()
      .map((t) => t.id)
      .filter((id) => !existsSync(join(__dirname, '..', 'public', 'template-thumbs', `${id}.webp`)));
    expect(missing).toEqual([]);
  });
});

describe('ảnh demo ở trang chủ', () => {
  it('demoData thay ảnh chính và ảnh album bằng /demo/couple.webp (URL tuyệt đối https)', async () => {
    vi.stubGlobal('location', { origin: 'https://hyvui.com' });
    const { demoData } = await import('../src/lib/demo');
    const html = render(demoData('truyen-thong'), { preview: true, skipCover: true });
    expect(html).toContain('https://hyvui.com/demo/couple.webp');
    expect(existsSync(join(__dirname, '..', 'public', 'demo', 'couple.webp'))).toBe(true);
    vi.unstubAllGlobals();
  });
});
