import { vnDay } from '@wedding/shared';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { MockInstance } from 'vitest';
import { call, createDraft, mockTurnstile, testEnv } from './helpers';

let fetchSpy: MockInstance<typeof fetch>;
beforeEach(() => {
  fetchSpy = mockTurnstile();
});
afterEach(() => fetchSpy.mockRestore());

async function hit(code: string, day: string, event: string, visitor: string, n: number) {
  await testEnv.DB.prepare('INSERT INTO event_hits (code, day, event, visitor, n) VALUES (?1, ?2, ?3, ?4, ?5)')
    .bind(code, day, event, visitor, n)
    .run();
}

describe('GET /drafts/:code/stats', () => {
  it('cần đúng edit token', async () => {
    const d = await createDraft('198.51.100.40');
    expect((await call(`/drafts/${d.code}/stats`)).status).toBe(401);
    expect((await call(`/drafts/${d.code}/stats`, { token: 'x'.repeat(40) })).status).toBe(403);
  });

  it('thiệp chưa có lượt xem → toàn số 0', async () => {
    const d = await createDraft('198.51.100.41');
    const res = await call(`/drafts/${d.code}/stats`, { token: d.editToken });
    expect(res.status).toBe(200);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.views).toBe(0);
    expect(body.visitors).toBe(0);
    expect(body.daily).toEqual([]);
    expect((body.events as Record<string, unknown>).map_click).toEqual({ count: 0, visitors: 0 });
  });

  it('cộng dồn theo sự kiện, theo ngày, chỉ của thiệp đó', async () => {
    const d = await createDraft('198.51.100.42');
    const other = await createDraft('198.51.100.43');
    const today = vnDay(Date.now());
    const old = vnDay(Date.now() - 40 * 86400_000);
    await hit(d.code, today, 'invitation_view', 'a', 3);
    await hit(d.code, today, 'invitation_view', 'b', 1);
    await hit(d.code, old, 'invitation_view', 'a', 5);
    await hit(d.code, today, 'invitation_open', 'a', 2);
    await hit(d.code, today, 'map_click', 'b', 1);
    await hit(other.code, today, 'invitation_view', 'z', 9);

    const body = (await (await call(`/drafts/${d.code}/stats`, { token: d.editToken })).json()) as {
      views: number;
      visitors: number;
      opens: number;
      events: Record<string, { count: number; visitors: number }>;
      daily: { day: string; views: number; visitors: number }[];
    };
    expect(body.views).toBe(9);
    expect(body.visitors).toBe(3);
    expect(body.opens).toBe(2);
    expect(body.events.map_click).toEqual({ count: 1, visitors: 1 });
    // Biểu đồ chỉ gồm 30 ngày gần nhất.
    expect(body.daily).toEqual([{ day: today, views: 4, visitors: 2 }]);
  });
});
