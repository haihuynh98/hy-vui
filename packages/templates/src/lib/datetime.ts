/**
 * Ngày giờ theo giờ Việt Nam (UTC+7, không có giờ mùa hè) – tính tay để không phụ thuộc
 * dữ liệu múi giờ của Intl (kết quả giống hệt nhau ở Worker, trình duyệt và Node).
 */
const VN_OFFSET_MS = 7 * 3600 * 1000;

export const WEEKDAYS_VI = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'] as const;

export interface VnDateParts {
  year: number;
  month: number;
  day: number;
  /** "Thứ Bảy", "Chủ Nhật"… */
  weekday: string;
  hour: number;
  minute: number;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Parse ISO: `YYYY-MM-DD` hiểu là 00:00 giờ VN; ngày giờ thiếu múi giờ cũng hiểu là giờ VN. */
export function parseVnDate(value: string | undefined): number | null {
  if (!value) return null;
  let v = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) v += 'T00:00:00+07:00';
  else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(v)) v += '+07:00';
  const ms = Date.parse(v);
  return Number.isFinite(ms) ? ms : null;
}

export function vnParts(ms: number): VnDateParts {
  const d = new Date(ms + VN_OFFSET_MS);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    weekday: WEEKDAYS_VI[d.getUTCDay()]!,
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
  };
}

/** "16.01.2027" */
export function fmtDate(p: VnDateParts): string {
  return `${pad(p.day)}.${pad(p.month)}.${p.year}`;
}

/** "16.01" */
export function fmtDayMonth(p: VnDateParts): string {
  return `${pad(p.day)}.${pad(p.month)}`;
}

/** "10:30" */
export function fmtTime(p: VnDateParts): string {
  return `${pad(p.hour)}:${pad(p.minute)}`;
}

/** Có phải chuỗi ngày giờ (có giờ) chứ không chỉ ngày? */
export function hasTime(value: string): boolean {
  return /T\d{2}:\d{2}/.test(value);
}
