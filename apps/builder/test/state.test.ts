import { describe, expect, it } from 'vitest';
import { validateInvitationData, type ImageRef } from '@wedding/shared';
import {
  fromServerData,
  humanizeValidationError,
  initialState,
  remainingSlots,
  stepForPath,
  toDraftPayload,
  toPreviewData,
  totalImages,
  wizardReducer,
  type WizardAction,
  type WizardState,
} from '../src/wizard/state';

const run = (actions: WizardAction[], s: WizardState = initialState('toi-gian')) => actions.reduce(wizardReducer, s);
const img = (n: number): ImageRef => ({ key: `media/abc123/a${n}.webp`, url: `/media/abc123/a${n}.webp`, width: 100, height: 100 });

describe('wizardReducer', () => {
  it('khởi tạo rỗng, revision 0', () => {
    const s = initialState('hoa-pastel');
    expect(s.step).toBe(0);
    expect(s.revision).toBe(0);
    expect(s.data.template).toBe('hoa-pastel');
    expect(s.data.events).toEqual([]);
  });

  it('mỗi thay đổi dữ liệu tăng revision; goto thì không', () => {
    const s = run([
      { type: 'setPerson', who: 'bride', field: 'fullName', value: 'Nguyễn Ngọc Lan' },
      { type: 'goto', step: 2 },
      { type: 'setCouple', field: 'weddingDate', value: '2027-01-16' },
    ]);
    expect(s.revision).toBe(2);
    expect(s.step).toBe(2);
    expect(s.data.couple.bride.fullName).toBe('Nguyễn Ngọc Lan');
  });

  it('đổi mẫu thì bỏ bảng màu cũ; chọn lại mẫu cũ không đổi gì', () => {
    const s1 = run([{ type: 'setPalette', palette: 'ngoc' }]);
    expect(s1.data.palette).toBe('ngoc');
    const s2 = wizardReducer(s1, { type: 'setTemplate', template: 'hoa-pastel' });
    expect(s2.data.palette).toBeUndefined();
    expect(wizardReducer(s2, { type: 'setTemplate', template: 'hoa-pastel' })).toBe(s2);
  });

  it('chọn ngày cưới → tự gợi ý ngày âm; đổi ngày thì cập nhật gợi ý; đã tự sửa thì giữ', () => {
    let s = run([{ type: 'setCouple', field: 'weddingDate', value: '2027-01-16' }]);
    expect(s.data.couple.lunarDate).toBe('09 tháng Chạp năm Bính Ngọ');
    s = wizardReducer(s, { type: 'setCouple', field: 'weddingDate', value: '2026-02-17' });
    expect(s.data.couple.lunarDate).toBe('01 tháng Giêng năm Bính Ngọ');
    s = wizardReducer(s, { type: 'setCouple', field: 'lunarDate', value: 'Mùng 1 Tết' });
    s = wizardReducer(s, { type: 'setCouple', field: 'weddingDate', value: '2027-01-16' });
    expect(s.data.couple.lunarDate).toBe('Mùng 1 Tết');
    s = wizardReducer(s, { type: 'setCouple', field: 'lunarDate', value: '' });
    s = wizardReducer(s, { type: 'setCouple', field: 'weddingDate', value: '2025-07-25' });
    expect(s.data.couple.lunarDate).toBe('01 tháng Sáu nhuận năm Ất Tỵ');
    s = wizardReducer(s, { type: 'setCouple', field: 'weddingDate', value: '' });
    expect('lunarDate' in s.data.couple).toBe(false);
  });

  it('ngày âm rỗng thì bỏ trường', () => {
    const s = run([
      { type: 'setCouple', field: 'lunarDate', value: '09 tháng Chạp' },
      { type: 'setCouple', field: 'lunarDate', value: '' },
    ]);
    expect('lunarDate' in s.data.couple).toBe(false);
  });

  it('sự kiện: thêm (id duy nhất, giờ mặc định theo ngày cưới), sửa, sắp xếp, xoá', () => {
    let s = run([
      { type: 'setCouple', field: 'weddingDate', value: '2027-01-16' },
      { type: 'addEvent', kind: 'tiec_cuoi' },
      { type: 'addEvent', kind: 'tiec_cuoi' },
      { type: 'addEvent', kind: 'gia_tien' },
    ]);
    const [a, b, c] = s.data.events;
    expect(a!.id).toBe('tiec-cuoi');
    expect(b!.id).toMatch(/^tiec-cuoi-[a-z0-9]{4}$/);
    expect(a!.startsAt).toBe('2027-01-16T18:00:00+07:00');
    expect(c!.title).toBe('Lễ gia tiên');

    s = wizardReducer(s, { type: 'updateEvent', id: a!.id, patch: { venueName: 'Hoa Sen', mapsUrl: 'https://maps.app.goo.gl/x' } });
    expect(s.data.events[0]!.venueName).toBe('Hoa Sen');
    s = wizardReducer(s, { type: 'updateEvent', id: a!.id, patch: { mapsUrl: '' } });
    expect('mapsUrl' in s.data.events[0]!).toBe(false);

    s = wizardReducer(s, { type: 'moveEvent', id: c!.id, dir: -1 });
    expect(s.data.events.map((e) => e.id)).toEqual([a!.id, c!.id, b!.id]);
    s = wizardReducer(s, { type: 'moveEvent', id: a!.id, dir: -1 }); // đầu danh sách: giữ nguyên
    expect(s.data.events[0]!.id).toBe(a!.id);
    s = wizardReducer(s, { type: 'removeEvent', id: b!.id });
    expect(s.data.events).toHaveLength(2);
  });

  it('giới hạn 8 sự kiện và 6 album', () => {
    const s = run([
      ...Array.from({ length: 10 }, () => ({ type: 'addEvent', kind: 'khac' }) as WizardAction),
      ...Array.from({ length: 8 }, () => ({ type: 'addSession' }) as WizardAction),
    ]);
    expect(s.data.events).toHaveLength(8);
    expect(s.data.media.sessions).toHaveLength(6);
    expect(s.data.media.sessions[0]!.title).toBe('Lễ ăn hỏi');
  });

  it('ảnh: hero, album, gallery, xoá theo url', () => {
    let s = run([
      { type: 'setHero', image: img(0) },
      { type: 'addSession' },
      { type: 'addSessionImage', index: 0, image: img(1) },
      { type: 'addSessionImage', index: 0, image: img(2) },
      { type: 'addGalleryImage', image: img(3) },
    ]);
    expect(totalImages(s.data)).toBe(4);
    s = wizardReducer(s, { type: 'removeSessionImage', index: 0, url: img(1).url });
    s = wizardReducer(s, { type: 'removeGalleryImage', url: img(3).url });
    s = wizardReducer(s, { type: 'setHero', image: undefined });
    expect(totalImages(s.data)).toBe(1);
    expect(s.data.media.hero).toBeUndefined();
  });

  it('mừng cưới và nhạc: undefined thì bỏ trường', () => {
    const acc = { bankBin: '970436', bankName: 'Vietcombank', accountNumber: '0011', accountName: 'A' };
    let s = run([
      { type: 'setGift', who: 'groom', account: acc },
      { type: 'setMusic', music: { url: '/media/abc123/nhac-1.mp3', source: 'upload' } },
      { type: 'setThanks', value: 'Cảm ơn' },
    ]);
    expect(s.data.gift.groom).toEqual(acc);
    s = run(
      [
        { type: 'setGift', who: 'groom', account: undefined },
        { type: 'setMusic', music: undefined },
        { type: 'setThanks', value: '' },
      ],
      s,
    );
    expect(s.data.gift).toEqual({});
    expect('music' in s.data).toBe(false);
    expect('thanks' in s.data).toBe(false);
  });

  it('autoScroll: bật/tắt, giữ qua lưu nháp và mở lại', () => {
    let s = run([{ type: 'setAutoScroll', value: true }]);
    expect(toDraftPayload(s.data).autoScroll).toBe(true);
    expect(fromServerData(toDraftPayload(s.data)).autoScroll).toBe(true);
    s = run([{ type: 'setAutoScroll', value: false }], s);
    expect('autoScroll' in s.data).toBe(false);
  });

  it('load thay dữ liệu và reset revision', () => {
    const s = run([{ type: 'setThanks', value: 'x' }]);
    const loaded = wizardReducer(s, { type: 'load', data: initialState('toi-gian').data, step: 1 });
    expect(loaded.revision).toBe(0);
    expect(loaded.step).toBe(1);
  });
});

describe('remainingSlots', () => {
  it('theo manifest và tổng 30 ảnh', () => {
    let s = initialState();
    s = run([{ type: 'addSession' }], s);
    for (let i = 0; i < 5; i++) s = wizardReducer(s, { type: 'addSessionImage', index: 0, image: img(i) });
    for (let i = 0; i < 20; i++) s = wizardReducer(s, { type: 'addGalleryImage', image: img(100 + i) });
    expect(remainingSlots(s.data, { sessions: 8, gallery: 21 })).toEqual({ sessions: 3, gallery: 1, total: 5 });
    expect(remainingSlots(s.data, { sessions: 30, gallery: 30 })).toEqual({ sessions: 5, gallery: 5, total: 5 });
  });
});

describe('chuyển đổi dữ liệu', () => {
  it('toDraftPayload bỏ tài khoản rỗng', () => {
    const s = run([
      { type: 'setGift', who: 'bride', account: { bankBin: '', bankName: '', accountNumber: '', accountName: '' } },
      { type: 'setGift', who: 'groom', account: { bankBin: '970436', bankName: 'Vietcombank', accountNumber: '123456', accountName: 'X' } },
    ]);
    const p = toDraftPayload(s.data);
    expect(p.gift?.bride).toBeUndefined();
    expect(p.gift?.groom?.accountNumber).toBe('123456');
  });

  it('toPreviewData điền tên giữ chỗ, trường hệ thống và đổi URL ảnh', () => {
    const s = run([{ type: 'setHero', image: img(0) }, { type: 'setPerson', who: 'groom', field: 'fullName', value: 'Trần Đức Minh' }]);
    const d = toPreviewData(s.data, { code: 'abc123', resolveUrl: (u) => `blob:http://localhost/${u.length}`, now: 0 });
    expect(d.couple.bride.fullName).toBe('Cô dâu');
    expect(d.couple.groom.shortName).toBe('Minh');
    expect(d.invitationCode).toBe('abc123');
    expect(d.plan).toBe('free');
    expect(d.expiresAt).toBe(new Date(10 * 86400_000).toISOString());
    expect(d.media.hero?.url).toMatch(/^blob:/);
    expect(s.data.media.hero?.url).toBe(img(0).url); // không sửa state gốc
  });

  it('fromServerData chịu được dữ liệu thiếu', () => {
    const d = fromServerData({ template: 'hoa-pastel', couple: { weddingDate: '2027-01-16' } } as never);
    expect(d.template).toBe('hoa-pastel');
    expect(d.couple.bride.fullName).toBe('');
    expect(d.couple.weddingDate).toBe('2027-01-16');
    expect(d.media).toEqual({ sessions: [], gallery: [] });
    expect(fromServerData(undefined).template).toBe('toi-gian');
  });

  it('dữ liệu đầy đủ từ wizard qua được validateInvitationData', () => {
    const s = run([
      { type: 'setPerson', who: 'groom', field: 'fullName', value: 'Trần Đức Minh' },
      { type: 'setPerson', who: 'bride', field: 'fullName', value: 'Nguyễn Ngọc Lan' },
      { type: 'setCouple', field: 'weddingDate', value: '2027-01-16' },
      { type: 'addEvent', kind: 'tiec_cuoi' },
      { type: 'updateEvent', id: 'tiec-cuoi', patch: { venueName: 'Hoa Sen', address: '88 Láng Hạ' } },
      { type: 'setHero', image: img(0) },
    ]);
    const r = validateInvitationData({ ...toDraftPayload(s.data), plan: 'free', expiresAt: '2027-01-26T00:00:00+07:00', invitationCode: 'abc123' });
    expect(r.ok).toBe(true);
  });
});

describe('lỗi validate → bước', () => {
  it('stepForPath', () => {
    expect(stepForPath('template')).toBe(0);
    expect(stepForPath('couple.bride.fullName')).toBe(1);
    expect(stepForPath('events[0].venueName')).toBe(2);
    expect(stepForPath('media.sessions[1].title')).toBe(3);
    expect(stepForPath('gift.groom.accountNumber')).toBe(4);
    expect(stepForPath('music.url')).toBe(5);
    expect(stepForPath('expiresAt')).toBe(6);
  });
  it('humanizeValidationError', () => {
    expect(humanizeValidationError('couple.bride.fullName: bắt buộc')).toEqual({ step: 1, text: 'Cô dâu – họ tên: bắt buộc' });
    expect(humanizeValidationError('events[1].address: bắt buộc').text).toBe('Sự kiện 2 – địa chỉ: bắt buộc');
    expect(humanizeValidationError('gift.groom.accountNumber: chỉ gồm chữ số, dài 4–19 ký tự').text).toMatch(
      /^Tài khoản chú rể – số tài khoản/,
    );
    expect(humanizeValidationError('media.sessions[0].title: bắt buộc').text).toBe('Album 1 – tiêu đề: bắt buộc');
    expect(humanizeValidationError('events[0].startsAt: ngày giờ ISO không hợp lệ')).toEqual({
      step: 2,
      text: 'Sự kiện 1 – giờ bắt đầu: chưa chọn hoặc không hợp lệ',
    });
  });
});

describe('ảnh chia sẻ media.og', () => {
  const og: ImageRef = { key: 'media/abc123/og-0123456789.jpg', url: '/media/abc123/og-0123456789.jpg', width: 1200, height: 630 };

  it('setOg gắn/bỏ og, tăng revision, lưu vào payload', () => {
    let s = run([{ type: 'setOg', image: og }]);
    expect(s.data.media.og).toEqual(og);
    expect(s.revision).toBe(1);
    expect(toDraftPayload(s.data).media?.og).toEqual(og);
    s = wizardReducer(s, { type: 'setOg', image: undefined });
    expect(s.data.media).not.toHaveProperty('og');
  });

  it('fromServerData giữ og; og không tính vào số ảnh', () => {
    const d = fromServerData({ template: 'ruou-vang', media: { og, sessions: [], gallery: [] } });
    expect(d.media.og).toEqual(og);
    expect(totalImages(d)).toBe(0);
  });
});
