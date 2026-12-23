import { describe, expect, it } from 'vitest';
import { listTemplates, minimalData, render, sampleData } from '../src/index';

describe('mẫu hop-ky-vat', () => {
  it('đã đăng ký: nắp hộp (fold), 3 bảng màu', () => {
    const t = listTemplates().find((x) => x.id === 'hop-ky-vat')!;
    expect(t.cover.variant).toBe('fold');
    expect(t.palettes.length).toBe(3);
  });
  it('mỗi kỷ vật là liên kết tới một mục có thật trong trang; băng cassette bật nhạc', () => {
    const doc = render(sampleData('hop-ky-vat'));
    const links = [...doc.matchAll(/class="kv-item" href="#([^"]+)"/g)].map((m) => m[1]);
    expect(links).toEqual(['sh-invitation', 'sh-schedule', 'sh-sessions', 'sh-gift']);
    for (const id of links) expect(doc).toContain(`id="${id}"`);
    expect(doc).toMatch(/<button type="button" class="kv-item" data-sh-music/);
  });
  it('đồng hồ chỉ đúng giờ lễ đầu tiên', () => {
    const d = sampleData('hop-ky-vat');
    d.events = [{ ...d.events[0]!, startsAt: '2027-01-16T15:30:00+07:00' }];
    const doc = render(d);
    expect(doc).toContain('rotate(105)'); // kim giờ 3 giờ 30
    expect(doc).toContain('rotate(180)'); // kim phút
  });
  it('mọi <use href="#…"> đều có phần khai báo, kể cả bản tối thiểu và bản không có mừng cưới', () => {
    const noGift = sampleData('hop-ky-vat');
    noGift.gift = {};
    for (const doc of [render(sampleData('hop-ky-vat')), render(minimalData('hop-ky-vat')), render(noGift)]) {
      for (const m of doc.matchAll(/<use href="#([^"]+)"/g)) expect(doc).toContain(`id="${m[1]}"`);
    }
  });
  it('bản tối thiểu: chữ lồng thêu thay ảnh, chỉ còn món dẫn tới thư mời', () => {
    const doc = render(minimalData('hop-ky-vat'));
    expect(doc).toContain('sh-ph kv-mono"');
    expect(doc.match(/class="kv-item"/g)).toHaveLength(1);
  });
});
