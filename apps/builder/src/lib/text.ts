/** Tiện ích chuỗi/ngày thuần (không DOM). */

/** Bỏ dấu tiếng Việt (kể cả đ/Đ). */
export function stripDiacritics(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

/** Tên chủ tài khoản như trên app ngân hàng: IN HOA, không dấu, chỉ chữ/số/khoảng trắng. */
export function toAccountName(s: string): string {
  return stripDiacritics(s)
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^ /, '');
}

/** Số tài khoản: chỉ giữ chữ số. */
export function digitsOnly(s: string): string {
  return s.replace(/\D/g, '');
}

/** Chuỗi ngẫu nhiên `[a-z0-9]`. */
export function randomId(len = 6): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const bytes = new Uint8Array(len);
  globalThis.crypto.getRandomValues(bytes);
  let out = '';
  for (const b of bytes) out += alphabet[b % alphabet.length];
  return out;
}

/** Tìm kiếm không dấu, không phân biệt hoa thường. */
export function matchesSearch(haystack: string, needle: string): boolean {
  const n = stripDiacritics(needle).toLowerCase().trim();
  if (!n) return true;
  return stripDiacritics(haystack).toLowerCase().includes(n);
}

/** `2027-01-16T10:00:00+07:00` → `2027-01-16T10:00` (giá trị cho input datetime-local, giờ VN). */
export function isoToLocalInput(iso: string): string {
  const m = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/.exec(iso);
  return m ? m[1]! : '';
}

/** `2027-01-16T10:00` → `2027-01-16T10:00:00+07:00`. Rỗng → rỗng. */
export function localInputToIso(v: string): string {
  if (!v) return '';
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) ? `${v}:00+07:00` : v;
}

/** Ngày giờ hiển thị kiểu Việt Nam, theo giờ VN. */
export function formatVnDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(d);
}

export function formatVnTime(d: Date): string {
  return new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' }).format(d);
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export function isEmail(s: string): boolean {
  return EMAIL_RE.test(s.trim());
}
