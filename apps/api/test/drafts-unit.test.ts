import { describe, expect, it } from 'vitest';
import { buildSystemData, GUEST_NAMES_SELLABLE } from '../src/drafts';
import type { Env } from '../src/env';

describe('buildSystemData – tên khách mời riêng bị ép tắt', () => {
  const env = {} as Env;
  it('ép features.guestNames=false và bỏ guests dù client gửi gì', () => {
    expect(GUEST_NAMES_SELLABLE).toBe(false);
    const out = buildSystemData(
      env,
      { template: 'toi-gian', features: { guestNames: true }, guests: [{ code: 'abc', name: 'X' }] },
      'abc1234',
      'free',
      Date.UTC(2027, 0, 1),
    );
    expect(out.features).toEqual({ guestNames: false });
    expect(out).not.toHaveProperty('guests');
    // Không có cờ trong dữ liệu gốc cũng vẫn ghi rõ là tắt.
    expect(buildSystemData(env, { template: 'toi-gian' }, 'abc1234', 'paid', 0).features).toEqual({ guestNames: false });
  });
});
