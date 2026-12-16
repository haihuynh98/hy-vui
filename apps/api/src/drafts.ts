import type { InvitationPlan } from '@wedding/shared';
import type { Env } from './env';

/** Hàng trong bảng `invitations`. */
export interface InvitationRow {
  code: string;
  status: string;
  plan: InvitationPlan;
  template: string;
  data_json: string;
  edit_token_hash: string;
  email: string | null;
  email_norm: string | null;
  email_verified_at: number | null;
  created_at: number;
  updated_at: number;
  submitted_at: number | null;
  published_at: number | null;
  expires_at: number | null;
  build_error: string | null;
  /** Tên miền đặt riêng (gói trả phí), ví dụ `minh-lan`; null = chỉ dùng `code`. */
  slug: string | null;
}

/** Gói free sống 10 ngày. */
export const FREE_PLAN_DAYS = 10;
/** Hạn mức thiệp free cho mỗi email trong 30 ngày. */
export const FREE_PER_EMAIL = 3;
export const FREE_QUOTA_WINDOW_MS = 30 * 86400_000;
/** Bản nháp: dữ liệu tối đa 256 KB. */
export const MAX_DATA_BYTES = 256 * 1024;

/** Trường do server điền / không cho client đặt. */
const SYSTEM_KEYS = ['invitationCode', 'plan', 'expiresAt', 'ga4MeasurementId', 'adsenseClientId', 'adsenseSlotId'] as const;

/** Bỏ các trường hệ thống khỏi dữ liệu client gửi lên. */
export function stripSystemFields(data: Record<string, unknown>): Record<string, unknown> {
  const out = { ...data };
  for (const k of SYSTEM_KEYS) delete out[k];
  return out;
}

/**
 * Tên khách mời riêng (`features.guestNames` + `guests`) là tuỳ chọn TRẢ PHÍ, chưa mở bán.
 * Cho tới khi có gói đó: mọi lần publish/build đều ép `guestNames: false` và bỏ `guests`,
 * bất kể client gửi gì. Khi mở bán: chỉ bật khi đơn hàng đã thanh toán có tuỳ chọn này.
 */
export const GUEST_NAMES_SELLABLE = false;

/**
 * Tên miền đặt theo tên cô dâu chú rể là quyền lợi gói TRẢ PHÍ. Gói trả phí chưa mở (chưa có
 * thanh toán) nên chủ thiệp chưa tự đặt được qua `publish`; quản trị gắn tay được qua
 * `POST /admin/subdomain`. Khi mở bán: `publish` với `plan: 'paid'` gọi `claimSlug` rồi chờ thanh toán.
 */
export const CUSTOM_SUBDOMAIN_SELLABLE = false;

export type ClaimSlugResult = { ok: true } | { ok: false; reason: 'taken' | 'not_found' };

/**
 * Gắn `slug` cho thiệp `code` (đã chuẩn hoá + kiểm tra bằng `checkCustomSubdomain`).
 * Nguyên tử: chỉ gắn khi không có thiệp nào khác dùng tên này làm `code`; trùng `slug`
 * thiệp khác bị chỉ mục UNIQUE chặn. Gắn lại đúng tên đang có → ok.
 */
export async function claimSlug(db: D1Database, code: string, slug: string, now = Date.now()): Promise<ClaimSlugResult> {
  try {
    const res = await db
      .prepare(
        `UPDATE invitations SET slug = ?2, updated_at = ?3
          WHERE code = ?1 AND NOT EXISTS (SELECT 1 FROM invitations WHERE code = ?2 AND code != ?1)`,
      )
      .bind(code, slug, now)
      .run();
    if (res.meta.changes === 1) return { ok: true };
  } catch (e) {
    if (/UNIQUE/i.test(String(e))) return { ok: false, reason: 'taken' };
    throw e;
  }
  const exists = await db.prepare('SELECT 1 AS x FROM invitations WHERE code = ?1').bind(code).first();
  return { ok: false, reason: exists ? 'taken' : 'not_found' };
}

/** Tên `label` đã bị một thiệp KHÁC `code` dùng (làm code hoặc slug) chưa. */
export async function isSubdomainTaken(db: D1Database, label: string, code: string): Promise<boolean> {
  const row = await db
    .prepare('SELECT 1 AS x FROM invitations WHERE (code = ?1 OR slug = ?1) AND code != ?2 LIMIT 1')
    .bind(label, code)
    .first();
  return row !== null;
}

/** Ghép dữ liệu người dùng với trường hệ thống (ghi đè mọi giá trị client gửi). */
export function buildSystemData(
  env: Env,
  userData: unknown,
  code: string,
  plan: InvitationPlan,
  expiresAtMs: number,
): Record<string, unknown> {
  const base = userData && typeof userData === 'object' && !Array.isArray(userData) ? (userData as Record<string, unknown>) : {};
  const out: Record<string, unknown> = {
    ...stripSystemFields(base),
    invitationCode: code,
    plan,
    expiresAt: new Date(expiresAtMs).toISOString(),
  };
  if (!GUEST_NAMES_SELLABLE) {
    out.features = { guestNames: false };
    delete out.guests;
  }
  if (env.GA4_MEASUREMENT_ID) out.ga4MeasurementId = env.GA4_MEASUREMENT_ID;
  // Banner AdSense cuối thiệp: chỉ gói miễn phí, và chỉ khi đã cấu hình đủ client + ad unit.
  if (plan === 'free' && env.ADSENSE_CLIENT_ID && env.ADSENSE_SLOT_ID) {
    out.adsenseClientId = env.ADSENSE_CLIENT_ID;
    out.adsenseSlotId = env.ADSENSE_SLOT_ID;
  }
  return out;
}

/** Thu thập mọi URL `/media/…` trong dữ liệu (ảnh + nhạc). */
export function collectMediaUrls(data: Record<string, unknown>): string[] {
  const urls: string[] = [];
  const push = (v: unknown) => {
    if (v && typeof v === 'object' && typeof (v as { url?: unknown }).url === 'string') {
      urls.push((v as { url: string }).url);
    }
  };
  const media = data.media as { hero?: unknown; og?: unknown; sessions?: unknown; gallery?: unknown } | undefined;
  if (media && typeof media === 'object') {
    push(media.hero);
    push(media.og);
    if (Array.isArray(media.gallery)) media.gallery.forEach(push);
    if (Array.isArray(media.sessions)) {
      for (const s of media.sessions) {
        const imgs = (s as { images?: unknown })?.images;
        if (Array.isArray(imgs)) imgs.forEach(push);
      }
    }
  }
  push(data.music);
  return urls.filter((u) => u.trim().startsWith('/media/'));
}

/** URL `/media/` phải thuộc đúng thiệp này (`/media/<mã>/…`). Trả danh sách lỗi. */
export function checkMediaOwnership(data: Record<string, unknown>, code: string): string[] {
  const prefix = `/media/${code}/`;
  return collectMediaUrls(data)
    .filter((u) => !u.trim().startsWith(prefix))
    .map((u) => `media: URL ${u} không thuộc thiệp ${code}`);
}

const EMAIL_RE = /^[^\s@"'<>()[\]\\,;:]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/;

/** Chuẩn hoá email người dùng nhập (trim + chữ thường) hoặc `null` nếu không hợp lệ. */
export function parseEmail(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const e = input.trim().toLowerCase();
  if (e.length > 254 || !EMAIL_RE.test(e)) return null;
  const local = e.slice(0, e.indexOf('@'));
  return local.length <= 64 ? e : null;
}

/** Email dùng để tính hạn mức: bỏ phần `+tag` của local part. */
export function normalizeEmailForQuota(email: string): string {
  const at = email.indexOf('@');
  const local = email.slice(0, at).split('+')[0] ?? '';
  return `${local}${email.slice(at)}`;
}

/** Trạng thái hiệu lực: `active` đã quá hạn → `expired`. */
export function effectiveStatus(row: Pick<InvitationRow, 'status' | 'expires_at'>, now = Date.now()): string {
  if (row.status === 'active' && row.expires_at !== null && row.expires_at <= now) return 'expired';
  return row.status;
}

export function publishedUrl(env: Env, code: string, slug?: string | null): string {
  return `https://${slug || code}.${env.ROOT_DOMAIN}`;
}

export function isEditable(status: string): boolean {
  return status === 'draft' || status === 'failed';
}
