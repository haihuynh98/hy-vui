import { env, exports } from 'cloudflare:workers';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MockInstance } from 'vitest';
import { app } from '../src/app';
import type { Env } from '../src/env';

// Bindings thật từ wrangler.jsonc (ROOT_DOMAIN = "hyvui.com", không passthrough, không chuyển domain cũ;
// DB và BUCKET giả lập cục bộ, schema từ apps/api/migrations).
const prodEnv = env as unknown as Env;

// Cấu hình "domain dành riêng cho nền tảng": không passthrough.
const dedicatedEnv: Env = {
  ...prodEnv,
  ROOT_DOMAIN: 'example.vn',
  PASSTHROUGH_NON_INVITATION: 'false',
  EXTRA_RESERVED: '',
};

// Cấu hình "domain dùng chung với website có sẵn" (như giai đoạn 0–1 trên hitechviet.vn).
const sharedEnv: Env = {
  ...prodEnv,
  ROOT_DOMAIN: 'hitechviet.vn',
  PASSTHROUGH_NON_INVITATION: 'true',
  LEGACY_DOMAINS: '',
};

// Tính năng chuyển domain cũ vẫn còn trong code, production đã tắt (LEGACY_DOMAINS trống).
const legacyEnv: Env = { ...prodEnv, LEGACY_DOMAINS: 'hitechviet.vn' };

let defaultEnv: Env = prodEnv;

function request(host: string, path = '/', e: Env = defaultEnv, init: RequestInit = {}) {
  return app.request(
    `http://${host}${path}`,
    { ...init, headers: { ...(init.headers as Record<string, string>), Host: host } },
    e,
  );
}

const DAY = 86400_000;

async function seed(code: string, status: string, expiresAt: number | null = Date.now() + 10 * DAY) {
  const now = Date.now();
  await prodEnv.DB.prepare(
    `INSERT OR REPLACE INTO invitations (code, status, plan, template, data_json, edit_token_hash, created_at, updated_at, expires_at)
     VALUES (?1, ?2, 'free', 'toi-gian', '{}', 'x', ?3, ?3, ?4)`,
  )
    .bind(code, status, now, expiresAt)
    .run();
}

const SITE_HTML = '<!doctype html><html><head><meta name="robots" content="noindex"></head><body>Thiệp Lan Minh</body></html>';
const MP3 = new Uint8Array(1000).map((_, i) => (i === 0 ? 0x49 : i === 1 ? 0x44 : i === 2 ? 0x33 : i % 251));

beforeAll(async () => {
  await seed('lan-minh', 'active');
  await prodEnv.BUCKET.put('sites/lan-minh/index.html', SITE_HTML, {
    httpMetadata: { contentType: 'text/html; charset=utf-8' },
  });
  await prodEnv.BUCKET.put('media/lan-minh/nhac-ab12.mp3', MP3, { httpMetadata: { contentType: 'audio/mpeg' } });
  await prodEnv.BUCKET.put('media/lan-minh/hero-ab12.webp', 'RIFF....WEBP', {
    httpMetadata: { contentType: 'image/webp' },
  });
  await seed('het-han', 'expired', Date.now() - DAY);
  await seed('qua-han', 'active', Date.now() - 1000);
  await prodEnv.BUCKET.put('sites/qua-han/index.html', SITE_HTML);
  await prodEnv.BUCKET.put('media/qua-han/hero-ab12.webp', 'RIFF....WEBP');
  await seed('dang-tao', 'building');
  await seed('ban-nhap', 'draft', null);
  await prodEnv.BUCKET.put('media/ban-nhap/hero-ab12.webp', 'RIFF....WEBP');
  await seed('loi-build', 'failed', null);
  await seed('chua-build', 'active');
});

describe('cấu hình wrangler.jsonc', () => {
  it('ROOT_DOMAIN, PASSTHROUGH_NON_INVITATION, BUILDER_ORIGIN', () => {
    expect(prodEnv.ROOT_DOMAIN).toBe('hyvui.com');
    expect(prodEnv.PASSTHROUGH_NON_INVITATION).toBe('false');
    expect(prodEnv.BUILDER_ORIGIN).toBe('https://hyvui.com');
    expect(prodEnv.LEGACY_DOMAINS).toBe('');
    expect(prodEnv.LEGACY_BUILDER_LABEL).toBe('songhy');
    expect((prodEnv as unknown as Record<string, unknown>).PLATFORM_HOST).toBeUndefined();
  });

  it('bindings D1 và R2 đã được khai báo', () => {
    expect(prodEnv.DB).toBeDefined();
    expect(prodEnv.BUCKET).toBeDefined();
  });
});

describe('chế độ passthrough (domain dùng chung với website có sẵn)', () => {
  let fetchSpy: MockInstance<typeof fetch>;

  beforeEach(() => {
    defaultEnv = sharedEnv;
    fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async () => new Response('origin', { status: 200 }));
  });
  afterEach(() => {
    defaultEnv = prodEnv;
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
    ['songhy (builder có route riêng songhy-web)', 'songhy.hitechviet.vn', '/'],
    ['songhy /t/<mã> (fallback đã bỏ khỏi site-worker)', 'songhy.hitechviet.vn', '/t/demo'],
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
    const res = await request('www.hitechviet.vn', '/wp-login.php', sharedEnv, {
      method: 'POST',
      body: 'a=1',
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const forwarded = fetchSpy.mock.calls[0]?.[0] as Request;
    expect(forwarded.method).toBe('POST');
    expect(await res.text()).toBe('origin');
  });

  it('POST /__ev trên domain gốc vẫn passthrough', async () => {
    await request('hitechviet.vn', '/__ev', sharedEnv, { method: 'POST', body: '{}' });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('EXTRA_RESERVED: subdomain đang dùng → passthrough', async () => {
    const e: Env = { ...sharedEnv, EXTRA_RESERVED: 'shop, news' };
    await request('shop.hitechviet.vn', '/', e);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    // Không có trong EXTRA_RESERVED thì là thiệp (chưa có trong D1 → 404), không passthrough.
    const res = await request('shop.hitechviet.vn', '/');
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(res.status).toBe(404);
  });

  it('demo.hitechviet.vn (không có trong D1) → 404 noindex, KHÔNG gọi fetch', async () => {
    const res = await request('demo.hitechviet.vn');
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(res.status).toBe(404);
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex');
    expect(await res.text()).toContain('<meta name="robots" content="noindex">');
  });

  it('POST trên thiệp (ngoài /__ev) → 405, KHÔNG gọi fetch', async () => {
    const res = await request('lan-minh.hitechviet.vn', '/', sharedEnv, { method: 'POST' });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(res.status).toBe(405);
  });

  it('POST /__ev trên thiệp → 204', async () => {
    const res = await request('lan-minh.hitechviet.vn', '/__ev', sharedEnv, { method: 'POST', body: '{"e":"x"}' });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(res.status).toBe(204);
  });
});

describe('domain cũ → domain mới (khi bật LEGACY_DOMAINS)', () => {
  let fetchSpy: MockInstance<typeof fetch>;
  beforeEach(() => {
    defaultEnv = legacyEnv;
    fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response('origin', { status: 200 }));
  });
  afterEach(() => {
    defaultEnv = prodEnv;
    fetchSpy.mockRestore();
  });

  it.each([
    ['thiệp', 'lan-minh.hitechviet.vn', '/', 301, 'https://lan-minh.hyvui.com/'],
    ['thiệp + media + query', 'lan-minh.hitechviet.vn', '/media/lan-minh/hero-ab12.webp?v=1', 301, 'https://lan-minh.hyvui.com/media/lan-minh/hero-ab12.webp?v=1'],
    ['thiệp chưa có trong D1 vẫn chuyển', 'demo.hitechviet.vn', '/', 301, 'https://demo.hyvui.com/'],
    ['builder cũ', 'songhy.hitechviet.vn', '/tao?x=1', 301, 'https://hyvui.com/tao?x=1'],
    ['API cũ (giữ method)', 'api.hitechviet.vn', '/templates', 308, 'https://api.hyvui.com/templates'],
  ])('%s: %s%s → %i %s', async (_r, host, path, status, location) => {
    const res = await request(host, path);
    expect(res.status).toBe(status);
    expect(res.headers.get('Location')).toBe(location);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('POST tới API cũ → 308 (trình duyệt gửi lại POST)', async () => {
    const res = await request('api.hitechviet.vn', '/drafts', legacyEnv, { method: 'POST', body: '{}' });
    expect(res.status).toBe(308);
  });

  it.each([
    ['domain gốc', 'hitechviet.vn', '/'],
    ['www', 'www.hitechviet.vn', '/tin-tuc/abc?x=1'],
    ['subdomain nhiều cấp', 'a.demo.hitechviet.vn', '/'],
    ['mã không hợp lệ', 'ab.hitechviet.vn', '/'],
  ])('%s (%s%s) vẫn passthrough về website tin tức', async (_r, host, path) => {
    const res = await request(host, path);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(await res.text()).toBe('origin');
  });

  it('POST trên www cũ vẫn passthrough', async () => {
    await request('www.hitechviet.vn', '/wp-login.php', legacyEnv, { method: 'POST', body: 'a=1' });
    expect((fetchSpy.mock.calls[0]?.[0] as Request).method).toBe('POST');
  });
});

describe('hitechviet.vn trên production', () => {
  it.each(['ai-builder.hitechviet.vn', 'lan-minh.hitechviet.vn', 'songhy.hitechviet.vn', 'api.hitechviet.vn'])(
    '%s không chuyển sang hyvui.com',
    async (host) => {
      const res = await request(host, '/');
      expect(res.headers.get('Location')).toBeNull();
    },
  );
});

describe('hyvui.com (domain riêng)', () => {
  it('www.hyvui.com → 301 hyvui.com, giữ path', async () => {
    const res = await request('www.hyvui.com', '/tao?a=1');
    expect(res.status).toBe(301);
    expect(res.headers.get('Location')).toBe('https://hyvui.com/tao?a=1');
  });

  it('host lạ → 404, không passthrough', async () => {
    const spy = vi.spyOn(globalThis, 'fetch');
    const res = await request('evil.com', '/');
    expect(spy).not.toHaveBeenCalled();
    expect(res.status).toBe(404);
    spy.mockRestore();
  });
});

describe('/cal/<id>.ics', () => {
  beforeAll(async () => {
    const now = Date.now();
    const data = {
      couple: { groom: { fullName: 'Lê Minh', shortName: 'Minh' }, bride: { fullName: 'Trần Lan', shortName: 'Lan' }, weddingDate: '2027-01-16' },
      events: [
        { id: 'tiec-cuoi', kind: 'tiec_cuoi', title: 'Tiệc cưới', startsAt: '2027-01-16T18:00:00+07:00', venueName: 'Nhà hàng A', address: 'Quận 1' },
        { id: 'tu-gia', kind: 'thanh_hon', title: 'Lễ', startsAt: '2027-01-16T09:00:00+07:00', venueName: 'Tư gia', address: 'Quận 3', hideActions: true },
      ],
    };
    await prodEnv.DB.prepare(
      `INSERT OR REPLACE INTO invitations (code, status, plan, template, data_json, edit_token_hash, created_at, updated_at, expires_at)
       VALUES ('lich-cuoi', 'active', 'free', 'toi-gian', ?1, 'x', ?2, ?2, ?3)`,
    ).bind(JSON.stringify(data), now, now + 10 * DAY).run();
  });

  it('trả text/calendar cho sự kiện hợp lệ', async () => {
    const res = await request('lich-cuoi.hyvui.com', '/cal/tiec-cuoi.ics');
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type')).toContain('text/calendar');
    const body = await res.text();
    expect(body).toContain('DTSTART:20270116T110000Z');
    expect(body).toContain('SUMMARY:Tiệc cưới – Minh & Lan');
    expect(body).toContain('https://lich-cuoi.hyvui.com');
  });

  it.each([
    ['sự kiện ẩn nút', 'lich-cuoi.hyvui.com', '/cal/tu-gia.ics'],
    ['sự kiện không có', 'lich-cuoi.hyvui.com', '/cal/khong-co.ics'],
    ['thiệp hết hạn', 'het-han.hyvui.com', '/cal/tiec-cuoi.ics'],
    ['bản nháp', 'ban-nhap.hyvui.com', '/cal/tiec-cuoi.ics'],
  ])('%s → 404', async (_r, host, path) => {
    expect((await request(host, path)).status).toBe(404);
  });
});

describe('trang thiệp theo trạng thái D1', () => {
  it('active → HTML từ R2 kèm noindex, CSP, header bảo mật', async () => {
    const res = await request('lan-minh.hyvui.com');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/html');
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex');
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(res.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    const csp = res.headers.get('Content-Security-Policy') ?? '';
    expect(csp).toContain("script-src 'self' 'unsafe-inline' https://www.googletagmanager.com");
    expect(csp).toContain('https://fonts.googleapis.com');
    expect(csp).toContain('font-src https://fonts.gstatic.com');
    expect(csp).toContain("frame-ancestors 'self' https://hyvui.com");
    expect(res.headers.get('ETag')).toBeTruthy();
    expect(await res.text()).toBe(SITE_HTML);
  });

  it('If-None-Match khớp → 304', async () => {
    const first = await request('lan-minh.hyvui.com');
    const etag = first.headers.get('ETag')!;
    const res = await request('lan-minh.hyvui.com', '/', prodEnv, { headers: { 'If-None-Match': etag } });
    expect(res.status).toBe(304);
  });

  it('INVITATION_ADS=off: gỡ banner quảng cáo, không trả 304 theo ETag cũ', async () => {
    const ad = '<aside class="sh-ad" aria-label="Quảng cáo"><ins class="adsbygoogle sh-ad-unit"></ins><script>window.shAds=function(){}</script></aside>';
    await seed('co-qc', 'active');
    await prodEnv.BUCKET.put('sites/co-qc/index.html', `<!doctype html><html><body><p>Thiệp</p>${ad}<footer>x</footer></body></html>`);
    const on = await request('co-qc.hyvui.com');
    const etag = on.headers.get('ETag')!;
    expect(await on.text()).toContain('sh-ad');
    const offEnv = { ...prodEnv, INVITATION_ADS: 'off' };
    const off = await request('co-qc.hyvui.com', '/', offEnv, { headers: { 'If-None-Match': etag } });
    expect(off.status).toBe(200);
    expect(off.headers.get('ETag')).toBeNull();
    const body = await off.text();
    expect(body).not.toContain('sh-ad');
    expect(body).not.toContain('shAds');
    expect(body).toContain('<p>Thiệp</p>');
    expect(body).toContain('<footer>x</footer>');
  });

  it('HEAD → 200, không có body', async () => {
    const res = await request('lan-minh.hyvui.com', '/', prodEnv, { method: 'HEAD' });
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex');
    expect(await res.text()).toBe('');
  });

  it.each([
    ['status expired', 'het-han'],
    ['active nhưng đã quá expires_at', 'qua-han'],
  ])('%s → 410 trang "Thiệp đã hết hạn" (noindex)', async (_r, code) => {
    const res = await request(`${code}.hyvui.com`);
    expect(res.status).toBe(410);
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex');
    const html = await res.text();
    expect(html).toContain('Thiệp đã hết hạn');
    expect(html).toContain('<meta name="robots" content="noindex">');
    expect(html).not.toContain('Thiệp Lan Minh');
  });

  it('building → trang "đang được tạo" tự reload, noindex, no-store', async () => {
    const res = await request('dang-tao.hyvui.com');
    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toBe('no-store');
    const html = await res.text();
    expect(html).toContain('Thiệp đang được tạo');
    expect(html).toContain('http-equiv="refresh"');
    expect(html).toContain('noindex');
  });

  it.each([
    ['draft', 'ban-nhap'],
    ['failed', 'loi-build'],
    ['không tồn tại', 'khong-co'],
    ['active nhưng chưa có file trên R2', 'chua-build'],
  ])('%s → 404 noindex', async (_r, code) => {
    const res = await request(`${code}.hyvui.com`);
    expect(res.status).toBe(404);
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex');
  });

  it('đường dẫn con lạ → 404', async () => {
    expect((await request('lan-minh.hyvui.com', '/abc')).status).toBe(404);
  });

  it('gọi qua default export của Worker (tích hợp)', async () => {
    const worker = (exports as unknown as { default: Fetcher }).default;
    const res = await worker.fetch('http://lan-minh.hyvui.com/');
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('Thiệp Lan Minh');
  });
});

describe('media /media/<mã>/<file>', () => {
  it('ảnh → 200, content-type từ R2, cache dài', async () => {
    const res = await request('lan-minh.hyvui.com', '/media/lan-minh/hero-ab12.webp');
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('image/webp');
    expect(res.headers.get('Cache-Control')).toContain('max-age=31536000');
    expect(res.headers.get('Accept-Ranges')).toBe('bytes');
    expect(new TextDecoder().decode(await res.arrayBuffer())).toBe('RIFF....WEBP');
  });

  it('mp3 có Range → 206 + Content-Range', async () => {
    const res = await request('lan-minh.hyvui.com', '/media/lan-minh/nhac-ab12.mp3', prodEnv, {
      headers: { Range: 'bytes=100-199' },
    });
    expect(res.status).toBe(206);
    expect(res.headers.get('Content-Range')).toBe('bytes 100-199/1000');
    const buf = new Uint8Array(await res.arrayBuffer());
    expect(buf.length).toBe(100);
    expect(buf[0]).toBe(MP3[100]);
  });

  it('Range dạng suffix (bytes=-10) → 206 10 byte cuối', async () => {
    const res = await request('lan-minh.hyvui.com', '/media/lan-minh/nhac-ab12.mp3', prodEnv, {
      headers: { Range: 'bytes=-10' },
    });
    expect(res.status).toBe(206);
    expect(res.headers.get('Content-Range')).toBe('bytes 990-999/1000');
  });

  it('bản nháp vẫn phục vụ media (builder xem trước)', async () => {
    const res = await request('ban-nhap.hyvui.com', '/media/ban-nhap/hero-ab12.webp');
    expect(res.status).toBe(200);
  });

  it.each([
    ['mã trong path khác subdomain', 'lan-minh.hyvui.com', '/media/ban-nhap/hero-ab12.webp'],
    ['file không tồn tại', 'lan-minh.hyvui.com', '/media/lan-minh/khong-co.webp'],
    ['tên file sai định dạng', 'lan-minh.hyvui.com', '/media/lan-minh/..%2Fx.html'],
    ['thiệp hết hạn', 'qua-han.hyvui.com', '/media/qua-han/hero-ab12.webp'],
    ['thiệp không tồn tại', 'khong-co.hyvui.com', '/media/khong-co/hero-ab12.webp'],
  ])('%s → 404', async (_r, host, path) => {
    const res = await request(host, path);
    expect(res.status).toBe(404);
  });
});

describe('domain dành riêng cho nền tảng (không passthrough)', () => {
  it('domain gốc example.vn → trang chủ', async () => {
    const res = await request('example.vn', '/', dedicatedEnv);
    expect(res.status).toBe(200);
    const html = await res.text();
    expect(html).toContain('<h1>Hỷ Vui</h1>');
    expect(html).not.toContain('noindex');
  });

  it('www.example.vn → 301 domain gốc', async () => {
    const res = await request('www.example.vn', '/', dedicatedEnv);
    expect(res.status).toBe(301);
    expect(res.headers.get('Location')).toBe('https://example.vn/');
  });

  it('Host có port và chữ hoa vẫn nhận đúng mã', async () => {
    const res = await request('Lan-Minh.Example.vn:8787', '/', dedicatedEnv);
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('Thiệp Lan Minh');
  });

  it.each([
    ['mã quá ngắn', 'ab.example.vn', '/'],
    ['ký tự không hợp lệ', 'a_b.example.vn', '/'],
    ['từ khoá dành riêng api', 'api.example.vn', '/'],
    ['từ khoá dành riêng songhy', 'songhy.example.vn', '/'],
    ['subdomain nhiều cấp', 'a.demo.example.vn', '/'],
    ['Host lạ', 'evil.com', '/'],
    ['/t/<mã> (fallback đã bỏ)', 'example.vn', '/t/lan-minh'],
    ['đường dẫn lạ trên domain gốc', 'example.vn', '/khong-co'],
    ['thiệp không có trong D1', 'demo.example.vn', '/'],
  ])('%s → 404 noindex', async (_reason, host, path) => {
    const res = await request(host, path, dedicatedEnv);
    expect(res.status).toBe(404);
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex');
  });

  it('method khác GET/HEAD → 405', async () => {
    const res = await request('lan-minh.example.vn', '/', dedicatedEnv, { method: 'PUT' });
    expect(res.status).toBe(405);
  });
});

describe('favicon Hỷ Vui', () => {
  const ICONS = [
    '<link rel="icon" type="image/svg+xml" href="https://hyvui.com/favicon.svg">',
    '<link rel="icon" type="image/png" sizes="32x32" href="https://hyvui.com/favicon-32.png">',
    '<link rel="apple-touch-icon" href="https://hyvui.com/apple-touch-icon.png">',
  ];

  it.each([
    ['hết hạn', 'het-han.hyvui.com', 410],
    ['đang tạo', 'dang-tao.hyvui.com', 200],
    ['404', 'khong-co.hyvui.com', 404],
  ])('trang hệ thống %s có favicon từ builder', async (_r, host, status) => {
    const res = await request(host);
    expect(res.status).toBe(status);
    const html = await res.text();
    for (const l of ICONS) expect(html).toContain(l);
  });

  it.each([
    ['/favicon.ico', 'https://hyvui.com/favicon.ico'],
    ['/apple-touch-icon.png', 'https://hyvui.com/apple-touch-icon.png'],
    ['/apple-touch-icon-precomposed.png', 'https://hyvui.com/apple-touch-icon.png'],
  ])('%s trên host thiệp → 301 builder', async (path, to) => {
    for (const host of ['lan-minh.hyvui.com', 'khong-co.hyvui.com']) {
      const res = await request(host, path);
      expect(res.status).toBe(301);
      expect(res.headers.get('Location')).toBe(to);
      expect(res.headers.get('Cache-Control')).toBe('public, max-age=86400');
    }
  });

  it('không có BUILDER_ORIGIN → dùng domain gốc', async () => {
    const res = await request('lan-minh.example.vn', '/favicon.ico', { ...dedicatedEnv, BUILDER_ORIGIN: undefined });
    expect(res.headers.get('Location')).toBe('https://example.vn/favicon.ico');
  });

  it('host lạ không redirect favicon', async () => {
    expect((await request('evil.com', '/favicon.ico')).status).toBe(404);
  });
});

describe('bộ đếm sự kiện POST /__ev', () => {
  const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Zalo iOS';
  const send = (host: string, body: string, headers: Record<string, string> = {}) =>
    request(host, '/__ev', prodEnv, {
      method: 'POST',
      body,
      headers: { 'User-Agent': UA, 'CF-Connecting-IP': '203.0.113.7', ...headers },
    });
  const ev = (e: string, c = 'dem-xem') => JSON.stringify({ e, c, p: {}, t: Date.now() });

  async function hits(code = 'dem-xem') {
    const r = await prodEnv.DB.prepare('SELECT event, visitor, n FROM event_hits WHERE code = ?1 ORDER BY event, visitor')
      .bind(code)
      .all<{ event: string; visitor: string; n: number }>();
    return r.results;
  }

  beforeEach(async () => {
    await seed('dem-xem', 'active');
    await prodEnv.DB.prepare('DELETE FROM event_hits').run();
  });

  it('ghi lượt xem hợp lệ, cùng khách cộng dồn n', async () => {
    expect((await send('dem-xem.hyvui.com', ev('invitation_view'))).status).toBe(204);
    await send('dem-xem.hyvui.com', ev('invitation_view'));
    await send('dem-xem.hyvui.com', ev('map_click'));
    const rows = await hits();
    expect(rows).toHaveLength(2);
    expect(rows.find((r) => r.event === 'invitation_view')?.n).toBe(2);
    expect(rows[0]!.visitor).toMatch(/^[0-9a-f]{32}$/);
    expect(rows[0]!.visitor).not.toContain('203.0.113.7');
  });

  it('khách khác (IP khác) là một dòng riêng', async () => {
    await send('dem-xem.hyvui.com', ev('invitation_view'));
    await send('dem-xem.hyvui.com', ev('invitation_view'), { 'CF-Connecting-IP': '198.51.100.2' });
    expect(await hits()).toHaveLength(2);
  });

  it('chặn trần số lần mỗi khách mỗi ngày', async () => {
    for (let i = 0; i < 25; i++) await send('dem-xem.hyvui.com', ev('invitation_view'));
    expect((await hits())[0]!.n).toBe(20);
  });

  it.each([
    ['sự kiện lạ', ev('hack')],
    ['mã thiệp trong body khác Host', ev('invitation_view', 'lan-minh')],
    ['JSON hỏng', '{"e":'],
    ['body rỗng', ''],
    ['body quá lớn', JSON.stringify({ e: 'invitation_view', c: 'dem-xem', p: { x: 'a'.repeat(3000) } })],
  ])('bỏ qua %s (vẫn 204)', async (_, body) => {
    expect((await send('dem-xem.hyvui.com', body)).status).toBe(204);
    expect(await hits()).toHaveLength(0);
  });

  it.each([
    ['bot', 'Mozilla/5.0 (compatible; Googlebot/2.1)'],
    ['crawler Facebook', 'facebookexternalhit/1.1'],
    ['curl', 'curl/8.4.0'],
    ['rỗng', ''],
  ])('bỏ qua User-Agent %s', async (_, ua) => {
    await send('dem-xem.hyvui.com', ev('invitation_view'), { 'User-Agent': ua });
    expect(await hits()).toHaveLength(0);
  });

  it('không đếm cho thiệp hết hạn / bản nháp', async () => {
    await send('qua-han.hyvui.com', ev('invitation_view', 'qua-han'));
    await send('ban-nhap.hyvui.com', ev('invitation_view', 'ban-nhap'));
    expect(await hits('qua-han')).toHaveLength(0);
    expect(await hits('ban-nhap')).toHaveLength(0);
  });
});

describe('tên miền đặt theo tên (slug)', () => {
  beforeAll(async () => {
    await seed('ab12cd3', 'active');
    await prodEnv.DB.prepare('UPDATE invitations SET slug = ?2 WHERE code = ?1').bind('ab12cd3', 'tuan-mai').run();
    await prodEnv.BUCKET.put('sites/ab12cd3/index.html', SITE_HTML);
    await prodEnv.BUCKET.put('media/ab12cd3/hero-ab12.webp', 'RIFF....WEBP');
  });

  it('slug phục vụ thiệp và media của code', async () => {
    const res = await request('tuan-mai.hyvui.com');
    expect(res.status).toBe(200);
    expect(await res.text()).toContain('Thiệp Lan Minh');
    expect((await request('tuan-mai.hyvui.com', '/media/ab12cd3/hero-ab12.webp')).status).toBe(200);
  });

  it('link mã ngẫu nhiên cũ chuyển 301 về slug, media vẫn mở được', async () => {
    const res = await request('ab12cd3.hyvui.com', '/?utm=zalo');
    expect(res.status).toBe(301);
    expect(res.headers.get('Location')).toBe('https://tuan-mai.hyvui.com/?utm=zalo');
    expect((await request('ab12cd3.hyvui.com', '/media/ab12cd3/hero-ab12.webp')).status).toBe(200);
  });
});
