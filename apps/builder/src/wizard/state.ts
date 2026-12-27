/**
 * State của wizard: reducer thuần (có test). Dữ liệu người dùng nhập là `EditableData`
 * = `InvitationData` bỏ các trường hệ thống (`plan`, `expiresAt`, `invitationCode`… do server điền).
 */
import type {
  BankAccount,
  CoupleInfo,
  EventKind,
  ImageRef,
  InvitationData,
  InvitationMedia,
  MusicInfo,
  PersonInfo,
  PhotoSession,
  WeddingEvent,
} from '@wedding/shared';
import { EVENT_KIND_LABELS, INVITATION_LIMITS, lunarTextFromIsoDate } from '@wedding/shared';
import { randomId } from '../lib/text';

export interface EditableData {
  template: string;
  palette?: string;
  couple: CoupleInfo;
  events: WeddingEvent[];
  media: InvitationMedia;
  gift: { bride?: BankAccount; groom?: BankAccount };
  thanks?: string;
  music?: MusicInfo;
  /** Tự động cuộn ngay khi khách mở thiệp. */
  autoScroll?: boolean;
}

/** 0–5: sáu bước nhập liệu; 6: Hoàn tất. */
export type StepIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export const LAST_STEP: StepIndex = 6;

export const STEPS: readonly { title: string; short: string }[] = [
  { title: 'Chọn mẫu thiệp', short: 'Mẫu' },
  { title: 'Cô dâu & chú rể', short: 'Đôi uyên ương' },
  { title: 'Sự kiện & địa điểm', short: 'Sự kiện' },
  { title: 'Hình ảnh', short: 'Hình ảnh' },
  { title: 'Hộp mừng cưới', short: 'Mừng cưới' },
  { title: 'Lời cảm ơn & nhạc', short: 'Lời cảm ơn' },
  { title: 'Hoàn tất', short: 'Hoàn tất' },
];

export interface WizardState {
  step: StepIndex;
  data: EditableData;
  /** Tăng mỗi lần dữ liệu đổi – dùng để tự lưu. */
  revision: number;
}

export type Who = 'bride' | 'groom';
export type PersonField = keyof PersonInfo;

export type WizardAction =
  | { type: 'load'; data: EditableData; step?: StepIndex }
  | { type: 'goto'; step: StepIndex }
  | { type: 'setTemplate'; template: string }
  | { type: 'setPalette'; palette: string }
  | { type: 'setPerson'; who: Who; field: PersonField; value: string }
  | { type: 'setCouple'; field: 'weddingDate' | 'lunarDate'; value: string }
  | { type: 'addEvent'; kind: EventKind }
  | { type: 'updateEvent'; id: string; patch: Partial<Omit<WeddingEvent, 'id'>> }
  | { type: 'removeEvent'; id: string }
  | { type: 'moveEvent'; id: string; dir: -1 | 1 }
  | { type: 'setHero'; image: ImageRef | undefined }
  /** Ảnh chia sẻ (og:image) – builder tự vẽ lúc bấm "Tạo thiệp". */
  | { type: 'setOg'; image: ImageRef | undefined }
  | { type: 'addSession' }
  | { type: 'updateSession'; index: number; patch: Partial<Pick<PhotoSession, 'title' | 'description'>> }
  | { type: 'removeSession'; index: number }
  | { type: 'moveSession'; index: number; dir: -1 | 1 }
  | { type: 'addSessionImage'; index: number; image: ImageRef }
  | { type: 'removeSessionImage'; index: number; url: string }
  | { type: 'addGalleryImage'; image: ImageRef }
  | { type: 'removeGalleryImage'; url: string }
  | { type: 'setGift'; who: Who; account: BankAccount | undefined }
  | { type: 'setThanks'; value: string }
  | { type: 'setMusic'; music: MusicInfo | undefined }
  | { type: 'setAutoScroll'; value: boolean };

export function emptyData(template = 'toi-gian'): EditableData {
  return {
    template,
    couple: {
      bride: { fullName: '', shortName: '' },
      groom: { fullName: '', shortName: '' },
      weddingDate: '',
    },
    events: [],
    media: { sessions: [], gallery: [] },
    gift: {},
  };
}

export function initialState(template?: string): WizardState {
  return { step: 0, data: emptyData(template), revision: 0 };
}

function move<T>(arr: readonly T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (i < 0 || j < 0 || j >= arr.length) return arr.slice();
  const out = arr.slice();
  [out[i], out[j]] = [out[j]!, out[i]!];
  return out;
}

function withData(s: WizardState, data: EditableData): WizardState {
  return { ...s, data, revision: s.revision + 1 };
}

/** Giờ mặc định cho sự kiện mới theo loại. */
const DEFAULT_TIME: Record<EventKind, string> = {
  gia_tien: '08:00',
  thanh_hon: '10:00',
  tiec_cuoi: '18:00',
  khac: '09:00',
};

export function newEvent(kind: EventKind, weddingDate: string, existing: readonly WeddingEvent[]): WeddingEvent {
  const base = kind.replace('_', '-');
  let id = base;
  while (existing.some((e) => e.id === id)) id = `${base}-${randomId(4)}`;
  const day = /^\d{4}-\d{2}-\d{2}/.exec(weddingDate)?.[0];
  return {
    id,
    kind,
    title: EVENT_KIND_LABELS[kind],
    startsAt: day ? `${day}T${DEFAULT_TIME[kind]}:00+07:00` : '',
    venueName: '',
    address: '',
  };
}

export function wizardReducer(s: WizardState, a: WizardAction): WizardState {
  const d = s.data;
  switch (a.type) {
    case 'load':
      return { step: a.step ?? s.step, data: a.data, revision: 0 };
    case 'goto':
      return { ...s, step: a.step };
    case 'setTemplate': {
      if (a.template === d.template) return s;
      const { palette: _drop, ...rest } = d;
      return withData(s, { ...rest, template: a.template });
    }
    case 'setPalette':
      return withData(s, { ...d, palette: a.palette });
    case 'setPerson':
      return withData(s, {
        ...d,
        couple: { ...d.couple, [a.who]: { ...d.couple[a.who], [a.field]: a.value } },
      });
    case 'setCouple': {
      const couple = { ...d.couple };
      if (a.field === 'lunarDate') {
        if (a.value) couple.lunarDate = a.value;
        else delete couple.lunarDate;
      } else {
        // Gợi ý ngày âm tự tính: chỉ ghi khi ô âm lịch đang trống hoặc vẫn là gợi ý của ngày cũ
        // (người dùng đã tự sửa thì giữ nguyên).
        const prevSuggestion = lunarTextFromIsoDate(couple.weddingDate);
        if (!couple.lunarDate || couple.lunarDate === prevSuggestion) {
          const next = lunarTextFromIsoDate(a.value);
          if (next) couple.lunarDate = next;
          else delete couple.lunarDate;
        }
        couple.weddingDate = a.value;
      }
      return withData(s, { ...d, couple });
    }
    case 'addEvent': {
      if (d.events.length >= INVITATION_LIMITS.events) return s;
      return withData(s, { ...d, events: [...d.events, newEvent(a.kind, d.couple.weddingDate, d.events)] });
    }
    case 'updateEvent':
      return withData(s, {
        ...d,
        events: d.events.map((e) => {
          if (e.id !== a.id) return e;
          const next = { ...e, ...a.patch } as WeddingEvent & Record<string, unknown>;
          // Trường tuỳ chọn để rỗng thì bỏ hẳn (validator coi '' của endsAt/mapsUrl là không có).
          for (const k of ['endsAt', 'mapsUrl'] as const) if (next[k] === '') delete next[k];
          return next;
        }),
      });
    case 'removeEvent':
      return withData(s, { ...d, events: d.events.filter((e) => e.id !== a.id) });
    case 'moveEvent':
      return withData(s, { ...d, events: move(d.events, d.events.findIndex((e) => e.id === a.id), a.dir) });
    case 'setOg': {
      const media = { ...d.media };
      if (a.image) media.og = a.image;
      else delete media.og;
      return withData(s, { ...d, media });
    }
    case 'setHero': {
      const media = { ...d.media };
      if (a.image) media.hero = a.image;
      else delete media.hero;
      return withData(s, { ...d, media });
    }
    case 'addSession': {
      if (d.media.sessions.length >= INVITATION_LIMITS.sessions) return s;
      const title = d.media.sessions.length === 0 ? 'Lễ ăn hỏi' : d.media.sessions.length === 1 ? 'Pre-wedding' : '';
      return withData(s, { ...d, media: { ...d.media, sessions: [...d.media.sessions, { title, images: [] }] } });
    }
    case 'updateSession':
      return withData(s, {
        ...d,
        media: {
          ...d.media,
          sessions: d.media.sessions.map((x, i) => {
            if (i !== a.index) return x;
            const next: PhotoSession = { ...x, ...a.patch };
            if (!next.description) delete next.description;
            return next;
          }),
        },
      });
    case 'removeSession':
      return withData(s, { ...d, media: { ...d.media, sessions: d.media.sessions.filter((_, i) => i !== a.index) } });
    case 'moveSession':
      return withData(s, { ...d, media: { ...d.media, sessions: move(d.media.sessions, a.index, a.dir) } });
    case 'addSessionImage':
      return withData(s, {
        ...d,
        media: {
          ...d.media,
          sessions: d.media.sessions.map((x, i) => (i === a.index ? { ...x, images: [...x.images, a.image] } : x)),
        },
      });
    case 'removeSessionImage':
      return withData(s, {
        ...d,
        media: {
          ...d.media,
          sessions: d.media.sessions.map((x, i) =>
            i === a.index ? { ...x, images: x.images.filter((img) => img.url !== a.url) } : x,
          ),
        },
      });
    case 'addGalleryImage':
      return withData(s, { ...d, media: { ...d.media, gallery: [...d.media.gallery, a.image] } });
    case 'removeGalleryImage':
      return withData(s, { ...d, media: { ...d.media, gallery: d.media.gallery.filter((img) => img.url !== a.url) } });
    case 'setGift': {
      const gift = { ...d.gift };
      if (a.account) gift[a.who] = a.account;
      else delete gift[a.who];
      return withData(s, { ...d, gift });
    }
    case 'setThanks': {
      const next = { ...d };
      if (a.value) next.thanks = a.value;
      else delete next.thanks;
      return withData(s, next);
    }
    case 'setMusic': {
      const next = { ...d };
      if (a.music) next.music = a.music;
      else delete next.music;
      return withData(s, next);
    }
    case 'setAutoScroll': {
      const next = { ...d };
      if (a.value) next.autoScroll = true;
      else delete next.autoScroll;
      return withData(s, next);
    }
    default:
      return s;
  }
}

// ---------------------------------------------------------------------------
// Selectors
// ---------------------------------------------------------------------------

export function sessionImageCount(d: EditableData): number {
  return d.media.sessions.reduce((n, x) => n + x.images.length, 0);
}

export function totalImages(d: EditableData): number {
  return (d.media.hero ? 1 : 0) + sessionImageCount(d) + d.media.gallery.length;
}

export interface ImageLimits {
  sessions: number;
  gallery: number;
}

/** Còn thêm được bao nhiêu ảnh vào session / gallery (theo manifest mẫu và tổng 30). */
export function remainingSlots(d: EditableData, limits: ImageLimits): { sessions: number; gallery: number; total: number } {
  const total = Math.max(0, INVITATION_LIMITS.totalImages - totalImages(d));
  return {
    sessions: Math.max(0, Math.min(limits.sessions - sessionImageCount(d), total)),
    gallery: Math.max(0, Math.min(limits.gallery - d.media.gallery.length, total)),
    total,
  };
}

// ---------------------------------------------------------------------------
// Chuyển đổi dữ liệu
// ---------------------------------------------------------------------------

function isEmptyAccount(a: BankAccount | undefined): boolean {
  return !a || (!a.accountNumber.trim() && !a.accountName.trim() && !a.bankBin);
}

/** Dữ liệu gửi `PUT /drafts/:code`: bỏ tài khoản mừng cưới rỗng. */
export function toDraftPayload(d: EditableData): Partial<InvitationData> {
  const gift: EditableData['gift'] = {};
  if (!isEmptyAccount(d.gift.bride)) gift.bride = d.gift.bride;
  if (!isEmptyAccount(d.gift.groom)) gift.groom = d.gift.groom;
  return { ...d, gift };
}

/** Đọc `data` từ `GET /drafts/:code` (có thể thiếu trường) thành EditableData đầy đủ. */
export function fromServerData(raw: Partial<InvitationData> | undefined, fallbackTemplate = 'toi-gian'): EditableData {
  const base = emptyData(raw?.template || fallbackTemplate);
  if (!raw) return base;
  const out: EditableData = {
    template: raw.template || base.template,
    couple: {
      bride: { ...base.couple.bride, ...raw.couple?.bride },
      groom: { ...base.couple.groom, ...raw.couple?.groom },
      weddingDate: raw.couple?.weddingDate ?? '',
    },
    events: Array.isArray(raw.events) ? raw.events : [],
    media: {
      sessions: Array.isArray(raw.media?.sessions) ? raw.media.sessions.map((x) => ({ ...x, images: x.images ?? [] })) : [],
      gallery: Array.isArray(raw.media?.gallery) ? raw.media.gallery : [],
    },
    gift: { ...raw.gift },
  };
  if (raw.couple?.lunarDate) out.couple.lunarDate = raw.couple.lunarDate;
  if (raw.palette) out.palette = raw.palette;
  if (raw.media?.hero) out.media.hero = raw.media.hero;
  if (raw.media?.og) out.media.og = raw.media.og;
  if (raw.thanks) out.thanks = raw.thanks;
  if (raw.music) out.music = raw.music;
  if (raw.autoScroll === true) out.autoScroll = true;
  return out;
}

/**
 * Dữ liệu cho `render()` xem trước: điền trường hệ thống, tên giữ chỗ khi còn trống,
 * và đổi URL ảnh/nhạc qua `resolveUrl` (blob: của ảnh vừa upload, hoặc origin của thiệp).
 */
export function toPreviewData(
  d: EditableData,
  opts: { code?: string; resolveUrl?: (url: string) => string; now?: number } = {},
): InvitationData {
  const r = opts.resolveUrl ?? ((u: string) => u);
  const img = (x: ImageRef): ImageRef => ({ ...x, url: r(x.url) });
  const person = (p: PersonInfo, placeholder: string): PersonInfo => ({
    ...p,
    fullName: p.fullName.trim() || placeholder,
    shortName: p.shortName.trim() || p.fullName.trim().split(/\s+/).pop() || placeholder,
  });
  const payload = toDraftPayload(d);
  const now = opts.now ?? Date.now();
  const data: InvitationData = {
    ...(payload as EditableData),
    couple: { ...d.couple, bride: person(d.couple.bride, 'Cô dâu'), groom: person(d.couple.groom, 'Chú rể') },
    media: {
      ...(d.media.hero ? { hero: img(d.media.hero) } : {}),
      sessions: d.media.sessions.map((x) => ({ ...x, images: x.images.map(img) })),
      gallery: d.media.gallery.map(img),
    },
    plan: 'free',
    expiresAt: new Date(now + 10 * 86400_000).toISOString(),
    invitationCode: opts.code || 'xem-truoc',
  };
  if (d.music) data.music = { ...d.music, url: r(d.music.url) };
  return data;
}

// ---------------------------------------------------------------------------
// Lỗi validate → bước
// ---------------------------------------------------------------------------

/** Bước chứa trường theo đường dẫn lỗi của `validateInvitationData`, vd `couple.bride.fullName` → 1. */
export function stepForPath(path: string): StepIndex {
  if (path.startsWith('template') || path.startsWith('palette')) return 0;
  if (path.startsWith('couple')) return 1;
  if (path.startsWith('events')) return 2;
  if (path.startsWith('media')) return 3;
  if (path.startsWith('gift')) return 4;
  if (path.startsWith('thanks') || path.startsWith('music') || path.startsWith('autoScroll')) return 5;
  return 6;
}

const FIELD_LABELS: Record<string, string> = {
  fullName: 'họ tên',
  shortName: 'tên gọi',
  father: 'tên bố',
  mother: 'tên mẹ',
  address: 'địa chỉ',
  weddingDate: 'ngày cưới',
  lunarDate: 'ngày âm lịch',
  startsAt: 'giờ bắt đầu',
  endsAt: 'giờ kết thúc',
  venueName: 'tên địa điểm',
  mapsUrl: 'link Google Maps',
  title: 'tiêu đề',
  description: 'mô tả',
  bankBin: 'ngân hàng',
  bankName: 'ngân hàng',
  accountNumber: 'số tài khoản',
  accountName: 'tên chủ tài khoản',
  url: 'đường dẫn',
  thanks: 'lời cảm ơn',
  autoScroll: 'tự động cuộn',
};

/** Thông báo của validator nghe kỹ thuật → lời thường. */
const MESSAGES: Record<string, string> = {
  'ngày giờ ISO không hợp lệ': 'chưa chọn hoặc không hợp lệ',
  'phải là YYYY-MM-DD hoặc ngày giờ ISO': 'không hợp lệ',
  'URL phải là https:// hoặc bắt đầu bằng /media/': 'đường dẫn không hợp lệ',
};

/** "couple.bride.fullName: bắt buộc" → { step: 1, text: "Cô dâu – họ tên: bắt buộc" }. */
export function humanizeValidationError(err: string): { step: StepIndex; text: string } {
  const idx = err.indexOf(': ');
  const path = idx >= 0 ? err.slice(0, idx) : err;
  const msg = idx >= 0 ? err.slice(idx + 2) : '';
  const parts = path.split('.');
  const field = parts[parts.length - 1]!.replace(/\[\d+\]$/, '');
  let who = '';
  if (path.startsWith('couple.bride') || path.startsWith('gift.bride')) who = 'Cô dâu';
  else if (path.startsWith('couple.groom') || path.startsWith('gift.groom')) who = 'Chú rể';
  const ev = /^events\[(\d+)\]/.exec(path);
  if (ev) who = `Sự kiện ${Number(ev[1]) + 1}`;
  const ses = /^media\.sessions\[(\d+)\]/.exec(path);
  if (ses) who = `Album ${Number(ses[1]) + 1}`;
  if (path.startsWith('gift.')) who = `Tài khoản ${who.toLowerCase()}`;
  if (path.startsWith('music')) who = 'Nhạc nền';
  const label = FIELD_LABELS[field] ?? (path === 'media' ? 'ảnh' : field);
  const nice = MESSAGES[msg] ?? msg;
  const text = `${who ? `${who} – ` : ''}${label}${nice ? `: ${nice}` : ''}`;
  return { step: stepForPath(path), text: text.charAt(0).toUpperCase() + text.slice(1) };
}
