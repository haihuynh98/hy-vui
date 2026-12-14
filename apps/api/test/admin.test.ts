import { describe, expect, it } from 'vitest';
import type { Env } from '../src/env';
import { call, testEnv, userData } from './helpers';

const ADMIN = 'test-admin-token-0123456789abcdefghij';
const gaEnv: Env = { ...testEnv, GA4_MEASUREMENT_ID: 'G-TEST12345' };

async function insertInvitation(code: string, status: string, data: unknown): Promise<void> {
  const now = Date.now();
  await testEnv.DB.prepare(
    `INSERT INTO invitations (code, status, plan, template, data_json, edit_token_hash, created_at, updated_at, expires_at)
     VALUES (?1, ?2, 'free', 'toi-gian', ?3, ?4, ?5, ?5, ?6)`,
  )
    .bind(code, status, typeof data === 'string' ? data : JSON.stringify(data), 'x'.repeat(64), now, now + 10 * 86400_000)
    .run();
}

async function siteHtml(code: string): Promise<string | null> {
  const obj = await testEnv.BUCKET.get(`sites/${code}/index.html`);
  return obj ? obj.text() : null;
}

function rebuild(body: unknown, token: string | null = ADMIN, env: Env = gaEnv) {
  return call('/admin/rebuild', { method: 'POST', body, token: token ?? undefined, env, turnstile: null });
}

describe('POST /admin/rebuild', () => {
  it('không có ADMIN_TOKEN → 404 như route không tồn tại', async () => {
    const res = await rebuild({ all: true }, ADMIN, { ...gaEnv, ADMIN_TOKEN: undefined });
    expect(res.status).toBe(404);
  });

  it('thiếu hoặc sai mã quản trị → 401', async () => {
    expect((await rebuild({ all: true }, null)).status).toBe(401);
    expect((await rebuild({ all: true }, 'y'.repeat(40))).status).toBe(401);
  });

  it('body sai → 400', async () => {
    expect((await rebuild({ codes: ['../x'] })).status).toBe(400);
    expect((await rebuild({})).status).toBe(400);
  });

  it('build lại thiệp active: HTML mới có GA4, trạng thái giữ nguyên', async () => {
    await insertInvitation('rbok01', 'active', userData('rbok01'));
    await testEnv.BUCKET.put('sites/rbok01/index.html', '<html>cũ</html>');

    const res = await rebuild({ codes: ['rbok01'] });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { results: Array<Record<string, unknown>> };
    expect(body.results).toEqual([{ code: 'rbok01', ok: true, bytes: expect.any(Number), written: true }]);

    const html = (await siteHtml('rbok01'))!;
    expect(html).toContain('googletagmanager.com/gtag/js?id=G-TEST12345');
    expect(html).not.toContain('G-HACKER123');
    const row = await testEnv.DB.prepare('SELECT status FROM invitations WHERE code = ?1').bind('rbok01').first<{ status: string }>();
    expect(row?.status).toBe('active');
  });

  it('dryRun không ghi R2', async () => {
    await insertInvitation('rbdry1', 'active', userData('rbdry1'));
    await testEnv.BUCKET.put('sites/rbdry1/index.html', '<html>cũ</html>');
    const res = await rebuild({ codes: ['rbdry1'], dryRun: true });
    const body = (await res.json()) as { dryRun: boolean; results: Array<Record<string, unknown>> };
    expect(body.dryRun).toBe(true);
    expect(body.results[0]).toMatchObject({ code: 'rbdry1', ok: true, written: false });
    expect(await siteHtml('rbdry1')).toBe('<html>cũ</html>');
  });

  it('thiệp không active hoặc dữ liệu lỗi: báo lỗi, không đổi gì', async () => {
    await insertInvitation('rbdrf1', 'draft', userData('rbdrf1'));
    await insertInvitation('rbbad1', 'active', '{"template":"toi-gian"}');
    await testEnv.BUCKET.put('sites/rbbad1/index.html', '<html>cũ</html>');

    const res = await rebuild({ codes: ['rbdrf1', 'rbbad1', 'rbnone'] });
    const { results } = (await res.json()) as { results: Array<{ code: string; ok: boolean; error?: string }> };
    expect(results.find((r) => r.code === 'rbdrf1')).toMatchObject({ ok: false, error: 'status_draft' });
    expect(results.find((r) => r.code === 'rbbad1')?.ok).toBe(false);
    expect(results.find((r) => r.code === 'rbnone')).toMatchObject({ ok: false, error: 'not_found' });

    expect(await siteHtml('rbbad1')).toBe('<html>cũ</html>');
    const row = await testEnv.DB.prepare('SELECT status FROM invitations WHERE code = ?1').bind('rbbad1').first<{ status: string }>();
    expect(row?.status).toBe('active');
  });

  it('all: true chỉ lấy thiệp active', async () => {
    await insertInvitation('rball1', 'active', userData('rball1'));
    await insertInvitation('rball2', 'expired', userData('rball2'));
    const res = await rebuild({ all: true, dryRun: true });
    const { results } = (await res.json()) as { results: Array<{ code: string }> };
    const codes = results.map((r) => r.code);
    expect(codes).toContain('rball1');
    expect(codes).not.toContain('rball2');
  });
});
