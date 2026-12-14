import { describe, expect, it } from 'vitest';
import { isEmail, isoToLocalInput, localInputToIso, matchesSearch, randomId, toAccountName } from '../src/lib/text';
import { UploadQueue } from '../src/wizard/uploads';

describe('text', () => {
  it('toAccountName: IN HOA không dấu', () => {
    expect(toAccountName('Nguyễn Ngọc Lan')).toBe('NGUYEN NGOC LAN');
    expect(toAccountName('Đặng  Thị   Ánh-Dương')).toBe('DANG THI ANHDUONG');
    expect(toAccountName(' trần ')).toBe('TRAN ');
  });
  it('tìm kiếm không dấu', () => {
    expect(matchesSearch('Ngân hàng TMCP Ngoại Thương', 'ngoai thuong')).toBe(true);
    expect(matchesSearch('Vietcombank', 'VCB')).toBe(false);
    expect(matchesSearch('Techcombank', '')).toBe(true);
  });
  it('datetime-local ↔ ISO giờ VN', () => {
    expect(localInputToIso('2027-01-16T10:30')).toBe('2027-01-16T10:30:00+07:00');
    expect(isoToLocalInput('2027-01-16T10:30:00+07:00')).toBe('2027-01-16T10:30');
    expect(localInputToIso('')).toBe('');
    expect(isoToLocalInput('')).toBe('');
  });
  it('randomId và isEmail', () => {
    expect(randomId(8)).toMatch(/^[a-z0-9]{8}$/);
    expect(isEmail('a.b@c.vn')).toBe(true);
    expect(isEmail('a@b')).toBe(false);
  });
});

describe('UploadQueue', () => {
  it('chạy tuần tự, báo tiến độ, thử lại khi lỗi', async () => {
    const q = new UploadQueue();
    const order: string[] = [];
    let fails = 1;
    q.enqueue({ name: 'a.jpg', target: 'gallery', size: 10 }, async (u) => {
      order.push('a-start');
      u({ status: 'uploading', progress: 0.5 });
      await new Promise((r) => setTimeout(r, 5));
      order.push('a-end');
    });
    const idB = q.enqueue({ name: 'b.jpg', target: 'gallery', size: 10 }, async () => {
      order.push('b');
      if (fails-- > 0) throw new Error('mất mạng');
    });
    expect(q.pending('gallery')).toBe(2);
    await q.idle();
    expect(order).toEqual(['a-start', 'a-end', 'b']);
    expect(q.snapshot().map((x) => x.status)).toEqual(['done', 'error']);
    expect(q.snapshot()[1]!.error).toBe('mất mạng');
    expect(q.pending('gallery')).toBe(0);
    q.retry(idB);
    await q.idle();
    expect(q.snapshot()[1]!.status).toBe('done');
    q.clearFinished();
    expect(q.snapshot()).toHaveLength(0);
  });
});

describe('analytics', () => {
  it('sanitizePath che mã thiệp trong link sửa', async () => {
    const { sanitizePath } = await import('../src/lib/analytics');
    expect(sanitizePath('/edit/lan-minh')).toBe('/edit/:code');
    expect(sanitizePath('/edit/lan-minh/xem')).toBe('/edit/:code/xem');
    expect(sanitizePath('/tao')).toBe('/tao');
    expect(sanitizePath('/')).toBe('/');
  });
});
