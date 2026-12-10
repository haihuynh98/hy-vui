import { createExecutionContext, createMessageBatch, getQueueResult } from 'cloudflare:test';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { MockInstance } from 'vitest';
import { app as siteApp } from '../../site-worker/src/app';
import type { Env as SiteEnv } from '../../site-worker/src/env';
import { buildInvitation, handleBuildBatch, siteKey } from '../src/build';
import type { BuildMessage } from '../src/env';
import {
  call,
  captureOtp,
  createDraft,
  mockTurnstile,
  noQueueEnv,
  testEnv,
  userData,
  verifyEmail,
  webpBytes,
} from './helpers';

const siteEnv: SiteEnv = {
  ROOT_DOMAIN: testEnv.ROOT_DOMAIN,
  PASSTHROUGH_NON_INVITATION: 'true',
  BUILDER_ORIGIN: testEnv.BUILDER_ORIGIN,
  DB: testEnv.DB,
  BUCKET: testEnv.BUCKET,
};

function site(code: string, path = '/') {
  const host = `${code}.hitechviet.vn`;
  return siteApp.request(`https://${host}${path}`, { headers: { Host: host } }, siteEnv);
}

let fetchSpy: MockInstance<typeof fetch>;
beforeEach(() => {
  fetchSpy = mockTurnstile();
});
afterEach(() => fetchSpy.mockRestore());

describe('luồng đầy đủ: nháp → dữ liệu → ảnh → OTP → publish → Queue build → site-worker', () => {
  it('tạo thiệp thật và phục vụ được qua site-worker', async () => {
    const ip = '203.0.113.10';
    // 1. Tạo bản nháp
    const draft = await createDraft(ip);
    expect(draft.code).toMatch(/^[a-z0-9]{7}$/);
    expect(draft.editToken.length).toBeGreaterThanOrEqual(43);
    expect(draft.editUrl).toBe(`https://songhy.hitechviet.vn/edit/${draft.code}#${draft.editToken}`);
    const { code, editToken: token } = draft;

    // DB chỉ lưu hash của token
    const row = await testEnv.DB.prepare('SELECT edit_token_hash, status FROM invitations WHERE code = ?1')
      .bind(code)
      .first<{ edit_token_hash: string; status: string }>();
    expect(row?.status).toBe('draft');
    expect(row?.edit_token_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(row?.edit_token_hash).not.toContain(token);

    // 2. Lưu dữ liệu (client cố ghi trường hệ thống → bị bỏ)
    const put = await call(`/drafts/${code}`, { method: 'PUT', token, body: { data: userData(code) }, ip });
    expect(put.status).toBe(200);
    const saved = (await put.json()) as { ok: boolean; savedAt: string };
    expect(saved.ok).toBe(true);
    expect(Date.parse(saved.savedAt)).toBeGreaterThan(0);

    // 3. Upload ảnh hero
    const up = await call(`/drafts/${code}/media/hero-ab12.webp`, {
      method: 'PUT',
      token,
      ip,
      body: webpBytes(2048),
      headers: { 'Content-Type': 'image/webp' },
    });
    expect(up.status).toBe(200);
    expect(await up.json()).toEqual({ key: `media/${code}/hero-ab12.webp`, url: `/media/${code}/hero-ab12.webp` });
    const obj = await testEnv.BUCKET.head(`media/${code}/hero-ab12.webp`);
    expect(obj?.size).toBe(2048);
    expect(obj?.httpMetadata?.contentType).toBe('image/webp');

    // site-worker phục vụ media của bản nháp (builder xem trước)
    const media = await site(code, `/media/${code}/hero-ab12.webp`);
    expect(media.status).toBe(200);
    expect((await media.arrayBuffer()).byteLength).toBe(2048);

    // GET bản nháp
    const get = await call(`/drafts/${code}`, { token, ip });
    const g = (await get.json()) as Record<string, unknown>;
    expect(g.status).toBe('draft');
    expect(g.emailVerified).toBe(false);
    expect((g.data as Record<string, unknown>).invitationCode).toBeUndefined();
    expect((g.data as Record<string, unknown>).ga4MeasurementId).toBeUndefined();

    // Publish khi chưa xác minh email → 403
    const early = await call(`/drafts/${code}/publish`, { method: 'POST', token, ip, body: { plan: 'free', consent: true } });
    expect(early.status).toBe(403);
    expect(((await early.json()) as { error: { code: string } }).error.code).toBe('email_not_verified');

    // 4–5. OTP (LogMailer → console.log) và xác minh
    const otp = captureOtp();
    const r1 = await call(`/drafts/${code}/otp`, { method: 'POST', token, ip, body: { email: 'Lan.Minh@Example.com' } });
    expect(r1.status).toBe(200);
    const code6 = otp.last();
    otp.spy.mockRestore();
    expect(code6).toMatch(/^\d{6}$/);
    // OTP chỉ lưu dạng hash
    const otpRow = await testEnv.DB.prepare('SELECT otp_hash FROM otp_codes WHERE code = ?1').bind(code).first<{ otp_hash: string }>();
    expect(otpRow?.otp_hash).toMatch(/^[0-9a-f]{64}$/);
    // Gửi lại trong 60 giây → 429
    const again = await call(`/drafts/${code}/otp`, { method: 'POST', token, ip, body: { email: 'lan.minh@example.com' } });
    expect(again.status).toBe(429);
    expect(((await again.json()) as { error: { code: string } }).error.code).toBe('otp_cooldown');

    const v = await call(`/drafts/${code}/otp/verify`, {
      method: 'POST',
      token,
      ip,
      body: { email: 'lan.minh@example.com', otp: code6 },
    });
    expect(v.status).toBe(200);
    expect(await v.json()).toEqual({ ok: true });
    const g2 = (await (await call(`/drafts/${code}`, { token, ip })).json()) as Record<string, unknown>;
    expect(g2.emailVerified).toBe(true);
    expect(g2.email).toBe('lan.minh@example.com');

    // 6. Publish → building, job vào Queue
    const before = Date.now();
    const pub = await call(`/drafts/${code}/publish`, { method: 'POST', token, ip, body: { plan: 'free', consent: true } });
    expect(pub.status).toBe(200);
    expect(await pub.json()).toEqual({ status: 'building' });
    const st = (await (await call(`/drafts/${code}/status`, { token, ip })).json()) as { status: string; expiresAt: string };
    // Consumer tự động của Miniflare có thể đã chạy xong → chấp nhận cả building/active.
    expect(['building', 'active']).toContain(st.status);
    const exp = Date.parse(st.expiresAt);
    expect(exp - before).toBeGreaterThanOrEqual(10 * 86400_000 - 1000);
    expect(exp - before).toBeLessThanOrEqual(10 * 86400_000 + 60_000);

    // Trong lúc building, site-worker trả trang "đang tạo" (nếu consumer chưa chạy)
    if (st.status === 'building') {
      const building = await site(code);
      expect(await building.text()).toContain('Thiệp đang được tạo');
    }

    // Đang building/đã publish → không sửa được
    const locked = await call(`/drafts/${code}`, { method: 'PUT', token, ip, body: { data: userData(code) } });
    expect(locked.status).toBe(409);

    // 7. Chạy consumer Queue
    const batch = createMessageBatch<BuildMessage>('songhy-build', [
      { id: 'm1', timestamp: new Date(), attempts: 1, body: { code } },
    ]);
    const ctx = createExecutionContext();
    await handleBuildBatch(batch, testEnv);
    const qr = await getQueueResult(batch, ctx);
    expect(qr.explicitAcks).toEqual(['m1']);
    expect(qr.retryMessages).toEqual([]);

    const done = (await (await call(`/drafts/${code}/status`, { token, ip })).json()) as Record<string, unknown>;
    expect(done.status).toBe('active');
    expect(done.publishedUrl).toBe(`https://${code}.hitechviet.vn`);

    // HTML đã build trên R2: trường hệ thống do server điền, không phải giá trị client gửi
    const html = await (await testEnv.BUCKET.get(siteKey(code)))!.text();
    expect(html).toContain('<meta name="robots" content="noindex">');
    expect(html).toContain('Minh');
    expect(html).toContain(`/media/${code}/hero-ab12.webp`);
    expect(html).toContain(`"code":"${code}"`);
    expect(html).not.toContain('G-HACKER123');
    expect(html).not.toContain('"code":"hack"');

    // 8. site-worker trả HTML active
    const page = await site(code);
    expect(page.status).toBe(200);
    expect(page.headers.get('X-Robots-Tag')).toBe('noindex');
    expect(page.headers.get('Content-Security-Policy')).toContain("default-src 'none'");
    expect(await page.text()).toBe(html);

    // Publish lại khi đã active → 409
    const rep = await call(`/drafts/${code}/publish`, { method: 'POST', token, ip, body: { plan: 'free', consent: true } });
    expect(rep.status).toBe(409);

    // 9. Hết hạn → trang hết hạn, status API = expired, media không còn phục vụ
    await testEnv.DB.prepare('UPDATE invitations SET expires_at = ?2 WHERE code = ?1').bind(code, Date.now() - 1).run();
    const expired = await site(code);
    expect(expired.status).toBe(410);
    expect(await expired.text()).toContain('Thiệp đã hết hạn');
    const st2 = (await (await call(`/drafts/${code}/status`, { token, ip })).json()) as { status: string };
    expect(st2.status).toBe('expired');
    expect((await site(code, `/media/${code}/hero-ab12.webp`)).status).toBe(404);
  });

  it('không có Queue → build ngay (fallback waitUntil), cùng buildInvitation()', async () => {
    const ip = '203.0.113.11';
    const { code, editToken: token } = await createDraft(ip);
    const data = userData(code);
    data.media.hero = undefined as never;
    await call(`/drafts/${code}`, { method: 'PUT', token, ip, body: { data } });
    await verifyEmail(code, token, 'fallback@example.com', ip);
    const pub = await call(`/drafts/${code}/publish`, {
      method: 'POST',
      token,
      ip,
      env: noQueueEnv,
      body: { plan: 'free', consent: true },
    });
    expect(pub.status).toBe(200);
    const st = (await (await call(`/drafts/${code}/status`, { token, ip })).json()) as { status: string };
    expect(st.status).toBe('active');
    expect((await site(code)).status).toBe(200);
    // Gọi lại build khi đã active → bỏ qua (idempotent)
    expect(await buildInvitation(testEnv, code)).toEqual({ ok: true, skipped: true, reason: 'status_active' });
  });

  it('tên khách mời riêng (tính năng trả phí chưa mở): client bật cờ + gửi danh sách → build vẫn tắt, không nhúng tên', async () => {
    const ip = '203.0.113.15';
    const { code, editToken: token } = await createDraft(ip);
    const data = {
      ...userData(code),
      features: { guestNames: true },
      guests: [{ code: 'tuan01', name: 'Anh Tuấn Bí Mật' }],
    };
    await call(`/drafts/${code}`, { method: 'PUT', token, ip, body: { data } });
    await verifyEmail(code, token, 'khach@example.com', ip);
    const pub = await call(`/drafts/${code}/publish`, { method: 'POST', token, ip, env: noQueueEnv, body: { plan: 'free', consent: true } });
    expect(pub.status).toBe(200);
    const html = await (await testEnv.BUCKET.get(siteKey(code)))!.text();
    expect(html).not.toContain('Anh Tuấn Bí Mật');
    expect(html).not.toContain('id="sh-guest"');
    expect(html).not.toContain('"guests"');
  });

  it('dữ liệu chưa đủ → publish 422 invalid_data kèm danh sách lỗi', async () => {
    const ip = '203.0.113.12';
    const { code, editToken: token } = await createDraft(ip);
    await call(`/drafts/${code}`, { method: 'PUT', token, ip, body: { data: { template: 'toi-gian' } } });
    await verifyEmail(code, token, 'thieu@example.com', ip);
    const pub = await call(`/drafts/${code}/publish`, { method: 'POST', token, ip, body: { plan: 'free', consent: true } });
    expect(pub.status).toBe(422);
    const err = (await pub.json()) as { error: { code: string; details: { errors: string[] } } };
    expect(err.error.code).toBe('invalid_data');
    expect(err.error.details.errors).toContain('$.couple: bắt buộc');
  });

  it('ảnh /media/ của thiệp khác → 422', async () => {
    const ip = '203.0.113.13';
    const { code, editToken: token } = await createDraft(ip);
    const data = userData(code);
    data.media.hero = { key: 'media/khac/hero.webp', url: '/media/khac/hero.webp' };
    await call(`/drafts/${code}`, { method: 'PUT', token, ip, body: { data } });
    await verifyEmail(code, token, 'khac@example.com', ip);
    const pub = await call(`/drafts/${code}/publish`, { method: 'POST', token, ip, body: { plan: 'free', consent: true } });
    expect(pub.status).toBe(422);
  });

  it('publish: gói paid → 400 not_implemented; thiếu consent → 400', async () => {
    const ip = '203.0.113.14';
    const { code, editToken: token } = await createDraft(ip);
    const paid = await call(`/drafts/${code}/publish`, { method: 'POST', token, ip, body: { plan: 'paid', consent: true } });
    expect(paid.status).toBe(400);
    expect(((await paid.json()) as { error: { code: string } }).error.code).toBe('not_implemented');
    const nc = await call(`/drafts/${code}/publish`, { method: 'POST', token, ip, body: { plan: 'free' } });
    expect(nc.status).toBe(400);
    expect(((await nc.json()) as { error: { code: string } }).error.code).toBe('consent_required');
  });

  it('build lỗi dữ liệu → failed + build_error; sửa lại → về draft', async () => {
    const ip = '203.0.113.15';
    const { code, editToken: token } = await createDraft(ip);
    await call(`/drafts/${code}`, { method: 'PUT', token, ip, body: { data: userData(code) } });
    // Giả lập dữ liệu hỏng sau khi đã vào hàng đợi
    await testEnv.DB.prepare(`UPDATE invitations SET status = 'building', expires_at = ?2, data_json = '{"template":"toi-gian"}' WHERE code = ?1`)
      .bind(code, Date.now() + 86400_000)
      .run();
    const r = await buildInvitation(testEnv, code);
    expect(r.ok).toBe(false);
    const st = (await (await call(`/drafts/${code}/status`, { token, ip })).json()) as { status: string; error: string };
    expect(st.status).toBe('failed');
    expect(st.error).toContain('couple: bắt buộc');
    const put = await call(`/drafts/${code}`, { method: 'PUT', token, ip, body: { data: userData(code) } });
    expect(put.status).toBe(200);
    const st2 = (await (await call(`/drafts/${code}/status`, { token, ip })).json()) as { status: string };
    expect(st2.status).toBe('draft');
  });

  it('consumer: lỗi hạ tầng → retry, hết lượt → failed + ack', async () => {
    const ip = '203.0.113.16';
    const { code, editToken: token } = await createDraft(ip);
    await call(`/drafts/${code}`, { method: 'PUT', token, ip, body: { data: userData(code) } });
    await testEnv.DB.prepare(`UPDATE invitations SET status = 'building', expires_at = ?2 WHERE code = ?1`)
      .bind(code, Date.now() + 86400_000)
      .run();
    const brokenEnv = {
      ...testEnv,
      BUCKET: { put: async () => Promise.reject(new Error('R2 down')) } as unknown as R2Bucket,
    };
    const b1 = createMessageBatch<BuildMessage>('songhy-build', [{ id: 'a', timestamp: new Date(), attempts: 1, body: { code } }]);
    await handleBuildBatch(b1, brokenEnv);
    const q1 = await getQueueResult(b1, createExecutionContext());
    expect(q1.retryMessages.map((m) => m.msgId)).toEqual(['a']);

    const b2 = createMessageBatch<BuildMessage>('songhy-build', [{ id: 'b', timestamp: new Date(), attempts: 4, body: { code } }]);
    await handleBuildBatch(b2, brokenEnv);
    const q2 = await getQueueResult(b2, createExecutionContext());
    expect(q2.explicitAcks).toEqual(['b']);
    const st = (await (await call(`/drafts/${code}/status`, { token, ip })).json()) as { status: string };
    expect(st.status).toBe('failed');
  });
});
