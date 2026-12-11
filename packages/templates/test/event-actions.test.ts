import { validateInvitationData } from '@wedding/shared';
import { describe, expect, it } from 'vitest';
import { listTemplates, render, sampleData } from '../src/index';

describe('event hideActions', () => {
  it('ẩn nút Chỉ đường / Thêm vào lịch chỉ cho sự kiện được đánh dấu, ở mọi mẫu', () => {
    const base = sampleData();
    const [f0, ...rest] = base.events;
    const first = f0!;
    const data = { ...base, events: [{ ...first, hideActions: true }, ...rest] };
    const v = validateInvitationData(data);
    expect(v.ok).toBe(true);
    if (!v.ok) return;
    expect(v.data.events.find((e) => e.id === first.id)?.hideActions).toBe(true);
    for (const t of listTemplates()) {
      const out = render({ ...v.data, template: t.id }, { baseUrl: 'https://x.example' });
      expect(out).not.toContain(`data-sh-map="${first.id}"`);
      expect(out).not.toContain(`data-sh-ics="${first.id}"`);
      for (const e of rest) expect(out).toContain(`data-sh-map="${e.id}"`);
    }
  });

  it('validator từ chối giá trị không phải boolean và bỏ false', () => {
    const base = sampleData();
    const bad = validateInvitationData({ ...base, events: [{ ...base.events[0], hideActions: 'yes' }] });
    expect(bad.ok).toBe(false);
    const off = validateInvitationData({ ...base, events: [{ ...base.events[0], hideActions: false }] });
    expect(off.ok && off.data.events[0]!.hideActions).toBe(undefined);
  });
});
