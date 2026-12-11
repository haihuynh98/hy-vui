import { describe, expect, it } from 'vitest';
import { buildSystemData, checkMediaOwnership, collectMediaUrls, GUEST_NAMES_SELLABLE } from '../src/drafts';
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

describe('media.og trong kiểm tra quyền sở hữu media', () => {
  it('collectMediaUrls gồm cả ảnh chia sẻ og', () => {
    const data = { media: { hero: { url: '/media/abc1234/hero.webp' }, og: { url: '/media/abc1234/og-1.jpg' }, sessions: [], gallery: [] } };
    expect(collectMediaUrls(data)).toContain('/media/abc1234/og-1.jpg');
  });
  it('og của thiệp khác → lỗi', () => {
    const data = { media: { og: { url: '/media/khac/og-1.jpg' }, sessions: [], gallery: [] } };
    expect(checkMediaOwnership(data, 'abc1234')).toEqual(['media: URL /media/khac/og-1.jpg không thuộc thiệp abc1234']);
  });
});
