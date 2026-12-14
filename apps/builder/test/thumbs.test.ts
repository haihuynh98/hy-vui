import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { listTemplates } from '@wedding/templates';

describe('thumbnail mẫu thiệp', () => {
  it('mỗi mẫu có ảnh public/template-thumbs/<mẫu>.webp (chạy scripts/gen-template-thumbs.mjs khi thêm mẫu)', () => {
    const missing = listTemplates()
      .map((t) => t.id)
      .filter((id) => !existsSync(join(__dirname, '..', 'public', 'template-thumbs', `${id}.webp`)));
    expect(missing).toEqual([]);
  });
});
