/**
 * Xử lý Host / subdomain cho Worker phục vụ thiệp.
 *
 * Quy ước mã thiệp (code):
 * - chỉ gồm chữ thường a–z, số 0–9 và dấu gạch ngang `-`;
 * - dài 3–32 ký tự;
 * - không bắt đầu/kết thúc bằng `-`, không có `--` liên tiếp
 *   (tránh nhầm với punycode `xn--` và cho URL gọn gàng);
 * - không trùng từ khoá dành riêng (www, api, admin, …).
 */

export const INVITATION_CODE_MIN_LENGTH = 3;
export const INVITATION_CODE_MAX_LENGTH = 32;

/** Regex chặt cho mã thiệp. Độ dài kiểm tra riêng để thông báo lỗi rõ hơn. */
const CODE_PATTERN = /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9]))*$/;

/**
 * Các subdomain dành riêng cho hệ thống, không bao giờ được cấp làm mã thiệp.
 * Thêm vào đây khi có dịch vụ mới (ví dụ `status`, `docs`).
 */
export const RESERVED_SUBDOMAINS: ReadonlySet<string> = new Set([
  'www',
  'api',
  'admin',
  'app',
  'mail',
  'smtp',
  'imap',
  'pop',
  'ftp',
  'cdn',
  'static',
  'assets',
  'media',
  'img',
  'dev',
  'staging',
  'test-api',
  'dashboard',
  'manage',
  'builder',
  'help',
  'support',
  'blog',
  'docs',
  'status',
  'webhook',
  'webhooks',
  'ns1',
  'ns2',
]);

export function isReservedSubdomain(label: string): boolean {
  return RESERVED_SUBDOMAINS.has(label.toLowerCase());
}

/** Kiểm tra một chuỗi có phải mã thiệp hợp lệ không (đã ở dạng chữ thường). */
export function isValidInvitationCode(code: string): boolean {
  if (code.length < INVITATION_CODE_MIN_LENGTH || code.length > INVITATION_CODE_MAX_LENGTH) {
    return false;
  }
  if (!CODE_PATTERN.test(code)) return false;
  return !isReservedSubdomain(code);
}

/**
 * Chuẩn hoá giá trị header Host: bỏ port, bỏ dấu chấm cuối, chuyển chữ thường.
 * Trả về chuỗi rỗng nếu không có Host.
 */
export function normalizeHost(host: string | null | undefined): string {
  if (!host) return '';
  let h = host.trim().toLowerCase();
  // IPv6 dạng [::1]:8787 → giữ nguyên phần trong ngoặc
  if (h.startsWith('[')) {
    const end = h.indexOf(']');
    return end === -1 ? h : h.slice(0, end + 1);
  }
  const colon = h.indexOf(':');
  if (colon !== -1) h = h.slice(0, colon);
  if (h.endsWith('.')) h = h.slice(0, -1);
  return h;
}

/** Kết quả phân loại một Host so với domain gốc. */
export type HostMatch =
  /** Domain gốc hoặc `www.` → trang chủ / landing. */
  | { kind: 'root' }
  /** `<mã>.<domain gốc>` với mã hợp lệ. */
  | { kind: 'invitation'; code: string }
  /** Là subdomain của domain gốc nhưng mã không hợp lệ hoặc là từ khoá dành riêng. */
  | { kind: 'invalid'; label: string }
  /** Không thuộc domain gốc (Host lạ, IP, …). */
  | { kind: 'foreign' };

/**
 * Phân loại Host theo ROOT_DOMAIN.
 *
 * Chỉ chấp nhận subdomain cấp 1 (`abc.example.vn`). Subdomain nhiều cấp
 * (`a.b.example.vn`) bị coi là `invalid` vì Universal SSL của Cloudflare
 * chỉ phủ wildcard cấp 1.
 */
export function parseHost(host: string | null | undefined, rootDomain: string): HostMatch {
  const h = normalizeHost(host);
  const root = normalizeHost(rootDomain);
  if (!h || !root) return { kind: 'foreign' };

  if (h === root || h === `www.${root}`) return { kind: 'root' };

  const suffix = `.${root}`;
  if (!h.endsWith(suffix)) return { kind: 'foreign' };

  const label = h.slice(0, -suffix.length);
  if (label.includes('.')) return { kind: 'invalid', label };
  if (!isValidInvitationCode(label)) return { kind: 'invalid', label };
  return { kind: 'invitation', code: label };
}

/**
 * Tiện ích: chỉ lấy mã thiệp từ Host, hoặc `null` nếu Host không phải thiệp hợp lệ.
 */
export function parseInvitationSubdomain(
  host: string | null | undefined,
  rootDomain: string,
): string | null {
  const match = parseHost(host, rootDomain);
  return match.kind === 'invitation' ? match.code : null;
}
