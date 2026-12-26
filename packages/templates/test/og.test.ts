import { createCanvas } from '@napi-rs/canvas';
import { describe, expect, it } from 'vitest';
import { allThemes } from '../src/themes';
import {
  DEFAULT_PLATFORM_URL,
  drawOgCard,
  ellipsize,
  fitSize,
  fitTitle,
  googleFontCssUrl,
  listTemplates,
  minimalData,
  ogCardModel,
  ogFontRequests,
  OG_HEIGHT,
  OG_WIDTH,
  render,
  resolveOgColor,
  sampleData,
  validateManifest,
  type MeasureFn,
} from '../src/index';

/** Đo giả: mỗi ký tự rộng 0,5 em. */
const mono: MeasureFn = (text, size) => Array.from(text).length * size * 0.5;

const OG = { key: 'media/minh-lan/og-0123456789.jpg', url: '/media/minh-lan/og-0123456789.jpg', width: 1200, height: 630 };

describe('co chữ ảnh OG', () => {
  it('fitSize: tỉ lệ theo bề rộng, kẹp trong [min, max]', () => {
    expect(fitSize(mono, 'abcd', 1000, 120, 40)).toBe(120); // 4 ký tự × 60 = 240px ở 120 – thừa chỗ
    expect(fitSize(mono, 'a'.repeat(20), 500, 120, 40)).toBe(50); // 20 × 0,5 × 50 = 500
    expect(fitSize(mono, 'a'.repeat(200), 500, 120, 40)).toBe(40);
  });

  it('ellipsize: chỉ cắt khi tràn, luôn vừa khung', () => {
    expect(ellipsize(mono, 'Minh', 400, 40)).toBe('Minh');
    const cut = ellipsize(mono, 'Nguyễn Hoàng Bảo Khôi Nguyên', 200, 40);
    expect(cut.endsWith('…')).toBe(true);
    expect(mono(cut, 40)).toBeLessThanOrEqual(200);
  });

  const box = { maxWidth: 1000, maxHeight: 260, maxSize: 112, minSize: 36, lineHeight: 1.1 };

  it('tên ngắn → một dòng, cỡ tối đa', () => {
    expect(fitTitle(mono, 'Minh', 'Lan', box)).toEqual({ lines: ['Minh & Lan'], size: 112 });
  });

  it('tên dài → hai dòng "A" / "& B" và chữ to hơn một dòng', () => {
    const f = fitTitle(mono, 'Nguyễn Hoàng Bảo Khôi', 'Phương Quỳnh Như', box);
    expect(f.lines).toEqual(['Nguyễn Hoàng Bảo Khôi', '& Phương Quỳnh Như']);
    expect(f.size).toBeGreaterThan(fitSize(mono, 'Nguyễn Hoàng Bảo Khôi & Phương Quỳnh Như', 1000, 112, 1));
    for (const l of f.lines) expect(mono(l, f.size)).toBeLessThanOrEqual(box.maxWidth);
    expect(f.lines.length * f.size * box.lineHeight).toBeLessThanOrEqual(box.maxHeight);
  });

  it('tên cực dài → không bao giờ tràn (cắt "…" ở cỡ tối thiểu)', () => {
    const f = fitTitle(mono, 'X'.repeat(80), 'Y'.repeat(90), box);
    expect(f.size).toBe(36);
    for (const l of f.lines) {
      expect(mono(l, f.size)).toBeLessThanOrEqual(box.maxWidth);
      expect(l.endsWith('…')).toBe(true);
    }
  });
});

describe('model ảnh OG', () => {
  it('mọi mẫu đều khai báo og hợp lệ (manifest)', () => {
    for (const m of listTemplates()) {
      expect(m.og, m.id).toBeTruthy();
      expect(validateManifest(m), m.id).toEqual([]);
    }
  });

  it('validateManifest bắt lỗi og', () => {
    const m = listTemplates()[0]!;
    const bad = { ...m, og: { ...m.og!, bg: 'khong-co-bien', frame: 'zigzag', display: { family: 'X<', weight: 450 } } };
    const errs = validateManifest(bad as never).join('\n');
    expect(errs).toContain('og.bg');
    expect(errs).toContain('og.frame');
    expect(errs).toContain('og.display.family');
    expect(errs).toContain('og.display.weight');
  });

  it('màu lấy theo bảng màu đang chọn', () => {
    const a = ogCardModel({ ...sampleData('ruou-vang'), palette: 'vang-do' });
    const b = ogCardModel({ ...sampleData('ruou-vang'), palette: 'vang-hong' });
    expect(a.colors.bg).toBe('#5E1A22'); // nền rượu vang = accent
    expect(a.colors.line).toBe('#C8A46A'); // viền vàng
    expect(a.frame).toBe('double');
    expect(b.colors.bg).toBe('#8E3F4B');
    expect(ogCardModel({ ...sampleData('ruou-vang'), palette: 'khong-co' }).colors.bg).toBe('#5E1A22');
  });

  it('resolveOgColor: tên biến, hex, fallback', () => {
    expect(resolveOgColor('gold', { gold: '#C8A46A' }, '#000000')).toBe('#C8A46A');
    expect(resolveOgColor('#112233', {}, '#000000')).toBe('#112233');
    expect(resolveOgColor('thieu', {}, '#000000')).toBe('#000000');
    expect(resolveOgColor(undefined, {}, '#abcdef')).toBe('#abcdef');
  });

  it('tên, ngày "Thứ · dd.mm.yyyy", âm lịch, chữ lồng', () => {
    const m = ogCardModel(sampleData('tem-sap'));
    expect(m.groom).toBe('Minh');
    expect(m.bride).toBe('Lan');
    expect(m.date).toBe('Thứ Bảy · 16.01.2027');
    expect(m.lunar).toMatch(/^Nhằm ngày /);
    expect(m.initials).toEqual({ groom: 'M', bride: 'L' });
    const d = sampleData('tem-sap');
    d.couple.weddingDate = '2026-12-20T11:00:00+07:00';
    expect(ogCardModel(d).date).toBe('Chủ Nhật · 20.12.2026');
  });

  it('font: Google Fonts css2 đúng weight/italic, 囍 chỉ xin 1 ký tự', () => {
    const m = ogCardModel(sampleData('truyen-thong'));
    const urls = ogFontRequests(m).map(googleFontCssUrl);
    expect(urls).toContain('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600&display=swap');
    expect(urls.some((u) => u.includes('Noto+Serif+TC') && u.includes('&text=%E5%9B%8D'))).toBe(true);
    const rv = ogFontRequests(ogCardModel(sampleData('ruou-vang'))).map(googleFontCssUrl);
    expect(rv[0]).toContain('family=Playfair+Display:ital,wght@1,500');
  });

  it('vẽ được mọi mẫu × mọi bảng màu trên canvas Node (font dự phòng)', () => {
    const canvas = createCanvas(OG_WIDTH, OG_HEIGHT);
    for (const t of allThemes()) {
      for (const p of t.manifest.palettes) {
        const ctx = canvas.getContext('2d');
        drawOgCard(ctx, ogCardModel({ ...sampleData(t.manifest.id), palette: p.id }));
        // Góc trên trái phải là màu nền đúng của spec (không trong suốt).
        const px = ctx.getImageData(2, 2, 1, 1).data;
        expect(px[3], `${t.manifest.id}/${p.id}`).toBe(255);
      }
    }
    // Dữ liệu tối thiểu (không ngày) vẫn vẽ được
    drawOgCard(canvas.getContext('2d'), ogCardModel(minimalData('dem-sao')));
  });
});

describe('render: og:image và chân trang', () => {
  it('có media.og → og:image là ảnh JPEG 1200×630, twitter:image cùng ảnh', () => {
    const d = sampleData('ruou-vang');
    d.media.og = OG;
    const doc = render(d, { baseUrl: 'https://minh-lan.hyvui.com' });
    expect(doc).toContain('<meta property="og:image" content="https://minh-lan.hyvui.com/media/minh-lan/og-0123456789.jpg">');
    expect(doc).toContain('<meta property="og:image:type" content="image/jpeg">');
    expect(doc).toContain('<meta property="og:image:width" content="1200">');
    expect(doc).toContain('<meta property="og:image:height" content="630">');
    expect(doc).toContain('<meta name="twitter:image" content="https://minh-lan.hyvui.com/media/minh-lan/og-0123456789.jpg">');
    expect(doc).toContain('<meta name="twitter:card" content="summary_large_image">');
    expect(encodeURIComponent(doc).replace(/%[0-9A-F]{2}/g, "x").length).toBeLessThan(64 * 1024);
  });

  it('không có media.og → dùng ảnh hero (không gắn image/jpeg)', () => {
    const doc = render(sampleData('ruou-vang'), { baseUrl: 'https://minh-lan.hyvui.com' });
    expect(doc).toContain('<meta property="og:image" content="https://picsum.photos/id/1011/1200/900">');
    expect(doc).not.toContain('og:image:type');
    expect(doc).not.toContain('og-0123456789');
  });

  it('og URL không an toàn bị bỏ, quay về hero', () => {
    const d = sampleData('toi-gian');
    d.media.og = { key: 'x', url: 'javascript:alert(1)' };
    const doc = render(d, { baseUrl: 'https://minh-lan.hyvui.com' });
    expect(doc).not.toContain('javascript:alert');
    expect(doc).toContain('<meta property="og:image" content="https://picsum.photos/id/1011/1200/900">');
  });

  it('chân trang: "Thiệp cưới online · Hỷ Vui" link về trang chủ, mở tab mới', () => {
    for (const id of listTemplates().map((t) => t.id)) {
      const doc = render(sampleData(id));
      expect(doc, id).toContain(
        '<p class="sh-credit"><a href="https://hyvui.com" target="_blank" rel="noopener">Thiệp cưới online · Hỷ Vui</a></p>',
      );
    }
    expect(DEFAULT_PLATFORM_URL).toBe('https://hyvui.com');
    expect(render(sampleData(), { platformUrl: 'https://thiep.test/' })).toContain('<a href="https://thiep.test" target="_blank" rel="noopener">');
    // platformUrl bậy → về mặc định
    expect(render(sampleData(), { platformUrl: 'javascript:alert(1)' })).toContain('<a href="https://hyvui.com" target="_blank"');
  });

  it('favicon Hỷ Vui từ platformUrl', () => {
    const doc = render(sampleData('dem-sao'));
    expect(doc).toContain('<link rel="icon" type="image/svg+xml" href="https://hyvui.com/favicon.svg">');
    expect(doc).toContain('<link rel="icon" type="image/png" sizes="32x32" href="https://hyvui.com/favicon-32.png">');
    expect(doc).toContain('<link rel="apple-touch-icon" href="https://hyvui.com/apple-touch-icon.png">');
  });
});
