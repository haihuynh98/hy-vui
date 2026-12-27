import { validateInvitationData, type InvitationData } from '@wedding/shared';
import { describe, expect, it } from 'vitest';
import { RUNTIME_JS, RUNTIME_MIN } from '../src/client/runtime';
import { listTemplates, minimalData, render, sampleData, UnknownTemplateError } from '../src/index';

/** Mọi mẫu đã đăng ký – mẫu mới tự được kiểm tra. */
const IDS = listTemplates().map((t) => t.id);

/** Phần thân trang (bỏ CSS trong <head> và JS runtime) để kiểm tra markup. */
function markup(htmlDoc: string): string {
  return htmlDoc.split('<body>')[1]!.split('<script>(function(){')[0]!;
}

describe('listTemplates', () => {
  it('có 3 mẫu gốc (toi-gian mặc định đứng đầu) với manifest hợp lệ', () => {
    const list = listTemplates();
    expect(IDS).toEqual(expect.arrayContaining(['toi-gian', 'truyen-thong', 'hoa-pastel']));
    expect(IDS[0]).toBe('toi-gian');
    for (const t of list) {
      expect(t.name).toBeTruthy();
      expect(t.palettes.length).toBeGreaterThan(0);
      for (const p of t.palettes) {
        for (const [k, v] of Object.entries(p.colors)) {
          expect(k).toMatch(/^[a-z][a-z0-9-]*$/);
          expect(v).toMatch(/^#[0-9a-fA-F]{6}$/);
        }
      }
      expect(t.sections).toContain('gift');
      // hero (1) + sessions + gallery không vượt giới hạn 30 ảnh của hợp đồng
      expect(1 + t.maxImages.sessions + t.maxImages.gallery).toBeLessThanOrEqual(30);
    }
  });

  it('trả bản sao (sửa không ảnh hưởng registry)', () => {
    listTemplates()[0]!.name = 'xxx';
    expect(listTemplates()[0]!.name).not.toBe('xxx');
  });
});

describe('sampleData / minimalData hợp lệ theo hợp đồng', () => {
  it.each(IDS)('%s', (id) => {
    expect(validateInvitationData(sampleData(id))).toEqual({ ok: true, data: sampleData(id) });
    expect(validateInvitationData(minimalData(id)).ok).toBe(true);
  });
});

describe.each(IDS)('render mẫu %s', (id) => {
  const full = render(sampleData(id), { baseUrl: 'https://minh-lan.hyvui.com' });
  const min = render(minimalData(id));

  it('là tài liệu HTML hoàn chỉnh, có noindex, viewport, charset', () => {
    for (const doc of [full, min]) {
      expect(doc.startsWith('<!doctype html>')).toBe(true);
      expect(doc).toContain('<html lang="vi"');
      expect(doc).toContain('<meta name="robots" content="noindex">');
      expect(doc).toContain('<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">');
      expect(doc).toContain('<meta charset="utf-8">');
      expect(doc.trimEnd().endsWith('</html>')).toBe(true);
    }
  });

  it('CSS và JS inline, không tải script/stylesheet ngoài trừ Google Fonts', () => {
    expect(full).toContain('<style>');
    expect(full).toContain('<script>(function(){');
    const externalCss = [...full.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);
    expect(externalCss.every((h) => h!.startsWith('https://fonts.googleapis.com/'))).toBe(true);
    expect(full).not.toMatch(/<script[^>]+src=/); // không có ga4MeasurementId → không nạp gtag
  });

  it('Open Graph: tiêu đề "chú rể & cô dâu", og:image tuyệt đối từ ảnh hero', () => {
    expect(full).toContain('<meta property="og:title" content="Minh &amp; Lan">');
    expect(full).toContain('<meta property="og:image" content="https://picsum.photos/id/1011/1200/900">');
    expect(full).toContain('<meta property="og:url" content="https://minh-lan.hyvui.com/">');
    expect(min).not.toContain('og:image"');
  });

  it('bản đầy đủ có mọi khối', () => {
    expect(full).toContain('id="sh-cover"');
    expect(full).toContain('data-cd="d"');
    expect(full).toContain('Trần Đức Minh');
    expect(full).toContain('Ông Trần Văn Hùng');
    expect(full).toContain('id="sh-schedule"');
    expect(full).toContain('data-sh-ics="tiec-cuoi"');
    expect(full).toContain('data-lb="s0"');
    expect(full).toContain('data-lb="gallery"');
    expect(full).toContain('https://img.vietqr.io/image/970436-0011004455667-compact2.png?accountName=TRAN%20DUC%20MINH');
    expect(full).toContain('data-sh-copy="19035566778899"');
    expect(full).toContain('id="sh-thanks"');
    expect(full).toContain('id="sh-audio"');
    expect(full).toContain('preload="none"');
    expect(full).toContain('data-sh-music');
    expect(full).toContain('<!-- ADSENSE_SLOT:after-schedule -->');
  });

  it('bản tối thiểu ẩn các khối không có dữ liệu', () => {
    const m = markup(min);
    expect(m).toContain('Minh');
    expect(m).toContain('Thứ Bảy · 16.01.2027');
    expect(m).toContain('id="sh-cover"');
    expect(m).toContain('sh-hero-media sh-ph'); // khối màu thay ảnh hero
    for (const absent of ['id="sh-schedule"', 'data-lb=', 'class="sh-gift"', 'id="sh-thanks"', 'id="sh-audio"', 'data-sh-music', 'Ông ', 'Bà ']) {
      expect(m, absent).not.toContain(absent);
    }
    // Không nhập ngày âm → tự tính từ ngày cưới.
    expect(m).toContain('09 tháng Chạp năm Bính Ngọ');
  });

  it('gói paid không có chỗ quảng cáo', () => {
    const paid = render({ ...sampleData(id), plan: 'paid' });
    expect(paid).not.toContain('ADSENSE_SLOT');
  });

  it('banner AdSense cuối thiệp: chỉ gói free có đủ ID, script nạp sau khi mở thiệp', () => {
    const ads = { adsenseClientId: 'ca-pub-1234567890123456', adsenseSlotId: '9876543210' };
    const free = render({ ...sampleData(id), ...ads });
    const body = markup(free);
    expect(body).toContain('<ins class="adsbygoogle sh-ad-unit"');
    expect(body).toContain('data-ad-client="ca-pub-1234567890123456"');
    expect(body).toContain('data-ad-slot="9876543210"');
    // Banner nằm sau hộp mừng cưới và ngay trước chân trang, không nằm trong màn mở thiệp.
    expect(body.indexOf('class="sh-ad"')).toBeGreaterThan(body.indexOf('class="sh-gift'));
    expect(body.indexOf('class="sh-ad"')).toBeLessThan(body.indexOf('class="sh-footer"'));
    expect(body.indexOf('class="sh-ad"')).toBeGreaterThan(body.indexOf('id="sh-cover"'));
    // Không nạp script AdSense ngay khi tải trang: chỉ định nghĩa shAds, runtime gọi sau khi mở thiệp.
    expect(free).not.toContain('<script async src="https://pagead2');
    expect(free).toContain('window.shAds=function(){');
    expect(free).toContain('adsbygoogle.js?client=ca-pub-1234567890123456');
    expect(free).toContain('if(window.shAds)window.shAds()');

    for (const noAd of [
      render({ ...sampleData(id), ...ads, plan: 'paid' }),
      render({ ...sampleData(id), adsenseClientId: ads.adsenseClientId }),
      render({ ...sampleData(id), ...ads }, { preview: true }),
      render(sampleData(id)),
    ]) {
      expect(noAd).not.toContain('adsbygoogle sh-ad-unit');
      expect(noAd).not.toContain('window.shAds=');
    }
    // Dữ liệu bẩn (không qua validator) vẫn không chèn được thuộc tính.
    expect(render({ ...sampleData(id), adsenseClientId: 'ca-pub-1" onload="x', adsenseSlotId: '1' })).not.toContain('class="sh-ad"');
  });

  it('wizard xem trước: khung giữ chỗ quảng cáo cho gói free', () => {
    expect(render(sampleData(id), { preview: true, adPlaceholder: true })).toContain('sh-ad--preview');
    expect(render({ ...sampleData(id), plan: 'paid' }, { preview: true, adPlaceholder: true })).not.toContain('class="sh-ad');
    expect(render(sampleData(id), { preview: true })).not.toContain('sh-ad--preview');
  });

  it('kết quả xác định (cùng input → cùng output)', () => {
    expect(render(sampleData(id))).toBe(render(sampleData(id)));
  });
});

describe('tuỳ chọn render', () => {
  it('skipCover bỏ màn mở thiệp và không khoá cuộn', () => {
    const doc = render(sampleData(), { skipCover: true });
    expect(doc).not.toContain('id="sh-cover"');
    expect(doc).toContain('<html lang="vi">');
  });

  it('preview: không nạp gtag, cờ preview cho JS, nhận ảnh blob:', () => {
    const data = { ...sampleData(), ga4MeasurementId: 'G-ABC1234' };
    data.media = { ...data.media, hero: { key: 'x', url: 'blob:https://hyvui.com/3f2a-11aa' } };
    const live = render(data);
    expect(live).toContain('https://www.googletagmanager.com/gtag/js?id=G-ABC1234');
    expect(live).not.toContain('blob:'); // không preview → blob bị chặn
    const prev = render(data, { preview: true });
    expect(prev).not.toContain('googletagmanager');
    expect(prev).toContain('"preview":true');
    expect(prev).toContain('src="blob:https://hyvui.com/3f2a-11aa"');
  });

  it('palette thay biến màu; palette lạ dùng mặc định', () => {
    expect(render({ ...sampleData('toi-gian'), palette: 'xam-tro' })).toContain('--bg:#F4F4F1');
    expect(render({ ...sampleData('toi-gian'), palette: 'khong-co' })).toContain('--bg:#FAF8F3');
  });

  it('mẫu không tồn tại → UnknownTemplateError', () => {
    expect(() => render({ ...sampleData(), template: 'khong-co' })).toThrow(UnknownTemplateError);
  });

  it('cắt ảnh theo maxImages của mẫu', () => {
    const data = sampleData('toi-gian');
    data.media.gallery = Array.from({ length: 25 }, (_, i) => ({ key: `g${i}`, url: `/media/minh-lan/g${i}.webp` }));
    const doc = render(data);
    expect(doc.match(/data-lb="gallery"/g)?.length).toBe(listTemplates()[0]!.maxImages.gallery);
    expect(doc).toContain('src="/media/minh-lan/g0.webp"');
  });

  it('đếm ngược tới sự kiện sớm nhất trong ngày cưới', () => {
    const doc = render(sampleData());
    expect(doc).toContain(`"target":${Date.parse('2027-01-16T08:00:00+07:00')}`);
  });

  it('chịu được bản nháp thiếu dữ liệu ở preview', () => {
    const draft = { template: 'hoa-pastel', couple: { groom: {}, bride: {}, weddingDate: '' } } as unknown as InvitationData;
    expect(() => render(draft, { preview: true })).not.toThrow();
  });
});

describe('JS phía client', () => {
  it('đúng cú pháp (parse được)', () => {
    // eslint-disable-next-line no-new-func
    expect(() => new Function(RUNTIME_JS)).not.toThrow();
    // eslint-disable-next-line no-new-func
    expect(() => new Function(RUNTIME_MIN)).not.toThrow();
    expect(RUNTIME_MIN.length).toBeLessThan(RUNTIME_JS.length);
  });

  it('phát đủ 9 sự kiện tracking với tên đúng', () => {
    for (const ev of ['invitation_view', 'invitation_open', 'map_click', 'calendar_add', 'gift_qr_view', 'account_copy', 'music_play', 'gallery_open', 'share_click']) {
      expect(RUNTIME_JS).toContain(`'${ev}'`);
    }
    expect(RUNTIME_JS).toContain("navigator.sendBeacon('/__ev'");
    expect(RUNTIME_JS).toContain("window.gtag('event'");
  });
});
