import { describe, expect, it } from 'vitest';
import { app } from '../src/app';

const env = { ROOT_DOMAIN: 'example.vn' };

describe('API', () => {
  it('GET /health trả ok', async () => {
    const res = await app.request('/health', {}, env);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; service: string };
    expect(body.ok).toBe(true);
    expect(body.service).toBe('wedding-api');
  });

  it('route lạ trả 404 JSON', async () => {
    const res = await app.request('/khong-co', {}, env);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ ok: false, error: 'not_found' });
  });
});
