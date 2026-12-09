import { describe, expect, it } from 'vitest';
import {
  isValidInvitationCode,
  normalizeHost,
  parseHost,
  parseInvitationSubdomain,
} from '../src/host';
import { isInvitationStatus } from '../src/invitation';

const ROOT = 'example.vn';

describe('normalizeHost', () => {
  it('bỏ port, dấu chấm cuối và chuyển chữ thường', () => {
    expect(normalizeHost('Test.Example.VN:8787')).toBe('test.example.vn');
    expect(normalizeHost('example.vn.')).toBe('example.vn');
    expect(normalizeHost('  example.vn  ')).toBe('example.vn');
  });
  it('trả chuỗi rỗng khi thiếu Host', () => {
    expect(normalizeHost(undefined)).toBe('');
    expect(normalizeHost(null)).toBe('');
    expect(normalizeHost('')).toBe('');
  });
  it('giữ nguyên IPv6 trong ngoặc', () => {
    expect(normalizeHost('[::1]:8787')).toBe('[::1]');
  });
});

describe('isValidInvitationCode', () => {
  it.each(['abc', 'test', 'lan-minh', 'tc8f3k2', 'a1b', 'a'.repeat(32)])('hợp lệ: %s', (code) => {
    expect(isValidInvitationCode(code)).toBe(true);
  });

  it.each([
    ['quá ngắn', 'ab'],
    ['quá dài', 'a'.repeat(33)],
    ['chữ hoa', 'Test'],
    ['gạch dưới', 'lan_minh'],
    ['bắt đầu bằng gạch ngang', '-abc'],
    ['kết thúc bằng gạch ngang', 'abc-'],
    ['hai gạch liên tiếp', 'xn--abc'],
    ['dấu chấm', 'a.bc'],
    ['ký tự có dấu', 'thiệp'],
    ['khoảng trắng', 'ab c'],
    ['rỗng', ''],
  ])('không hợp lệ (%s): %s', (_reason, code) => {
    expect(isValidInvitationCode(code)).toBe(false);
  });

  it.each(['www', 'api', 'admin', 'app', 'mail'])('chặn từ khoá dành riêng: %s', (code) => {
    expect(isValidInvitationCode(code)).toBe(false);
  });
});

describe('parseHost', () => {
  it('domain gốc và www là root', () => {
    expect(parseHost('example.vn', ROOT)).toEqual({ kind: 'root' });
    expect(parseHost('www.example.vn', ROOT)).toEqual({ kind: 'root' });
    expect(parseHost('WWW.Example.vn:443', ROOT)).toEqual({ kind: 'root' });
  });

  it('subdomain hợp lệ là invitation', () => {
    expect(parseHost('test.example.vn', ROOT)).toEqual({ kind: 'invitation', code: 'test' });
    expect(parseHost('Lan-Minh.example.vn:8787', ROOT)).toEqual({
      kind: 'invitation',
      code: 'lan-minh',
    });
  });

  it('subdomain sai hoặc dành riêng là invalid', () => {
    expect(parseHost('ab.example.vn', ROOT)).toEqual({ kind: 'invalid', label: 'ab' });
    expect(parseHost('api.example.vn', ROOT)).toEqual({ kind: 'invalid', label: 'api' });
    expect(parseHost('admin.example.vn', ROOT)).toEqual({ kind: 'invalid', label: 'admin' });
    expect(parseHost('a_b_c.example.vn', ROOT)).toEqual({ kind: 'invalid', label: 'a_b_c' });
  });

  it('subdomain nhiều cấp là invalid', () => {
    expect(parseHost('a.test.example.vn', ROOT)).toEqual({ kind: 'invalid', label: 'a.test' });
  });

  it('Host không thuộc domain gốc là foreign', () => {
    expect(parseHost('evil.com', ROOT)).toEqual({ kind: 'foreign' });
    expect(parseHost('notexample.vn', ROOT)).toEqual({ kind: 'foreign' });
    expect(parseHost('test.example.vn.evil.com', ROOT)).toEqual({ kind: 'foreign' });
    expect(parseHost('127.0.0.1:8787', ROOT)).toEqual({ kind: 'foreign' });
    expect(parseHost(undefined, ROOT)).toEqual({ kind: 'foreign' });
    expect(parseHost('test.example.vn', '')).toEqual({ kind: 'foreign' });
  });
});

describe('parseInvitationSubdomain', () => {
  it('chỉ trả mã khi hợp lệ', () => {
    expect(parseInvitationSubdomain('test.example.vn', ROOT)).toBe('test');
    expect(parseInvitationSubdomain('example.vn', ROOT)).toBeNull();
    expect(parseInvitationSubdomain('www.example.vn', ROOT)).toBeNull();
    expect(parseInvitationSubdomain('api.example.vn', ROOT)).toBeNull();
  });
});

describe('isInvitationStatus', () => {
  it('nhận đúng 3 trạng thái', () => {
    expect(isInvitationStatus('active')).toBe(true);
    expect(isInvitationStatus('pending_payment')).toBe(true);
    expect(isInvitationStatus('expired')).toBe(true);
    expect(isInvitationStatus('deleted')).toBe(false);
    expect(isInvitationStatus(1)).toBe(false);
  });
});
