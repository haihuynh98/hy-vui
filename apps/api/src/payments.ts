/**
 * Thanh toán gói trả phí: đơn hàng + VietQR + webhook SePay (giai đoạn 2, docs/plan.md §5).
 *
 * Luồng: tạo đơn `HVxxxxxxxx` (pending) → khách quét VietQR, nội dung CK = mã đơn → SePay gọi
 * `POST /webhooks/sepay` → cộng tiền vào đơn → đủ tiền thì đơn `paid`, cộng ngày vào thiệp
 * (thiệp mới: `pending_payment → building`; gia hạn: kéo dài `expires_at`) → build HTML không quảng cáo.
 *
 * Chống trùng / tranh chấp:
 * - Mỗi giao dịch SePay ghi một dòng `sepay_events` theo `id` (khoá chính). Cộng tiền + ghi sự kiện
 *   + cộng ngày nằm trong MỘT batch D1 (transaction), nên retry/replay cùng `id` không cộng lần hai.
 * - Đơn chỉ chuyển `pending → paid` bằng UPDATE có điều kiện; ngày chỉ cộng vào thiệp khi `applied_at IS NULL`.
 *
 * Chính sách tiền (theo plan): chuyển thiếu → cộng dồn, đơn vẫn chờ và hiện số còn thiếu;
 * chuyển dư → vẫn kích hoạt, phần dư quy ra ngày (PRICE_PER_DAY); tiền tới đơn đã huỷ / quá hạn /
 * đã thanh toán / không rõ mã → `unmatched`, trả `success: false` và báo Telegram để duyệt tay.
 */
import { ORDER_CODE_ALPHABET, ORDER_CODE_PREFIX, ORDER_CODE_SUFFIX_LENGTH, PRICE_PER_DAY, formatVnd } from '@wedding/shared';
import type { Env } from './env';
import { publishedUrl } from './drafts';
import { constantTimeEqual, hmacSha256Hex, randomInt } from './lib/crypto';
import { sendTelegram, tgEscape } from './notify';

/** Hạn chuyển khoản của một đơn. */
export const ORDER_TTL_MS = 3 * 86400_000;
/** Lệch giờ tối đa của header `X-SePay-Timestamp` (chống replay). */
export const SEPAY_MAX_SKEW_SEC = 300;
const DAY_MS = 86400_000;

export type OrderKind = 'new' | 'renew';
export type OrderStatus = 'pending' | 'paid' | 'cancelled';

export interface OrderRow {
  code: string;
  invitation_code: string;
  kind: OrderKind;
  days: number;
  amount: number;
  paid_amount: number;
  status: OrderStatus;
  bonus_days: number;
  created_at: number;
  expires_at: number;
  paid_at: number | null;
  applied_at: number | null;
  paid_via: string | null;
  last_event_id: number | null;
}

export function paidPlanOpen(env: Env): boolean {
  return env.PAID_PLAN_OPEN === 'true';
}

export function paymentConfigured(env: Env): boolean {
  return !!env.PAY_BANK && !!env.PAY_ACCOUNT_NUMBER;
}

export function randomOrderCode(): string {
  let s = ORDER_CODE_PREFIX;
  for (let i = 0; i < ORDER_CODE_SUFFIX_LENGTH; i++) s += ORDER_CODE_ALPHABET[randomInt(ORDER_CODE_ALPHABET.length)];
  return s;
}

/** Nội dung chuyển khoản: mã đơn đứng đầu (sau chuỗi ngân hàng bắt buộc nếu có). */
export function transferMemo(env: Env, orderCode: string): string {
  const prefix = (env.PAY_MEMO_PREFIX ?? '').trim();
  return prefix ? `${prefix} ${orderCode}` : orderCode;
}

/** Ảnh VietQR động (https://developer.sepay.vn/vi/tien-ich-khac/tao-qr-code#cau-truc-link-nhung). */
export function vietQrUrl(env: Env, amount: number, memo: string): string {
  const q = new URLSearchParams({
    acc: env.PAY_ACCOUNT_NUMBER ?? '',
    bank: env.PAY_BANK ?? '',
    amount: String(amount),
    des: memo,
    template: 'compact',
  });
  return `https://vietqr.app/img?${q.toString()}`;
}

/** Đơn còn nhận tiền: đang chờ và chưa quá hạn. */
export function orderOpen(o: Pick<OrderRow, 'status' | 'expires_at'>, now = Date.now()): boolean {
  return o.status === 'pending' && o.expires_at > now;
}

export interface OrderView {
  code: string;
  kind: OrderKind;
  days: number;
  amount: number;
  paidAmount: number;
  /** Số tiền còn phải chuyển. */
  remaining: number;
  /** `pending` | `paid` | `cancelled` | `expired` (đơn chờ đã quá hạn chuyển khoản). */
  status: OrderStatus | 'expired';
  bonusDays: number;
  createdAt: string;
  expiresAt: string;
  paidAt?: string;
  /** Thông tin chuyển khoản – chỉ khi đơn còn nhận tiền. */
  payment?: {
    bank: string;
    accountNumber: string;
    accountName?: string;
    amount: number;
    memo: string;
    qrUrl: string;
  };
  invitation?: { status: string; publishedUrl?: string; expiresAt?: string };
}

export function orderView(
  env: Env,
  o: OrderRow,
  inv?: { status: string; code: string; slug: string | null; expires_at: number | null } | null,
  now = Date.now(),
): OrderView {
  const remaining = Math.max(0, o.amount - o.paid_amount);
  const open = orderOpen(o, now);
  const memo = transferMemo(env, o.code);
  const invStatus = inv ? (inv.status === 'active' && inv.expires_at !== null && inv.expires_at <= now ? 'expired' : inv.status) : undefined;
  return {
    code: o.code,
    kind: o.kind,
    days: o.days,
    amount: o.amount,
    paidAmount: o.paid_amount,
    remaining,
    status: o.status === 'pending' && !open ? 'expired' : o.status,
    bonusDays: o.bonus_days,
    createdAt: new Date(o.created_at).toISOString(),
    expiresAt: new Date(o.expires_at).toISOString(),
    paidAt: o.paid_at ? new Date(o.paid_at).toISOString() : undefined,
    payment:
      open && remaining > 0 && paymentConfigured(env)
        ? {
            bank: env.PAY_BANK!,
            accountNumber: env.PAY_ACCOUNT_NUMBER!,
            accountName: env.PAY_ACCOUNT_NAME || undefined,
            amount: remaining,
            memo,
            qrUrl: vietQrUrl(env, remaining, memo),
          }
        : undefined,
    invitation:
      inv && invStatus
        ? {
            status: invStatus,
            publishedUrl: invStatus === 'active' ? publishedUrl(env, inv.code, inv.slug) : undefined,
            expiresAt: inv.expires_at ? new Date(inv.expires_at).toISOString() : undefined,
          }
        : undefined,
  };
}

export async function getOrder(db: D1Database, code: string): Promise<OrderRow | null> {
  return db.prepare('SELECT * FROM orders WHERE code = ?1').bind(code).first<OrderRow>();
}

/** Đơn mới nhất của thiệp (ưu tiên đơn đang chờ). */
export async function latestOrder(db: D1Database, invitationCode: string): Promise<OrderRow | null> {
  return db
    .prepare(
      `SELECT * FROM orders WHERE invitation_code = ?1
        ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END, created_at DESC LIMIT 1`,
    )
    .bind(invitationCode)
    .first<OrderRow>();
}

/**
 * Huỷ các đơn đang chờ CHƯA nhận đồng nào của thiệp (đổi gói, huỷ để sửa tiếp).
 * Đơn đã nhận một phần tiền được giữ nguyên để không mất tiền khách.
 */
export function cancelUnpaidOrdersStmt(db: D1Database, invitationCode: string): D1PreparedStatement {
  return db
    .prepare(`UPDATE orders SET status = 'cancelled' WHERE invitation_code = ?1 AND status = 'pending' AND paid_amount = 0`)
    .bind(invitationCode);
}

/**
 * Tạo đơn mới (mã ngẫu nhiên, thử lại khi trùng). `extra` chạy cùng batch (transaction) với INSERT,
 * sau câu huỷ đơn cũ – ví dụ chuyển thiệp sang `pending_payment`.
 */
export async function createOrder(
  db: D1Database,
  o: { invitationCode: string; kind: OrderKind; days: number; amount: number },
  extra: D1PreparedStatement[] = [],
  now = Date.now(),
): Promise<OrderRow> {
  for (let attempt = 0; attempt < 6; attempt++) {
    const code = randomOrderCode();
    const insert = db
      .prepare(
        `INSERT INTO orders (code, invitation_code, kind, days, amount, status, created_at, expires_at)
         VALUES (?1, ?2, ?3, ?4, ?5, 'pending', ?6, ?7) ON CONFLICT (code) DO NOTHING`,
      )
      .bind(code, o.invitationCode, o.kind, o.days, o.amount, now, now + ORDER_TTL_MS);
    const results = await db.batch([cancelUnpaidOrdersStmt(db, o.invitationCode), insert, ...extra]);
    if (results[1]!.meta.changes === 1) return (await getOrder(db, code))!;
  }
  throw new Error('Không sinh được mã đơn hàng');
}

// ---------------------------------------------------------------------------
// Cộng tiền vào đơn
// ---------------------------------------------------------------------------

export interface CreditResult {
  /** Có cộng tiền vào đơn không (đơn đang chờ, chưa quá hạn, giao dịch chưa xử lý). */
  credited: boolean;
  /** Lần cộng này đưa đơn sang `paid`. */
  becamePaid: boolean;
  /** Ngày đã cộng vào thiệp ngay trong lần này. */
  applied: boolean;
  /** Trạng thái thiệp sau khi cộng ngày (building → cần build; active → cần build lại). */
  invitationStatus?: string;
  order: OrderRow | null;
}

/**
 * Câu lệnh cộng `amount` vào đơn đang chờ + (nếu đủ) chuyển `paid` và tính ngày thưởng.
 * Toàn bộ là MỘT câu UPDATE nên hai giao dịch song song không thể cùng "thắng".
 * `eventId` (id SePay) được ghi vào `last_event_id` để câu INSERT sự kiện phía sau biết giao dịch này đã cộng.
 * `requireNewEvent` → chỉ cộng khi chưa có dòng `sepay_events` cho id này (chống xử lý trùng).
 */
function creditStmt(
  db: D1Database,
  p: { orderCode: string; amount: number; eventId: number | null; via: 'webhook' | 'admin'; now: number; ignoreExpiry: boolean },
): D1PreparedStatement {
  return db
    .prepare(
      `UPDATE orders SET
         paid_amount = paid_amount + ?2,
         status = CASE WHEN paid_amount + ?2 >= amount THEN 'paid' ELSE status END,
         paid_at = CASE WHEN paid_amount + ?2 >= amount THEN ?3 ELSE paid_at END,
         bonus_days = CASE WHEN paid_amount + ?2 >= amount THEN (paid_amount + ?2 - amount) / ?4 ELSE 0 END,
         paid_via = CASE WHEN paid_amount + ?2 >= amount THEN ?5 ELSE paid_via END,
         last_event_id = ?6
       WHERE code = ?1 AND status = 'pending'
         AND (?7 = 1 OR expires_at > ?3)
         AND (?6 IS NULL OR NOT EXISTS (SELECT 1 FROM sepay_events WHERE id = ?6))`,
    )
    .bind(p.orderCode, p.amount, p.now, PRICE_PER_DAY, p.via, p.eventId, p.ignoreExpiry ? 1 : 0);
}

/**
 * Cộng ngày của đơn đã `paid` (chưa áp dụng) vào thiệp. Thiệp mới (`pending_payment`) → `building`,
 * hạn = bây giờ + số ngày. Thiệp đang có (`active`, kể cả đã quá hạn) → cộng vào hạn hiện tại
 * (hoặc từ bây giờ nếu đã hết hạn). Gói chuyển thành `paid` (không quảng cáo).
 */
function applyStmts(db: D1Database, orderCode: string, now: number): D1PreparedStatement[] {
  return [
    db
      .prepare(
        `UPDATE invitations SET
           plan = 'paid',
           status = CASE WHEN status = 'pending_payment' THEN 'building' ELSE status END,
           expires_at = (CASE WHEN status = 'pending_payment' OR expires_at IS NULL OR expires_at < ?2 THEN ?2 ELSE expires_at END)
                        + (SELECT days + bonus_days FROM orders WHERE code = ?1) * ?3,
           submitted_at = COALESCE(submitted_at, ?2),
           build_error = NULL,
           updated_at = ?2
         WHERE code = (SELECT invitation_code FROM orders WHERE code = ?1 AND status = 'paid' AND applied_at IS NULL)
           AND status IN ('pending_payment', 'active')`,
      )
      .bind(orderCode, now, DAY_MS),
    db
      .prepare(
        `UPDATE orders SET applied_at = ?2
          WHERE code = ?1 AND status = 'paid' AND applied_at IS NULL
            AND EXISTS (SELECT 1 FROM invitations i WHERE i.code = orders.invitation_code AND i.plan = 'paid' AND i.updated_at = ?2)`,
      )
      .bind(orderCode, now),
  ];
}

async function afterCredit(db: D1Database, orderCode: string, before: OrderRow | null, results: D1Result[], applyIdx: number): Promise<CreditResult> {
  const order = await getOrder(db, orderCode);
  const applied = (results[applyIdx]?.meta.changes ?? 0) === 1;
  let invitationStatus: string | undefined;
  if (applied && order) {
    const inv = await db.prepare('SELECT status FROM invitations WHERE code = ?1').bind(order.invitation_code).first<{ status: string }>();
    invitationStatus = inv?.status;
  }
  return {
    credited: (results[0]?.meta.changes ?? 0) === 1,
    becamePaid: before?.status === 'pending' && order?.status === 'paid' && (results[0]?.meta.changes ?? 0) === 1,
    applied,
    invitationStatus,
    order,
  };
}

// ---------------------------------------------------------------------------
// Webhook SePay
// ---------------------------------------------------------------------------

export interface SepayPayload {
  id: number;
  gateway?: string;
  transactionDate?: string;
  accountNumber?: string;
  subAccount?: string | null;
  code?: string | null;
  content?: string;
  transferType?: string;
  description?: string;
  transferAmount?: number;
  accumulated?: number;
  referenceCode?: string;
}

export type AuthResult = { ok: true } | { ok: false; status: 401 | 404; reason: string };

/**
 * Xác thực webhook (https://developer.sepay.vn/vi/sepay-webhooks/xac-thuc). Đóng khi thiếu cấu hình:
 * không có secret nào → 404 (endpoint coi như không tồn tại). Có HMAC → bắt buộc chữ ký hợp lệ
 * trên `{X-SePay-Timestamp}.{raw body}` và timestamp lệch ≤ 5 phút. Chỉ có API key → so `Authorization: Apikey …`.
 */
export async function verifySepayRequest(env: Env, headers: Headers, rawBody: string, nowSec = Date.now() / 1000): Promise<AuthResult> {
  const secret = env.SEPAY_WEBHOOK_SECRET ?? '';
  const apiKey = env.SEPAY_API_KEY ?? '';
  if (secret.length >= 16) {
    const sig = headers.get('X-SePay-Signature') ?? '';
    const tsRaw = headers.get('X-SePay-Timestamp') ?? '';
    if (!/^\d{1,12}$/.test(tsRaw)) return { ok: false, status: 401, reason: 'missing_timestamp' };
    if (Math.abs(nowSec - Number(tsRaw)) > SEPAY_MAX_SKEW_SEC) return { ok: false, status: 401, reason: 'timestamp_skew' };
    const expected = `sha256=${await hmacSha256Hex(secret, `${tsRaw}.${rawBody}`)}`;
    if (!constantTimeEqual(sig, expected)) return { ok: false, status: 401, reason: 'bad_signature' };
    return { ok: true };
  }
  if (apiKey.length >= 16) {
    const auth = headers.get('Authorization') ?? '';
    if (!auth.startsWith('Apikey ') || !constantTimeEqual(auth.slice(7), apiKey)) {
      return { ok: false, status: 401, reason: 'bad_api_key' };
    }
    return { ok: true };
  }
  return { ok: false, status: 404, reason: 'not_configured' };
}

/** Giá trị rỗng (`null`, `""`, `0`) coi như không có. */
function str(v: unknown, max = 255): string | null {
  return typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null;
}

export function parseSepayPayload(body: unknown): SepayPayload | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const b = body as Record<string, unknown>;
  if (typeof b.id !== 'number' || !Number.isSafeInteger(b.id) || b.id <= 0) return null;
  return b as unknown as SepayPayload;
}

function maskAccount(acc: string | null): string {
  return acc ? `…${acc.slice(-4)}` : '?';
}

export interface WebhookOutcome {
  success: boolean;
  verdict: string;
  duplicate: boolean;
  orderCode: string | null;
  credit?: CreditResult;
  note?: string;
}

/**
 * Xử lý một giao dịch SePay (đã xác thực). Quyết định verdict NGAY trong request (vài câu SQL)
 * và trả về `success` cho SePay: true = giao dịch này đã cộng vào một đơn hợp lệ.
 */
export async function handleSepayTransaction(env: Env, p: SepayPayload, raw: string, now = Date.now()): Promise<WebhookOutcome> {
  const db = env.DB;
  const prev = await db.prepare('SELECT verdict, success, order_code, note FROM sepay_events WHERE id = ?1').bind(p.id).first<{
    verdict: string;
    success: number;
    order_code: string | null;
    note: string | null;
  }>();
  if (prev) {
    return { success: prev.success === 1, verdict: prev.verdict, duplicate: true, orderCode: prev.order_code, note: prev.note ?? undefined };
  }

  const code = str(p.code, 32)?.toUpperCase() ?? null;
  const amount = typeof p.transferAmount === 'number' && Number.isSafeInteger(p.transferAmount) && p.transferAmount > 0 ? p.transferAmount : 0;
  const account = str(p.accountNumber, 64);
  const subAccount = str(p.subAccount, 64);

  // Lý do không khớp (xét trước khi đụng tới đơn).
  let note: string | null = null;
  if (p.transferType !== 'in') note = 'not_money_in';
  else if (amount <= 0) note = 'no_amount';
  else if (env.PAY_ACCOUNT_NUMBER && account !== env.PAY_ACCOUNT_NUMBER && subAccount !== env.PAY_ACCOUNT_NUMBER) note = 'wrong_account';
  else if (!code) note = 'no_code';

  const before = !note && code ? await getOrder(db, code) : null;
  if (!note && !before) note = 'unknown_order';
  else if (before && before.status !== 'pending') note = `order_${before.status}`;
  else if (before && !orderOpen(before, now)) note = 'order_expired';

  const insertEvent = (verdictSql: string, successSql: string, noteVal: string | null) =>
    db
      .prepare(
        `INSERT INTO sepay_events (id, received_at, gateway, account_number, sub_account, code, transfer_type, amount,
           reference_code, transaction_date, order_code, verdict, success, note, raw_json)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ${verdictSql}, ${successSql}, ?12, ?13)
         ON CONFLICT (id) DO NOTHING`,
      )
      .bind(
        p.id,
        now,
        str(p.gateway, 64),
        account,
        subAccount,
        code,
        str(p.transferType, 8),
        amount,
        str(p.referenceCode, 64),
        str(p.transactionDate, 32),
        before ? before.code : null,
        noteVal,
        raw.slice(0, 16_000),
      );

  if (note || !before) {
    await insertEvent(`'unmatched'`, '0', note).run();
  } else {
    // Một transaction: cộng tiền (nếu id chưa xử lý) → ghi sự kiện với verdict theo kết quả → cộng ngày vào thiệp.
    const won = `(SELECT last_event_id FROM orders WHERE code = ?11) = ?1`;
    const paidNow = `(SELECT status FROM orders WHERE code = ?11) = 'paid'`;
    const results = await db.batch([
      creditStmt(db, { orderCode: before.code, amount, eventId: p.id, via: 'webhook', now, ignoreExpiry: false }),
      insertEvent(
        `CASE WHEN ${won} THEN (CASE WHEN ${paidNow} THEN 'paid' ELSE 'partial' END) ELSE 'unmatched' END`,
        `CASE WHEN ${won} THEN 1 ELSE 0 END`,
        null,
      ),
      ...applyStmts(db, before.code, now),
    ]);
    const credit = await afterCredit(db, before.code, before, results, 2);
    const ev = await db.prepare('SELECT verdict, success FROM sepay_events WHERE id = ?1').bind(p.id).first<{ verdict: string; success: number }>();
    if (credit.credited) {
      return { success: ev?.success === 1, verdict: ev?.verdict ?? 'unknown', duplicate: false, orderCode: before.code, credit };
    }
    // Không cộng được (đơn vừa đổi trạng thái giữa chừng, hoặc id vừa được request song song xử lý).
    note = 'race_lost';
    if (ev && ev.verdict === 'unmatched') {
      await db.prepare(`UPDATE sepay_events SET note = ?2 WHERE id = ?1 AND note IS NULL`).bind(p.id, note).run();
    }
    return { success: ev?.success === 1, verdict: ev?.verdict ?? 'unmatched', duplicate: !!ev && ev.verdict !== 'unmatched', orderCode: before.code, note };
  }
  const ev = await db.prepare('SELECT verdict, success, note FROM sepay_events WHERE id = ?1').bind(p.id).first<{ verdict: string; success: number; note: string | null }>();
  return { success: ev?.success === 1, verdict: ev?.verdict ?? 'unmatched', duplicate: false, orderCode: before?.code ?? null, note: ev?.note ?? note ?? undefined };
}

/**
 * Quản trị xác nhận tay một đơn (tiền đã vào tài khoản nhưng webhook không khớp: sai nội dung,
 * chuyển sau hạn…). Bỏ qua hạn chuyển khoản, mở lại đơn đã huỷ nếu thiệp còn chờ thanh toán.
 */
export async function adminCreditOrder(env: Env, orderCode: string, amount: number, now = Date.now()): Promise<CreditResult> {
  const db = env.DB;
  const before = await getOrder(db, orderCode);
  if (!before) return { credited: false, becamePaid: false, applied: false, order: null };
  if (before.status === 'cancelled') {
    // Mở lại đơn đã huỷ chỉ khi thiệp vẫn đang chờ thanh toán (hoặc đang chạy, với đơn gia hạn).
    await db
      .prepare(
        `UPDATE orders SET status = 'pending' WHERE code = ?1 AND status = 'cancelled'
           AND EXISTS (SELECT 1 FROM invitations WHERE code = orders.invitation_code AND status IN ('pending_payment', 'active'))`,
      )
      .bind(orderCode)
      .run();
  }
  const reopened = await getOrder(db, orderCode);
  const results = await db.batch([
    creditStmt(db, { orderCode, amount, eventId: null, via: 'admin', now, ignoreExpiry: true }),
    ...applyStmts(db, orderCode, now),
  ]);
  return afterCredit(db, orderCode, reopened, results, 1);
}

// ---------------------------------------------------------------------------
// Telegram
// ---------------------------------------------------------------------------

export function orderPaidMessage(env: Env, o: OrderRow, invitationStatus?: string): string {
  const days = o.days + o.bonus_days;
  return [
    `💰 <b>Đã nhận thanh toán</b> ${tgEscape(formatVnd(o.paid_amount))} · đơn <code>${tgEscape(o.code)}</code>`,
    `${o.kind === 'renew' ? 'Gia hạn' : 'Thiệp mới'} <code>${tgEscape(o.invitation_code)}</code> · ${days} ngày${o.bonus_days ? ` (thưởng ${o.bonus_days} ngày do chuyển dư)` : ''}`,
    invitationStatus ? '' : '⚠️ Chưa cộng được ngày vào thiệp (trạng thái thiệp không hợp lệ) – kiểm tra tay.',
    publishedUrl(env, o.invitation_code),
  ]
    .filter(Boolean)
    .join('\n');
}

export function reviewMessage(p: SepayPayload, outcome: WebhookOutcome): string {
  const amount = typeof p.transferAmount === 'number' ? formatVnd(p.transferAmount) : '?';
  return [
    `⚠️ <b>Giao dịch cần duyệt</b>: ${tgEscape(amount)} vào TK ${tgEscape(maskAccount(str(p.accountNumber)))}`,
    `Mã SePay ${p.id} · mã TT ${tgEscape(str(p.code, 32) ?? '(không có)')} · lý do ${tgEscape(outcome.note ?? outcome.verdict)}`,
    'Xem nội dung CK ở my.sepay.vn. Nếu đúng là tiền thiệp: POST /admin/orders/&lt;mã đơn&gt;/confirm.',
  ].join('\n');
}

export async function notifyOrderPaid(env: Env, o: OrderRow, invitationStatus?: string): Promise<void> {
  await sendTelegram(env, orderPaidMessage(env, o, invitationStatus));
}

export async function notifyReview(env: Env, p: SepayPayload, outcome: WebhookOutcome): Promise<void> {
  await sendTelegram(env, reviewMessage(p, outcome));
}
