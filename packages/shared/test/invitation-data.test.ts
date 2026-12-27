import { describe, expect, it } from 'vitest';
import { buildVietQrImageUrl, findBankByBin, VIETQR_BANKS } from '../src/banks';
import {
  countImages,
  isSafeMediaUrl,
  normalizeIsoDateTime,
  validateInvitationData,
  type InvitationData,
} from '../src/invitation-data';

function minimal(): Record<string, unknown> {
  return {
    template: 'toi-gian',
    couple: {
      groom: { fullName: 'Trần Đức Minh', shortName: 'Minh' },
      bride: { fullName: 'Nguyễn Ngọc Lan', shortName: 'Lan' },
      weddingDate: '2027-01-16',
    },
    plan: 'free',
    expiresAt: '2027-01-26T00:00:00+07:00',
    invitationCode: 'minh-lan',
  };
}

function errorsOf(input: unknown): string[] {
  const r = validateInvitationData(input);
  return r.ok ? [] : r.errors;
}

const img = (i: number) => ({ key: `media/x/${i}.webp`, url: `/media/x/${i}.webp` });

describe('validateInvitationData – dữ liệu tối thiểu', () => {
  it('chỉ cần 2 tên + ngày cưới (cùng trường hệ thống); khối khác thành rỗng', () => {
    const r = validateInvitationData(minimal());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.events).toEqual([]);
    expect(r.data.media).toEqual({ sessions: [], gallery: [] });
    expect(r.data.gift).toEqual({});
  });

  it('báo lỗi khi thiếu tên hoặc ngày cưới', () => {
    const d = minimal();
    (d.couple as Record<string, unknown>).weddingDate = '';
    (d.couple as { bride: Record<string, unknown> }).bride.fullName = '  ';
    const errs = errorsOf(d);
    expect(errs).toContain('couple.weddingDate: bắt buộc');
    expect(errs).toContain('couple.bride.fullName: bắt buộc');
    expect(errorsOf({ ...minimal(), couple: undefined })).toContain('$.couple: bắt buộc');
  });

  it('báo lỗi trường hệ thống sai', () => {
    const errs = errorsOf({ ...minimal(), plan: 'vip', expiresAt: 'hôm qua', invitationCode: 'API', template: '' });
    expect(errs.some((e) => e.startsWith('plan:'))).toBe(true);
    expect(errs.some((e) => e.startsWith('expiresAt:'))).toBe(true);
    expect(errs.some((e) => e.startsWith('invitationCode:'))).toBe(true);
    expect(errs.some((e) => e.startsWith('template:'))).toBe(true);
  });

  it('không phải object → lỗi', () => {
    expect(errorsOf(null)).toEqual(['$: dữ liệu phải là object']);
    expect(errorsOf('x')).toEqual(['$: dữ liệu phải là object']);
  });
});

describe('validateInvitationData – chuẩn hoá', () => {
  it('trim, tự sinh shortName, gắn +07:00, bỏ trường lạ, làm sạch số tài khoản', () => {
    const d = minimal();
    (d.couple as { groom: Record<string, unknown> }).groom = { fullName: '  Trần Đức Minh ', shortName: '' };
    (d.couple as Record<string, unknown>).weddingDate = '2027-01-16T17:30';
    d.events = [
      { id: 'tiec', kind: 'tiec_cuoi', title: '', startsAt: '2027-01-16T18:00', venueName: 'Hoa Sen', address: 'Hà Nội', extra: 1 },
    ];
    d.gift = { groom: { bankBin: '970436', bankName: 'Vietcombank', accountNumber: '0011 0044-556.67', accountName: 'TRAN DUC MINH' } };
    d.hacker = '<script>';
    const r = validateInvitationData(d);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.couple.groom).toEqual({ fullName: 'Trần Đức Minh', shortName: 'Minh' });
    expect(r.data.couple.weddingDate).toBe('2027-01-16T17:30+07:00');
    expect(r.data.events[0]).toEqual({
      id: 'tiec',
      kind: 'tiec_cuoi',
      title: '',
      startsAt: '2027-01-16T18:00+07:00',
      venueName: 'Hoa Sen',
      address: 'Hà Nội',
    });
    expect(r.data.gift.groom?.accountNumber).toBe('0011004455667');
    expect('hacker' in r.data).toBe(false);
  });
});

describe('validateInvitationData – giới hạn và an toàn', () => {
  it('tối đa 30 ảnh tổng (hero + sessions + gallery)', () => {
    const ok = { ...minimal(), media: { hero: img(0), sessions: [{ title: 'Ăn hỏi', images: [img(1), img(2)] }], gallery: Array.from({ length: 27 }, (_, i) => img(i + 3)) } };
    expect(validateInvitationData(ok).ok).toBe(true);
    const tooMany = { ...ok, media: { ...ok.media, gallery: Array.from({ length: 28 }, (_, i) => img(i + 3)) } };
    expect(errorsOf(tooMany)).toContain('media: tối đa 30 ảnh (hiện có 31)');
  });

  it('chuỗi quá dài bị từ chối', () => {
    const d = minimal();
    (d.couple as { groom: Record<string, unknown> }).groom.fullName = 'A'.repeat(61);
    d.thanks = 'x'.repeat(1501);
    const errs = errorsOf(d);
    expect(errs).toContain('couple.groom.fullName: tối đa 60 ký tự');
    expect(errs).toContain('$.thanks: tối đa 1500 ký tự');
  });

  it('số tài khoản chỉ gồm chữ số; BIN 6 số', () => {
    const d = { ...minimal(), gift: { bride: { bankBin: '97043', bankName: 'X', accountNumber: '12AB34', accountName: 'Y' } } };
    const errs = errorsOf(d);
    expect(errs).toContain('gift.bride.bankBin: phải gồm đúng 6 chữ số');
    expect(errs).toContain('gift.bride.accountNumber: chỉ gồm chữ số, dài 4–19 ký tự');
  });

  it.each([
    'javascript:alert(1)',
    'JavaScript:alert(1)',
    'data:image/png;base64,AAAA',
    'http://example.com/a.jpg',
    '//example.com/a.jpg',
    '/uploads/a.jpg',
    '/media/../secret',
    'https://example.com/a.jpg" onerror="x',
    'blob:https://example.com/abc',
  ])('URL ảnh/nhạc bị chặn: %s', (url) => {
    expect(isSafeMediaUrl(url)).toBe(false);
    expect(errorsOf({ ...minimal(), media: { hero: { key: 'k', url }, sessions: [], gallery: [] } })).toContain(
      'media.hero.url: URL phải là https:// hoặc bắt đầu bằng /media/',
    );
    expect(errorsOf({ ...minimal(), music: { url, source: 'library' } })).toContain(
      'music.url: URL phải là https:// hoặc bắt đầu bằng /media/',
    );
  });

  it.each(['https://cdn.example.com/a.webp', '/media/minh-lan/hero-ab12.webp', 'https://picsum.photos/id/1/800/600'])(
    'URL hợp lệ: %s',
    (url) => expect(isSafeMediaUrl(url)).toBe(true),
  );

  it('mapsUrl phải là https; lat/lng đi theo cặp và trong phạm vi', () => {
    const ev = { id: 'a', kind: 'khac', title: 'X', startsAt: '2027-01-16T08:00:00+07:00', venueName: 'V', address: 'A' };
    const errs = errorsOf({ ...minimal(), events: [{ ...ev, mapsUrl: 'javascript:alert(1)', lat: 91 }] });
    expect(errs).toContain('events[0].mapsUrl: phải là URL https');
    expect(errs.some((e) => e.startsWith('events[0].lat:'))).toBe(true);
    expect(errorsOf({ ...minimal(), events: [{ ...ev, lat: 21 }] })).toContain('events[0]: cần cả lat và lng');
  });

  it('kind sự kiện, id trùng, endsAt trước startsAt', () => {
    const ev = { id: 'a', kind: 'party', title: 'X', startsAt: '2027-01-16T08:00:00+07:00', endsAt: '2027-01-16T07:00:00+07:00', venueName: 'V', address: 'A' };
    const errs = errorsOf({ ...minimal(), events: [ev, { ...ev, kind: 'khac' }] });
    expect(errs.some((e) => e.startsWith('events[0].kind:'))).toBe(true);
    expect(errs).toContain('events[0].endsAt: phải sau startsAt');
    expect(errs).toContain('events[1].id: bị trùng');
  });

  it('ga4MeasurementId / adsenseClientId / adsenseSlotId đúng định dạng', () => {
    expect(
      validateInvitationData({ ...minimal(), ga4MeasurementId: 'G-ABC123', adsenseClientId: 'ca-pub-1234567890123456', adsenseSlotId: '1234567890' }).ok,
    ).toBe(true);
    const errs = errorsOf({ ...minimal(), ga4MeasurementId: "G-1');alert(1)//", adsenseClientId: 'pub-1', adsenseSlotId: '12" onload="x' });
    expect(errs).toContain('adsenseSlotId: chỉ gồm số');
    expect(errs).toContain('ga4MeasurementId: dạng G-XXXXXXX');
    expect(errs).toContain('adsenseClientId: dạng ca-pub-<số>');
  });
});

describe('ngày giờ', () => {
  it('normalizeIsoDateTime', () => {
    expect(normalizeIsoDateTime('2027-01-16T10:00')).toBe('2027-01-16T10:00+07:00');
    expect(normalizeIsoDateTime('2027-01-16T10:00:00Z')).toBe('2027-01-16T10:00:00Z');
    expect(normalizeIsoDateTime('2027-02-30T10:00')).toBeNull();
    expect(normalizeIsoDateTime('2027-01-16T25:00')).toBeNull();
    expect(normalizeIsoDateTime('16/01/2027')).toBeNull();
  });

  it('weddingDate kiểm tra ngày có thật', () => {
    expect(errorsOf({ ...minimal(), couple: { ...(minimal().couple as object), weddingDate: '2027-02-29' } })).toContain(
      'couple.weddingDate: phải là YYYY-MM-DD hoặc ngày giờ ISO',
    );
  });
});

describe('ngân hàng VietQR', () => {
  it('có 20 ngân hàng phổ biến với BIN đúng', () => {
    const expected: Record<string, string> = {
      '970436': 'Vietcombank', '970415': 'VietinBank', '970418': 'BIDV', '970405': 'Agribank', '970407': 'Techcombank',
      '970422': 'MB', '970416': 'ACB', '970432': 'VPBank', '970423': 'TPBank', '970403': 'Sacombank',
      '970441': 'VIB', '970437': 'HDBank', '970443': 'SHB', '970448': 'OCB', '970426': 'MSB',
      '970440': 'SeABank', '970449': 'LPBank', '970428': 'Nam A Bank', '970431': 'Eximbank', '970409': 'Bac A Bank',
    };
    for (const [bin, name] of Object.entries(expected)) expect(findBankByBin(bin)?.shortName).toBe(name);
    expect(new Set(VIETQR_BANKS.map((b) => b.bin)).size).toBe(VIETQR_BANKS.length);
    expect(VIETQR_BANKS.every((b) => /^\d{6}$/.test(b.bin))).toBe(true);
  });

  it('buildVietQrImageUrl', () => {
    expect(buildVietQrImageUrl({ bankBin: '970436', accountNumber: '0011004455667', accountName: 'TRAN DUC MINH' })).toBe(
      'https://img.vietqr.io/image/970436-0011004455667-compact2.png?accountName=TRAN%20DUC%20MINH',
    );
    expect(buildVietQrImageUrl({ bankBin: '970436"x', accountNumber: '1<2>3' })).toBe('https://img.vietqr.io/image/970436-123-compact2.png');
  });
});

describe('countImages', () => {
  it('đếm hero + sessions + gallery', () => {
    const media: InvitationData['media'] = { hero: img(0), sessions: [{ title: 'a', images: [img(1), img(2)] }], gallery: [img(3)] };
    expect(countImages(media)).toBe(4);
  });
});

describe('validateInvitationData – autoScroll', () => {
  it('giữ true, bỏ false/thiếu, báo lỗi khi không phải boolean', () => {
    const on = validateInvitationData({ ...minimal(), autoScroll: true });
    expect(on.ok && on.data.autoScroll).toBe(true);
    for (const autoScroll of [false, undefined, null]) {
      const r = validateInvitationData({ ...minimal(), autoScroll });
      expect(r.ok && !('autoScroll' in r.data)).toBe(true);
    }
    expect(errorsOf({ ...minimal(), autoScroll: 'yes' })).toContain('autoScroll: phải là true/false');
  });
});

describe('validateInvitationData – features / guests (tên khách mời, tính năng ẩn)', () => {
  it('mặc định không có features/guests', () => {
    const r = validateInvitationData(minimal());
    expect(r.ok && r.data.features).toBeUndefined();
    expect(r.ok && r.data.guests).toBeUndefined();
  });

  it('nhận danh sách hợp lệ, trim tên', () => {
    const r = validateInvitationData({
      ...minimal(),
      features: { guestNames: true, la: 1 },
      guests: [
        { code: 'tuan01', name: '  Anh Tuấn và gia đình ' },
        { code: 'abc', name: '<b>Chị Hà</b>' },
      ],
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data.features).toEqual({ guestNames: true });
    expect(r.data.guests).toEqual([
      { code: 'tuan01', name: 'Anh Tuấn và gia đình' },
      { code: 'abc', name: '<b>Chị Hà</b>' },
    ]);
  });

  it('báo lỗi mã sai, trùng, tên rỗng/dài, quá 300 khách, cờ không phải boolean', () => {
    expect(errorsOf({ ...minimal(), features: { guestNames: 'yes' } })).toContain('features.guestNames: phải là true/false');
    const errs = errorsOf({
      ...minimal(),
      guests: [
        { code: 'AB', name: 'x' },
        { code: 'ok1', name: '' },
        { code: 'ok1', name: 'y' },
        { code: 'ok2', name: 'x'.repeat(81) },
        'abc',
      ],
    });
    expect(errs).toEqual([
      'guests[0].code: gồm 3–12 ký tự a-z, 0-9',
      'guests[1].name: bắt buộc',
      'guests[2].code: bị trùng',
      'guests[3].name: tối đa 80 ký tự',
      'guests[4]: phải là object { code, name }',
    ]);
    const many = Array.from({ length: 301 }, (_, i) => ({ code: `g${i}x`, name: `Khách ${i}` }));
    expect(errorsOf({ ...minimal(), guests: many })).toContain('guests: tối đa 300 khách');
    expect(errorsOf({ ...minimal(), guests: 'abc' })).toContain('$.guests: phải là mảng');
  });
});

describe('media.og (ảnh chia sẻ 1200×630)', () => {
  const og = { key: 'media/minh-lan/og-ab12cd34ef.jpg', url: '/media/minh-lan/og-ab12cd34ef.jpg', width: 1200, height: 630, alt: 'Thiệp cưới' };

  it('nhận ảnh og hợp lệ và giữ nguyên kích thước', () => {
    const r = validateInvitationData({ ...minimal(), media: { og, sessions: [], gallery: [] } });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data.media.og).toEqual(og);
  });

  it('không có og → không có trường og', () => {
    const r = validateInvitationData(minimal());
    expect(r.ok && r.data.media.og).toBe(undefined);
  });

  it('chặn URL og không an toàn', () => {
    expect(errorsOf({ ...minimal(), media: { og: { key: 'k', url: 'javascript:alert(1)' } } }).join()).toContain('media.og.url');
    expect(errorsOf({ ...minimal(), media: { og: 'og.jpg' } }).join()).toContain('media.og');
  });

  it('og không tính vào giới hạn 30 ảnh', () => {
    const gallery = Array.from({ length: 29 }, (_, i) => img(i));
    const r = validateInvitationData({ ...minimal(), media: { hero: img(99), og, sessions: [], gallery } });
    expect(r.ok).toBe(true);
    if (r.ok) expect(countImages(r.data.media)).toBe(30);
  });
});
