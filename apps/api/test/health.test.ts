import { describe, expect, it } from 'vitest';
import { listTemplates } from '@wedding/templates';
import { VIETQR_BANKS } from '@wedding/shared';
import { call, testEnv } from './helpers';

describe('endpoint công khai', () => {
  it('GET /health trả ok', async () => {
    const res = await call('/health');
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; service: string };
    expect(body.ok).toBe(true);
    expect(body.service).toBe('songhy-api');
  });

  it('GET /templates = listTemplates()', async () => {
    const res = await call('/templates');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(listTemplates());
  });

  it('GET /banks = VIETQR_BANKS', async () => {
    const res = await call('/banks');
    expect(await res.json()).toEqual(VIETQR_BANKS);
  });

  it('route lạ trả 404 theo định dạng lỗi chung', async () => {
    const res = await call('/khong-co');
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: { code: 'not_found', message: 'Không tìm thấy.' } });
  });

  it('cấu hình wrangler.jsonc', () => {
    expect(testEnv.ROOT_DOMAIN).toBe('hyvui.com');
    expect(testEnv.BUILDER_ORIGIN).toBe('https://hyvui.com');
    // wrangler.jsonc đặt 'resend'; vitest.config.ts ghi đè thành 'log'.
    expect(testEnv.OTP_DELIVERY).toBe('log');
    expect(testEnv.BUILD_QUEUE).toBeDefined();
  });
});

describe('CORS', () => {
  it.each(['https://hyvui.com', 'http://localhost:5173'])('preflight từ %s được phép', async (origin) => {
    const res = await call('/drafts', {
      method: 'OPTIONS',
      turnstile: null,
      headers: {
        Origin: origin,
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'content-type,cf-turnstile-response,authorization',
      },
    });
    expect(res.status).toBe(204);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe(origin);
    const allowHeaders = (res.headers.get('Access-Control-Allow-Headers') ?? '').toLowerCase();
    expect(allowHeaders).toContain('cf-turnstile-response');
    expect(allowHeaders).toContain('authorization');
  });

  it('origin lạ không nhận Access-Control-Allow-Origin', async () => {
    const res = await call('/health', { headers: { Origin: 'https://evil.com' } });
    expect(res.headers.get('Access-Control-Allow-Origin')).toBeNull();
  });
});
