import { env, exports } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MockInstance } from 'vitest';
import { app } from '../src/app';
import type { Env } from '../src/env';

// Bindings thật từ wrangler.jsonc (ROOT_DOMAIN = "hitechviet.vn", passthrough bật,
// PLATFORM_HOST = "songhy.hitechviet.vn"; DB và BUCKET giả lập cục bộ).
const prodEnv = env as unknown as Env;

// Cấu hình "domain dành riêng cho nền tảng": không passthrough, không PLATFORM_HOST.
const dedicatedEnv: Env = {
  ...prodEnv,
  ROOT_DOMAIN: 'example.vn',
  PASSTHROUGH_NON_INVITATION: 'false',
  PLATFORM_HOST: '',
  EXTRA_RESERVED: '',
};

function request(host: string, path = '/', e: Env = prodEnv, init: RequestInit = {}) {
  return app.request(
    `http://${host}${path}`,
    { ...init, headers: { ...(init.headers as Record<string, string>), Host: host } },
    e,
  );
}

describe('cấu hình wrangler.jsonc', () => {
  it('ROOT_DOMAIN, PLATFORM_HOST, PASSTHROUGH_NON_INVITATION', () => {
    expect(prodEnv.ROOT_DOMAIN).toBe('hitechviet.vn');
    expect(prodEnv.PLATFORM_HOST).toBe('songhy.hitechviet.vn');
    expect(prodEnv.PASSTHROUGH_NON_INVITATION).toBe('true');
  });

  it('bindings D1 và R2 đã được khai báo', () => {
    expect(prodEnv.DB).toBeDefined();
    expect(prodEnv.BUCKET).toBeDefined();
  });
});

describe('chế độ passthrough (hitechviet.vn dùng chung với website tin tức)', () => {
  let fetchSpy: MockInstance<typeof fetch>;

  beforeEach(() => {
    fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async () => new Response('origin', { status: 200 }));
  });
  afterEach(() => {
    fetchSpy.mockRestore();
  });

  function forwardedUrl(): string {
    const arg = fetchSpy.mock.calls[0]?.[0];
    return arg instanceof Request ? arg.url : String(arg);
  }

  it.each([
    ['domain gốc', 'hitechviet.vn', '/'],
    ['www', 'www.hitechviet.vn', '/'],
    ['www, đường dẫn bài viết', 'www.hitechviet.vn', '/tin-tuc/abc?x=1'],
    ['/t/<mã> trên domain gốc (không dùng fallback)', 'hitechviet.vn', '/t/demo'],
    ['từ khoá dành riêng api', 'api.hitechviet.vn', '/'],
    ['mã quá ngắn', 'ab.hitechviet.vn', '/'],
    ['subdomain nhiều cấp', 'a.demo.hitechviet.vn', '/'],
    ['Host lạ', 'evil.com', '/'],
  ])('%s (%s%s) → chuyển nguyên về origin', async (_reason, host, path) => {
    const res = await request(host, path);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(forwardedUrl()).toBe(`http://${host}${path}`);
    expect(res.status).toBe(200);
    expect(await res.text()).toBe('origin');
  });

  it('mọi method đều passthrough (POST trên www không bị 405)', async () => {
    const res = await request('www.hitechviet.vn', '/wp-login.php', prodEnv, {
      method: 'POST',
      body: 'a=1',
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const forwarded = fetchSpy.mock.calls[0]?.[0] as Request;
    expect(forwarded.method).toBe('POST');
    expect(await res.text()).toBe('origin');
  });

  it('EXTRA_RESERVED: subdomain đang dùng → passthrough', async () => {
    const e: Env = { ...prodEnv, EXTRA_RESERVED: 'shop, news' };
    await request('shop.hitechviet.vn', '/', e);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    // Không có trong EXTRA_RESERVED thì vẫn là thiệp.
    const res = await request('shop.hitechviet.vn', '/');
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(await res.text()).toContain('Hello từ thiệp shop');
  });

  it('demo.hitechviet.vn → trang hello có noindex, KHÔNG gọi fetch', async () => {
    const res = await request('demo.hitechviet.vn');
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex');
    const html = await res.text();
    expect(html).toContain('Hello từ thiệp demo');
    expect(html).toContain('<meta name="robots" content="noindex">');
  });

  it('songhy.hitechviet.vn → trang chủ Song Hỷ (không noindex), KHÔNG gọi fetch', async () => {
    const res = await request('songhy.hitechviet.vn');
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Robots-Tag')).toBeNull();
    const html = await res.text();
    expect(html).toContain('<h1>Song Hỷ</h1>');
    expect(html).not.toContain('noindex');
  });

  it('songhy.hitechviet.vn/t/demo → fallback trang hello có noindex', async () => {
    const res = await request('songhy.hitechviet.vn', '/t/demo');
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex');
    expect(await res.text()).toContain('Hello từ thiệp demo');
  });

  it.each([
    ['/t/ với mã sai', '/t/ab'],
    ['/t/ với từ khoá dành riêng', '/t/songhy'],
    ['đường dẫn lạ', '/khong-co'],
  ])('songhy.hitechviet.vn %s → 404 noindex, KHÔNG gọi fetch', async (_reason, path) => {
    const res = await request('songhy.hitechviet.vn', path);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(res.status).toBe(404);
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex');
  });

  it('POST trên thiệp → 405, KHÔNG gọi fetch', async () => {
    const res = await request('demo.hitechviet.vn', '/', prodEnv, { method: 'POST' });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(res.status).toBe(405);
  });

  it('gọi qua default export của Worker (tích hợp)', async () => {
    // `exports` chưa được type theo Worker này (cần `wrangler types`), nên ép kiểu tối thiểu.
    const worker = (exports as unknown as { default: Fetcher }).default;
    const res = await worker.fetch('http://demo.hitechviet.vn/');
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('Hello từ thiệp demo');
  });
});

describe('domain dành riêng cho nền tảng (không passthrough)', () => {
  it.each(['example.vn', 'www.example.vn'])('domain gốc %s → trang chủ', async (host) => {
    const res = await request(host, '/', dedicatedEnv);
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('<h1>Song Hỷ</h1>');
    expect(html).not.toContain('noindex');
  });

  it('demo.example.vn → trang hello có noindex (meta + header)', async () => {
    const res = await request('demo.example.vn', '/', dedicatedEnv);
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex');
    expect(res.headers.get('content-type')).toContain('text/html');
    const html = await res.text();
    expect(html).toContain('Hello từ thiệp demo');
    expect(html).toContain('<meta name="robots" content="noindex">');
  });

  it('Host có port và chữ hoa vẫn nhận đúng mã', async () => {
    const res = await request('Lan-Minh.Example.vn:8787', '/', dedicatedEnv);
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('Hello từ thiệp lan-minh');
  });

  it('fallback /t/<mã> trên domain gốc khi không có PLATFORM_HOST', async () => {
    const res = await request('example.vn', '/t/demo', dedicatedEnv);
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex');
    expect(await res.text()).toContain('Hello từ thiệp demo');
  });

  it('có PLATFORM_HOST → domain gốc không phục vụ /t/<mã>, host nền tảng thì có', async () => {
    const e: Env = { ...dedicatedEnv, PLATFORM_HOST: 'songhy.example.vn' };
    expect((await request('example.vn', '/t/demo', e)).status).toBe(404);
    const res = await request('songhy.example.vn', '/t/demo', e);
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('Hello từ thiệp demo');
  });

  it.each([
    ['mã quá ngắn', 'ab.example.vn', '/'],
    ['ký tự không hợp lệ', 'a_b.example.vn', '/'],
    ['từ khoá dành riêng api', 'api.example.vn', '/'],
    ['từ khoá dành riêng admin', 'admin.example.vn', '/'],
    ['songhy khi không cấu hình PLATFORM_HOST', 'songhy.example.vn', '/'],
    ['subdomain nhiều cấp', 'a.demo.example.vn', '/'],
    ['Host lạ', 'evil.com', '/'],
    ['/t/ với mã sai', 'example.vn', '/t/ab'],
    ['/t/ với từ khoá dành riêng', 'example.vn', '/t/www'],
    ['/t/ với % hỏng', 'example.vn', '/t/%E0%A4%A'],
    ['đường dẫn lạ trên domain gốc', 'example.vn', '/khong-co'],
    ['đường dẫn con trên thiệp', 'demo.example.vn', '/abc'],
  ])('%s → 404 noindex', async (_reason, host, path) => {
    const res = await request(host, path, dedicatedEnv);
    expect(res.status).toBe(404);
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex');
  });

  it('HEAD trên thiệp → 200, có noindex, không có body', async () => {
    const res = await request('demo.example.vn', '/', dedicatedEnv, { method: 'HEAD' });
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex');
    expect(await res.text()).toBe('');
  });

  it('method khác GET/HEAD → 405', async () => {
    const res = await request('demo.example.vn', '/', dedicatedEnv, { method: 'POST' });
    expect(res.status).toBe(405);
  });
});
