import { createCanvas } from '@napi-rs/canvas';
import { describe, expect, it } from 'vitest';
import {
  CARD_HEIGHT,
  CARD_KINDS,
  CARD_WIDTH,
  cardModel,
  cardText,
  drawCard,
  listTemplates,
  minimalData,
  sampleData,
  wrapText,
  type MeasureFn,
} from '../src/index';
import { coverCrop } from '../src/og/card';

const mono: MeasureFn = (t, size) => Array.from(t).length * size * 0.5;
const URL_ = 'https://minh-lan.hyvui.com/';
const qr = { size: 25, isDark: (r: number, c: number) => (r + c) % 2 === 0 };

describe('wrapText', () => {
  it('xuống dòng theo từ, dòng cuối cắt "…"', () => {
    expect(wrapText(mono, 'một hai ba', 1000, 20, 2)).toEqual(['một hai ba']);
    expect(wrapText(mono, 'một hai ba bốn', 80, 20, 2)).toEqual(['một hai', 'ba bốn']);
    const cut = wrapText(mono, 'một hai ba bốn năm sáu', 80, 20, 2);
    expect(cut).toHaveLength(2);
    expect(cut[1]!.endsWith('…')).toBe(true);
    for (const l of cut) expect(mono(l, 20)).toBeLessThanOrEqual(80);
    expect(wrapText(mono, '  ', 80, 20, 2)).toEqual([]);
  });
});

describe('model ảnh thiệp', () => {
  it('link gọn, hai họ, sự kiện chính là tiệc cưới', () => {
    const m = cardModel(sampleData('toi-gian'), URL_);
    expect(m.link).toBe('minh-lan.hyvui.com');
    expect(m.families[0]).toMatchObject({ label: 'Nhà trai', lines: ['Ông Trần Văn Hùng', 'Bà Lê Thị Hoa'], child: 'Trần Đức Minh' });
    expect(m.events.map((e) => e.time)).toEqual(['08:00', '10:30', '18:00']);
    expect(m.main).toMatchObject({ title: 'Tiệc cưới', time: '18:00', day: '' });
    expect(cardText(m)).toContain('88 Láng Hạ');
  });

  it('sự kiện dành cho người nhà không lên ảnh mời; tiệc khác ngày cưới thì ghi rõ ngày', () => {
    const d = sampleData('toi-gian');
    d.events[2]!.startsAt = '2027-01-17T11:00:00+07:00';
    expect(cardModel(d, URL_).main!.day).toBe('Chủ Nhật, 17.01.2027');
    for (const e of d.events) e.hideActions = true;
    expect(cardModel(d, URL_).main).toBeNull();
  });

  it('dòng giới thiệu Hỷ Vui chỉ có ở gói miễn phí', () => {
    expect(cardModel(sampleData(), URL_).credit).toContain('hyvui.com');
    expect(cardModel({ ...sampleData(), plan: 'paid' }, URL_).credit).toBe('');
  });
});

describe('vẽ ảnh thiệp', () => {
  it('coverCrop giữ tỉ lệ khung và nằm trong ảnh', () => {
    for (const [w, h] of [[1600, 900], [900, 1600], [800, 800]] as const) {
      const b = coverCrop(w, h, 640, 500);
      expect(b.w / b.h).toBeCloseTo(640 / 500);
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.x + b.w).toBeLessThanOrEqual(w + 1e-6);
      expect(b.y + b.h).toBeLessThanOrEqual(h + 1e-6);
    }
  });

  it('mọi mẫu vẽ được: có ảnh, không ảnh, thiếu dữ liệu, 8 sự kiện', () => {
    const img = createCanvas(600, 800);
    const photo = { image: img, width: 600, height: 800 };
    const c = createCanvas(CARD_WIDTH, CARD_HEIGHT).getContext('2d');
    for (const t of listTemplates()) {
      const many = sampleData(t.id);
      while (many.events.length < 8) many.events.push({ ...many.events[2]!, id: `e${many.events.length}` });
      for (const d of [sampleData(t.id), minimalData(t.id), many]) {
        for (const kind of CARD_KINDS) {
          drawCard(c, cardModel(d, URL_), kind, qr, photo);
          drawCard(c, cardModel(d, URL_), kind, qr);
          expect(c.getImageData(2, 2, 1, 1).data[3], `${t.id}/${kind}`).toBe(255);
        }
      }
    }
  });
});
