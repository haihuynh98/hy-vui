import { Hono } from 'hono';
import type { Context } from 'hono';
import { cors } from 'hono/cors';
import {
  ORDER_CODE_RE,
  PAID_PACKAGES,
  TRACK_EVENTS,
  findPackage,
  VIETQR_BANKS,
  checkCustomSubdomain,
  isValidInvitationCode,
  suggestCustomSubdomains,
  validateInvitationData,
  vnDay,
} from '@wedding/shared';
import { listTemplates } from '@wedding/templates';
import { buildInvitation, rebuildInvitation } from './build';
import { dailySummary, sendTelegram, summaryMessage } from './notify';
import {
  FREE_PER_EMAIL,
  FREE_PLAN_DAYS,
  FREE_QUOTA_WINDOW_MS,
  MAX_DATA_BYTES,
  buildSystemData,
  checkMediaOwnership,
  claimSlug,
  isSubdomainTaken,
  effectiveStatus,
  isEditable,
  normalizeEmailForQuota,
  parseEmail,
  publishedUrl,
  stripSystemFields,
  type InvitationRow,
} from './drafts';
import type { AppEnv, BuildMessage, Env } from './env';
import {
  adminCreditOrder,
  cancelUnpaidOrdersStmt,
  createOrder,
  getOrder,
  handleSepayTransaction,
  latestOrder,
  notifyOrderPaid,
  notifyReview,
  orderOpen,
  orderView,
  paidPlanOpen,
  parseSepayPayload,
  paymentConfigured,
  verifySepayRequest,
  type CreditResult,
} from './payments';
import { constantTimeEqual, generateOtp, hmacSha256Hex, randomCode, randomToken, sha256Hex } from './lib/crypto';
import { ApiError, errorResponse } from './lib/errors';
import { getMailer } from './lib/mailer';
import { isOgMediaName, MEDIA_MAX, MEDIA_NAME_RE, MEDIA_TYPES, streamToR2 } from './lib/media';
import { RATE, hitRateLimit, pruneRateLimits } from './lib/rate-limit';
import { verifyTurnstile } from './lib/turnstile';

export type { Env } from './env';

/** Origin dev của builder (Vite). */
const DEV_BUILDER_ORIGIN = 'http://localhost:5173';

export const OTP_TTL_MS = 10 * 60_000;
export const OTP_RESEND_MS = 60_000;
export const OTP_MAX_ATTEMPTS = 5;

type Ctx = Context<AppEnv>;

// ---------------------------------------------------------------------------
// Tiện ích
// ---------------------------------------------------------------------------

function clientIp(c: Ctx): string {
  return c.req.header('CF-Connecting-IP') ?? 'unknown';
}

function background(c: Ctx, p: Promise<unknown>): Promise<unknown> | undefined {
  try {
    c.executionCtx.waitUntil(p);
    return undefined;
  } catch {
    // Không có ExecutionContext (ví dụ app.request trong test) → chờ luôn.
    return p;
  }
}

async function readJson(c: Ctx, maxBytes = 16 * 1024): Promise<Record<string, unknown>> {
  const len = Number(c.req.header('Content-Length') ?? '0');
  if (len > maxBytes) throw new ApiError(413, 'payload_too_large', 'Dữ liệu gửi lên quá lớn.');
  const text = await c.req.text();
  if (new TextEncoder().encode(text).length > maxBytes) {
    throw new ApiError(413, 'payload_too_large', 'Dữ liệu gửi lên quá lớn.');
  }
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new ApiError(400, 'invalid_json', 'Dữ liệu gửi lên không phải JSON hợp lệ.');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'invalid_json', 'Dữ liệu gửi lên phải là object JSON.');
  }
  return body as Record<string, unknown>;
}

function templateIds(): Set<string> {
  return new Set(listTemplates().map((t) => t.id));
}

function iso(ms: number | null | undefined): string | undefined {
  return ms === null || ms === undefined ? undefined : new Date(ms).toISOString();
}

/** Tải bản nháp và kiểm tra `Authorization: Bearer <editToken>`. */
async function loadDraft(c: Ctx): Promise<InvitationRow> {
  const code = c.req.param('code') ?? '';
  if (!isValidInvitationCode(code)) throw new ApiError(404, 'not_found', 'Không tìm thấy thiệp.');
  const m = /^Bearer\s+([A-Za-z0-9_-]{20,200})$/.exec(c.req.header('Authorization') ?? '');
  if (!m) throw new ApiError(401, 'unauthorized', 'Thiếu mã quyền sửa thiệp.');
  const row = await c.env.DB.prepare('SELECT * FROM invitations WHERE code = ?1').bind(code).first<InvitationRow>();
  if (!row) throw new ApiError(404, 'not_found', 'Không tìm thấy thiệp.');
  if (!constantTimeEqual(await sha256Hex(m[1]!), row.edit_token_hash)) {
    throw new ApiError(403, 'forbidden', 'Mã quyền sửa thiệp không đúng.');
  }
  return row;
}

function requireEditable(row: InvitationRow): void {
  if (!isEditable(row.status)) {
    throw new ApiError(409, 'not_editable', 'Thiệp đã được publish, không sửa được ở giai đoạn này.', {
      status: row.status,
    });
  }
}

async function turnstile(c: Ctx): Promise<void> {
  await verifyTurnstile(c.env.TURNSTILE_SECRET, c.req.header('CF-Turnstile-Response'), c.req.header('CF-Connecting-IP'));
}

function otpHash(env: Env, code: string, email: string, otp: string): Promise<string> {
  if (!env.OTP_PEPPER) throw new ApiError(500, 'config_error', 'Máy chủ chưa cấu hình OTP.');
  return hmacSha256Hex(env.OTP_PEPPER, `${code}:${email}:${otp}`);
}

// ---------------------------------------------------------------------------
// App
// ---------------------------------------------------------------------------

export const app = new Hono<AppEnv>();

app.use(
  '*',
  cors({
    origin: (origin, c: Ctx) => {
      const allowed = [c.env.BUILDER_ORIGIN, DEV_BUILDER_ORIGIN].filter(Boolean);
      return allowed.includes(origin) ? origin : null;
    },
    allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Authorization', 'Content-Type', 'CF-Turnstile-Response'],
    exposeHeaders: ['Retry-After'],
    maxAge: 86400,
  }),
);

app.use('*', async (c, next) => {
  await next();
  c.res.headers.set('X-Content-Type-Options', 'nosniff');
  if (!c.res.headers.has('Cache-Control')) c.res.headers.set('Cache-Control', 'no-store');
});

app.onError((err, c) => {
  if (err instanceof ApiError) return errorResponse(c, err);
  console.error('[api] lỗi không xử lý:', err);
  return errorResponse(c, new ApiError(500, 'internal_error', 'Có lỗi xảy ra, vui lòng thử lại.'));
});

app.notFound((c) => errorResponse(c, new ApiError(404, 'not_found', 'Không tìm thấy.')));

/** Kiểm tra sống – dùng cho uptime monitor và kiểm tra sau deploy. */
app.get('/health', (c) => c.json({ ok: true, service: 'songhy-api', time: new Date().toISOString() }));

app.get('/templates', (c) => c.json(listTemplates(), 200, { 'Cache-Control': 'public, max-age=300' }));

app.get('/banks', (c) => c.json(VIETQR_BANKS, 200, { 'Cache-Control': 'public, max-age=3600' }));

// POST /drafts (T) – tạo bản nháp
app.post('/drafts', async (c) => {
  const ip = clientIp(c);
  await hitRateLimit(c.env.DB, `drafts:ip:${ip}`, RATE.draftsPerIpHour);
  await hitRateLimit(c.env.DB, `drafts-day:ip:${ip}`, RATE.draftsPerIpDay);
  await turnstile(c);
  const body = await readJson(c);
  const template = typeof body.template === 'string' ? body.template : '';
  if (!templateIds().has(template)) throw new ApiError(400, 'unknown_template', 'Mẫu thiệp không tồn tại.');

  const token = randomToken(32);
  const tokenHash = await sha256Hex(token);
  const now = Date.now();
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = randomCode(7);
    if (!isValidInvitationCode(code)) continue;
    // Không cấp mã trùng tên miền đặt riêng (`slug`) của thiệp khác.
    const res = await c.env.DB.prepare(
      `INSERT INTO invitations (code, status, plan, template, data_json, edit_token_hash, created_at, updated_at)
       SELECT ?1, 'draft', 'free', ?2, ?3, ?4, ?5, ?5
        WHERE NOT EXISTS (SELECT 1 FROM invitations WHERE slug = ?1)
       ON CONFLICT (code) DO NOTHING`,
    )
      .bind(code, template, JSON.stringify({ template }), tokenHash, now)
      .run();
    if (res.meta.changes === 1) {
      if (Math.random() < 0.02) background(c, pruneRateLimits(c.env.DB).catch(() => {}));
      return c.json({ code, editToken: token, editUrl: `${c.env.BUILDER_ORIGIN}/edit/${code}#${token}` }, 201);
    }
  }
  throw new ApiError(503, 'code_exhausted', 'Không sinh được mã thiệp, vui lòng thử lại.');
});

// GET /drafts/:code
app.get('/drafts/:code', async (c) => {
  const row = await loadDraft(c);
  const status = effectiveStatus(row);
  let data: unknown = {};
  try {
    data = JSON.parse(row.data_json);
  } catch {
    /* dữ liệu hỏng – trả {} */
  }
  return c.json({
    code: row.code,
    status,
    plan: row.plan,
    slug: row.slug ?? undefined,
    data,
    email: row.email_verified_at ? (row.email ?? undefined) : undefined,
    emailVerified: row.email_verified_at !== null,
    expiresAt: iso(row.expires_at),
    publishedUrl: status === 'active' ? publishedUrl(c.env, row.code, row.slug) : undefined,
    buildError: row.status === 'failed' ? (row.build_error ?? undefined) : undefined,
  });
});

// PUT /drafts/:code – lưu bản nháp
app.put('/drafts/:code', async (c) => {
  await hitRateLimit(c.env.DB, `save:ip:${clientIp(c)}`, RATE.savePerIpHour);
  const row = await loadDraft(c);
  requireEditable(row);
  const body = await readJson(c, MAX_DATA_BYTES + 1024);
  const raw = body.data;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ApiError(400, 'invalid_data', 'Trường data phải là object.');
  }
  const data = stripSystemFields(raw as Record<string, unknown>);
  let template = row.template;
  if (data.template !== undefined) {
    if (typeof data.template !== 'string' || !templateIds().has(data.template)) {
      throw new ApiError(400, 'unknown_template', 'Mẫu thiệp không tồn tại.');
    }
    template = data.template;
  }
  data.template = template;
  const json = JSON.stringify(data);
  if (new TextEncoder().encode(json).length > MAX_DATA_BYTES) {
    throw new ApiError(413, 'payload_too_large', 'Dữ liệu thiệp quá lớn.');
  }
  const now = Date.now();
  await c.env.DB.prepare(
    `UPDATE invitations SET data_json = ?2, template = ?3, updated_at = ?4,
       status = CASE WHEN status = 'failed' THEN 'draft' ELSE status END,
       build_error = CASE WHEN status = 'failed' THEN NULL ELSE build_error END
     WHERE code = ?1 AND status IN ('draft', 'failed')`,
  )
    .bind(row.code, json, template, now)
    .run();
  return c.json({ ok: true, savedAt: new Date(now).toISOString() });
});

// PUT /drafts/:code/media/:name – upload ảnh/nhạc (stream thẳng vào R2)
app.put('/drafts/:code/media/:name', async (c) => {
  await hitRateLimit(c.env.DB, `upload:ip:${clientIp(c)}`, RATE.uploadPerIpHour);
  const row = await loadDraft(c);
  requireEditable(row);
  const name = c.req.param('name');
  const m = MEDIA_NAME_RE.exec(name);
  if (!m) {
    throw new ApiError(400, 'invalid_name', 'Tên file chỉ gồm a-z, 0-9, "-" (tối đa 40 ký tự) và đuôi .webp/.avif/.jpg/.mp3.');
  }
  const type = MEDIA_TYPES[m[1]!]!;
  const contentType = (c.req.header('Content-Type') ?? '').split(';')[0]!.trim().toLowerCase();
  if (contentType !== type.contentType) {
    throw new ApiError(415, 'unsupported_type', `File .${type.ext} phải gửi với Content-Type ${type.contentType}.`);
  }
  const lenHeader = c.req.header('Content-Length');
  if (!lenHeader || !/^\d+$/.test(lenHeader)) {
    throw new ApiError(411, 'length_required', 'Thiếu Content-Length.');
  }
  const length = Number(lenHeader);
  if (length === 0) throw new ApiError(400, 'empty_file', 'File rỗng.');
  if (length > type.maxBytes) {
    throw new ApiError(413, 'file_too_large', `File quá lớn (tối đa ${type.maxBytes / 1024 / 1024} MB).`, {
      maxBytes: type.maxBytes,
    });
  }
  const existing = await c.env.DB.prepare('SELECT name, content_type FROM media WHERE code = ?1')
    .bind(row.code)
    .all<{ name: string; content_type: string }>();
  // Ảnh chia sẻ `og-*.jpg` (builder tự vẽ lúc publish) có hạn mức riêng, không tính vào hạn mức ảnh.
  const isOg = isOgMediaName(name);
  const others = existing.results.filter((r) => r.name !== name && isOgMediaName(r.name) === isOg);
  if (isOg && others.length >= MEDIA_MAX.og) {
    throw new ApiError(409, 'media_limit', `Mỗi thiệp tối đa ${MEDIA_MAX.og} ảnh chia sẻ. Hãy xoá ảnh chia sẻ cũ trước.`);
  }
  const sameKind = others.filter((r) => (r.content_type.startsWith('audio/') ? 'audio' : 'image') === type.kind).length;
  if (!isOg && sameKind >= MEDIA_MAX[type.kind]) {
    throw new ApiError(
      409,
      'media_limit',
      type.kind === 'audio'
        ? 'Mỗi thiệp chỉ có 1 file nhạc. Hãy xoá file nhạc cũ trước.'
        : `Mỗi thiệp tối đa ${MEDIA_MAX.image} ảnh.`,
    );
  }
  const body = c.req.raw.body;
  if (!body) throw new ApiError(400, 'empty_file', 'File rỗng.');
  const key = `media/${row.code}/${name}`;
  await streamToR2(c.env.BUCKET, key, body, length, type);
  await c.env.DB.prepare(
    `INSERT INTO media (code, name, size, content_type, created_at) VALUES (?1, ?2, ?3, ?4, ?5)
     ON CONFLICT (code, name) DO UPDATE SET size = excluded.size, content_type = excluded.content_type, created_at = excluded.created_at`,
  )
    .bind(row.code, name, length, type.contentType, Date.now())
    .run();
  return c.json({ key, url: `/media/${row.code}/${name}` });
});

// DELETE /drafts/:code/media/:name
app.delete('/drafts/:code/media/:name', async (c) => {
  const row = await loadDraft(c);
  requireEditable(row);
  const name = c.req.param('name');
  if (!MEDIA_NAME_RE.test(name)) throw new ApiError(400, 'invalid_name', 'Tên file không hợp lệ.');
  await c.env.BUCKET.delete(`media/${row.code}/${name}`);
  await c.env.DB.prepare('DELETE FROM media WHERE code = ?1 AND name = ?2').bind(row.code, name).run();
  return c.json({ ok: true });
});

// POST /drafts/:code/otp (T) – gửi OTP
app.post('/drafts/:code/otp', async (c) => {
  const ip = clientIp(c);
  await hitRateLimit(c.env.DB, `otp:ip:${ip}`, RATE.otpPerIpHour);
  const row = await loadDraft(c);
  requireEditable(row);
  await turnstile(c);
  const body = await readJson(c);
  const email = parseEmail(body.email);
  if (!email) throw new ApiError(400, 'invalid_email', 'Email không hợp lệ.');

  const now = Date.now();
  const prev = await c.env.DB.prepare('SELECT last_sent_at FROM otp_codes WHERE code = ?1')
    .bind(row.code)
    .first<{ last_sent_at: number }>();
  if (prev && now - prev.last_sent_at < OTP_RESEND_MS) {
    const retryAfter = Math.ceil((prev.last_sent_at + OTP_RESEND_MS - now) / 1000);
    throw new ApiError(429, 'otp_cooldown', `Vui lòng chờ ${retryAfter} giây trước khi gửi lại mã.`, { retryAfter }, {
      'Retry-After': String(retryAfter),
    });
  }
  await hitRateLimit(c.env.DB, `otp:code:${row.code}`, RATE.otpPerDraftHour);
  await hitRateLimit(c.env.DB, `otp:email:${normalizeEmailForQuota(email)}`, RATE.otpPerEmailHour);

  const otp = generateOtp();
  const hash = await otpHash(c.env, row.code, email, otp);
  await c.env.DB.prepare(
    `INSERT INTO otp_codes (code, email, otp_hash, expires_at, attempts, last_sent_at) VALUES (?1, ?2, ?3, ?4, 0, ?5)
     ON CONFLICT (code) DO UPDATE SET email = excluded.email, otp_hash = excluded.otp_hash,
       expires_at = excluded.expires_at, attempts = 0, last_sent_at = excluded.last_sent_at`,
  )
    .bind(row.code, email, hash, now + OTP_TTL_MS, now)
    .run();
  try {
    await getMailer(c.env).sendOtp({ to: email, otp, code: row.code, ttlMinutes: OTP_TTL_MS / 60_000 });
  } catch (e) {
    console.error('[otp] gửi email lỗi:', e);
    await c.env.DB.prepare('DELETE FROM otp_codes WHERE code = ?1').bind(row.code).run();
    throw new ApiError(502, 'mail_failed', 'Không gửi được email, vui lòng thử lại sau.');
  }
  return c.json({ ok: true, expiresIn: OTP_TTL_MS / 1000, resendAfter: OTP_RESEND_MS / 1000 });
});

// POST /drafts/:code/otp/verify
app.post('/drafts/:code/otp/verify', async (c) => {
  await hitRateLimit(c.env.DB, `verify:ip:${clientIp(c)}`, RATE.verifyPerIpHour);
  const row = await loadDraft(c);
  const body = await readJson(c);
  const email = parseEmail(body.email);
  if (!email) throw new ApiError(400, 'invalid_email', 'Email không hợp lệ.');
  const otp = typeof body.otp === 'string' ? body.otp.trim() : '';
  if (!/^\d{6}$/.test(otp)) throw new ApiError(400, 'invalid_otp', 'Mã xác minh gồm 6 chữ số.');

  const now = Date.now();
  // Giữ chỗ một lần thử TRƯỚC khi so sánh (chặn thử song song vượt quá 5 lần).
  const rec = await c.env.DB.prepare(
    `UPDATE otp_codes SET attempts = attempts + 1 WHERE code = ?1 AND attempts < ?2
     RETURNING email, otp_hash, expires_at, attempts`,
  )
    .bind(row.code, OTP_MAX_ATTEMPTS)
    .first<{ email: string; otp_hash: string; expires_at: number; attempts: number }>();
  if (!rec) {
    const exists = await c.env.DB.prepare('SELECT 1 AS x FROM otp_codes WHERE code = ?1').bind(row.code).first();
    if (exists) {
      throw new ApiError(429, 'otp_locked', 'Bạn đã nhập sai quá 5 lần. Vui lòng yêu cầu mã mới.');
    }
    throw new ApiError(400, 'otp_not_found', 'Chưa có mã xác minh hoặc mã đã hết hạn. Vui lòng yêu cầu mã mới.');
  }
  if (rec.expires_at <= now) {
    throw new ApiError(400, 'otp_expired', 'Mã xác minh đã hết hạn. Vui lòng yêu cầu mã mới.');
  }
  const hash = await otpHash(c.env, row.code, email, otp);
  if (!constantTimeEqual(hash, rec.otp_hash)) {
    const left = OTP_MAX_ATTEMPTS - rec.attempts;
    if (left <= 0) throw new ApiError(429, 'otp_locked', 'Bạn đã nhập sai quá 5 lần. Vui lòng yêu cầu mã mới.');
    throw new ApiError(400, 'otp_invalid', `Mã xác minh không đúng. Còn ${left} lần thử.`, { attemptsLeft: left });
  }
  await c.env.DB.batch([
    c.env.DB.prepare(
      'UPDATE invitations SET email = ?2, email_norm = ?3, email_verified_at = ?4, updated_at = ?4 WHERE code = ?1',
    ).bind(row.code, email, normalizeEmailForQuota(email), now),
    c.env.DB.prepare('DELETE FROM otp_codes WHERE code = ?1').bind(row.code),
  ]);
  return c.json({ ok: true });
});

/** Ghép + validate dữ liệu thiệp trước khi publish (dùng cho cả gói free và trả phí). */
function validateForPublish(c: Ctx, row: InvitationRow, plan: 'free' | 'paid', expiresAt: number): void {
  let userData: unknown;
  try {
    userData = JSON.parse(row.data_json);
  } catch {
    userData = {};
  }
  const merged = buildSystemData(c.env, userData, row.code, plan, expiresAt);
  const v = validateInvitationData(merged);
  const errors = v.ok ? [] : [...v.errors];
  errors.push(...checkMediaOwnership(merged, row.code));
  if (typeof merged.template === 'string' && !templateIds().has(merged.template)) {
    errors.push('template: mẫu thiệp không tồn tại');
  }
  if (errors.length) {
    throw new ApiError(422, 'invalid_data', 'Thông tin thiệp chưa đầy đủ hoặc chưa hợp lệ.', { errors });
  }
}

/** Đẩy job build (Queue, hoặc build trực tiếp nếu không có Queue). */
async function enqueueBuild(c: Ctx | null, env: Env, msg: BuildMessage): Promise<void> {
  if (env.BUILD_QUEUE) {
    try {
      await env.BUILD_QUEUE.send(msg);
      return;
    } catch (e) {
      console.error('[build] gửi Queue lỗi, build trực tiếp:', e);
    }
  }
  const job = (msg.rebuild ? rebuildInvitation(env, msg.code) : buildInvitation(env, msg.code)).catch((e) =>
    console.error('[build] build lỗi:', e),
  );
  const wait = c ? background(c, job) : job;
  if (wait) await wait;
}

// POST /drafts/:code/publish (T)
// Body: `{ plan: 'free', consent: true }` hoặc `{ plan: 'paid', days: 30, subdomain?: 'minh-lan', consent: true }`.
// Gói trả phí: tạo đơn + chuyển thiệp sang `pending_payment`, trả `{ status, order }` (QR chuyển khoản trong `order.payment`).
app.post('/drafts/:code/publish', async (c) => {
  await hitRateLimit(c.env.DB, `publish:ip:${clientIp(c)}`, RATE.publishPerIpDay);
  const row = await loadDraft(c);
  await turnstile(c);
  const body = await readJson(c);
  if (row.plan === 'paid' && row.status === 'failed') return retryPaidBuild(c, row);
  if (body.plan === 'paid') return publishPaid(c, row, body);
  if (body.plan !== 'free') throw new ApiError(400, 'invalid_plan', 'Gói không hợp lệ.');
  if (body.consent !== true) {
    throw new ApiError(400, 'consent_required', 'Vui lòng đồng ý với điều khoản và chính sách quyền riêng tư.');
  }
  if (row.status === 'building') return c.json({ status: 'building' });
  requireEditable(row);
  if (row.email_verified_at === null || !row.email_norm) {
    throw new ApiError(403, 'email_not_verified', 'Vui lòng xác minh email trước khi tạo thiệp.');
  }

  const now = Date.now();
  const expiresAt = now + FREE_PLAN_DAYS * 86400_000;
  validateForPublish(c, row, 'free', expiresAt);

  const used = await c.env.DB.prepare(
    `SELECT COUNT(*) AS n FROM invitations
      WHERE email_norm = ?1 AND plan = 'free' AND submitted_at > ?2 AND code != ?3`,
  )
    .bind(row.email_norm, now - FREE_QUOTA_WINDOW_MS, row.code)
    .first<{ n: number }>();
  if ((used?.n ?? 0) >= FREE_PER_EMAIL) {
    throw new ApiError(
      429,
      'email_quota',
      `Mỗi email chỉ tạo được ${FREE_PER_EMAIL} thiệp miễn phí trong 30 ngày.`,
    );
  }

  const upd = await c.env.DB.prepare(
    `UPDATE invitations SET status = 'building', plan = 'free', expires_at = ?2, submitted_at = ?3,
       build_error = NULL, updated_at = ?3
     WHERE code = ?1 AND status IN ('draft', 'failed')`,
  )
    .bind(row.code, expiresAt, now)
    .run();
  if (upd.meta.changes !== 1) throw new ApiError(409, 'conflict', 'Trạng thái thiệp vừa thay đổi, vui lòng thử lại.');

  await enqueueBuild(c, c.env, { code: row.code });
  return c.json({ status: 'building' });
});

function requirePaidOpen(env: Env): void {
  if (!paidPlanOpen(env)) throw new ApiError(400, 'not_implemented', 'Gói trả phí sẽ có ở giai đoạn sau.');
  if (!paymentConfigured(env)) throw new ApiError(503, 'config_error', 'Máy chủ chưa cấu hình tài khoản nhận tiền.');
}

function parsePackage(days: unknown) {
  const pkg = findPackage(days);
  if (!pkg) {
    throw new ApiError(400, 'invalid_days', `Số ngày phải là một trong: ${PAID_PACKAGES.map((p) => p.days).join(', ')}.`);
  }
  return pkg;
}

async function invitationForOrder(env: Env, code: string) {
  return env.DB.prepare('SELECT code, status, slug, expires_at FROM invitations WHERE code = ?1')
    .bind(code)
    .first<{ code: string; status: string; slug: string | null; expires_at: number | null }>();
}

/**
 * Thiệp ĐÃ thanh toán nhưng build lỗi (dữ liệu sai): chủ thiệp sửa rồi bấm tạo lại → build lại luôn,
 * giữ nguyên gói và hạn đã mua, không tạo đơn mới.
 */
async function retryPaidBuild(c: Ctx, row: InvitationRow): Promise<Response> {
  validateForPublish(c, row, 'paid', row.expires_at ?? Date.now());
  const upd = await c.env.DB.prepare(
    `UPDATE invitations SET status = 'building', build_error = NULL, updated_at = ?2 WHERE code = ?1 AND status = 'failed' AND plan = 'paid'`,
  )
    .bind(row.code, Date.now())
    .run();
  if (upd.meta.changes !== 1) throw new ApiError(409, 'conflict', 'Trạng thái thiệp vừa thay đổi, vui lòng thử lại.');
  await enqueueBuild(c, c.env, { code: row.code });
  return c.json({ status: 'building' });
}

/** Publish gói trả phí: tạo đơn, giữ tên miền riêng (nếu chọn), thiệp chờ thanh toán. */
async function publishPaid(c: Ctx, row: InvitationRow, body: Record<string, unknown>): Promise<Response> {
  requirePaidOpen(c.env);
  const pkg = parsePackage(body.days);
  if (body.consent !== true) {
    throw new ApiError(400, 'consent_required', 'Vui lòng đồng ý với điều khoản và chính sách quyền riêng tư.');
  }
  if (row.status !== 'pending_payment') requireEditable(row);
  if (row.email_verified_at === null || !row.email_norm) {
    throw new ApiError(403, 'email_not_verified', 'Vui lòng xác minh email trước khi tạo thiệp.');
  }
  const now = Date.now();
  // Đơn đã nhận một phần tiền thì không đổi gói nữa (tránh mất tiền khách) – trả lại đơn đó.
  const open = await latestOrder(c.env.DB, row.code);
  if (row.status === 'pending_payment' && open && open.status === 'pending' && open.paid_amount > 0) {
    return c.json({ status: 'pending_payment', order: orderView(c.env, open, await invitationForOrder(c.env, row.code)) });
  }
  validateForPublish(c, row, 'paid', now + pkg.days * 86400_000);

  if (body.subdomain !== undefined && body.subdomain !== null && body.subdomain !== '') {
    if (typeof body.subdomain !== 'string') throw new ApiError(400, 'invalid_subdomain', 'Tên miền không hợp lệ.');
    const chk = checkCustomSubdomain(body.subdomain);
    if (!chk.ok) throw new ApiError(400, 'invalid_subdomain', chk.message, { slug: chk.slug, reason: chk.reason });
    const r = await claimSlug(c.env.DB, row.code, chk.slug);
    if (!r.ok) throw new ApiError(409, 'subdomain_taken', 'Tên miền này đã có người dùng.', { slug: chk.slug });
  }

  const order = await createOrder(
    c.env.DB,
    { invitationCode: row.code, kind: 'new', days: pkg.days, amount: pkg.price },
    [
      c.env.DB.prepare(
        `UPDATE invitations SET status = 'pending_payment', submitted_at = ?2, build_error = NULL, updated_at = ?2
          WHERE code = ?1 AND status IN ('draft', 'failed', 'pending_payment')`,
      ).bind(row.code, now),
    ],
    now,
  );
  console.log(`[order] tạo ${order.code} thiệp ${row.code} ${pkg.days} ngày ${pkg.price}đ`);
  return c.json({ status: 'pending_payment', order: orderView(c.env, order, await invitationForOrder(c.env, row.code)) });
}

// GET /plans – bảng giá + đã mở bán chưa (builder đọc để hiện lựa chọn gói).
app.get('/plans', (c) =>
  c.json(
    { paidOpen: paidPlanOpen(c.env) && paymentConfigured(c.env), freeDays: FREE_PLAN_DAYS, packages: PAID_PACKAGES },
    200,
    { 'Cache-Control': 'public, max-age=60' },
  ),
);

// GET /drafts/:code/order – đơn gần nhất của thiệp (ưu tiên đơn đang chờ).
app.get('/drafts/:code/order', async (c) => {
  const row = await loadDraft(c);
  const o = await latestOrder(c.env.DB, row.code);
  if (!o) throw new ApiError(404, 'no_order', 'Thiệp chưa có đơn thanh toán.');
  return c.json(orderView(c.env, o, await invitationForOrder(c.env, row.code)));
});

// POST /drafts/:code/order/cancel – huỷ đơn chưa nhận tiền, thiệp chờ thanh toán quay về bản nháp để sửa tiếp.
app.post('/drafts/:code/order/cancel', async (c) => {
  const row = await loadDraft(c);
  const res = await c.env.DB.batch([
    cancelUnpaidOrdersStmt(c.env.DB, row.code),
    c.env.DB.prepare(
      `UPDATE invitations SET status = 'draft', updated_at = ?2
        WHERE code = ?1 AND status = 'pending_payment'
          AND NOT EXISTS (SELECT 1 FROM orders WHERE invitation_code = ?1 AND (status = 'pending' OR (status = 'paid' AND applied_at IS NULL)))`,
    ).bind(row.code, Date.now()),
  ]);
  const pendingLeft = await c.env.DB.prepare(`SELECT 1 AS x FROM orders WHERE invitation_code = ?1 AND status = 'pending'`)
    .bind(row.code)
    .first();
  if (pendingLeft) {
    throw new ApiError(409, 'order_partially_paid', 'Đơn đã nhận một phần tiền nên không huỷ được. Vui lòng chuyển nốt phần còn thiếu hoặc liên hệ Hỷ Vui.');
  }
  return c.json({ ok: true, cancelled: res[0]!.meta.changes, status: res[1]!.meta.changes === 1 ? 'draft' : effectiveStatus(row) });
});

// POST /drafts/:code/orders – gia hạn / nâng cấp thiệp đã publish (giữ nguyên link). Body: `{ days }`.
app.post('/drafts/:code/orders', async (c) => {
  await hitRateLimit(c.env.DB, `order:ip:${clientIp(c)}`, RATE.orderPerIpHour);
  requirePaidOpen(c.env);
  const row = await loadDraft(c);
  const body = await readJson(c);
  const pkg = parsePackage(body.days);
  if (row.status !== 'active') {
    throw new ApiError(409, 'not_renewable', 'Chỉ gia hạn được thiệp đã tạo xong.', { status: effectiveStatus(row) });
  }
  const open = await latestOrder(c.env.DB, row.code);
  if (open && orderOpen(open) && open.paid_amount > 0) {
    return c.json(orderView(c.env, open, await invitationForOrder(c.env, row.code)));
  }
  const order = await createOrder(c.env.DB, { invitationCode: row.code, kind: 'renew', days: pkg.days, amount: pkg.price });
  console.log(`[order] tạo ${order.code} gia hạn ${row.code} ${pkg.days} ngày ${pkg.price}đ`);
  return c.json(orderView(c.env, order, await invitationForOrder(c.env, row.code)), 201);
});

// GET /orders/:code – trạng thái đơn cho trang thanh toán (poll ~3 giây). Mã đơn nằm trong nội dung CK nên
// endpoint chỉ trả trạng thái, số tiền, thông tin chuyển khoản và link thiệp – không có dữ liệu cá nhân.
app.get('/orders/:code', async (c) => {
  await hitRateLimit(c.env.DB, `order-status:ip:${clientIp(c)}`, RATE.orderStatusPerIpHour);
  const code = (c.req.param('code') ?? '').toUpperCase();
  if (!ORDER_CODE_RE.test(code)) throw new ApiError(404, 'not_found', 'Không tìm thấy đơn.');
  const o = await getOrder(c.env.DB, code);
  if (!o) throw new ApiError(404, 'not_found', 'Không tìm thấy đơn.');
  return c.json(orderView(c.env, o, await invitationForOrder(c.env, o.invitation_code)));
});

/** Sau khi đơn đủ tiền: build thiệp mới / build lại thiệp gia hạn + báo Telegram. */
async function afterPaid(c: Ctx, credit: CreditResult): Promise<void> {
  const o = credit.order;
  if (!o) return;
  if (credit.applied) {
    if (credit.invitationStatus === 'building') await enqueueBuild(c, c.env, { code: o.invitation_code });
    else if (credit.invitationStatus === 'active') await enqueueBuild(c, c.env, { code: o.invitation_code, rebuild: true });
  }
  if (credit.becamePaid) {
    const p = notifyOrderPaid(c.env, o, credit.applied ? credit.invitationStatus : undefined);
    const w = background(c, p);
    if (w) await w;
  }
}

// POST /webhooks/sepay – SePay báo giao dịch (https://developer.sepay.vn/vi/sepay-webhooks/tich-hop-webhook).
// Xác thực HMAC (hoặc API key) → chống trùng theo `id` → cộng tiền vào đơn theo `code` → trả verdict:
// `{ success: true }` chỉ khi giao dịch này đã cộng vào một đơn hợp lệ; `false` = cần duyệt tay (không retry).
app.post('/webhooks/sepay', async (c) => {
  const raw = await c.req.text();
  if (raw.length > 64 * 1024) return c.json({ success: false, message: 'payload_too_large' }, 413);
  const auth = await verifySepayRequest(c.env, c.req.raw.headers, raw);
  if (!auth.ok) {
    console.warn(`[sepay] từ chối webhook: ${auth.reason}`);
    if (auth.status === 404) return errorResponse(c, new ApiError(404, 'not_found', 'Không tìm thấy.'));
    return c.json({ success: false, message: 'Unauthorized' }, 401);
  }
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return c.json({ success: false, message: 'invalid_json' }, 400);
  }
  const p = parseSepayPayload(body);
  if (!p) return c.json({ success: false, message: 'invalid_payload' }, 400);

  const outcome = await handleSepayTransaction(c.env, p, raw);
  console.log(
    `[sepay] id=${p.id} amount=${typeof p.transferAmount === 'number' ? p.transferAmount : '?'} order=${outcome.orderCode ?? '-'} ` +
      `verdict=${outcome.verdict}${outcome.note ? `/${outcome.note}` : ''}${outcome.duplicate ? ' (lặp)' : ''}`,
  );
  if (!outcome.duplicate) {
    if (outcome.credit) await afterPaid(c, outcome.credit);
    // Chỉ báo duyệt tay cho tiền VÀO không khớp (tiền ra không liên quan đơn hàng).
    if (!outcome.success && p.transferType === 'in') {
      const w = background(c, notifyReview(c.env, p, outcome));
      if (w) await w;
    }
  }
  return c.json({ success: outcome.success });
});

// GET /drafts/:code/subdomain?name=Minh Lan – kiểm tra tên miền đặt theo tên (gói trả phí).
// Trả tên đã chuẩn hoá, còn trống hay không, và gợi ý từ tên cô dâu chú rể trong bản nháp.
app.get('/drafts/:code/subdomain', async (c) => {
  await hitRateLimit(c.env.DB, `subdomain:ip:${clientIp(c)}`, RATE.subdomainCheckPerIpHour);
  const row = await loadDraft(c);
  let data: { couple?: Parameters<typeof suggestCustomSubdomains>[0] } = {};
  try {
    data = JSON.parse(row.data_json) ?? {};
  } catch {
    /* bỏ qua */
  }
  const candidates = suggestCustomSubdomains(data.couple, 8);
  const taken = await Promise.all(candidates.map((s) => isSubdomainTaken(c.env.DB, s, row.code)));
  const suggestions = candidates.filter((_, i) => !taken[i]).slice(0, 5);

  const name = (c.req.query('name') ?? '').slice(0, 100);
  const base = { current: row.slug ?? undefined, sellable: paidPlanOpen(c.env) && paymentConfigured(c.env), suggestions };
  if (!name.trim()) return c.json(base);
  const chk = checkCustomSubdomain(name);
  if (!chk.ok) {
    return c.json({ ...base, slug: chk.slug, available: false, reason: chk.reason, message: chk.message });
  }
  if (await isSubdomainTaken(c.env.DB, chk.slug, row.code)) {
    return c.json({ ...base, slug: chk.slug, available: false, reason: 'taken', message: 'Tên miền này đã có người dùng.' });
  }
  return c.json({ ...base, slug: chk.slug, available: true, url: publishedUrl(c.env, row.code, chk.slug) });
});

/** Số ngày gần nhất trả về trong biểu đồ lượt xem. */
export const STATS_DAYS = 30;

// GET /drafts/:code/stats – lượt xem / sự kiện của thiệp cho chủ thiệp (bộ đếm `event_hits`).
// `visitors` = tổng khách khác nhau theo từng ngày (khoá khách đổi mỗi ngày nên không gộp được qua ngày).
app.get('/drafts/:code/stats', async (c) => {
  const row = await loadDraft(c);
  const totals = await c.env.DB.prepare(
    'SELECT event, SUM(n) AS count, COUNT(*) AS visitors FROM event_hits WHERE code = ?1 GROUP BY event',
  )
    .bind(row.code)
    .all<{ event: string; count: number; visitors: number }>();
  const since = vnDay(Date.now() - (STATS_DAYS - 1) * 86400_000);
  const daily = await c.env.DB.prepare(
    `SELECT day, SUM(n) AS views, COUNT(*) AS visitors FROM event_hits
     WHERE code = ?1 AND event = 'invitation_view' AND day >= ?2 GROUP BY day ORDER BY day`,
  )
    .bind(row.code, since)
    .all<{ day: string; views: number; visitors: number }>();

  const events: Record<string, { count: number; visitors: number }> = {};
  for (const e of TRACK_EVENTS) events[e] = { count: 0, visitors: 0 };
  for (const r of totals.results) {
    if (r.event in events) events[r.event] = { count: r.count, visitors: r.visitors };
  }
  return c.json(
    {
      views: events.invitation_view!.count,
      visitors: events.invitation_view!.visitors,
      opens: events.invitation_open!.count,
      events,
      daily: daily.results,
      updatedAt: new Date().toISOString(),
    },
    200,
    { 'Cache-Control': 'no-store' },
  );
});

/** Số thiệp tối đa trong một lần `POST /admin/rebuild`. */
export const REBUILD_MAX = 50;

/** Chặn route admin: cần secret `ADMIN_TOKEN` (≥ 32 ký tự) và đúng Bearer. Không cấu hình → 404 như route không tồn tại. */
async function requireAdmin(c: Ctx): Promise<void> {
  const secret = c.env.ADMIN_TOKEN;
  if (!secret || secret.length < 32) throw new ApiError(404, 'not_found', 'Không tìm thấy.');
  const m = /^Bearer\s+(\S{32,512})$/.exec(c.req.header('Authorization') ?? '');
  if (!m || !constantTimeEqual(await sha256Hex(m[1]!), await sha256Hex(secret))) {
    throw new ApiError(401, 'unauthorized', 'Sai mã quản trị.');
  }
}

// POST /admin/rebuild – build lại HTML của thiệp đã publish (sau khi bật GA4, sửa template…).
// Body: `{ "codes": ["abc123", …] }` hoặc `{ "all": true }` (mọi thiệp `active`), thêm `"dryRun": true` để chỉ render thử.
// Không đổi trạng thái thiệp; thiệp lỗi dữ liệu giữ nguyên HTML cũ và được báo trong `results`.
app.post('/admin/rebuild', async (c) => {
  await requireAdmin(c);
  const body = await readJson(c, 16 * 1024);
  const dryRun = body.dryRun === true;
  let codes: string[];
  if (body.all === true) {
    const rows = await c.env.DB.prepare(`SELECT code FROM invitations WHERE status = 'active' ORDER BY code LIMIT ?1`)
      .bind(REBUILD_MAX + 1)
      .all<{ code: string }>();
    codes = rows.results.map((r) => r.code);
  } else if (Array.isArray(body.codes) && body.codes.every((x) => typeof x === 'string' && isValidInvitationCode(x))) {
    codes = [...new Set(body.codes as string[])];
  } else {
    throw new ApiError(400, 'invalid_body', 'Cần `codes` (mảng mã thiệp hợp lệ) hoặc `all: true`.');
  }
  if (codes.length > REBUILD_MAX) {
    throw new ApiError(400, 'too_many', `Tối đa ${REBUILD_MAX} thiệp mỗi lần.`);
  }
  const results = [];
  for (const code of codes) results.push(await rebuildInvitation(c.env, code, dryRun));
  console.log(`[admin] rebuild dryRun=${dryRun} ${results.map((r) => `${r.code}:${r.ok ? 'ok' : r.error}`).join(' ')}`);
  return c.json({ dryRun, results });
});

// POST /admin/subdomain – gắn tên miền đặt theo tên cho một thiệp (bán tay khi gói trả phí chưa tự động).
// Body: `{ "code": "abc1234", "subdomain": "minh-lan" }`; `"subdomain": null` để gỡ. Thiệp đang `active`
// được build lại ngay để link chia sẻ/ảnh OG dùng tên mới. Mã ngẫu nhiên cũ vẫn mở được (chuyển về tên mới).
app.post('/admin/subdomain', async (c) => {
  await requireAdmin(c);
  const body = await readJson(c, 4 * 1024);
  const code = typeof body.code === 'string' ? body.code : '';
  if (!isValidInvitationCode(code)) throw new ApiError(400, 'invalid_body', 'Cần `code` là mã thiệp hợp lệ.');
  let slug: string | null = null;
  if (body.subdomain === null) {
    const res = await c.env.DB.prepare('UPDATE invitations SET slug = NULL, updated_at = ?2 WHERE code = ?1')
      .bind(code, Date.now())
      .run();
    if (res.meta.changes !== 1) throw new ApiError(404, 'not_found', 'Không tìm thấy thiệp.');
  } else {
    if (typeof body.subdomain !== 'string') throw new ApiError(400, 'invalid_body', 'Cần `subdomain` (chuỗi) hoặc null.');
    const chk = checkCustomSubdomain(body.subdomain);
    if (!chk.ok) throw new ApiError(400, 'invalid_subdomain', chk.message, { slug: chk.slug, reason: chk.reason });
    const r = await claimSlug(c.env.DB, code, chk.slug);
    if (!r.ok && r.reason === 'not_found') throw new ApiError(404, 'not_found', 'Không tìm thấy thiệp.');
    if (!r.ok) throw new ApiError(409, 'subdomain_taken', 'Tên miền này đã có người dùng.', { slug: chk.slug });
    slug = chk.slug;
  }
  const rebuild = await rebuildInvitation(c.env, code);
  console.log(`[admin] subdomain ${code} → ${slug ?? '(gỡ)'} rebuild=${rebuild.ok ? 'ok' : rebuild.error}`);
  return c.json({ code, slug, url: publishedUrl(c.env, code, slug), rebuild });
});

// POST /admin/orders/:code/confirm – xác nhận tay tiền đã vào tài khoản cho một đơn (webhook không khớp được:
// sai nội dung CK, chuyển sau hạn, đơn đã huỷ…). Body: `{ "amount": 30000 }` (số tiền thực nhận, VND).
// Đi qua cùng đường cộng tiền với webhook: đủ tiền → đơn `paid`, cộng ngày, build thiệp.
app.post('/admin/orders/:code/confirm', async (c) => {
  await requireAdmin(c);
  const code = (c.req.param('code') ?? '').toUpperCase();
  if (!ORDER_CODE_RE.test(code)) throw new ApiError(400, 'invalid_code', 'Mã đơn không hợp lệ.');
  const body = await readJson(c, 4 * 1024);
  const amount = body.amount;
  if (typeof amount !== 'number' || !Number.isSafeInteger(amount) || amount <= 0 || amount > 100_000_000) {
    throw new ApiError(400, 'invalid_amount', 'Cần `amount` là số tiền VND (số nguyên dương).');
  }
  const credit = await adminCreditOrder(c.env, code, amount);
  if (!credit.order) throw new ApiError(404, 'not_found', 'Không tìm thấy đơn.');
  console.log(`[admin] confirm ${code} +${amount} credited=${credit.credited} paid=${credit.becamePaid} applied=${credit.applied}`);
  await afterPaid(c, credit);
  return c.json({
    credited: credit.credited,
    becamePaid: credit.becamePaid,
    applied: credit.applied,
    order: orderView(c.env, credit.order, await invitationForOrder(c.env, credit.order.invitation_code)),
  });
});

// GET /admin/payments?verdict=unmatched – giao dịch SePay gần đây (mặc định: chưa khớp đơn, cần duyệt).
app.get('/admin/payments', async (c) => {
  await requireAdmin(c);
  const verdict = c.req.query('verdict') ?? 'unmatched';
  const rows = await c.env.DB.prepare(
    `SELECT id, received_at, gateway, account_number, code, transfer_type, amount, reference_code, transaction_date,
            order_code, verdict, success, note
       FROM sepay_events WHERE (?1 = 'all' OR verdict = ?1) ORDER BY received_at DESC LIMIT 100`,
  )
    .bind(verdict)
    .all();
  return c.json({ events: rows.results });
});

// POST /admin/notify-test – gửi thử tổng kết hôm qua qua Telegram (kiểm tra secret bot).
app.post('/admin/notify-test', async (c) => {
  await requireAdmin(c);
  if (!c.env.TELEGRAM_BOT_TOKEN || !c.env.TELEGRAM_CHAT_ID) {
    throw new ApiError(409, 'not_configured', 'Chưa đặt TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID.');
  }
  const sent = await sendTelegram(c.env, summaryMessage(c.env, await dailySummary(c.env)));
  return c.json({ sent }, sent ? 200 : 502);
});

// GET /drafts/:code/status
app.get('/drafts/:code/status', async (c) => {
  const row = await loadDraft(c);
  const status = effectiveStatus(row);
  return c.json({
    status,
    plan: row.plan,
    publishedUrl: status === 'active' ? publishedUrl(c.env, row.code, row.slug) : undefined,
    expiresAt: iso(row.expires_at),
    error: row.status === 'failed' ? (row.build_error ?? undefined) : undefined,
  });
});
