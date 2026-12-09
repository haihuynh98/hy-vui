import { describe, expect, it, vi } from 'vitest';
import { ApiError, createApiClient, mediaNameFromUrl, withRetry, type UploadRequest } from '../src/lib/api';

const auth = { code: 'abc123', editToken: 'tok_secret' };

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function setup(responder: (url: string, init: RequestInit) => Response | Promise<Response>) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchMock = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    return responder(String(url), init ?? {});
  });
  const uploads: UploadRequest[] = [];
  const api = createApiClient({
    baseUrl: 'http://api.test/',
    fetch: fetchMock as unknown as typeof fetch,
    uploader: async (req) => {
      uploads.push(req);
      req.onProgress?.(req.body.size, req.body.size);
      return json(200, { key: 'media/abc123/hero-x.webp', url: '/media/abc123/hero-x.webp' });
    },
  });
  return { api, calls, uploads };
}

const headers = (init: RequestInit) => init.headers as Record<string, string>;

describe('createApiClient', () => {
  it('POST /drafts gửi template + header Turnstile', async () => {
    const { api, calls } = setup(() => json(201, { code: 'abc123', editToken: 't', editUrl: 'u' }));
    const r = await api.createDraft('toi-gian', 'ts-token');
    expect(r.code).toBe('abc123');
    expect(calls[0]!.url).toBe('http://api.test/drafts');
    expect(calls[0]!.init.method).toBe('POST');
    expect(JSON.parse(calls[0]!.init.body as string)).toEqual({ template: 'toi-gian' });
    expect(headers(calls[0]!.init)['CF-Turnstile-Response']).toBe('ts-token');
    expect(headers(calls[0]!.init).Authorization).toBeUndefined();
  });

  it('các endpoint bản nháp dùng Bearer token và đúng path/body', async () => {
    const { api, calls } = setup((url) =>
      url.endsWith('/status') ? json(200, { status: 'building' }) : json(200, { ok: true, savedAt: '2026-12-09T10:00:00Z' }),
    );
    await api.saveDraft(auth, { template: 'toi-gian' });
    await api.sendOtp(auth, 'a@b.vn', 'ts');
    await api.verifyOtp(auth, 'a@b.vn', '123456');
    await api.publish(auth, 'free', 'ts2');
    await api.status(auth);
    expect(calls.map((c) => `${c.init.method} ${c.url.replace('http://api.test', '')}`)).toEqual([
      'PUT /drafts/abc123',
      'POST /drafts/abc123/otp',
      'POST /drafts/abc123/otp/verify',
      'POST /drafts/abc123/publish',
      'GET /drafts/abc123/status',
    ]);
    for (const c of calls) expect(headers(c.init).Authorization).toBe('Bearer tok_secret');
    expect(JSON.parse(calls[0]!.init.body as string)).toEqual({ data: { template: 'toi-gian' } });
    expect(JSON.parse(calls[2]!.init.body as string)).toEqual({ email: 'a@b.vn', otp: '123456' });
    expect(JSON.parse(calls[3]!.init.body as string)).toEqual({ plan: 'free', consent: true });
    expect(headers(calls[3]!.init)['CF-Turnstile-Response']).toBe('ts2');
    expect(headers(calls[2]!.init)['CF-Turnstile-Response']).toBeUndefined();
  });

  it('lỗi theo quy ước { error: { code, message, details } } → ApiError', async () => {
    const { api } = setup(() =>
      json(400, { error: { code: 'validation_failed', message: 'Thông tin chưa hợp lệ', details: ['couple.bride.fullName: bắt buộc'] } }),
    );
    const err = await api.publish(auth, 'free', 't').catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 400, code: 'validation_failed', message: 'Thông tin chưa hợp lệ' });
    expect(err.details).toEqual(['couple.bride.fullName: bắt buộc']);
    expect(err.retryable).toBe(false);
  });

  it('body lỗi không phải JSON → thông báo mặc định tiếng Việt', async () => {
    const { api } = setup(() => new Response('Bad gateway', { status: 502 }));
    const err = await api.getDraft(auth).catch((e) => e);
    expect(err).toMatchObject({ status: 502, code: 'http_502' });
    expect(err.message).toMatch(/Máy chủ/);
    expect(err.retryable).toBe(true);
  });

  it('lỗi mạng → ApiError code network', async () => {
    const { api } = setup(() => {
      throw new TypeError('Failed to fetch');
    });
    const err = await api.health().catch((e) => e);
    expect(err).toMatchObject({ code: 'network', status: 0 });
  });

  it('upload: PUT bytes với Content-Type và Bearer, kiểm tra tên file', async () => {
    const { api, uploads } = setup(() => json(200, {}));
    const progress = vi.fn();
    const blob = new Blob([new Uint8Array(1000)], { type: 'image/webp' });
    const r = await api.uploadMedia(auth, 'hero-ab12cd34.webp', blob, 'image/webp', progress);
    expect(r.url).toBe('/media/abc123/hero-x.webp');
    expect(uploads[0]!.url).toBe('http://api.test/drafts/abc123/media/hero-ab12cd34.webp');
    expect(uploads[0]!.headers).toEqual({ Authorization: 'Bearer tok_secret', 'Content-Type': 'image/webp' });
    expect(progress).toHaveBeenCalledWith(1000, 1000);
    await expect(api.uploadMedia(auth, 'Hero Ảnh.webp', blob, 'image/webp')).rejects.toMatchObject({ code: 'bad_name' });
  });
});

describe('withRetry', () => {
  const noSleep = async () => {};
  it('thử lại lỗi mạng/5xx rồi thành công', async () => {
    let n = 0;
    const r = await withRetry(
      async () => {
        n++;
        if (n < 3) throw new ApiError(503, 'http_503', 'busy');
        return 'ok';
      },
      { sleep: noSleep },
    );
    expect(r).toBe('ok');
    expect(n).toBe(3);
  });
  it('không thử lại lỗi 4xx', async () => {
    let n = 0;
    await expect(
      withRetry(
        async () => {
          n++;
          throw new ApiError(413, 'too_large', 'quá lớn');
        },
        { sleep: noSleep },
      ),
    ).rejects.toMatchObject({ code: 'too_large' });
    expect(n).toBe(1);
  });
  it('hết lượt thì ném lỗi cuối', async () => {
    let n = 0;
    await expect(
      withRetry(
        async () => {
          n++;
          throw new ApiError(0, 'network', 'mất mạng');
        },
        { retries: 2, sleep: noSleep },
      ),
    ).rejects.toMatchObject({ code: 'network' });
    expect(n).toBe(3);
  });
});

describe('mediaNameFromUrl', () => {
  it('lấy tên file từ /media/<mã>/<tên>', () => {
    expect(mediaNameFromUrl('/media/abc123/anh-x1y2.webp')).toBe('anh-x1y2.webp');
    expect(mediaNameFromUrl('https://picsum.photos/id/1/200/300')).toBeNull();
  });
});
