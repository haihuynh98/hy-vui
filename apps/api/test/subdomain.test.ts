import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { MockInstance } from 'vitest';
import { claimSlug } from '../src/drafts';
import { call, createDraft, mockTurnstile, testEnv, userData } from './helpers';

const ADMIN = 'test-admin-token-0123456789abcdefghij';

async function insertActive(code: string, data: unknown = userData(code)): Promise<void> {
  const now = Date.now();
  await testEnv.DB.prepare(
    `INSERT INTO invitations (code, status, plan, template, data_json, edit_token_hash, created_at, updated_at, expires_at)
     VALUES (?1, 'active', 'paid', 'toi-gian', ?2, ?3, ?4, ?4, ?5)`,
  )
    .bind(code, JSON.stringify(data), 'x'.repeat(64), now, now + 30 * 86400_000)
    .run();
}

function admin(body: unknown, token: string | null = ADMIN) {
  return call('/admin/subdomain', { method: 'POST', body, token: token ?? undefined, turnstile: null });
}

let fetchSpy: MockInstance<typeof fetch>;
beforeEach(() => {
  fetchSpy = mockTurnstile();
});
afterEach(() => fetchSpy.mockRestore());

describe('claimSlug', () => {
  it('gắn được, gắn lại cùng tên vẫn ok, trùng slug hoặc code thiệp khác → taken', async () => {
    await insertActive('cla0001');
    await insertActive('cla0002');
    expect(await claimSlug(testEnv.DB, 'cla0001', 'hoa-binh')).toEqual({ ok: true });
    expect(await claimSlug(testEnv.DB, 'cla0001', 'hoa-binh')).toEqual({ ok: true });
    expect(await claimSlug(testEnv.DB, 'cla0002', 'hoa-binh')).toEqual({ ok: false, reason: 'taken' });
    expect(await claimSlug(testEnv.DB, 'cla0002', 'cla0001')).toEqual({ ok: false, reason: 'taken' });
    expect(await claimSlug(testEnv.DB, 'khongco1', 'ten-moi')).toEqual({ ok: false, reason: 'not_found' });
  });
});

describe('GET /drafts/:code/subdomain', () => {
  it('gợi ý từ tên cô dâu chú rể, chuẩn hoá tên gõ có dấu, báo trùng', async () => {
    const { code, editToken: token } = await createDraft('203.0.113.50');
    await call(`/drafts/${code}`, { method: 'PUT', token, body: { data: userData(code) }, ip: '203.0.113.50' });
    await insertActive('dachiem');
    await claimSlug(testEnv.DB, 'dachiem', 'lan-minh');

    const base = await call(`/drafts/${code}/subdomain`, { token, turnstile: null });
    expect(base.status).toBe(200);
    const b = (await base.json()) as { suggestions: string[]; sellable: boolean };
    expect(b.sellable).toBe(false);
    expect(b.suggestions[0]).toBe('minh-lan');
    expect(b.suggestions).not.toContain('lan-minh');

    const ok = (await (await call(`/drafts/${code}/subdomain?name=${encodeURIComponent('Đức Minh & Lan')}`, { token, turnstile: null })).json()) as Record<string, unknown>;
    expect(ok).toMatchObject({ slug: 'duc-minh-lan', available: true, url: 'https://duc-minh-lan.hyvui.com' });

    const taken = (await (await call(`/drafts/${code}/subdomain?name=lan-minh`, { token, turnstile: null })).json()) as Record<string, unknown>;
    expect(taken).toMatchObject({ slug: 'lan-minh', available: false, reason: 'taken' });

    const reserved = (await (await call(`/drafts/${code}/subdomain?name=admin`, { token, turnstile: null })).json()) as Record<string, unknown>;
    expect(reserved).toMatchObject({ available: false, reason: 'reserved' });

    const short = (await (await call(`/drafts/${code}/subdomain?name=ab`, { token, turnstile: null })).json()) as Record<string, unknown>;
    expect(short).toMatchObject({ available: false, reason: 'too_short' });
  });

  it('cần đúng mã quyền sửa', async () => {
    const { code } = await createDraft('203.0.113.51');
    expect((await call(`/drafts/${code}/subdomain?name=minh-lan`, { turnstile: null })).status).toBe(401);
  });
});

describe('POST /admin/subdomain', () => {
  it('cần mã quản trị', async () => {
    expect((await admin({ code: 'adm0001', subdomain: 'minh-lan' }, null)).status).toBe(401);
  });

  it('gắn tên cho thiệp active → build lại HTML với link tên mới; gỡ được', async () => {
    await insertActive('adm0001');
    const res = await admin({ code: 'adm0001', subdomain: 'Minh  Lan' });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { slug: string; url: string; rebuild: { ok: boolean } };
    expect(body).toMatchObject({ slug: 'minh-lan', url: 'https://minh-lan.hyvui.com', rebuild: { ok: true } });
    const html = await (await testEnv.BUCKET.get('sites/adm0001/index.html'))!.text();
    expect(html).toContain('https://minh-lan.hyvui.com');

    const draft = await testEnv.DB.prepare('SELECT slug FROM invitations WHERE code = ?1').bind('adm0001').first<{ slug: string }>();
    expect(draft?.slug).toBe('minh-lan');

    await insertActive('adm0002');
    const dup = await admin({ code: 'adm0002', subdomain: 'minh-lan' });
    expect(dup.status).toBe(409);
    expect((await admin({ code: 'adm0002', subdomain: 'www' })).status).toBe(400);
    expect((await admin({ code: 'khongco', subdomain: 'ten-khac' })).status).toBe(404);

    const rm = await admin({ code: 'adm0001', subdomain: null });
    expect(rm.status).toBe(200);
    expect(((await rm.json()) as { url: string }).url).toBe('https://adm0001.hyvui.com');
  });
});
