import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { MockInstance } from 'vitest';
import { constantTimeEqual, generateOtp } from '../src/lib/crypto';
import { matchesMagic } from '../src/lib/media';
import {
  avifBytes,
  call,
  captureOtp,
  createDraft,
  jpegBytes,
  mockTurnstile,
  mp3Bytes,
  testEnv,
  userData,
  verifyEmail,
  webpBytes,
} from './helpers';

let fetchSpy: MockInstance<typeof fetch>;
beforeEach(() => {
  fetchSpy = mockTurnstile();
});
afterEach(() => fetchSpy.mockRestore());

async function errCode(res: Response): Promise<string> {
  return ((await res.json()) as { error: { code: string } }).error.code;
}

describe('Turnstile', () => {
  it('POST /drafts thiếu token → 403 turnstile_required', async () => {
    const res = await call('/drafts', { method: 'POST', body: { template: 'toi-gian' }, turnstile: null, ip: '10.0.0.1' });
    expect(res.status).toBe(403);
    expect(await errCode(res)).toBe('turnstile_required');
  });

  it('token sai → 403 turnstile_failed', async () => {
    const res = await call('/drafts', { method: 'POST', body: { template: 'toi-gian' }, turnstile: 'bad', ip: '10.0.0.2' });
    expect(res.status).toBe(403);
    expect(await errCode(res)).toBe('turnstile_failed');
  });

  it('gửi secret + remoteip lên siteverify', async () => {
    await call('/drafts', { method: 'POST', body: { template: 'toi-gian' }, ip: '10.0.0.3' });
    const form = fetchSpy.mock.calls.at(-1)?.[1]?.body as FormData;
    expect(form.get('secret')).toBe(testEnv.TURNSTILE_SECRET);
    expect(form.get('remoteip')).toBe('10.0.0.3');
  });

  it('mẫu không tồn tại → 400', async () => {
    const res = await call('/drafts', { method: 'POST', body: { template: 'khong-co' }, ip: '10.0.0.4' });
    expect(res.status).toBe(400);
    expect(await errCode(res)).toBe('unknown_template');
  });
});

describe('quyền sửa bản nháp', () => {
  it('thiếu token → 401, sai token → 403, mã không tồn tại → 404', async () => {
    const { code, editToken } = await createDraft('10.0.1.1');
    expect((await call(`/drafts/${code}`)).status).toBe(401);
    const wrong = editToken.slice(0, -4) + (editToken.endsWith('AAAA') ? 'BBBB' : 'AAAA');
    const r403 = await call(`/drafts/${code}`, { token: wrong });
    expect(r403.status).toBe(403);
    expect(await errCode(r403)).toBe('forbidden');
    expect((await call(`/drafts/${code}`, { method: 'PUT', token: wrong, body: { data: {} } })).status).toBe(403);
    expect((await call(`/drafts/${code}/status`, { token: wrong })).status).toBe(403);
    expect((await call(`/drafts/${code}/publish`, { method: 'POST', token: wrong, body: { plan: 'free', consent: true } })).status).toBe(403);
    expect(
      (await call(`/drafts/${code}/media/a.webp`, { method: 'PUT', token: wrong, body: webpBytes(), headers: { 'Content-Type': 'image/webp' } }))
        .status,
    ).toBe(403);
    expect((await call('/drafts/zzzzzzz', { token: editToken })).status).toBe(404);
    // token của thiệp này không dùng được cho thiệp khác
    const other = await createDraft('10.0.1.1');
    expect((await call(`/drafts/${other.code}`, { token: editToken })).status).toBe(403);
  });
});

describe('OTP', () => {
  it('sai 5 lần → bị khoá (kể cả nhập đúng sau đó); yêu cầu mã mới sau 60 giây thì mở lại', async () => {
    const ip = '10.0.2.1';
    const { code, editToken: token } = await createDraft(ip);
    const otp = captureOtp();
    await call(`/drafts/${code}/otp`, { method: 'POST', token, ip, body: { email: 'khoa@example.com' } });
    const right = otp.last()!;
    otp.spy.mockRestore();
    const wrongOtp = right === '000000' ? '111111' : '000000';
    for (let i = 1; i <= 4; i++) {
      const r = await call(`/drafts/${code}/otp/verify`, { method: 'POST', token, ip, body: { email: 'khoa@example.com', otp: wrongOtp } });
      expect(r.status).toBe(400);
      const body = (await r.json()) as { error: { code: string; details: { attemptsLeft: number } } };
      expect(body.error.code).toBe('otp_invalid');
      expect(body.error.details.attemptsLeft).toBe(5 - i);
    }
    const fifth = await call(`/drafts/${code}/otp/verify`, { method: 'POST', token, ip, body: { email: 'khoa@example.com', otp: wrongOtp } });
    expect(fifth.status).toBe(429);
    expect(await errCode(fifth)).toBe('otp_locked');
    const correct = await call(`/drafts/${code}/otp/verify`, { method: 'POST', token, ip, body: { email: 'khoa@example.com', otp: right } });
    expect(correct.status).toBe(429);
    expect(await errCode(correct)).toBe('otp_locked');

    // Hết thời gian chờ gửi lại → gửi mã mới, attempts về 0
    await testEnv.DB.prepare('UPDATE otp_codes SET last_sent_at = last_sent_at - 61000 WHERE code = ?1').bind(code).run();
    const otp2 = captureOtp();
    const resend = await call(`/drafts/${code}/otp`, { method: 'POST', token, ip, body: { email: 'khoa@example.com' } });
    expect(resend.status).toBe(200);
    const fresh = otp2.last()!;
    otp2.spy.mockRestore();
    const ok = await call(`/drafts/${code}/otp/verify`, { method: 'POST', token, ip, body: { email: 'khoa@example.com', otp: fresh } });
    expect(ok.status).toBe(200);
  });

  it('OTP đúng nhưng email khác → sai; OTP hết hạn → otp_expired', async () => {
    const ip = '10.0.2.2';
    const { code, editToken: token } = await createDraft(ip);
    const otp = captureOtp();
    await call(`/drafts/${code}/otp`, { method: 'POST', token, ip, body: { email: 'a@example.com' } });
    const right = otp.last()!;
    otp.spy.mockRestore();
    const r = await call(`/drafts/${code}/otp/verify`, { method: 'POST', token, ip, body: { email: 'b@example.com', otp: right } });
    expect(r.status).toBe(400);
    expect(await errCode(r)).toBe('otp_invalid');
    await testEnv.DB.prepare('UPDATE otp_codes SET expires_at = 1 WHERE code = ?1').bind(code).run();
    const e = await call(`/drafts/${code}/otp/verify`, { method: 'POST', token, ip, body: { email: 'a@example.com', otp: right } });
    expect(e.status).toBe(400);
    expect(await errCode(e)).toBe('otp_expired');
  });

  it('email không hợp lệ → 400; chưa gửi mã → otp_not_found', async () => {
    const ip = '10.0.2.3';
    const { code, editToken: token } = await createDraft(ip);
    expect((await call(`/drafts/${code}/otp`, { method: 'POST', token, ip, body: { email: 'khong-phai-email' } })).status).toBe(400);
    const r = await call(`/drafts/${code}/otp/verify`, { method: 'POST', token, ip, body: { email: 'a@example.com', otp: '123456' } });
    expect(await errCode(r)).toBe('otp_not_found');
  });

  it('OTP 6 chữ số, so sánh constant-time', () => {
    for (let i = 0; i < 50; i++) expect(generateOtp()).toMatch(/^\d{6}$/);
    expect(constantTimeEqual('abc', 'abc')).toBe(true);
    expect(constantTimeEqual('abc', 'abd')).toBe(false);
    expect(constantTimeEqual('abc', 'abcd')).toBe(false);
  });
});

describe('rate limit', () => {
  it('POST /drafts: quá 10 lần/giờ/IP → 429 + Retry-After', async () => {
    const ip = '10.0.3.1';
    for (let i = 0; i < 10; i++) {
      expect((await call('/drafts', { method: 'POST', body: { template: 'toi-gian' }, ip })).status).toBe(201);
    }
    const res = await call('/drafts', { method: 'POST', body: { template: 'toi-gian' }, ip });
    expect(res.status).toBe(429);
    expect(await errCode(res)).toBe('rate_limited');
    expect(Number(res.headers.get('Retry-After'))).toBeGreaterThan(0);
    // IP khác không bị ảnh hưởng
    expect((await call('/drafts', { method: 'POST', body: { template: 'toi-gian' }, ip: '10.0.3.2' })).status).toBe(201);
  });

  it('3 thiệp free / email / 30 ngày (tính cả biến thể +tag)', async () => {
    const ip = '10.0.3.3';
    const emails = ['quota@example.com', 'quota+2@example.com', 'QUOTA+3@example.com', 'quota+4@example.com'];
    const results: number[] = [];
    for (const email of emails) {
      const { code, editToken: token } = await createDraft(ip);
      const data = userData(code);
      data.media.hero = undefined as never;
      await call(`/drafts/${code}`, { method: 'PUT', token, ip, body: { data } });
      await verifyEmail(code, token, email, ip);
      const res = await call(`/drafts/${code}/publish`, { method: 'POST', token, ip, body: { plan: 'free', consent: true } });
      results.push(res.status);
      if (res.status === 429) expect(await errCode(res)).toBe('email_quota');
    }
    expect(results).toEqual([200, 200, 200, 429]);
  });
});

describe('upload media', () => {
  const ip = '10.0.4.1';

  async function upload(code: string, token: string, name: string, body: Uint8Array, type: string, headers: Record<string, string> = {}) {
    return call(`/drafts/${code}/media/${name}`, { method: 'PUT', token, ip, body, headers: { 'Content-Type': type, ...headers } });
  }

  it('nhận đủ 4 định dạng khi magic bytes khớp', async () => {
    const { code, editToken: token } = await createDraft(ip);
    expect((await upload(code, token, 'a.webp', webpBytes(), 'image/webp')).status).toBe(200);
    expect((await upload(code, token, 'b.jpg', jpegBytes(), 'image/jpeg')).status).toBe(200);
    expect((await upload(code, token, 'c.avif', avifBytes(), 'image/avif')).status).toBe(200);
    expect((await upload(code, token, 'nhac.mp3', mp3Bytes(), 'audio/mpeg')).status).toBe(200);
    const rows = await testEnv.DB.prepare('SELECT name, size, content_type FROM media WHERE code = ?1 ORDER BY name').bind(code).all();
    expect(rows.results).toHaveLength(4);
  });

  it('sai loại: Content-Type không khớp đuôi → 415; magic bytes sai → 415 invalid_file', async () => {
    const { code, editToken: token } = await createDraft(ip);
    const r1 = await upload(code, token, 'a.webp', webpBytes(), 'image/png');
    expect(r1.status).toBe(415);
    expect(await errCode(r1)).toBe('unsupported_type');
    // HTML giả làm webp
    const fake = new TextEncoder().encode('<html><script>alert(1)</script></html>');
    const r2 = await upload(code, token, 'b.webp', fake, 'image/webp');
    expect(r2.status).toBe(415);
    expect(await errCode(r2)).toBe('invalid_file');
    // JPEG khai báo là webp
    expect((await upload(code, token, 'c.webp', jpegBytes(), 'image/webp')).status).toBe(415);
    expect(await testEnv.BUCKET.head(`media/${code}/b.webp`)).toBeNull();
  });

  it('tên file sai → 400', async () => {
    const { code, editToken: token } = await createDraft(ip);
    for (const name of ['A.webp', 'a.png', 'a.webp.html', `${'x'.repeat(41)}.webp`]) {
      const r = await upload(code, token, name, webpBytes(), 'image/webp');
      expect(r.status, name).toBe(400);
    }
  });

  it('quá cỡ → 413 (ảnh > 2 MB, nhạc > 8 MB); thiếu Content-Length → 411', async () => {
    const { code, editToken: token } = await createDraft(ip);
    const big = await upload(code, token, 'big.webp', webpBytes(64), 'image/webp', { 'Content-Length': String(2 * 1024 * 1024 + 1) });
    expect(big.status).toBe(413);
    expect(await errCode(big)).toBe('file_too_large');
    const bigMp3 = await upload(code, token, 'big.mp3', mp3Bytes(64), 'audio/mpeg', { 'Content-Length': String(8 * 1024 * 1024 + 1) });
    expect(bigMp3.status).toBe(413);
    // Ảnh đúng 2 MB vẫn nhận
    expect((await upload(code, token, 'max.webp', webpBytes(2 * 1024 * 1024), 'image/webp')).status).toBe(200);
    // Content-Length khai nhỏ hơn thực tế → bị chặn bởi FixedLengthStream
    const lie = await upload(code, token, 'lie.webp', webpBytes(4096), 'image/webp', { 'Content-Length': '100' });
    expect(lie.status).toBe(400);
  });

  it('tối đa 1 file nhạc; xoá rồi upload lại được', async () => {
    const { code, editToken: token } = await createDraft(ip);
    expect((await upload(code, token, 'n1.mp3', mp3Bytes(), 'audio/mpeg')).status).toBe(200);
    // ghi đè cùng tên thì được
    expect((await upload(code, token, 'n1.mp3', mp3Bytes(128), 'audio/mpeg')).status).toBe(200);
    const second = await upload(code, token, 'n2.mp3', mp3Bytes(), 'audio/mpeg');
    expect(second.status).toBe(409);
    expect(await errCode(second)).toBe('media_limit');
    const del = await call(`/drafts/${code}/media/n1.mp3`, { method: 'DELETE', token, ip });
    expect(del.status).toBe(200);
    expect(await testEnv.BUCKET.head(`media/${code}/n1.mp3`)).toBeNull();
    expect((await upload(code, token, 'n2.mp3', mp3Bytes(), 'audio/mpeg')).status).toBe(200);
  });

  it('tối đa 31 ảnh', async () => {
    const { code, editToken: token } = await createDraft(ip);
    const now = Date.now();
    const stmts = Array.from({ length: 31 }, (_, i) =>
      testEnv.DB.prepare(`INSERT INTO media (code, name, size, content_type, created_at) VALUES (?1, ?2, 10, 'image/webp', ?3)`).bind(
        code,
        `img-${i}.webp`,
        now,
      ),
    );
    await testEnv.DB.batch(stmts);
    const r = await upload(code, token, 'img-31.webp', webpBytes(), 'image/webp');
    expect(r.status).toBe(409);
    expect((await upload(code, token, 'img-0.webp', webpBytes(), 'image/webp')).status).toBe(200);
  });

  it('ảnh chia sẻ og-*.jpg: không tính vào 31 ảnh, tối đa 2 file og, ghi đè cùng tên được', async () => {
    const { code, editToken: token } = await createDraft(ip);
    const now = Date.now();
    await testEnv.DB.batch(
      Array.from({ length: 31 }, (_, i) =>
        testEnv.DB.prepare(`INSERT INTO media (code, name, size, content_type, created_at) VALUES (?1, ?2, 10, 'image/webp', ?3)`).bind(code, `img-${i}.webp`, now),
      ),
    );
    expect((await upload(code, token, 'og-aaaaaaaaaa.jpg', jpegBytes(), 'image/jpeg')).status).toBe(200);
    expect((await upload(code, token, 'og-aaaaaaaaaa.jpg', jpegBytes(64), 'image/jpeg')).status).toBe(200);
    expect((await upload(code, token, 'og-bbbbbbbbbb.jpg', jpegBytes(), 'image/jpeg')).status).toBe(200);
    const third = await upload(code, token, 'og-cccccccccc.jpg', jpegBytes(), 'image/jpeg');
    expect(third.status).toBe(409);
    expect(await errCode(third)).toBe('media_limit');
    // og không mở thêm chỗ cho ảnh thường
    expect((await upload(code, token, 'img-31.webp', webpBytes(), 'image/webp')).status).toBe(409);
    // xoá og cũ → upload og mới được
    expect((await call(`/drafts/${code}/media/og-aaaaaaaaaa.jpg`, { method: 'DELETE', token, ip })).status).toBe(200);
    expect((await upload(code, token, 'og-cccccccccc.jpg', jpegBytes(), 'image/jpeg')).status).toBe(200);
    // og phải là .jpg đúng magic bytes
    expect((await upload(code, token, 'og-cccccccccc.jpg', webpBytes(), 'image/jpeg')).status).toBe(415);
  });

  it('magic bytes', () => {
    expect(matchesMagic('jpg', jpegBytes())).toBe(true);
    expect(matchesMagic('webp', webpBytes())).toBe(true);
    expect(matchesMagic('avif', avifBytes())).toBe(true);
    expect(matchesMagic('mp3', mp3Bytes())).toBe(true);
    expect(matchesMagic('mp3', new Uint8Array([0xff, 0xfb, 0x90, 0x00]))).toBe(true);
    expect(matchesMagic('avif', webpBytes())).toBe(false);
    expect(matchesMagic('jpg', new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe(false);
  });
});
