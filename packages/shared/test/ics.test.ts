import { describe, expect, it } from 'vitest';
import { buildIcs, icsFold, invitationIcsEvent } from '../src/ics';

const data = {
  couple: {
    groom: { fullName: 'Nguyễn Ngọc Lý', shortName: 'Ngọc Lý' },
    bride: { fullName: 'Nguyễn Thanh Vân', shortName: 'Thanh Vân' },
    weddingDate: '2026-12-20',
  },
  events: [
    { id: 'le-thanh-hon', kind: 'thanh_hon', title: 'Lễ thành hôn', startsAt: '2026-12-20T10:00:00+07:00', venueName: 'Tư gia', address: 'Bắc Bình', hideActions: true },
    { id: 'tiec-cuoi', kind: 'tiec_cuoi', title: '', startsAt: '2026-12-20T11:00:00+07:00', venueName: 'Nhà hàng Sông Hương', address: 'Đường 18 Tháng 4, Bắc Bình' },
  ],
} as never;

describe('ics', () => {
  it('tạo VEVENT đúng giờ UTC, mặc định +2 giờ, có tên đôi', () => {
    const ev = invitationIcsEvent(data, 'abc', 'tiec-cuoi', 'https://abc.hyvui.com')!;
    const ics = buildIcs(ev, Date.UTC(2026, 0, 1));
    expect(ics).toContain('DTSTART:20261220T040000Z');
    expect(ics).toContain('DTEND:20261220T060000Z');
    expect(ics).toContain('SUMMARY:Tiệc cưới – Ngọc Lý & Thanh Vân');
    expect(ics).toContain('LOCATION:Nhà hàng Sông Hương\\, Đường 18 Tháng 4\\, Bắc Bình');
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });

  it('sự kiện ẩn nút hoặc không tồn tại → null', () => {
    expect(invitationIcsEvent(data, 'abc', 'le-thanh-hon', 'x')).toBeNull();
    expect(invitationIcsEvent(data, 'abc', 'khong-co', 'x')).toBeNull();
  });

  it('gấp dòng ≤ 75 octet UTF-8', () => {
    const folded = icsFold('SUMMARY:' + 'Lễ thành hôn của chúng mình '.repeat(6));
    for (const line of folded.split('\r\n')) expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
  });
});
