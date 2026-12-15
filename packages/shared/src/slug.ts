/**
 * Tên miền thiệp đặt theo tên cô dâu chú rể (quyền lợi gói trả phí), ví dụ `minh-lan.hyvui.com`.
 *
 * Mỗi thiệp luôn có `code` ngẫu nhiên 7 ký tự (khoá chính, dùng cho media, link sửa, thống kê).
 * Tên miền đặt riêng là cột `slug` (duy nhất) trỏ về cùng thiệp; Worker phục vụ thiệp tra cả hai.
 * `code` và `slug` dùng chung một không gian tên: API kiểm tra chéo để không trùng nhau.
 */
import { INVITATION_CODE_MAX_LENGTH, isValidInvitationCode, type ExtraReserved } from './host';

/** Tên miền đặt riêng tối thiểu 4 ký tự (tránh chiếm tên quá ngắn). */
export const CUSTOM_SUBDOMAIN_MIN_LENGTH = 4;
export const CUSTOM_SUBDOMAIN_MAX_LENGTH = INVITATION_CODE_MAX_LENGTH;

/**
 * Chuỗi bất kỳ (có dấu tiếng Việt, khoảng trắng, ký tự lạ) → dạng subdomain `a-z0-9-`.
 * "Nguyễn Đức Minh & Lan" → "nguyen-duc-minh-lan". Không cắt độ dài.
 */
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export type CustomSubdomainCheck =
  | { ok: true; slug: string }
  | { ok: false; slug: string; reason: 'too_short' | 'too_long' | 'invalid' | 'reserved'; message: string };

/**
 * Chuẩn hoá và kiểm tra tên miền người dùng gõ (chưa kiểm tra trùng trong D1).
 * Người dùng gõ "Minh Lan" → `minh-lan`.
 */
export function checkCustomSubdomain(input: string, extraReserved?: ExtraReserved): CustomSubdomainCheck {
  const slug = slugify(input);
  if (slug.length < CUSTOM_SUBDOMAIN_MIN_LENGTH) {
    return { ok: false, slug, reason: 'too_short', message: `Tên miền cần ít nhất ${CUSTOM_SUBDOMAIN_MIN_LENGTH} ký tự.` };
  }
  if (slug.length > CUSTOM_SUBDOMAIN_MAX_LENGTH) {
    return { ok: false, slug, reason: 'too_long', message: `Tên miền tối đa ${CUSTOM_SUBDOMAIN_MAX_LENGTH} ký tự.` };
  }
  if (!isValidInvitationCode(slug, extraReserved)) {
    // Đã slugify nên chỉ còn lý do: từ khoá dành riêng (`xn--` bị chặn bởi luật `--` của slugify).
    return { ok: false, slug, reason: 'reserved', message: 'Tên miền này được hệ thống giữ lại, vui lòng chọn tên khác.' };
  }
  return { ok: true, slug };
}

interface NameLike {
  fullName?: unknown;
  shortName?: unknown;
}

function nameOf(p: NameLike | undefined): string {
  if (!p) return '';
  const short = typeof p.shortName === 'string' ? p.shortName.trim() : '';
  if (short) return slugify(short);
  const full = typeof p.fullName === 'string' ? p.fullName.trim() : '';
  const last = full.split(/\s+/).pop() ?? '';
  return slugify(last);
}

/**
 * Gợi ý tên miền từ tên cô dâu chú rể (đã kiểm tra hợp lệ, chưa kiểm tra trùng), tối đa `limit`.
 * Minh (chú rể) + Lan (cô dâu), cưới 2026-11-12 → minh-lan, lan-minh, minhlan, minh-lan-2026, minh-lan-1211.
 */
export function suggestCustomSubdomains(
  couple: { groom?: NameLike; bride?: NameLike; weddingDate?: unknown } | null | undefined,
  limit = 5,
): string[] {
  const g = nameOf(couple?.groom);
  const b = nameOf(couple?.bride);
  if (!g && !b) return [];
  const date = typeof couple?.weddingDate === 'string' ? /^(\d{4})-(\d{2})-(\d{2})/.exec(couple.weddingDate) : null;
  const pair = g && b ? [`${g}-${b}`, `${b}-${g}`, `${g}${b}`] : [g || b];
  const out: string[] = [...pair];
  if (date) {
    out.push(`${pair[0]}-${date[1]}`, `${pair[0]}-${date[3]}${date[2]}`);
    if (pair[1]) out.push(`${pair[1]}-${date[1]}`);
  }
  out.push(`cuoi-${pair[0]}`);
  const seen = new Set<string>();
  const result: string[] = [];
  for (const s of out) {
    const r = checkCustomSubdomain(s);
    if (r.ok && !seen.has(r.slug)) {
      seen.add(r.slug);
      result.push(r.slug);
    }
    if (result.length >= limit) break;
  }
  return result;
}
