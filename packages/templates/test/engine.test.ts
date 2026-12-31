import { validateInvitationData } from '@wedding/shared';
import { describe, expect, it } from 'vitest';
import { COVER_CSS, SPLIT_CSS } from '../src/client/feature-css';
import { RUNTIME_JS } from '../src/client/runtime';
import { composeBody } from '../src/components/compose';
import { splitLayout } from '../src/components/layout';
import { buildContext } from '../src/context';
import { html } from '../src/lib/html';
import { allThemes } from '../src/themes';
import {
  COVER_VARIANTS,
  listTemplates,
  render,
  sampleData,
  scaleFontSizes,
  validateManifest,
  type CoverVariant,
} from '../src/index';

const IDS = listTemplates().map((t) => t.id);

/** Phần thân trang (không CSS, không JS). */
function markup(doc: string): string {
  return doc.split('<body>')[1]!.split('<script>(function(){')[0]!;
}

function jsonData(doc: string): Record<string, unknown> {
  return JSON.parse(doc.split('<script type="application/json" id="sh-data">')[1]!.split('</script>')[0]!);
}

describe('manifest & đăng ký mẫu', () => {
  it.each(IDS)('%s: manifest hợp lệ', (id) => {
    const m = listTemplates().find((t) => t.id === id)!;
    expect(validateManifest(m)).toEqual([]);
  });

  it('id không trùng; mẫu mới đứng đầu (ra sau đứng trước), còn lại order tăng dần', () => {
    expect(new Set(IDS).size).toBe(IDS.length);
    const list = listTemplates();
    const fresh = list.filter((t) => t.isNew);
    expect(list.slice(0, fresh.length)).toEqual(fresh);
    expect(fresh.map((t) => t.order)).toEqual(fresh.map((t) => t.order).sort((a, b) => b - a));
    const rest = list.slice(fresh.length).map((t) => t.order);
    expect(rest).toEqual([...rest].sort((a, b) => a - b));
  });

  it.each(allThemes().map((t) => [t.manifest.id, t] as const))('%s: fontsHref là Google Fonts css2, display=swap, đủ font trong manifest', (_id, t) => {
    expect(t.fontsHref.startsWith('https://fonts.googleapis.com/css2?')).toBe(true);
    expect(t.fontsHref).toContain('display=swap');
    for (const f of t.manifest.fonts) expect(t.fontsHref).toContain(`family=${f.replace(/ /g, '+')}`);
  });

  it('validateManifest bắt lỗi thường gặp', () => {
    const m = listTemplates()[0]!;
    const bad = {
      ...m,
      cover: { variant: 'bay' as CoverVariant },
      ambient: 'mua' as never,
      sections: ['hero', 'hero', 'xyz'] as never,
      palettes: [m.palettes[0]!, { id: 'b', name: 'B', colors: { bg: 'red' } }],
    };
    const errs = validateManifest(bad);
    expect(errs.join('\n')).toMatch(/cover\.variant/);
    expect(errs.join('\n')).toMatch(/ambient/);
    expect(errs.join('\n')).toMatch(/sections: "xyz"/);
    expect(errs.join('\n')).toMatch(/sections: bị trùng/);
    expect(errs.join('\n')).toMatch(/thiếu "gift"/);
    expect(errs.join('\n')).toMatch(/palettes\.b\.bg: màu/);
    expect(errs.join('\n')).toMatch(/palettes\.b: thiếu biến "ink"/);
  });
});

describe('màn mở thiệp – các kiểu', () => {
  it.each(COVER_VARIANTS)('kiểu %s: đúng markup, chỉ nhúng CSS của kiểu đó', (v) => {
    const doc = render(sampleData('toi-gian'), { overrides: { cover: v } });
    expect(doc).toContain(`class="sh-cover sh-cover--${v}" id="sh-cover" data-cover="${v}"`);
    expect(doc).toContain('id="sh-open"');
    expect(doc).toContain('Minh');
    for (const other of COVER_VARIANTS) {
      const marker = COVER_CSS[other].trim().split('\n')[0]!;
      if (!marker) continue;
      if (other === v) expect(doc).toContain(marker);
      else expect(doc, `${v} không nhúng CSS ${other}`).not.toContain(marker);
    }
    // Một nút #sh-open duy nhất.
    expect(doc.match(/id="sh-open"/g)?.length).toBe(1);
  });

  it('cấu trúc riêng từng kiểu', () => {
    const r = (v: CoverVariant) => render(sampleData('hoa-pastel'), { overrides: { cover: v } });
    expect(r('envelope')).toMatch(/sh-cv-env-flap[\s\S]*sh-cover-inner/);
    expect(r('envelope')).toContain('<p class="sh-cv-mono">M&amp;L</p>');
    expect(r('doors').match(/sh-cv-door sh-cv-door--/g)?.length).toBe(2);
    expect(r('fold')).toMatch(/sh-cv-fold-in[\s\S]*sh-cv-fold-front[\s\S]*sh-cv-fold-back/);
    expect(r('film')).toContain('data-sh-skip hidden');
    expect(r('film')).toContain('<b>3</b><b>2</b><b>1</b>');
    expect(r('seal')).toContain('class="sh-cv-seal" id="sh-open" aria-label="Mở thiệp"');
    expect(r('seal').match(/sh-cv-disc">M&amp;L</g)?.length).toBe(2);
  });

  it('manifest quyết định kiểu mặc định; override lạ bị bỏ qua', () => {
    for (const t of listTemplates()) {
      expect(render(sampleData(t.id))).toContain(`data-cover="${t.cover.variant}"`);
      expect(render(sampleData(t.id), { overrides: { cover: 'xyz' as CoverVariant } })).toContain(`data-cover="${t.cover.variant}"`);
    }
  });

  it('skipCover: không có màn mở, không nhúng CSS màn mở', () => {
    const doc = render(sampleData('hoa-pastel'), { skipCover: true });
    expect(markup(doc)).not.toContain('sh-cover');
    expect(doc).not.toContain('.sh-cv-env');
  });

  it('runtime: phát nhạc + invitation_open ngay khi bấm, reduced-motion mở ngay, film bấm đâu cũng mở', () => {
    const open = RUNTIME_JS.slice(RUNTIME_JS.indexOf('var openCover=function'));
    expect(open.indexOf('playMusic()')).toBeLessThan(open.indexOf("classList.add('is-opening')"));
    expect(open.indexOf("track('invitation_open'")).toBeLessThan(open.indexOf("classList.add('is-opening')"));
    expect(RUNTIME_JS).toContain("prefers-reduced-motion: reduce");
    expect(open).toContain('if(RM){cover.hidden=true');
    expect(RUNTIME_JS).toContain("if(variant==='film')cover.addEventListener('click'");
    for (const v of COVER_VARIANTS) expect(RUNTIME_JS).toContain(`${v}:`);
  });
});

describe('tên khách mời riêng (tính năng ẩn)', () => {
  const guests = [
    { code: 'tuan01', name: 'Anh Tuấn và gia đình' },
    { code: 'xss', name: '</script><script>alert(1)</script><img src=x onerror=alert(1)>' },
  ];

  it('mặc định TẮT: có guests nhưng không bật cờ → không nhúng gì', () => {
    for (const features of [undefined, {}, { guestNames: false }]) {
      const doc = render({ ...sampleData(), guests, features });
      expect(doc).not.toContain('id="sh-guest"');
      expect(jsonData(doc).guests).toBeUndefined();
      expect(doc).not.toContain('Anh Tuấn');
    }
  });

  it('bật: nhúng bản đồ mã → tên trong JSON, dòng "Thân gửi" ẩn chờ JS điền', () => {
    const data = { ...sampleData(), guests, features: { guestNames: true } };
    expect(validateInvitationData(data).ok).toBe(true);
    const doc = render(data);
    expect(doc).toContain('<p class="sh-cover-guest" id="sh-guest" hidden>Thân gửi <span data-sh-guest></span></p>');
    expect(jsonData(doc).guests).toEqual({ tuan01: 'Anh Tuấn và gia đình', xss: guests[1]!.name });
    // Tên độc không thoát được khỏi JSON/thẻ script, không có trong markup.
    expect(doc.match(/<script/gi)?.length).toBe(2);
    expect(doc).not.toContain('<img src=x');
    expect(doc).not.toContain('</script><script>alert');
    // JS chỉ điền bằng textContent, mã phải khớp [a-z0-9]{3,12}.
    expect(RUNTIME_JS).toContain('gSlot.textContent=String(gName)');
    expect(RUNTIME_JS).toContain('[?&]g=([a-z0-9]{3,12})');
  });

  it('bỏ mục sai mã/không tên; skipCover thì không nhúng', () => {
    const data = {
      ...sampleData(),
      features: { guestNames: true },
      guests: [{ code: 'AB', name: 'x' }, { code: 'ok1', name: '  ' }, { code: 'ok2', name: 'Chị Hà' }],
    };
    expect(jsonData(render(data)).guests).toEqual({ ok2: 'Chị Hà' });
    expect(jsonData(render(data, { skipCover: true })).guests).toBeUndefined();
  });
});

describe('lịch tháng & âm lịch', () => {
  const doc = render(sampleData('toi-gian'));

  it('tháng 1/2027: tuần bắt đầu Thứ Hai, 4 ô trống (1/1/2027 là Thứ Sáu), khoanh ngày 16', () => {
    const cal = doc.slice(doc.indexOf('<div class="sh-cal"'), doc.indexOf('</div></div>', doc.indexOf('<div class="sh-cal"')));
    expect(cal).toContain('aria-label="Lịch tháng 1 năm 2027"');
    expect(cal).toMatch(/<span class="sh-cal-wd">T2<\/span>.*<span class="sh-cal-wd sh-cal-sun">CN<\/span>/);
    expect(cal.match(/sh-cal-e/g)?.length).toBe(4);
    expect(cal.match(/<b>\d+<\/b>/g)?.length).toBe(31);
    expect(cal).toContain('<span class="sh-cal-d is-wed" aria-current="date" aria-label="Ngày cưới 16.01.2027"><b>16</b><i>9</i></span>');
    // 8/1/2027 = mùng 1 tháng Chạp; 3/1/2027 là Chủ Nhật
    expect(cal).toContain('<b>8</b><i>1/12</i>');
    expect(cal).toContain('<span class="sh-cal-d sh-cal-sun"><b>3</b>');
  });

  it('sự kiện tự hiện ngày âm; ngày âm nhập tay ưu tiên khi trùng ngày cưới', () => {
    const data = sampleData('toi-gian');
    data.couple.lunarDate = 'Mười tháng Chạp (nhập tay)';
    data.events[0]!.startsAt = '2027-01-10T09:00:00+07:00';
    const d = render(data);
    expect(d).toContain('<p class="sh-ev-lunar">Tức ngày 03 tháng Chạp năm Bính Ngọ</p>');
    expect(d).toContain('<p class="sh-ev-lunar">Tức ngày Mười tháng Chạp (nhập tay)</p>');
    expect(d).toContain('Nhằm ngày Mười tháng Chạp (nhập tay)');
  });

  it('không có ngày cưới hợp lệ (bản nháp) → không lịch, không ngày âm', () => {
    const data = { ...sampleData(), couple: { ...sampleData().couple, weddingDate: '', lunarDate: undefined }, events: [] };
    const d = markup(render(data, { preview: true }));
    expect(d).not.toContain('class="sh-cal"');
    expect(d).not.toContain('sh-lunar');
  });
});

describe('hiệu ứng, chữ lớn, hiện dần, hộp mừng cưới', () => {
  it('ambient theo manifest: none → không canvas; có → canvas + nút tắt + D.ambient', () => {
    const none = markup(render(sampleData('toi-gian')));
    expect(none).not.toContain('id="sh-fx"');
    expect(none).not.toContain('data-sh-fx');
    const petals = render(sampleData('hoa-pastel'));
    expect(petals).toContain('<canvas class="sh-fx" id="sh-fx" aria-hidden="true"></canvas>');
    expect(petals).toContain('data-sh-fx aria-pressed="true"');
    expect(jsonData(petals).ambient).toBe('petals');
    expect(jsonData(render(sampleData('toi-gian'), { overrides: { ambient: 'stars' } })).ambient).toBe('stars');
  });

  it('runtime hiệu ứng: ≤ 18 hạt, dừng khi tab ẩn, tắt khi reduced-motion, nhớ lựa chọn', () => {
    expect(RUNTIME_JS).toContain('var n=fxW<600?12:18');
    expect(RUNTIME_JS).toContain('if(doc.hidden)fxStop()');
    expect(RUNTIME_JS).toMatch(/fxInit\(\)\{\s*if\(fxReady\|\|!fxCv\|\|RM/);
    expect(RUNTIME_JS).toContain("setPref('sh-fx'");
    expect(RUNTIME_JS).toContain('try{return window.localStorage.getItem(k)}catch(e){return null}');
  });

  it('nút Chữ lớn có ở mọi trang; cỡ chữ đọc nhân var(--fs)', () => {
    const doc = render(sampleData('toi-gian'));
    expect(doc).toContain('data-sh-fs aria-pressed="false"');
    expect(doc).toContain('html.sh-big{--fs:1.2}');
    expect(doc).toContain('font-size:calc(16px*var(--fs,1))');
    expect(RUNTIME_JS).toContain("setPref('sh-big'");
  });

  it('scaleFontSizes: chỉ bọc cỡ chữ đọc (< 30px), giữ tiêu đề lớn', () => {
    expect(scaleFontSizes('a{font-size:14px}b{font-size:36px}c{font-size:clamp(16px,2.2vw,20px)}d{font-size:clamp(48px,11vw,120px)}e{font-size:.6em}')).toBe(
      'a{font-size:calc(14px*var(--fs,1))}b{font-size:36px}c{font-size:calc(clamp(16px,2.2vw,20px)*var(--fs,1))}d{font-size:clamp(48px,11vw,120px)}e{font-size:.6em}',
    );
  });

  it('hiện dần: không áp dụng ở preview / reduced-motion; có fallback (không JS → hiện ngay)', () => {
    expect(RUNTIME_JS).toContain("if(!D.preview&&!RM&&'IntersectionObserver' in window)");
    expect(render(sampleData())).toContain('html.sh-reveal .sh-sec:not(.is-in)');
  });

  it('hộp mừng cưới: thiệp thật đóng ("Nhấn để mở"), QR trong khối hidden; preview mở sẵn; noscript hiện', () => {
    const live = render(sampleData('toi-gian'));
    expect(live).toContain('data-sh-gift="groom" aria-expanded="false" aria-controls="sh-gift-groom"');
    expect(live).toContain('Nhấn để mở');
    expect(live).toMatch(/<div class="sh-gift-body" id="sh-gift-groom" hidden><div class="sh-qr" data-sh-qr="groom">/);
    expect(live).toContain('.sh-gift-body[hidden]{display:block!important}');
    const prev = render(sampleData('toi-gian'), { preview: true });
    expect(prev).not.toContain('data-sh-gift=');
    expect(prev).toContain('<div class="sh-gift-body" id="sh-gift-groom"><div class="sh-qr"');
    // gift_qr_view gửi khi mở hộp
    expect(RUNTIME_JS).toMatch(/data-sh-gift[\s\S]*track\('gift_qr_view'/);
  });
});

describe('composeBody & split layout', () => {
  const theme = allThemes()[0]!;
  it('theo thứ tự manifest.sections, override từng khối, chèn chỗ quảng cáo', () => {
    const ctx = buildContext(sampleData(), theme.manifest, {});
    const out = composeBody(ctx, {
      order: ['thanks', 'hero', 'schedule'],
      overrides: { hero: () => html`<p id="my-hero">X</p>` },
      labels: { thanks: 'Đa tạ' },
    }).value;
    expect(out.indexOf('id="sh-thanks"')).toBeLessThan(out.indexOf('my-hero'));
    expect(out.indexOf('my-hero')).toBeLessThan(out.indexOf('id="sh-schedule"'));
    expect(out).toContain('Đa tạ');
    expect(out).toContain('<!-- ADSENSE_SLOT:after-schedule -->');
    expect(out).not.toContain('sh-gallery');
  });

  it('splitLayout: ảnh đầu hiện, ảnh sau lazy, có khoá data-sh-split; CSS split không nhúng cho mẫu single', () => {
    const ctx = buildContext(sampleData(), theme.manifest, {});
    const out = splitLayout(ctx, {
      images: [
        { key: 'hero', ref: ctx.data.media.hero },
        { key: 'sessions', ref: ctx.data.media.gallery[0] },
      ],
      main: html`<section data-sh-split-key="sessions"></section>`,
    }).value;
    expect(out).toContain('<div class="sh-split-img is-on" data-sh-split="hero">');
    expect(out).toContain('data-sh-split="sessions"><img class="sh-img" src="https://picsum.photos/id/1015/800/800"');
    expect(out).toContain('loading="lazy"');
    expect(render(sampleData())).not.toContain(SPLIT_CSS.trim().split('\n')[0]!);
  });
});

describe('tự động cuộn', () => {
  it.each(IDS)('%s: có đúng một nút cuộn, và các khối là <section> trong .sh-page để làm điểm dừng', (id) => {
    const doc = markup(render(sampleData(id)));
    expect(doc.match(/data-sh-scroll/g)?.length).toBe(1);
    expect(doc.match(/<section /g)!.length).toBeGreaterThanOrEqual(6);
  });

  it('chỉ bật cờ tự chạy khi autoScroll === true', () => {
    expect(jsonData(render(sampleData())).autoScroll).toBeUndefined();
    expect(jsonData(render({ ...sampleData(), autoScroll: false })).autoScroll).toBeUndefined();
    expect(jsonData(render({ ...sampleData(), autoScroll: true })).autoScroll).toBe(true);
  });

  it('runtime: tự chạy sau khi mở thiệp, trừ khung xem trước và reduced-motion', () => {
    expect(RUNTIME_JS).toContain('if(D.autoScroll&&!D.preview&&!RM)asSet(true,AS_HOLD)');
  });
});

describe('kích thước', () => {
  /** Mẫu có nhiều tranh SVG vẽ riêng nhúng thẳng trong trang (sau gzip chỉ hơn mẫu khác 1–3 KB). */
  const ILLUSTRATED_KB: Record<string, number> = { 'hop-ky-vat': 71, 'vo-o-ly': 69, 'nhat-binh': 71 };
  it.each(IDS)('%s: HTML bản đầy đủ < 64 KB, mẫu nhiều tranh vẽ có mức riêng (chưa tính ảnh, font)', (id) => {
    const limit = (ILLUSTRATED_KB[id] ?? 64) * 1024;
    for (const v of COVER_VARIANTS) {
      const doc = render(sampleData(id), { overrides: { cover: v }, baseUrl: 'https://minh-lan.hyvui.com' });
      expect(encodeURIComponent(doc).replace(/%[0-9A-F]{2}/g, "x").length).toBeLessThan(limit);
    }
  });
});
