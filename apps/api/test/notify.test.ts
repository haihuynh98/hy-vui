import { vnDay } from '@wedding/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MockInstance } from 'vitest';
import { buildInvitation } from '../src/build';
import type { Env } from '../src/env';
import { dailySummary, publishedMessage, sendDailySummary, summaryMessage, TELEGRAM_API } from '../src/notify';
import { call, testEnv, userData } from './helpers';

const ADMIN = 'test-admin-token-0123456789abcdefghij';
const tgEnv: Env = { ...testEnv, TELEGRAM_BOT_TOKEN: '123:abc', TELEGRAM_CHAT_ID: '42' };

let sent: Array<{ url: string; body: Record<string, unknown> }>;
let fetchSpy: MockInstance<typeof fetch>;
beforeEach(() => {
  sent = [];
  const real = globalThis.fetch;
  fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url.startsWith(TELEGRAM_API)) {
      sent.push({ url, body: JSON.parse(String(init?.body)) });
      return Response.json({ ok: true });
    }
    return real(input, init);
  });
});
afterEach(() => fetchSpy.mockRestore());

async function insert(code: string, status: string, extra: { created?: number; published?: number | null } = {}) {
  const now = Date.now();
  await testEnv.DB.prepare(
    `INSERT INTO invitations (code, status, plan, template, data_json, edit_token_hash, created_at, updated_at, published_at, expires_at)
     VALUES (?1, ?2, 'free', 'toi-gian', ?3, ?4, ?5, ?5, ?6, ?7)`,
  )
    .bind(code, status, JSON.stringify(userData(code)), 'x'.repeat(64), extra.created ?? now, extra.published ?? null, now + 10 * 86400_000)
    .run();
}

describe('báo thiệp mới qua Telegram', () => {
  it('build lần đầu → gửi 1 tin có tên cô dâu chú rể và link', async () => {
    await insert('tgnew1', 'building');
    expect(await buildInvitation(tgEnv, 'tgnew1')).toEqual({ ok: true });
    expect(sent).toHaveLength(1);
    expect(sent[0]!.url).toBe(`${TELEGRAM_API}/bot123:abc/sendMessage`);
    expect(sent[0]!.body.chat_id).toBe('42');
    const text = String(sent[0]!.body.text);
    expect(text).toContain('Minh &amp; Lan');
    expect(text).toContain('https://tgnew1.hyvui.com');
    expect(text).not.toContain('0011004455667');
  });

  it('build lại thiệp đã publish trước đó → không gửi lại', async () => {
    await insert('tgold1', 'building', { published: Date.now() - 86400_000 });
    expect(await buildInvitation(tgEnv, 'tgold1')).toEqual({ ok: true });
    expect(sent).toHaveLength(0);
  });

  it('chưa cấu hình bot → không gọi Telegram, build vẫn ok', async () => {
    await insert('tgnone', 'building');
    expect(await buildInvitation(testEnv, 'tgnone')).toEqual({ ok: true });
    expect(sent).toHaveLength(0);
  });

  it('Telegram lỗi → build vẫn ok', async () => {
    fetchSpy.mockImplementation(async () => new Response('bad', { status: 500 }));
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    await insert('tgerr1', 'building');
    expect(await buildInvitation(tgEnv, 'tgerr1')).toEqual({ ok: true });
    err.mockRestore();
  });

  it('escape HTML trong tên', () => {
    const data = { couple: { groom: { shortName: '<b>A</b>' }, bride: { shortName: 'B&C' } } };
    const text = publishedMessage(tgEnv, { code: 'abc123', plan: 'paid', template: 'x', expiresAt: null, data });
    expect(text).toContain('&lt;b&gt;A&lt;/b&gt; &amp; B&amp;C');
    expect(text).toContain('trả phí');
  });
});

describe('tổng kết mỗi sáng', () => {
  it('đếm bản nháp, thiệp publish, lượt xem của hôm qua (giờ VN)', async () => {
    const now = Date.parse('2030-03-10T01:00:00Z'); // 8:00 sáng 10/3 giờ VN
    const yesterdayNoon = Date.parse('2030-03-09T05:00:00Z');
    await insert('sumd01', 'draft', { created: yesterdayNoon });
    await insert('sump01', 'active', { created: yesterdayNoon, published: yesterdayNoon });
    await insert('sumold', 'active', { created: now - 5 * 86400_000, published: now - 5 * 86400_000 });
    const day = vnDay(yesterdayNoon);
    await testEnv.DB.prepare(
      `INSERT INTO event_hits (code, day, event, visitor, n) VALUES ('sump01', ?1, 'invitation_view', 'v1', 3), ('sump01', ?1, 'invitation_view', 'v2', 1)`,
    )
      .bind(day)
      .run();

    const s = await dailySummary(tgEnv, now);
    expect(s.day).toBe('2030-03-09');
    expect(s.drafts).toBe(2);
    expect(s.published).toBe(1);
    expect(s.newCodes).toEqual(['sump01']);
    expect(s.views).toBe(4);
    expect(s.visitors).toBe(2);
    expect(summaryMessage(tgEnv, s)).toContain('ngày 09/03/2030');

    await sendDailySummary(tgEnv, now);
    expect(sent).toHaveLength(1);
  });

  it('POST /admin/notify-test: cần admin, chưa cấu hình → 409, đủ → gửi', async () => {
    const base = { method: 'POST', body: {}, token: ADMIN, turnstile: null } as const;
    expect((await call('/admin/notify-test', { ...base, token: undefined, env: tgEnv })).status).toBe(401);
    expect((await call('/admin/notify-test', { ...base, env: testEnv })).status).toBe(409);
    const res = await call('/admin/notify-test', { ...base, env: tgEnv });
    expect(res.status).toBe(200);
    expect(sent).toHaveLength(1);
  });
});
