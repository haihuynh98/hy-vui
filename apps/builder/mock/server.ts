/**
 * Mock API tối giản theo hợp đồng `docs/phase-1-api.md` – để chạy thử builder end-to-end
 * khi API thật (apps/api) chưa xong. Lưu mọi thứ trong bộ nhớ. KHÔNG dùng cho production.
 *
 *   npm run mock -w @wedding/builder          # http://localhost:8788
 *   PORT=8790 MOCK_OTP=111111 npm run mock -w @wedding/builder
 *
 * - Turnstile: chỉ kiểm tra có header `CF-Turnstile-Response`.
 * - OTP: in ra console; mặc định luôn là `MOCK_OTP` (123456) cho dễ test.
 * - Publish: `building` → `active` sau `MOCK_BUILD_MS` (3 giây). `MOCK_FAIL_BUILD=1` để giả lập lỗi build.
 * - `MOCK_SEED_ACTIVE=1` (kèm `MOCK_SEED_TEMPLATE=<id mẫu>` nếu muốn): tạo sẵn một thiệp đã xuất bản (in link sửa ra console) để xem màn quản lý + lượt xem.
 * - `MOCK_PAID=1`: mở gói trả phí. Giả lập tiền vào: `curl -XPOST localhost:8788/mock/pay/<MÃ ĐƠN> -d '{"amount":30000}'`.
 * - Phục vụ luôn `/media/<mã>/<tên>` (Vite dev server proxy `/media` sang đây cho khung xem trước).
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { createHash, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import {
  PAID_PACKAGES,
  PRICE_PER_DAY,
  findPackage,
  checkCustomSubdomain,
  isValidInvitationCode,
  suggestCustomSubdomains,
  validateInvitationData,
  VIETQR_BANKS,
  type InvitationData,
} from '@wedding/shared';
import { listTemplates, sampleData } from '@wedding/templates';

const PORT = Number(process.env.PORT ?? 8788);
const OTP = process.env.MOCK_OTP ?? '123456';
const BUILD_MS = Number(process.env.MOCK_BUILD_MS ?? 3000);
const FAIL_BUILD = process.env.MOCK_FAIL_BUILD === '1';
const ORIGINS = new Set(['https://hyvui.com', 'http://localhost:5173', 'http://127.0.0.1:5173']);
const MAX_IMAGE = 2 * 1024 * 1024;
const MAX_MP3 = 8 * 1024 * 1024;
const TYPES = new Set(['image/webp', 'image/avif', 'image/jpeg', 'audio/mpeg']);
const NAME_RE = /^[a-z0-9-]{1,40}\.(webp|avif|jpg|mp3)$/;

type Status = 'draft' | 'building' | 'active' | 'expired' | 'pending_payment' | 'failed';
interface Draft {
  code: string;
  tokenHash: string;
  status: Status;
  plan: 'free' | 'paid';
  data: Partial<InvitationData>;
  email?: string;
  emailVerified: boolean;
  otp?: { email: string; code: string; expires: number; tries: number; sentAt: number };
  expiresAt?: string;
  media: Map<string, { type: string; body: Buffer }>;
}

const drafts = new Map<string, Draft>();

// ---- Gói trả phí (MOCK_PAID=1) ----
const PAID = process.env.MOCK_PAID === '1';
interface Order {
  code: string;
  draft: string;
  kind: 'new' | 'renew';
  days: number;
  amount: number;
  paid: number;
  status: 'pending' | 'paid' | 'cancelled';
  bonus: number;
  createdAt: number;
  expiresAt: number;
  slug?: string;
}
const orders = new Map<string, Order>();
function newOrderCode(): string {
  const a = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let s = 'HV';
  for (let i = 0; i < 8; i++) s += a[Math.floor(Math.random() * a.length)];
  return s;
}
function orderJson(o: Order) {
  const d = drafts.get(o.draft);
  const remaining = Math.max(0, o.amount - o.paid);
  const memo = o.code;
  return {
    code: o.code,
    kind: o.kind,
    days: o.days,
    amount: o.amount,
    paidAmount: o.paid,
    remaining,
    status: o.status,
    bonusDays: o.bonus,
    createdAt: new Date(o.createdAt).toISOString(),
    expiresAt: new Date(o.expiresAt).toISOString(),
    payment:
      o.status === 'pending'
        ? {
            bank: 'MBBank',
            accountNumber: '0123456789',
            accountName: 'HY VUI DEMO',
            amount: remaining,
            memo,
            qrUrl: `https://vietqr.app/img?acc=0123456789&bank=MBBank&amount=${remaining}&des=${memo}&template=compact`,
          }
        : undefined,
    invitation: d
      ? { status: d.status, expiresAt: d.expiresAt, publishedUrl: d.status === 'active' ? `https://${o.slug ?? d.code}.hyvui.com` : undefined }
      : undefined,
  };
}
function newOrder(d: Draft, kind: 'new' | 'renew', days: number, price: number, slug?: string): Order {
  for (const o of orders.values()) if (o.draft === d.code && o.status === 'pending' && o.paid === 0) o.status = 'cancelled';
  const o: Order = { code: newOrderCode(), draft: d.code, kind, days, amount: price, paid: 0, status: 'pending', bonus: 0, createdAt: Date.now(), expiresAt: Date.now() + 3 * 86400_000, slug };
  orders.set(o.code, o);
  console.log(`  ↳ đơn ${o.code} (${days} ngày, ${price}đ) – giả lập tiền vào: curl -XPOST localhost:${PORT}/mock/pay/${o.code} -d '{"amount":${price}}'`);
  return o;
}
function latestOrderOf(code: string): Order | undefined {
  return [...orders.values()].filter((o) => o.draft === code).sort((a, b) => (a.status === 'pending' ? -1 : 0) - (b.status === 'pending' ? -1 : 0) || b.createdAt - a.createdAt)[0];
}
const sha = (s: string) => createHash('sha256').update(s).digest('hex');

function send(res: ServerResponse, status: number, body?: unknown, headers: Record<string, string> = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...headers });
  res.end(body === undefined ? undefined : JSON.stringify(body));
}
function fail(res: ServerResponse, status: number, code: string, message: string, details?: unknown) {
  send(res, status, { error: { code, message, ...(details !== undefined ? { details } : {}) } });
}
async function readBody(req: IncomingMessage, limit: number): Promise<Buffer | null> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const c of req) {
    size += (c as Buffer).length;
    if (size > limit) return null;
    chunks.push(c as Buffer);
  }
  return Buffer.concat(chunks);
}
async function readJson(req: IncomingMessage): Promise<Record<string, unknown> | null> {
  const b = await readBody(req, 1024 * 1024);
  if (!b) return null;
  try {
    const v = JSON.parse(b.toString('utf8') || '{}');
    return v && typeof v === 'object' ? v : null;
  } catch {
    return null;
  }
}
function newCode(): string {
  for (;;) {
    const len = 6 + Math.floor(Math.random() * 3);
    const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789';
    const code = Array.from(randomBytes(len), (b) => alphabet[b % alphabet.length]).join('');
    if (isValidInvitationCode(code) && !drafts.has(code)) return code;
  }
}
function auth(req: IncomingMessage, code: string): Draft | 'missing' | 'not_found' | 'forbidden' {
  const h = req.headers.authorization ?? '';
  const m = /^Bearer (.+)$/.exec(h);
  if (!m) return 'missing';
  const d = drafts.get(code);
  if (!d) return 'not_found';
  return d.tokenHash === sha(m[1]!) ? d : 'forbidden';
}
const hasTurnstile = (req: IncomingMessage) => !!req.headers['cf-turnstile-response'];

const server = createServer(async (req, res) => {
  const origin = req.headers.origin;
  if (origin && ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, CF-Turnstile-Response');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Max-Age', '600');
  }
  if (req.method === 'OPTIONS') return send(res, 204);

  const url = new URL(req.url ?? '/', 'http://localhost');
  const p = url.pathname;
  const method = req.method ?? 'GET';
  console.log(`${method} ${p}`);

  try {
    if (p === '/health') return send(res, 200, { ok: true });
    if (p === '/templates') return send(res, 200, listTemplates());
    if (p === '/banks') return send(res, 200, VIETQR_BANKS);
    if (p === '/plans') return send(res, 200, { paidOpen: PAID, freeDays: 10, packages: PAID_PACKAGES });
    let om = /^\/orders\/(HV[A-Z0-9]{8})$/.exec(p);
    if (om && method === 'GET') {
      const o = orders.get(om[1]!);
      return o ? send(res, 200, orderJson(o)) : fail(res, 404, 'not_found', 'Không tìm thấy đơn.');
    }
    om = /^\/mock\/pay\/(HV[A-Z0-9]{8})$/.exec(p);
    if (om && method === 'POST') {
      const o = orders.get(om[1]!);
      const amount = Number((await readJson(req))?.amount ?? 0);
      if (!o || o.status !== 'pending' || !(amount > 0)) return send(res, 200, { success: false });
      o.paid += amount;
      if (o.paid >= o.amount) {
        o.status = 'paid';
        o.bonus = Math.floor((o.paid - o.amount) / PRICE_PER_DAY);
        const d = drafts.get(o.draft)!;
        const base = o.kind === 'new' ? Date.now() : Math.max(Date.now(), d.expiresAt ? Date.parse(d.expiresAt) : 0);
        d.expiresAt = new Date(base + (o.days + o.bonus) * 86400_000).toISOString();
        d.plan = 'paid';
        if (d.status === 'pending_payment') {
          d.status = 'building';
          setTimeout(() => (d.status = 'active'), BUILD_MS);
        }
      }
      return send(res, 200, { success: true });
    }

    // Phục vụ media cho khung xem trước (thay cho site-worker khi dev).
    let m = /^\/media\/([a-z0-9-]+)\/([a-z0-9-]{1,40}\.(?:webp|avif|jpg|mp3))$/.exec(p);
    if (m && method === 'GET') {
      const f = drafts.get(m[1]!)?.media.get(m[2]!);
      if (!f) return fail(res, 404, 'not_found', 'Không có file.');
      res.writeHead(200, { 'Content-Type': f.type, 'Cache-Control': 'public, max-age=3600' });
      return res.end(f.body);
    }

    if (p === '/drafts' && method === 'POST') {
      if (!hasTurnstile(req)) return fail(res, 403, 'turnstile_failed', 'Xác minh chống spam thất bại, vui lòng thử lại.');
      const body = await readJson(req);
      const template = typeof body?.template === 'string' ? body.template : '';
      if (!listTemplates().some((t) => t.id === template)) return fail(res, 400, 'invalid_template', 'Mẫu thiệp không tồn tại.');
      const code = newCode();
      const editToken = randomBytes(32).toString('base64url');
      drafts.set(code, {
        code,
        tokenHash: sha(editToken),
        status: 'draft',
        plan: 'free',
        data: { template },
        emailVerified: false,
        media: new Map(),
      });
      return send(res, 201, { code, editToken, editUrl: `https://hyvui.com/edit/${code}#${editToken}` });
    }

    m = /^\/drafts\/([a-z0-9-]+)(\/.*)?$/.exec(p);
    if (!m) return fail(res, 404, 'not_found', 'Không tìm thấy.');
    const a = auth(req, m[1]!);
    if (a === 'missing') return fail(res, 401, 'unauthorized', 'Thiếu mã quyền sửa.');
    if (a === 'not_found') return fail(res, 404, 'not_found', 'Không tìm thấy bản nháp.');
    if (a === 'forbidden') return fail(res, 401, 'unauthorized', 'Link sửa thiệp không đúng.');
    const d = a;
    const rest = m[2] ?? '';

    if (rest === '' && method === 'GET') {
      return send(res, 200, {
        code: d.code,
        status: d.status,
        plan: d.plan,
        data: d.data,
        email: d.email,
        emailVerified: d.emailVerified,
        expiresAt: d.expiresAt,
        publishedUrl: d.status === 'active' ? `https://${d.code}.hyvui.com` : undefined,
      });
    }
    if (rest === '/subdomain' && method === 'GET') {
      // Mock: "da-co" coi như đã có người dùng.
      const base = { sellable: false, suggestions: suggestCustomSubdomains(d.data.couple) };
      const name = url.searchParams.get('name') ?? '';
      if (!name.trim()) return send(res, 200, base);
      const chk = checkCustomSubdomain(name);
      if (!chk.ok) return send(res, 200, { ...base, slug: chk.slug, available: false, reason: chk.reason, message: chk.message });
      if (chk.slug === 'da-co') {
        return send(res, 200, { ...base, slug: chk.slug, available: false, reason: 'taken', message: 'Tên miền này đã có người dùng.' });
      }
      return send(res, 200, { ...base, slug: chk.slug, available: true, url: `https://${chk.slug}.hyvui.com` });
    }
    if (rest === '/stats' && method === 'GET') {
      const today = new Date(Date.now() + 7 * 3600_000);
      const daily = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(today.getTime() - (6 - i) * 86400_000).toISOString().slice(0, 10);
        const v = [3, 8, 5, 14, 22, 9, 12][i]!;
        return { day: d, views: v + Math.floor(v / 3), visitors: v };
      });
      const views = daily.reduce((a, r) => a + r.views, 0);
      const visitors = daily.reduce((a, r) => a + r.visitors, 0);
      const ev = (count: number, visitors: number) => ({ count, visitors });
      return send(res, 200, {
        views,
        visitors,
        opens: 61,
        events: {
          invitation_view: ev(views, visitors),
          invitation_open: ev(61, 55),
          map_click: ev(18, 15),
          calendar_add: ev(9, 9),
          gift_qr_view: ev(14, 12),
          account_copy: ev(6, 6),
          music_play: ev(30, 28),
          gallery_open: ev(25, 19),
          share_click: ev(4, 4),
        },
        daily,
        updatedAt: new Date().toISOString(),
      });
    }
    if (rest === '' && method === 'PUT') {
      if (d.status === 'active' || d.status === 'building') return fail(res, 409, 'already_published', 'Thiệp đã được tạo, không sửa được nữa.');
      const body = await readJson(req);
      if (!body || typeof body.data !== 'object' || body.data === null) return fail(res, 400, 'bad_request', 'Thiếu data.');
      const { plan: _p, expiresAt: _e, invitationCode: _c, ...data } = body.data as Record<string, unknown>;
      d.data = data as Partial<InvitationData>;
      return send(res, 200, { ok: true, savedAt: new Date().toISOString() });
    }

    m = /^\/media\/(.+)$/.exec(rest);
    if (m) {
      const name = m[1]!;
      if (!NAME_RE.test(name)) return fail(res, 400, 'invalid_name', 'Tên file không hợp lệ.');
      if (method === 'DELETE') {
        d.media.delete(name);
        return send(res, 200, { ok: true });
      }
      if (method === 'PUT') {
        const type = (req.headers['content-type'] ?? '').split(';')[0]!.trim();
        if (!TYPES.has(type)) return fail(res, 415, 'unsupported_type', 'Định dạng file không được hỗ trợ.');
        const isMp3 = type === 'audio/mpeg';
        if (isMp3 !== name.endsWith('.mp3')) return fail(res, 400, 'type_mismatch', 'Đuôi file không khớp định dạng.');
        const body = await readBody(req, isMp3 ? MAX_MP3 : MAX_IMAGE);
        if (!body) return fail(res, 413, 'too_large', isMp3 ? 'File nhạc tối đa 8 MB.' : 'Ảnh tối đa 2 MB (sau khi nén).');
        const images = [...d.media.keys()].filter((k) => !k.endsWith('.mp3')).length;
        if (!isMp3 && images >= 31 && !d.media.has(name)) return fail(res, 400, 'too_many_files', 'Đã đạt giới hạn 31 ảnh.');
        d.media.set(name, { type, body });
        console.log(`  ↳ lưu ${name}: ${(body.length / 1024).toFixed(0)} KB (${type})`);
        return send(res, 200, { key: `media/${d.code}/${name}`, url: `/media/${d.code}/${name}` });
      }
    }

    if (rest === '/otp' && method === 'POST') {
      if (!hasTurnstile(req)) return fail(res, 403, 'turnstile_failed', 'Xác minh chống spam thất bại, vui lòng thử lại.');
      const body = await readJson(req);
      const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return fail(res, 400, 'invalid_email', 'Email không hợp lệ.');
      if (d.otp && Date.now() - d.otp.sentAt < 60_000) {
        return fail(res, 429, 'otp_cooldown', 'Vui lòng đợi 60 giây trước khi gửi lại mã.');
      }
      d.otp = { email, code: OTP, expires: Date.now() + 10 * 60_000, tries: 0, sentAt: Date.now() };
      d.email = email;
      d.emailVerified = false;
      console.log(`  ↳ [OTP] ${email}: ${OTP}`);
      return send(res, 200, { ok: true });
    }
    if (rest === '/otp/verify' && method === 'POST') {
      const body = await readJson(req);
      const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
      const otp = typeof body?.otp === 'string' ? body.otp : '';
      const o = d.otp;
      if (!o || o.email !== email || Date.now() > o.expires) return fail(res, 400, 'otp_expired', 'Mã xác minh đã hết hạn, hãy gửi lại mã mới.');
      if (o.tries >= 5) return fail(res, 429, 'otp_locked', 'Nhập sai quá 5 lần, hãy gửi lại mã mới.');
      if (otp !== o.code) {
        o.tries++;
        return fail(res, 400, 'otp_invalid', `Mã xác minh không đúng (còn ${5 - o.tries} lần thử).`);
      }
      d.emailVerified = true;
      d.otp = undefined;
      return send(res, 200, { ok: true });
    }
    if (rest === '/publish' && method === 'POST') {
      if (!hasTurnstile(req)) return fail(res, 403, 'turnstile_failed', 'Xác minh chống spam thất bại, vui lòng thử lại.');
      const body = await readJson(req);
      if (body?.plan === 'paid') {
        if (!PAID) return fail(res, 400, 'not_implemented', 'Gói trả phí sẽ có ở giai đoạn sau.');
        const pkg = findPackage(body.days);
        if (!pkg) return fail(res, 400, 'invalid_days', 'Số ngày không hợp lệ.');
        if (!d.emailVerified) return fail(res, 400, 'email_not_verified', 'Bạn cần xác minh email trước khi tạo thiệp.');
        d.status = 'pending_payment';
        const o = newOrder(d, 'new', pkg.days, pkg.price, typeof body.subdomain === 'string' ? body.subdomain : undefined);
        return send(res, 200, { status: 'pending_payment', order: orderJson(o) });
      }
      if (body?.plan !== 'free' || body.consent !== true) return fail(res, 400, 'bad_request', 'Cần chọn gói và đồng ý chính sách.');
      if (!d.emailVerified) return fail(res, 400, 'email_not_verified', 'Bạn cần xác minh email trước khi tạo thiệp.');
      if (d.status === 'active' || d.status === 'building') return fail(res, 409, 'already_published', 'Thiệp đã được tạo.');
      const expiresAt = new Date(Date.now() + 10 * 86400_000).toISOString();
      const v = validateInvitationData({ ...d.data, plan: 'free', expiresAt, invitationCode: d.code });
      if (!v.ok) return fail(res, 400, 'validation_failed', 'Thông tin thiệp chưa hợp lệ.', v.errors);
      d.status = 'building';
      d.expiresAt = expiresAt;
      setTimeout(() => {
        d.status = FAIL_BUILD ? 'failed' : 'active';
        console.log(`  ↳ build ${d.code}: ${d.status}`);
      }, BUILD_MS);
      return send(res, 202, { status: 'building' });
    }
    if (rest === '/order' && method === 'GET') {
      const o = latestOrderOf(d.code);
      return o ? send(res, 200, orderJson(o)) : fail(res, 404, 'no_order', 'Thiệp chưa có đơn thanh toán.');
    }
    if (rest === '/order/cancel' && method === 'POST') {
      for (const o of orders.values()) if (o.draft === d.code && o.status === 'pending' && o.paid === 0) o.status = 'cancelled';
      if (d.status === 'pending_payment') d.status = 'draft';
      return send(res, 200, { ok: true, status: d.status });
    }
    if (rest === '/orders' && method === 'POST') {
      const pkg = findPackage((await readJson(req))?.days);
      if (!PAID || !pkg) return fail(res, 400, 'invalid_days', 'Số ngày không hợp lệ.');
      if (d.status !== 'active' && d.status !== 'expired') return fail(res, 409, 'not_renewable', 'Chỉ gia hạn được thiệp đã tạo xong.');
      return send(res, 201, orderJson(newOrder(d, 'renew', pkg.days, pkg.price)));
    }
    if (rest === '/status' && method === 'GET') {
      return send(res, 200, {
        status: d.status,
        plan: d.plan,
        expiresAt: d.expiresAt,
        publishedUrl: d.status === 'active' ? `https://${d.code}.hyvui.com` : undefined,
      });
    }
    return fail(res, 404, 'not_found', 'Không tìm thấy.');
  } catch (e) {
    console.error(e);
    return fail(res, 500, 'internal', 'Lỗi máy chủ (mock).');
  }
});

server.listen(PORT, () => {
  console.log(`Mock API Hỷ Vui: http://localhost:${PORT}  (OTP = ${OTP})`);
  if (process.env.MOCK_SEED_ACTIVE === '1') {
    const code = newCode();
    const editToken = randomBytes(32).toString('base64url');
    const sample = sampleData(process.env.MOCK_SEED_TEMPLATE ?? listTemplates()[0]!.id);
    const hero = readFileSync(new URL('../public/demo/couple.webp', import.meta.url));
    sample.media = { hero: { key: `media/${code}/hero-demo.webp`, url: `/media/${code}/hero-demo.webp` }, sessions: [], gallery: [] };
    drafts.set(code, {
      code,
      tokenHash: sha(editToken),
      status: 'active',
      plan: 'free',
      data: sample,
      email: 'demo@example.com',
      emailVerified: true,
      expiresAt: new Date(Date.now() + 10 * 86400_000).toISOString(),
      media: new Map([['hero-demo.webp', { type: 'image/webp', body: hero }]]),
    });
    console.log(`  ↳ Thiệp mẫu đã xuất bản: http://localhost:5173/edit/${code}#${editToken}`);
  }
});
