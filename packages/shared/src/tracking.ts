/** Sự kiện tracking của trang thiệp (GA4 + bộ đếm nội bộ `/__ev`). */
export const TRACK_EVENTS = [
  'invitation_view',
  'invitation_open',
  'map_click',
  'calendar_add',
  'gift_qr_view',
  'account_copy',
  'music_play',
  'gallery_open',
  'share_click',
] as const;

export type TrackEvent = (typeof TRACK_EVENTS)[number];

const EVENT_SET: ReadonlySet<string> = new Set(TRACK_EVENTS);

export function isTrackEvent(v: unknown): v is TrackEvent {
  return typeof v === 'string' && EVENT_SET.has(v);
}

const VN_OFFSET_MS = 7 * 3600_000;

/** Ngày 'YYYY-MM-DD' theo giờ Việt Nam (UTC+7) của mốc `ms`. */
export function vnDay(ms: number): string {
  return new Date(ms + VN_OFFSET_MS).toISOString().slice(0, 10);
}
