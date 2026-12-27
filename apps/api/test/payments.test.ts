import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MockInstance } from 'vitest';
import { siteKey } from '../src/build';
import type { Env } from '../src/env';
import { hmacSha256Hex } from '../src/lib/crypto';
import { verifySepayRequest } from '../src/payments';
import { call, createDraft, mockTurnstile, noQueueEnv, testEnv, userData, verifyEmail } from './helpers';

const SECRET = 'sepay-test-secret-0123456789abcdef';
const ADMIN = 'test-admin-token-0123456789abcdefghij';
const ACC = '0123456789';

const payEnv: Env = {
  ...noQueueEnv,
  PAID_PLAN_OPEN: 'true',
  PAY_BANK: 'MBBank',
  PAY_ACCOUNT_NUMBER: ACC,
  PAY_ACCOUNT_NAME: 'HY VUI',
  SEPAY_WEBHOOK_SECRET: SECRET,
};

let nextId = 900_000;
function tx(over: Record<string, unknown> = {}) {
  return {
    id: nextId++,
    gateway: 'MBBank',
    transactionDate: '2026-12-16 10:00:00',
    accountNumber: ACC,
    subAccount: '',
    code: null,
    content: 'chuyen tien',
    transferType: 'in',
    description: 'NGUYEN VAN A chuyen tien',
    transferAmount: 30000,
    accumulated: 0,
    referenceCode: 'FT0001',
    ...over,
  };
}

async function sepay(body: unknown, opts: { secret?: string; ts?: number; env?: Env; raw?: string } = {}) {
  const raw = opts.raw ?? JSON.stringify(body);
  const ts = String(opts.ts ?? Math.floor(Date.now() / 1000));
  const sig = `sha256=${await hmacSha256Hex(opts.secret ?? SECRET, `${ts}.${raw}`)}`;
  return call('/webhooks/sepay', {
    method: 'POST',
    turnstile: null,
    env: opts.env ?? payEnv,
    headers: { 'Content-Type': 'application/json', 'X-SePay-Signature': sig, 'X-SePay-Timestamp': ts },
    body: new TextEncoder().encode(raw),
  });
}

interface OrderJson {
  code: string;
  amount: number;
  paidAmount: number;
  remaining: number;
  status: string;
  bonusDays: number;
  days: number;
  payment?: { qrUrl: string; memo: string; amount: number; accountNumber: string };
  invitation?: { status: string; publishedUrl?: string; expiresAt?: string };
}

/** Bản nháp đủ dữ liệu + email đã xác minh, sẵn sàng publish. */
async function readyDraft(ip: string) {
  const { code, editToken: token } = await createDraft(ip);
  await call(`/drafts/${code}`, { method: 'PUT', token, body: { data: userData(code) }, ip });
  await verifyEmail(code, token, `pay-${code}@example.com`, ip);
  return { code, token };
}

async function publishPaid(code: string, token: string, body: Record<string, unknown> = {}, ip = '198.51.100.77') {
  return call(`/drafts/${code}/publish`, { method: 'POST', token, ip, env: payEnv, body: { plan: 'paid', days: 30, consent: true, ...body } });
}

async function invitation(code: string) {
  return testEnv.DB.prepare('SELECT status, plan, expires_at, slug FROM invitations WHERE code = ?1')
    .bind(code)
    .first<{ status: string; plan: string; expires_at: number | null; slug: string | null }>();
}

let fetchSpy: MockInstance<typeof fetch>;
beforeEach(() => {
  fetchSpy = mockTurnstile();
});
afterEach(() => fetchSpy.mockRestore());

describe('xác thực webhook SePay', () => {
  it('không cấu hình secret → 404 (đóng)', async () => {
    const res = await sepay(tx(), { env: { ...payEnv, SEPAY_WEBHOOK_SECRET: undefined, SEPAY_API_KEY: undefined } });
    expect(res.status).toBe(404);
  });

  it('sai chữ ký / timestamp cũ → 401, không ghi gì', async () => {
    const t = tx();
    expect((await sepay(t, { secret: 'sai-secret-0123456789abcdef' })).status).toBe(401);
    expect((await sepay(t, { ts: Math.floor(Date.now() / 1000) - 600 })).status).toBe(401);
    const row = await testEnv.DB.prepare('SELECT 1 FROM sepay_events WHERE id = ?1').bind(t.id).first();
    expect(row).toBeNull();
  });

  it('API key khi không có HMAC', async () => {
    const env = { ...payEnv, SEPAY_WEBHOOK_SECRET: undefined, SEPAY_API_KEY: 'apikey-0123456789abcdef' };
    const h = (v: string) => new Headers({ Authorization: v });
    expect(await verifySepayRequest(env, h('Apikey apikey-0123456789abcdef'), '{}')).toEqual({ ok: true });
    expect((await verifySepayRequest(env, h('Apikey sai'), '{}')).ok).toBe(false);
  });
});

describe('gói trả phí: publish → QR → webhook → thiệp active', () => {
  it('chưa mở bán → not_implemented', async () => {
    const { code, token } = await readyDraft('198.51.100.70');
    const res = await call(`/drafts/${code}/publish`, {
      method: 'POST',
      token,
      ip: '198.51.100.70',
      body: { plan: 'paid', days: 30, consent: true },
    });
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe('not_implemented');
  });

  it('GET /plans', async () => {
    const res = await call('/plans', { turnstile: null, env: payEnv });
    const j = (await res.json()) as { paidOpen: boolean; packages: { days: number; price: number }[] };
    expect(j.paidOpen).toBe(true);
    expect(j.packages[0]).toEqual({ days: 30, price: 30000 });
  });

  it('số ngày không có trong bảng giá → 400', async () => {
    const { code, token } = await readyDraft('198.51.100.71');
    expect((await publishPaid(code, token, { days: 7 }, '198.51.100.71')).status).toBe(400);
  });

  it('chuyển đủ tiền: đơn paid, thiệp build không quảng cáo, có tên miền riêng; replay không cộng lần hai', async () => {
    const { code, token } = await readyDraft('198.51.100.72');
    const res = await publishPaid(code, token, { subdomain: 'Minh Lan Pay' }, '198.51.100.72');
    expect(res.status).toBe(200);
    const { status, order } = (await res.json()) as { status: string; order: OrderJson };
    expect(status).toBe('pending_payment');
    expect(order.code).toMatch(/^HV[A-Z0-9]{8}$/);
    expect(order).toMatchObject({ amount: 30000, paidAmount: 0, remaining: 30000, status: 'pending', days: 30 });
    expect(order.payment?.memo).toBe(order.code);
    expect(order.payment?.qrUrl).toContain('https://vietqr.app/img?');
    expect(order.payment?.qrUrl).toContain(`des=${order.code}`);
    expect(order.payment?.qrUrl).toContain('amount=30000');
    expect((await invitation(code))?.status).toBe('pending_payment');
    expect((await invitation(code))?.slug).toBe('minh-lan-pay');

    // Đang chờ thanh toán → không sửa được
    expect((await call(`/drafts/${code}`, { method: 'PUT', token, body: { data: userData(code) } })).status).toBe(409);

    const t = tx({ code: order.code.toLowerCase(), content: `${order.code} chuyen tien`, transferAmount: 30000 });
    const r1 = await sepay(t);
    expect(r1.status).toBe(200);
    expect(await r1.json()).toEqual({ success: true });

    const inv = await invitation(code);
    expect(inv?.status).toBe('active');
    expect(inv?.plan).toBe('paid');
    expect(inv!.expires_at! - Date.now()).toBeGreaterThan(29.9 * 86400_000);
    expect(inv!.expires_at! - Date.now()).toBeLessThanOrEqual(30 * 86400_000);
    const html = await (await testEnv.BUCKET.get(siteKey(code)))!.text();
    expect(html).toContain('https://minh-lan-pay.hyvui.com');
    expect(html).not.toContain('adsbygoogle');

    // Replay cùng id → cùng verdict, không cộng thêm
    const r2 = await sepay(t);
    expect(await r2.json()).toEqual({ success: true });
    const st = (await (await call(`/orders/${order.code}`, { turnstile: null, env: payEnv })).json()) as OrderJson;
    expect(st).toMatchObject({ status: 'paid', paidAmount: 30000, remaining: 0 });
    expect(st.payment).toBeUndefined();
    expect(st.invitation).toMatchObject({ status: 'active', publishedUrl: 'https://minh-lan-pay.hyvui.com' });
    expect((await invitation(code))?.expires_at).toBe(inv?.expires_at);

    // Giao dịch thứ hai cho đơn đã thanh toán → success:false (duyệt tay), không cộng ngày
    const r3 = await sepay(tx({ code: order.code, transferAmount: 30000 }));
    expect(await r3.json()).toEqual({ success: false });
    expect((await invitation(code))?.expires_at).toBe(inv?.expires_at);
  });

  it('chuyển thiếu cộng dồn, QR còn lại đúng số thiếu; chuyển dư quy ra ngày', async () => {
    const { code, token } = await readyDraft('198.51.100.73');
    const { order } = (await (await publishPaid(code, token, {}, '198.51.100.73')).json()) as { order: OrderJson };

    expect(await (await sepay(tx({ code: order.code, transferAmount: 10000 }))).json()).toEqual({ success: true });
    let st = (await (await call(`/orders/${order.code}`, { turnstile: null, env: payEnv })).json()) as OrderJson;
    expect(st).toMatchObject({ status: 'pending', paidAmount: 10000, remaining: 20000 });
    expect(st.payment?.amount).toBe(20000);
    expect(st.payment?.qrUrl).toContain('amount=20000');
    expect((await invitation(code))?.status).toBe('pending_payment');

    // Không đổi gói được khi đã nhận một phần tiền: trả lại đơn cũ
    const again = (await (await publishPaid(code, token, { days: 60 }, '198.51.100.73')).json()) as { order: OrderJson };
    expect(again.order.code).toBe(order.code);
    // Không huỷ được
    expect((await call(`/drafts/${code}/order/cancel`, { method: 'POST', token, turnstile: null, env: payEnv })).status).toBe(409);

    // Chuyển 25.000 → tổng 35.000, dư 5.000 = 5 ngày
    expect(await (await sepay(tx({ code: order.code, transferAmount: 25000 }))).json()).toEqual({ success: true });
    st = (await (await call(`/orders/${order.code}`, { turnstile: null, env: payEnv })).json()) as OrderJson;
    expect(st).toMatchObject({ status: 'paid', paidAmount: 35000, bonusDays: 5 });
    const inv = await invitation(code);
    expect(inv?.status).toBe('active');
    expect(inv!.expires_at! - Date.now()).toBeGreaterThan(34.9 * 86400_000);
  });

  it('hai giao dịch song song cho một đơn: chỉ một lần cộng ngày', async () => {
    const { code, token } = await readyDraft('198.51.100.74');
    const { order } = (await (await publishPaid(code, token, {}, '198.51.100.74')).json()) as { order: OrderJson };
    const [a, b] = await Promise.all([
      sepay(tx({ code: order.code, transferAmount: 30000 })),
      sepay(tx({ code: order.code, transferAmount: 30000 })),
    ]);
    const verdicts = [(await a.json()) as { success: boolean }, (await b.json()) as { success: boolean }].map((x) => x.success);
    expect(verdicts.filter(Boolean).length).toBe(1);
    const inv = await invitation(code);
    expect(inv!.expires_at! - Date.now()).toBeLessThanOrEqual(30 * 86400_000);
    const applied = await testEnv.DB.prepare('SELECT COUNT(*) AS n FROM orders WHERE invitation_code = ?1 AND applied_at IS NOT NULL')
      .bind(code)
      .first<{ n: number }>();
    expect(applied?.n).toBe(1);
  });

  it('không khớp: không mã, mã lạ, sai tài khoản, tiền ra → success:false, báo Telegram', async () => {
    const env = { ...payEnv, TELEGRAM_BOT_TOKEN: 'bot', TELEGRAM_CHAT_ID: '1' };
    const tg = vi.fn(async () => Response.json({ ok: true }));
    fetchSpy.mockImplementation(tg);
    for (const t of [
      tx({ code: null }),
      tx({ code: 'HVZZZZZZZZ' }),
      tx({ code: 'HVZZZZZZZZ', accountNumber: '999' }),
      tx({ code: 'HVZZZZZZZZ', transferType: 'out' }),
    ]) {
      const res = await sepay(t, { env });
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ success: false });
      const ev = await testEnv.DB.prepare('SELECT verdict, note FROM sepay_events WHERE id = ?1')
        .bind(t.id)
        .first<{ verdict: string; note: string }>();
      expect(ev?.verdict).toBe('unmatched');
    }
    // 3 tiền vào không khớp → 3 tin duyệt; tiền ra thì không báo
    expect(tg).toHaveBeenCalledTimes(3);
  });

  it('huỷ đơn chưa nhận tiền → về bản nháp; tiền đến đơn đã huỷ → duyệt tay; admin xác nhận được', async () => {
    const { code, token } = await readyDraft('198.51.100.75');
    const { order } = (await (await publishPaid(code, token, {}, '198.51.100.75')).json()) as { order: OrderJson };
    const cancel = await call(`/drafts/${code}/order/cancel`, { method: 'POST', token, turnstile: null, env: payEnv });
    expect(cancel.status).toBe(200);
    expect((await invitation(code))?.status).toBe('draft');

    expect(await (await sepay(tx({ code: order.code }))).json()).toEqual({ success: false });

    // Publish lại → đơn mới, thiệp chờ thanh toán; admin xác nhận tay đơn đó
    const { order: o2 } = (await (await publishPaid(code, token, {}, '198.51.100.75')).json()) as { order: OrderJson };
    expect(o2.code).not.toBe(order.code);
    const adm = await call(`/admin/orders/${o2.code}/confirm`, {
      method: 'POST',
      token: ADMIN,
      turnstile: null,
      env: payEnv,
      body: { amount: 30000 },
    });
    expect(adm.status).toBe(200);
    expect(await adm.json()).toMatchObject({ credited: true, becamePaid: true, applied: true });
    expect((await invitation(code))?.status).toBe('active');

    const list = (await (await call('/admin/payments', { token: ADMIN, turnstile: null, env: payEnv })).json()) as {
      events: { order_code: string; note: string }[];
    };
    expect(list.events.some((e) => e.order_code === order.code && e.note === 'order_cancelled')).toBe(true);
  });

  it('đơn quá hạn chuyển khoản → tiền đến là duyệt tay', async () => {
    const { code, token } = await readyDraft('198.51.100.76');
    const { order } = (await (await publishPaid(code, token, {}, '198.51.100.76')).json()) as { order: OrderJson };
    await testEnv.DB.prepare('UPDATE orders SET expires_at = ?2 WHERE code = ?1').bind(order.code, Date.now() - 1000).run();
    expect(await (await sepay(tx({ code: order.code }))).json()).toEqual({ success: false });
    expect((await invitation(code))?.status).toBe('pending_payment');
    const st = (await (await call(`/orders/${order.code}`, { turnstile: null, env: payEnv })).json()) as OrderJson;
    expect(st.status).toBe('expired');
    expect(st.payment).toBeUndefined();
  });
});

describe('gia hạn / nâng cấp thiệp đang chạy', () => {
  it('thiệp miễn phí nâng cấp: cộng ngày vào hạn hiện tại, gói thành paid, build lại', async () => {
    const ip = '198.51.100.80';
    const { code, token } = await readyDraft(ip);
    const pub = await call(`/drafts/${code}/publish`, { method: 'POST', token, ip, env: payEnv, body: { plan: 'free', consent: true } });
    expect(pub.status).toBe(200);
    const before = await invitation(code);
    expect(before).toMatchObject({ status: 'active', plan: 'free' });

    const res = await call(`/drafts/${code}/orders`, { method: 'POST', token, ip, turnstile: null, env: payEnv, body: { days: 60 } });
    expect(res.status).toBe(201);
    const order = (await res.json()) as OrderJson;
    expect(order).toMatchObject({ amount: 60000, days: 60, status: 'pending' });

    expect(await (await sepay(tx({ code: order.code, transferAmount: 60000 }))).json()).toEqual({ success: true });
    const after = await invitation(code);
    expect(after).toMatchObject({ status: 'active', plan: 'paid' });
    expect(after!.expires_at! - before!.expires_at!).toBe(60 * 86400_000);
    const html = await (await testEnv.BUCKET.get(siteKey(code)))!.text();
    expect(html).not.toContain('adsbygoogle');
  });

  it('chỉ gia hạn được thiệp đã tạo xong', async () => {
    const { code, token } = await readyDraft('198.51.100.81');
    const res = await call(`/drafts/${code}/orders`, { method: 'POST', token, turnstile: null, env: payEnv, body: { days: 30 } });
    expect(res.status).toBe(409);
  });
});
