/**
 * HỢP ĐỒNG DỮ LIỆU CỦA MỘT THIỆP (`InvitationData`).
 *
 * Đây là JSON mà wizard gửi lên API, API lưu vào D1/R2, và Queue consumer đưa vào
 * `render()` của `@wedding/templates` để sinh `sites/<mã>/index.html`.
 * Wizard cũng gọi `render()` trực tiếp trên trình duyệt để xem trước.
 *
 * Quy ước chung:
 * - Mọi chuỗi đều là văn bản thuần (KHÔNG phải HTML). Renderer luôn escape khi xuất.
 * - Ngày giờ dạng ISO 8601. Giờ sự kiện hiểu theo giờ Việt Nam (Asia/Ho_Chi_Minh, UTC+7,
 *   không có giờ mùa hè). `validateInvitationData` tự gắn `+07:00` nếu chuỗi thiếu múi giờ.
 * - URL ảnh/nhạc chỉ được là `https://…` hoặc đường dẫn tương đối bắt đầu bằng `/media/`
 *   (do site-worker phục vụ từ R2) – chặn `javascript:`, `data:`… khi publish.
 * - Thay đổi type này là thay đổi hợp đồng: chỉ THÊM trường tuỳ chọn, không đổi nghĩa trường cũ.
 */
import { isValidInvitationCode } from './host';
import type { InvitationPlan } from './invitation';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Ảnh đã upload lên R2. */
export interface ImageRef {
  /** Khoá object trong R2, ví dụ `media/<mã>/hero-ab12.webp`. Dùng để dọn file khi xoá thiệp. */
  key: string;
  /** URL hiển thị: `https://…` hoặc `/media/…`. */
  url: string;
  /** Kích thước thật (px) sau khi nén – giúp trình duyệt giữ chỗ, tránh giật layout. */
  width?: number;
  height?: number;
  /** Mô tả ảnh cho trình đọc màn hình. Bỏ trống thì renderer tự đặt mô tả chung. */
  alt?: string;
}

/** Thông tin một người (cô dâu hoặc chú rể) và gia đình. */
export interface PersonInfo {
  /** Họ tên đầy đủ, ví dụ "Nguyễn Văn Minh". Bắt buộc. */
  fullName: string;
  /** Tên gọi hiển thị lớn trên thiệp, ví dụ "Minh". Bỏ trống thì lấy từ cuối của `fullName`. */
  shortName: string;
  /** Họ tên bố (không kèm "Ông"). */
  father?: string;
  /** Họ tên mẹ (không kèm "Bà"). */
  mother?: string;
  /** Địa chỉ nhà (nhà trai / nhà gái). */
  address?: string;
}

export interface CoupleInfo {
  bride: PersonInfo;
  groom: PersonInfo;
  /**
   * Ngày cưới (dương lịch). `YYYY-MM-DD` hoặc ngày giờ ISO đầy đủ.
   * Đếm ngược tới giờ này (nếu có giờ), nếu không thì tới sự kiện sớm nhất, nếu không nữa
   * thì tới 00:00 giờ VN của ngày đó.
   */
  weddingDate: string;
  /** Ngày âm lịch, văn bản tự do, ví dụ "18 tháng Chạp năm Bính Ngọ". */
  lunarDate?: string;
}

export type EventKind = 'gia_tien' | 'thanh_hon' | 'tiec_cuoi' | 'khac';

export const EVENT_KINDS: readonly EventKind[] = ['gia_tien', 'thanh_hon', 'tiec_cuoi', 'khac'];

/** Nhãn mặc định khi `title` để trống. */
export const EVENT_KIND_LABELS: Readonly<Record<EventKind, string>> = {
  gia_tien: 'Lễ gia tiên',
  thanh_hon: 'Lễ thành hôn',
  tiec_cuoi: 'Tiệc cưới',
  khac: 'Sự kiện',
};

/** Một mốc trong lịch trình ngày cưới. */
export interface WeddingEvent {
  /** Định danh ổn định trong thiệp (dùng làm UID của file .ics). `[a-z0-9-]`, ≤ 40 ký tự. */
  id: string;
  kind: EventKind;
  /** Tên hiển thị, ví dụ "Lễ vu quy". Rỗng → dùng `EVENT_KIND_LABELS[kind]`. */
  title: string;
  /** Giờ bắt đầu, ISO 8601 có múi giờ, ví dụ `2027-01-16T10:00:00+07:00`. */
  startsAt: string;
  /** Giờ kết thúc (tuỳ chọn). Bỏ trống → file .ics dùng startsAt + 2 giờ. */
  endsAt?: string;
  /** Tên địa điểm / nhà hàng / "Tư gia nhà gái". */
  venueName: string;
  /** Địa chỉ đầy đủ. */
  address: string;
  /** Link Google Maps (https). Ưu tiên hơn toạ độ và địa chỉ khi tạo nút "Chỉ đường". */
  mapsUrl?: string;
  lat?: number;
  lng?: number;
  /** Ẩn nút "Chỉ đường" và "Thêm vào lịch" (ví dụ lễ tại tư gia chỉ người nhà dự). */
  hideActions?: boolean;
}

/** Một "session" ảnh phụ: lễ ăn hỏi, pre-wedding… */
export interface PhotoSession {
  title: string;
  description?: string;
  /** Ảnh đầu tiên là ảnh bìa của session. */
  images: ImageRef[];
}

export interface InvitationMedia {
  /** Ảnh cưới chính. Không có → template hiện khối màu thay thế. */
  hero?: ImageRef;
  sessions: PhotoSession[];
  gallery: ImageRef[];
  /**
   * Ảnh chia sẻ mạng xã hội (og:image) 1200×630 JPEG, do builder/script vẽ từ mẫu + bảng màu
   * (`@wedding/templates` `src/og/`). Không tính vào giới hạn ảnh. Không có → dùng `hero`.
   */
  og?: ImageRef;
}

/** Tài khoản nhận mừng cưới. QR VietQR được SINH từ dữ liệu này (không nhận ảnh QR upload). */
export interface BankAccount {
  /** BIN 6 số của ngân hàng (xem `VIETQR_BANKS`). */
  bankBin: string;
  /** Tên ngân hàng hiển thị, ví dụ "Vietcombank". */
  bankName: string;
  /** Số tài khoản, chỉ gồm chữ số. */
  accountNumber: string;
  /** Tên chủ tài khoản (nên in hoa không dấu như trên app ngân hàng). */
  accountName: string;
}

export interface GiftInfo {
  bride?: BankAccount;
  groom?: BankAccount;
}

export interface MusicInfo {
  /** URL file nhạc (`https://…` hoặc `/media/…`). Chỉ phát sau khi khách bấm "Mở thiệp". */
  url: string;
  title?: string;
  /** `library`: nhạc không bản quyền của nền tảng; `upload`: người dùng tự upload (đã tick xác nhận quyền). */
  source: 'library' | 'upload';
}

/** Một khách mời có tên riêng: link `?g=<code>` hiện "Thân gửi <name>" ở màn mở thiệp. */
export interface GuestEntry {
  /** Mã ngắn trên link, `[a-z0-9]{3,12}`, duy nhất trong thiệp. */
  code: string;
  /** Tên hiển thị (văn bản thuần), ví dụ "Anh Tuấn và gia đình". */
  name: string;
}

/**
 * Cờ bật tính năng theo thiệp.
 *
 * `guestNames` – tên khách mời riêng. **Đang ẩn**: sẽ bán như tuỳ chọn trả phí. Cho tới khi có gói
 * đó, API luôn ép `guestNames: false` và bỏ `guests` khi publish/build (xem `apps/api/src/drafts.ts`).
 */
export interface InvitationFeatures {
  guestNames?: boolean;
}

export interface InvitationData {
  /** Id mẫu, ví dụ `toi-gian` (xem `listTemplates()` của `@wedding/templates`). */
  template: string;
  /** Id bảng màu trong `manifest.palettes` của mẫu. Bỏ trống/không khớp → bảng màu mặc định. */
  palette?: string;
  couple: CoupleInfo;
  /** Lịch trình, tối đa `INVITATION_LIMITS.events` mục. Renderer sắp theo `startsAt`. */
  events: WeddingEvent[];
  media: InvitationMedia;
  gift: GiftInfo;
  /** Lời cảm ơn (văn bản thuần, xuống dòng được giữ). */
  thanks?: string;
  music?: MusicInfo;
  /** Tự cuộn thiệp từ từ ngay khi khách mở (nút cuộn luôn có; đây chỉ là trạng thái ban đầu). Mặc định tắt. */
  autoScroll?: boolean;
  plan: InvitationPlan;
  /** Thời điểm hết hạn, ISO 8601. */
  expiresAt: string;
  /** Mã thiệp = subdomain, ví dụ `lan-minh`. */
  invitationCode: string;
  /** GA4 measurement id `G-XXXXXXX` của nền tảng. Bỏ trống → không nạp gtag. */
  ga4MeasurementId?: string;
  /** AdSense client `ca-pub-…` của nền tảng (chỉ gói free). Thiếu → không có banner quảng cáo. */
  adsenseClientId?: string;
  /** Mã ad unit (data-ad-slot, chỉ gồm số) của banner cuối thiệp. Cần đi cùng `adsenseClientId`. */
  adsenseSlotId?: string;
  /** Cờ tính năng (mặc định tắt hết). */
  features?: InvitationFeatures;
  /** Danh sách khách mời có tên riêng (chỉ dùng khi `features.guestNames === true`). Tối đa 300. */
  guests?: GuestEntry[];
}

// ---------------------------------------------------------------------------
// Giới hạn
// ---------------------------------------------------------------------------

export const INVITATION_LIMITS = {
  /** Tổng số ảnh (hero + sessions + gallery). */
  totalImages: 30,
  events: 8,
  sessions: 6,
  fullName: 60,
  shortName: 30,
  parentName: 60,
  address: 200,
  lunarDate: 60,
  eventTitle: 60,
  venueName: 120,
  sessionTitle: 60,
  sessionDescription: 500,
  thanks: 1500,
  alt: 150,
  musicTitle: 100,
  bankName: 60,
  accountName: 60,
  url: 2048,
  key: 300,
  id: 40,
  guests: 300,
  guestName: 80,
} as const;

/** Mã khách mời trên link `?g=`. */
export const GUEST_CODE_RE = /^[a-z0-9]{3,12}$/;

// ---------------------------------------------------------------------------
// Kiểm tra URL / ngày giờ (dùng chung với renderer)
// ---------------------------------------------------------------------------

/**
 * URL ảnh/nhạc an toàn để publish: `https://<host>/…` hoặc `/media/…`.
 * Chặn khoảng trắng, ký tự điều khiển, dấu nháy, `<>`, `\` và segment `..`.
 */
export function isSafeMediaUrl(url: string): boolean {
  if (typeof url !== 'string' || url.length === 0 || url.length > INVITATION_LIMITS.url) return false;
  // eslint-disable-next-line no-control-regex
  if (/[\s\u0000-\u001f\u007f"'<>\\`]/.test(url)) return false;
  if (url.startsWith('/media/')) {
    return !url.split(/[/?#]/).includes('..') && /^\/media\/[A-Za-z0-9._~\-/%?=&]+$/.test(url);
  }
  return isHttpsUrl(url);
}

/** URL tuyệt đối dùng giao thức https và có hostname. */
export function isHttpsUrl(url: string): boolean {
  if (typeof url !== 'string' || url.length > INVITATION_LIMITS.url) return false;
  // eslint-disable-next-line no-control-regex
  if (/[\s\u0000-\u001f\u007f"'<>\\`]/.test(url)) return false;
  // Không dùng `URL` để giữ code thuần ES (chạy giống nhau ở Worker, trình duyệt, Node).
  return /^https:\/\/(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}(?::\d{1,5})?(?:[/?#][^\s]*)?$/i.test(url);
}

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATETIME_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})?$/;

function isRealDate(y: number, m: number, d: number): boolean {
  if (m < 1 || m > 12 || d < 1) return false;
  const dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return d <= dim;
}

/** `YYYY-MM-DD` hợp lệ (có kiểm tra ngày tồn tại). */
export function isIsoDate(value: string): boolean {
  const m = DATE_RE.exec(value);
  return !!m && isRealDate(Number(m[1]), Number(m[2]), Number(m[3]));
}

/**
 * Chuẩn hoá ngày giờ ISO: thiếu múi giờ → gắn `+07:00` (giờ VN).
 * Trả `null` nếu không hợp lệ.
 */
export function normalizeIsoDateTime(value: string): string | null {
  const m = DATETIME_RE.exec(value);
  if (!m) return null;
  if (!isRealDate(Number(m[1]), Number(m[2]), Number(m[3]))) return null;
  if (Number(m[4]) > 23 || Number(m[5]) > 59 || Number(m[6] ?? 0) > 59) return null;
  const out = m[7] ? value : `${value}+07:00`;
  return Number.isFinite(Date.parse(out)) ? out : null;
}

const GA4_RE = /^G-[A-Z0-9]{4,20}$/;
const ADSENSE_RE = /^ca-pub-\d{10,20}$/;
const ADSENSE_SLOT_RE = /^\d{6,20}$/;
const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;
const DIGITS_RE = /^\d+$/;

// ---------------------------------------------------------------------------
// Validator viết tay
// ---------------------------------------------------------------------------

export type ValidationResult<T> = { ok: true; data: T } | { ok: false; errors: string[] };

type Obj = Record<string, unknown>;

function isObj(v: unknown): v is Obj {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

class Checker {
  errors: string[] = [];

  err(path: string, msg: string): void {
    this.errors.push(`${path}: ${msg}`);
  }

  /** Chuỗi bắt buộc (sau trim không rỗng). */
  reqStr(o: Obj, key: string, path: string, max: number): string {
    const v = o[key];
    if (typeof v !== 'string' || v.trim() === '') {
      this.err(`${path}.${key}`, 'bắt buộc');
      return '';
    }
    return this.limit(v.trim(), `${path}.${key}`, max);
  }

  /** Chuỗi tuỳ chọn: thiếu/rỗng → undefined. */
  optStr(o: Obj, key: string, path: string, max: number): string | undefined {
    const v = o[key];
    if (v === undefined || v === null) return undefined;
    if (typeof v !== 'string') {
      this.err(`${path}.${key}`, 'phải là chuỗi');
      return undefined;
    }
    const t = v.trim();
    return t === '' ? undefined : this.limit(t, `${path}.${key}`, max);
  }

  /** Chuỗi cho phép rỗng (mặc định ''). */
  str(o: Obj, key: string, path: string, max: number): string {
    return this.optStr(o, key, path, max) ?? '';
  }

  limit(s: string, path: string, max: number): string {
    if (s.length > max) this.err(path, `tối đa ${max} ký tự`);
    return s;
  }

  optNum(o: Obj, key: string, path: string, min: number, max: number): number | undefined {
    const v = o[key];
    if (v === undefined || v === null) return undefined;
    if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) {
      this.err(`${path}.${key}`, `phải là số trong khoảng ${min}…${max}`);
      return undefined;
    }
    return v;
  }

  arr(o: Obj, key: string, path: string): unknown[] {
    const v = o[key];
    if (v === undefined || v === null) return [];
    if (!Array.isArray(v)) {
      this.err(`${path}.${key}`, 'phải là mảng');
      return [];
    }
    return v;
  }

  obj(o: Obj, key: string, path: string, required: boolean): Obj | undefined {
    const v = o[key];
    if (v === undefined || v === null) {
      if (required) this.err(`${path}.${key}`, 'bắt buộc');
      return undefined;
    }
    if (!isObj(v)) {
      this.err(`${path}.${key}`, 'phải là object');
      return undefined;
    }
    return v;
  }

  mediaUrl(v: unknown, path: string): string {
    if (typeof v !== 'string' || !isSafeMediaUrl(v.trim())) {
      this.err(path, 'URL phải là https:// hoặc bắt đầu bằng /media/');
      return '';
    }
    return v.trim();
  }

  image(v: unknown, path: string): ImageRef | undefined {
    if (!isObj(v)) {
      this.err(path, 'ảnh phải là object { key, url }');
      return undefined;
    }
    const img: ImageRef = {
      key: this.reqStr(v, 'key', path, INVITATION_LIMITS.key),
      url: this.mediaUrl(v.url, `${path}.url`),
    };
    const width = this.optNum(v, 'width', path, 1, 20000);
    const height = this.optNum(v, 'height', path, 1, 20000);
    const alt = this.optStr(v, 'alt', path, INVITATION_LIMITS.alt);
    if (width !== undefined) img.width = Math.round(width);
    if (height !== undefined) img.height = Math.round(height);
    if (alt !== undefined) img.alt = alt;
    return img;
  }
}

function person(c: Checker, o: Obj | undefined, path: string): PersonInfo {
  if (!o) return { fullName: '', shortName: '' };
  const L = INVITATION_LIMITS;
  const fullName = c.reqStr(o, 'fullName', path, L.fullName);
  let shortName = c.optStr(o, 'shortName', path, L.shortName);
  if (!shortName) shortName = fullName.split(/\s+/).pop() ?? '';
  const p: PersonInfo = { fullName, shortName };
  const father = c.optStr(o, 'father', path, L.parentName);
  const mother = c.optStr(o, 'mother', path, L.parentName);
  const address = c.optStr(o, 'address', path, L.address);
  if (father) p.father = father;
  if (mother) p.mother = mother;
  if (address) p.address = address;
  return p;
}

function bankAccount(c: Checker, o: Obj | undefined, path: string): BankAccount | undefined {
  if (!o) return undefined;
  const L = INVITATION_LIMITS;
  const bankBin = typeof o.bankBin === 'string' ? o.bankBin.trim() : '';
  if (!/^\d{6}$/.test(bankBin)) c.err(`${path}.bankBin`, 'phải gồm đúng 6 chữ số');
  const accountNumber = typeof o.accountNumber === 'string' ? o.accountNumber.replace(/[\s.-]/g, '') : '';
  if (!DIGITS_RE.test(accountNumber) || accountNumber.length < 4 || accountNumber.length > 19) {
    c.err(`${path}.accountNumber`, 'chỉ gồm chữ số, dài 4–19 ký tự');
  }
  return {
    bankBin,
    bankName: c.reqStr(o, 'bankName', path, L.bankName),
    accountNumber,
    accountName: c.reqStr(o, 'accountName', path, L.accountName),
  };
}

function event(c: Checker, v: unknown, path: string): WeddingEvent | undefined {
  if (!isObj(v)) {
    c.err(path, 'phải là object');
    return undefined;
  }
  const L = INVITATION_LIMITS;
  const id = typeof v.id === 'string' ? v.id.trim() : '';
  if (!SLUG_RE.test(id)) c.err(`${path}.id`, 'chỉ gồm a-z, 0-9, "-" (1–40 ký tự)');
  const kind = v.kind as EventKind;
  if (!EVENT_KINDS.includes(kind)) c.err(`${path}.kind`, `phải là một trong ${EVENT_KINDS.join(', ')}`);
  const startsRaw = typeof v.startsAt === 'string' ? v.startsAt.trim() : '';
  const startsAt = normalizeIsoDateTime(startsRaw);
  if (!startsAt) c.err(`${path}.startsAt`, 'ngày giờ ISO không hợp lệ');
  const ev: WeddingEvent = {
    id,
    kind,
    title: c.str(v, 'title', path, L.eventTitle),
    startsAt: startsAt ?? '',
    venueName: c.reqStr(v, 'venueName', path, L.venueName),
    address: c.reqStr(v, 'address', path, L.address),
  };
  if (v.endsAt !== undefined && v.endsAt !== null && v.endsAt !== '') {
    const endsAt = typeof v.endsAt === 'string' ? normalizeIsoDateTime(v.endsAt.trim()) : null;
    if (!endsAt) c.err(`${path}.endsAt`, 'ngày giờ ISO không hợp lệ');
    else if (startsAt && Date.parse(endsAt) <= Date.parse(startsAt)) c.err(`${path}.endsAt`, 'phải sau startsAt');
    else ev.endsAt = endsAt;
  }
  if (v.mapsUrl !== undefined && v.mapsUrl !== null && v.mapsUrl !== '') {
    if (typeof v.mapsUrl !== 'string' || !isHttpsUrl(v.mapsUrl.trim())) c.err(`${path}.mapsUrl`, 'phải là URL https');
    else ev.mapsUrl = v.mapsUrl.trim();
  }
  const lat = c.optNum(v, 'lat', path, -90, 90);
  const lng = c.optNum(v, 'lng', path, -180, 180);
  if ((lat === undefined) !== (lng === undefined)) c.err(path, 'cần cả lat và lng');
  else if (lat !== undefined && lng !== undefined) {
    ev.lat = lat;
    ev.lng = lng;
  }
  if (v.hideActions !== undefined && v.hideActions !== null) {
    if (typeof v.hideActions !== 'boolean') c.err(`${path}.hideActions`, 'phải là true/false');
    else if (v.hideActions) ev.hideActions = true;
  }
  return ev;
}

/**
 * Kiểm tra và chuẩn hoá dữ liệu thiệp từ JSON không tin cậy.
 *
 * - Chỉ giữ các trường đã biết (bỏ trường lạ), trim chuỗi, gắn `+07:00` cho giờ thiếu múi giờ,
 *   bỏ dấu cách/chấm/gạch trong số tài khoản, tự sinh `shortName` nếu trống.
 * - Trường hệ thống bắt buộc: `template`, `plan`, `expiresAt`, `invitationCode`.
 * - Nội dung bắt buộc: họ tên cô dâu, họ tên chú rể, ngày cưới. Mọi khối khác tuỳ chọn;
 *   `events`, `media.sessions`, `media.gallery`, `gift` thiếu thì thành rỗng.
 * - Tổng ảnh ≤ 30; URL ảnh/nhạc chỉ `https://` hoặc `/media/`.
 *
 * Lỗi trả về dạng `"<đường dẫn>: <thông báo tiếng Việt>"`, ví dụ `"couple.bride.fullName: bắt buộc"`.
 */
export function validateInvitationData(input: unknown): ValidationResult<InvitationData> {
  const c = new Checker();
  const L = INVITATION_LIMITS;
  if (!isObj(input)) return { ok: false, errors: ['$: dữ liệu phải là object'] };
  const root = '$';

  const template = typeof input.template === 'string' ? input.template.trim() : '';
  if (!SLUG_RE.test(template)) c.err('template', 'bắt buộc, dạng a-z0-9-');

  let palette: string | undefined;
  if (input.palette !== undefined && input.palette !== null && input.palette !== '') {
    if (typeof input.palette !== 'string' || !SLUG_RE.test(input.palette)) c.err('palette', 'dạng a-z0-9-');
    else palette = input.palette;
  }

  // couple
  const coupleObj = c.obj(input, 'couple', root, true);
  const bride = person(c, coupleObj ? c.obj(coupleObj, 'bride', 'couple', true) : undefined, 'couple.bride');
  const groom = person(c, coupleObj ? c.obj(coupleObj, 'groom', 'couple', true) : undefined, 'couple.groom');
  let weddingDate = '';
  if (coupleObj) {
    const raw = typeof coupleObj.weddingDate === 'string' ? coupleObj.weddingDate.trim() : '';
    if (isIsoDate(raw)) weddingDate = raw;
    else {
      const dt = raw ? normalizeIsoDateTime(raw) : null;
      if (dt) weddingDate = dt;
      else c.err('couple.weddingDate', raw ? 'phải là YYYY-MM-DD hoặc ngày giờ ISO' : 'bắt buộc');
    }
  }
  const couple: CoupleInfo = { bride, groom, weddingDate };
  if (coupleObj) {
    const lunar = c.optStr(coupleObj, 'lunarDate', 'couple', L.lunarDate);
    if (lunar) couple.lunarDate = lunar;
  }

  // events
  const rawEvents = c.arr(input, 'events', root);
  if (rawEvents.length > L.events) c.err('events', `tối đa ${L.events} sự kiện`);
  const events: WeddingEvent[] = [];
  const ids = new Set<string>();
  rawEvents.slice(0, L.events).forEach((v, i) => {
    const ev = event(c, v, `events[${i}]`);
    if (!ev) return;
    if (ids.has(ev.id)) c.err(`events[${i}].id`, 'bị trùng');
    ids.add(ev.id);
    events.push(ev);
  });

  // media
  const mediaObj = c.obj(input, 'media', root, false) ?? {};
  const media: InvitationMedia = { sessions: [], gallery: [] };
  let imageCount = 0;
  if (mediaObj.hero !== undefined && mediaObj.hero !== null) {
    const hero = c.image(mediaObj.hero, 'media.hero');
    if (hero) media.hero = hero;
    imageCount++;
  }
  if (mediaObj.og !== undefined && mediaObj.og !== null) {
    const og = c.image(mediaObj.og, 'media.og'); // không tính vào tổng ảnh
    if (og) media.og = og;
  }
  const rawSessions = c.arr(mediaObj, 'sessions', 'media');
  if (rawSessions.length > L.sessions) c.err('media.sessions', `tối đa ${L.sessions} session`);
  rawSessions.slice(0, L.sessions).forEach((v, i) => {
    const p = `media.sessions[${i}]`;
    if (!isObj(v)) return c.err(p, 'phải là object');
    const s: PhotoSession = {
      title: c.reqStr(v, 'title', p, L.sessionTitle),
      images: [],
    };
    const desc = c.optStr(v, 'description', p, L.sessionDescription);
    if (desc) s.description = desc;
    c.arr(v, 'images', p).forEach((img, j) => {
      imageCount++;
      if (imageCount > L.totalImages) return;
      const ref = c.image(img, `${p}.images[${j}]`);
      if (ref) s.images.push(ref);
    });
    media.sessions.push(s);
  });
  c.arr(mediaObj, 'gallery', 'media').forEach((img, i) => {
    imageCount++;
    if (imageCount > L.totalImages) return;
    const ref = c.image(img, `media.gallery[${i}]`);
    if (ref) media.gallery.push(ref);
  });
  if (imageCount > L.totalImages) c.err('media', `tối đa ${L.totalImages} ảnh (hiện có ${imageCount})`);

  // gift
  const giftObj = c.obj(input, 'gift', root, false) ?? {};
  const gift: GiftInfo = {};
  const gb = bankAccount(c, c.obj(giftObj, 'bride', 'gift', false), 'gift.bride');
  const gg = bankAccount(c, c.obj(giftObj, 'groom', 'gift', false), 'gift.groom');
  if (gb) gift.bride = gb;
  if (gg) gift.groom = gg;

  // music
  let music: MusicInfo | undefined;
  const musicObj = c.obj(input, 'music', root, false);
  if (musicObj) {
    const source = musicObj.source;
    if (source !== 'library' && source !== 'upload') c.err('music.source', 'phải là library hoặc upload');
    music = { url: c.mediaUrl(musicObj.url, 'music.url'), source: source === 'upload' ? 'upload' : 'library' };
    const title = c.optStr(musicObj, 'title', 'music', L.musicTitle);
    if (title) music.title = title;
  }

  // hệ thống
  const plan = input.plan;
  if (plan !== 'free' && plan !== 'paid') c.err('plan', 'phải là free hoặc paid');
  const expiresRaw = typeof input.expiresAt === 'string' ? input.expiresAt.trim() : '';
  const expiresAt = normalizeIsoDateTime(expiresRaw);
  if (!expiresAt) c.err('expiresAt', 'ngày giờ ISO không hợp lệ');
  const invitationCode = typeof input.invitationCode === 'string' ? input.invitationCode.trim() : '';
  if (!isValidInvitationCode(invitationCode)) c.err('invitationCode', 'mã thiệp không hợp lệ');

  const data: InvitationData = {
    template,
    couple,
    events,
    media,
    gift,
    plan: plan === 'paid' ? 'paid' : 'free',
    expiresAt: expiresAt ?? '',
    invitationCode,
  };
  if (palette) data.palette = palette;
  const thanks = c.optStr(input, 'thanks', root, L.thanks);
  if (thanks) data.thanks = thanks;
  if (music) data.music = music;
  if (input.autoScroll !== undefined && input.autoScroll !== null) {
    if (typeof input.autoScroll !== 'boolean') c.err('autoScroll', 'phải là true/false');
    else if (input.autoScroll) data.autoScroll = true;
  }
  if (input.ga4MeasurementId !== undefined && input.ga4MeasurementId !== null && input.ga4MeasurementId !== '') {
    if (typeof input.ga4MeasurementId !== 'string' || !GA4_RE.test(input.ga4MeasurementId)) {
      c.err('ga4MeasurementId', 'dạng G-XXXXXXX');
    } else data.ga4MeasurementId = input.ga4MeasurementId;
  }
  if (input.adsenseClientId !== undefined && input.adsenseClientId !== null && input.adsenseClientId !== '') {
    if (typeof input.adsenseClientId !== 'string' || !ADSENSE_RE.test(input.adsenseClientId)) {
      c.err('adsenseClientId', 'dạng ca-pub-<số>');
    } else data.adsenseClientId = input.adsenseClientId;
  }
  if (input.adsenseSlotId !== undefined && input.adsenseSlotId !== null && input.adsenseSlotId !== '') {
    if (typeof input.adsenseSlotId !== 'string' || !ADSENSE_SLOT_RE.test(input.adsenseSlotId)) {
      c.err('adsenseSlotId', 'chỉ gồm số');
    } else data.adsenseSlotId = input.adsenseSlotId;
  }

  // features / guests (tên khách mời riêng – tính năng ẩn)
  const featObj = c.obj(input, 'features', root, false);
  if (featObj) {
    const features: InvitationFeatures = {};
    if (featObj.guestNames !== undefined && featObj.guestNames !== null) {
      if (typeof featObj.guestNames !== 'boolean') c.err('features.guestNames', 'phải là true/false');
      else features.guestNames = featObj.guestNames;
    }
    data.features = features;
  }
  const rawGuests = c.arr(input, 'guests', root);
  if (rawGuests.length > L.guests) c.err('guests', `tối đa ${L.guests} khách`);
  if (input.guests !== undefined && input.guests !== null) {
    const guests: GuestEntry[] = [];
    const codes = new Set<string>();
    rawGuests.slice(0, L.guests).forEach((v, i) => {
      const p = `guests[${i}]`;
      if (!isObj(v)) return c.err(p, 'phải là object { code, name }');
      const code = typeof v.code === 'string' ? v.code.trim() : '';
      if (!GUEST_CODE_RE.test(code)) c.err(`${p}.code`, 'gồm 3–12 ký tự a-z, 0-9');
      else if (codes.has(code)) c.err(`${p}.code`, 'bị trùng');
      codes.add(code);
      guests.push({ code, name: c.reqStr(v, 'name', p, L.guestName) });
    });
    data.guests = guests;
  }

  return c.errors.length ? { ok: false, errors: c.errors } : { ok: true, data };
}

/** Đếm tổng số ảnh của thiệp (hero + sessions + gallery). */
export function countImages(media: InvitationMedia): number {
  return (media.hero ? 1 : 0) + media.sessions.reduce((n, s) => n + s.images.length, 0) + media.gallery.length;
}
