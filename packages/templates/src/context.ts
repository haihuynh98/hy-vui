import { formatLunarDate, solarToLunar, type ImageRef, type InvitationData, type PersonInfo } from '@wedding/shared';
import { hasTime, parseVnDate, vnParts } from './lib/datetime';
import { normalizeBaseUrl, sanitizeMediaUrl } from './lib/url';
import { AMBIENT_EFFECTS, COVER_VARIANTS, DEFAULT_PLATFORM_URL, type RenderContext, type RenderOptions, type ThemeManifest } from './types';

/** Ngày âm (văn bản) của một thời điểm, theo ngày giờ VN. */
function autoLunar(ms: number): string {
  const p = vnParts(ms);
  const l = solarToLunar(p.day, p.month, p.year);
  return l ? formatLunarDate(l) : '';
}

/** Chuẩn bị dữ liệu cho component. Chịu được dữ liệu thiếu (bản nháp ở wizard). */
export function buildContext(data: InvitationData, manifest: ThemeManifest, opts: RenderOptions): RenderContext {
  // Bản nháp ở wizard có thể thiếu khối – điền mặc định để component không phải kiểm tra lại.
  data = {
    ...data,
    events: Array.isArray(data.events) ? data.events : [],
    media: Object.assign({ sessions: [], gallery: [] }, data.media),
    gift: data.gift ?? {},
  };
  const preview = !!opts.preview;
  const policy = { preview };
  const couple = data.couple ?? ({} as InvitationData['couple']);
  const groom: PersonInfo = Object.assign({ fullName: '', shortName: '' }, couple.groom);
  const bride: PersonInfo = Object.assign({ fullName: '', shortName: '' }, couple.bride);

  const dateMs = parseVnDate(couple.weddingDate);
  const date = dateMs === null ? null : vnParts(dateMs);

  const events = (data.events ?? [])
    .filter((e) => e && typeof e === 'object')
    .slice()
    .sort((a, b) => (parseVnDate(a.startsAt) ?? Infinity) - (parseVnDate(b.startsAt) ?? Infinity));

  let countdownTarget: number | null = dateMs;
  if (dateMs !== null && !hasTime(couple.weddingDate)) {
    const dayEnd = dateMs + 24 * 3600 * 1000;
    const sameDay = events
      .map((e) => parseVnDate(e.startsAt))
      .find((ms): ms is number => ms !== null && ms >= dateMs && ms < dayEnd);
    if (sameDay !== undefined) countdownTarget = sameDay;
  }

  // Cắt ảnh theo giới hạn của mẫu.
  let budget = manifest.maxImages.sessions;
  const sessions = (data.media?.sessions ?? []).map((s) => {
    const images: ImageRef[] = (s.images ?? []).slice(0, Math.max(0, budget));
    budget -= images.length;
    return { title: s.title, description: s.description, images };
  });
  const gallery = (data.media?.gallery ?? []).slice(0, manifest.maxImages.gallery);

  const manualLunar = typeof couple.lunarDate === 'string' ? couple.lunarDate.trim() : '';
  const sameDayAsWedding = (ms: number) =>
    !!date && (() => {
      const p = vnParts(ms);
      return p.year === date.year && p.month === date.month && p.day === date.day;
    })();
  const lunarOf = (ms: number | null): string => {
    if (ms === null) return '';
    if (manualLunar && sameDayAsWedding(ms)) return manualLunar;
    return autoLunar(ms);
  };

  const ov = opts.overrides ?? {};
  const coverVariant = ov.cover && COVER_VARIANTS.includes(ov.cover) ? ov.cover : manifest.cover?.variant ?? 'classic';
  const ambient = ov.ambient && AMBIENT_EFFECTS.includes(ov.ambient) ? ov.ambient : manifest.ambient ?? 'none';
  const guestNames = data.features?.guestNames === true && Array.isArray(data.guests) && data.guests.length > 0;

  return {
    data,
    opts: {
      preview,
      skipCover: !!opts.skipCover,
      adPlaceholder: !!opts.adPlaceholder,
      baseUrl: normalizeBaseUrl(opts.baseUrl),
      platformUrl: normalizeBaseUrl(opts.platformUrl) ?? DEFAULT_PLATFORM_URL,
    },
    manifest,
    groom,
    bride,
    date,
    lunar: manualLunar || (dateMs === null ? '' : autoLunar(dateMs)),
    lunarOf,
    coverVariant: COVER_VARIANTS.includes(coverVariant) ? coverVariant : 'classic',
    ambient: AMBIENT_EFFECTS.includes(ambient) ? ambient : 'none',
    guestNames,
    countdownTarget,
    events,
    sessions,
    gallery,
    mediaUrl: (url) => sanitizeMediaUrl(url, policy),
  };
}
