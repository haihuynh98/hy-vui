import { EVENT_KIND_LABELS, type InvitationData, type WeddingEvent } from './invitation-data';

/**
 * File lịch .ics (RFC 5545) cho nút "Thêm vào lịch".
 * site-worker trả file này ở `<mã>.<domain>/cal/<id-sự-kiện>.ics` – một URL https thật, vì
 * Safari/Chrome trên iPhone không mở được `data:`/`blob:` text/calendar từ JS.
 */
export interface IcsEvent {
  uid: string;
  title: string;
  /** Epoch ms. */
  start: number;
  end: number;
  location?: string;
  description?: string;
  /** Nhắc trước bao nhiêu phút (mặc định 120). */
  alarmMinutes?: number;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function icsDate(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

export function icsEscape(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

function utf8Length(s: string): number {
  let n = 0;
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    n += c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4;
  }
  return n;
}

/** Gấp dòng tối đa 75 octet UTF-8, không cắt giữa ký tự nhiều byte hay chuỗi thoát "\x". */
export function icsFold(line: string): string {
  let out = '';
  let cur = '';
  let bytes = 0;
  const chars = Array.from(line);
  for (let i = 0; i < chars.length; i++) {
    let ch = chars[i]!;
    if (ch === '\\' && i + 1 < chars.length) ch += chars[++i]!;
    const b = utf8Length(ch);
    if (bytes + b > 74) {
      out += `${cur}\r\n `;
      cur = '';
      bytes = 1;
    }
    cur += ch;
    bytes += b;
  }
  return out + cur;
}

export function buildIcs(ev: IcsEvent, now = Date.now()): string {
  const alarm = ev.alarmMinutes ?? 120;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Hy Vui//Thiep cuoi//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${ev.uid}`,
    `DTSTAMP:${icsDate(now)}`,
    `DTSTART:${icsDate(ev.start)}`,
    `DTEND:${icsDate(ev.end)}`,
    `SUMMARY:${icsEscape(ev.title)}`,
    ...(ev.location ? [`LOCATION:${icsEscape(ev.location)}`] : []),
    ...(ev.description ? [`DESCRIPTION:${icsEscape(ev.description)}`] : []),
    'BEGIN:VALARM',
    `TRIGGER:-PT${alarm}M`,
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsEscape(ev.title)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(icsFold).join('\r\n') + '\r\n';
}

/** Sự kiện lịch từ dữ liệu thiệp, hoặc `null` nếu không có / ẩn nút / thiếu giờ. */
export function invitationIcsEvent(
  data: Pick<InvitationData, 'couple' | 'events'>,
  code: string,
  eventId: string,
  inviteUrl: string,
): IcsEvent | null {
  const ev: WeddingEvent | undefined = (data.events ?? []).find((e) => e.id === eventId);
  if (!ev || ev.hideActions) return null;
  const start = Date.parse(ev.startsAt);
  if (!Number.isFinite(start)) return null;
  const endParsed = ev.endsAt ? Date.parse(ev.endsAt) : NaN;
  const end = Number.isFinite(endParsed) && endParsed > start ? endParsed : start + 2 * 3600 * 1000;
  const g = data.couple?.groom;
  const b = data.couple?.bride;
  const couple = `${g?.shortName || g?.fullName || ''} & ${b?.shortName || b?.fullName || ''}`;
  const title = ev.title?.trim() || EVENT_KIND_LABELS[ev.kind] || 'Sự kiện';
  return {
    uid: `${ev.id}-${code}@hyvui`,
    title: `${title} – ${couple}`,
    start,
    end,
    location: [ev.venueName, ev.address].filter(Boolean).join(', '),
    description: `Thiệp mời: ${inviteUrl}`,
  };
}
