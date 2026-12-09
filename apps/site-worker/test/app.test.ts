import { env, exports } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { app } from '../src/app';
import type { Env } from '../src/env';

// Bindings thật từ wrangler.jsonc (ROOT_DOMAIN = "example.vn", DB và BUCKET giả lập cục bộ).
const testEnv = env as unknown as Env;

function get(host: string, path = '/') {
  return app.request(`http://${host}${path}`, { headers: { Host: host } }, testEnv);
}

describe('site-worker', () => {
  it('đọc ROOT_DOMAIN từ wrangler.jsonc', () => {
    expect(testEnv.ROOT_DOMAIN).toBe('example.vn');
  });

  it.each(['example.vn', 'www.example.vn'])('domain gốc %s → trang chào', async (host) => {
    const res = await get(host);
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('<h1>Wedding Online</h1>');
    expect(html).not.toContain('noindex');
  });

  it('test.example.vn → trang hello có noindex (meta + header)', async () => {
    const res = await get('test.example.vn');
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex');
    expect(res.headers.get('content-type')).toContain('text/html');
    const html = await res.text();
    expect(html).toContain('Hello từ thiệp test');
    expect(html).toContain('<meta name="robots" content="noindex">');
  });

  it('Host có port và chữ hoa vẫn nhận đúng mã', async () => {
    const res = await get('Lan-Minh.Example.vn:8787');
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('Hello từ thiệp lan-minh');
  });

  it('fallback /t/<mã> trên domain gốc', async () => {
    const res = await get('example.vn', '/t/test');
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex');
    expect(await res.text()).toContain('Hello từ thiệp test');
  });

  it.each([
    ['mã quá ngắn', 'ab.example.vn', '/'],
    ['ký tự không hợp lệ', 'a_b.example.vn', '/'],
    ['từ khoá dành riêng api', 'api.example.vn', '/'],
    ['từ khoá dành riêng admin', 'admin.example.vn', '/'],
    ['subdomain nhiều cấp', 'a.test.example.vn', '/'],
    ['Host lạ', 'evil.com', '/'],
    ['/t/ với mã sai', 'example.vn', '/t/ab'],
    ['/t/ với từ khoá dành riêng', 'example.vn', '/t/www'],
    ['/t/ với % hỏng', 'example.vn', '/t/%E0%A4%A'],
    ['đường dẫn lạ trên domain gốc', 'example.vn', '/khong-co'],
    ['đường dẫn con trên thiệp', 'test.example.vn', '/abc'],
  ])('%s → 404 noindex', async (_reason, host, path) => {
    const res = await get(host, path);
    expect(res.status).toBe(404);
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex');
  });

  it('HEAD trên thiệp → 200, có noindex, không có body', async () => {
    const res = await app.request(
      'http://test.example.vn/',
      { method: 'HEAD', headers: { Host: 'test.example.vn' } },
      testEnv,
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex');
    expect(await res.text()).toBe('');
  });

  it('method khác GET/HEAD → 405', async () => {
    const res = await app.request(
      'http://test.example.vn/',
      { method: 'POST', headers: { Host: 'test.example.vn' } },
      testEnv,
    );
    expect(res.status).toBe(405);
  });

  it('gọi qua default export của Worker (tích hợp)', async () => {
    // `exports` chưa được type theo Worker này (cần `wrangler types`), nên ép kiểu tối thiểu.
    const worker = (exports as unknown as { default: Fetcher }).default;
    const res = await worker.fetch('http://test.example.vn/');
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('Hello từ thiệp test');
  });

  it('bindings D1 và R2 đã được khai báo', () => {
    expect(testEnv.DB).toBeDefined();
    expect(testEnv.BUCKET).toBeDefined();
  });
});
