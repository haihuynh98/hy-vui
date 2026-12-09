import { env } from 'cloudflare:workers';
import { vi } from 'vitest';
import type { MockInstance } from 'vitest';
import { app } from '../src/app';
import type { Env } from '../src/env';
import { SITEVERIFY_URL } from '../src/lib/turnstile';

export const testEnv = env as unknown as Env;

/** Env không có Queue → publish build bằng waitUntil/inline (fallback). */
export const noQueueEnv: Env = { ...testEnv, BUILD_QUEUE: undefined };

export interface CallOptions {
  method?: string;
  body?: unknown;
  token?: string;
  ip?: string;
  turnstile?: string | null;
  headers?: Record<string, string>;
  env?: Env;
}

/** Gọi API như từ trình duyệt builder. Body object → JSON; Uint8Array → bytes. */
export async function call(path: string, opts: CallOptions = {}): Promise<Response> {
  const headers: Record<string, string> = { 'CF-Connecting-IP': opts.ip ?? '198.51.100.1', ...opts.headers };
  if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
  if (opts.turnstile !== null) headers['CF-Turnstile-Response'] = opts.turnstile ?? 'ok-token';
  let body: BodyInit | undefined;
  if (opts.body instanceof Uint8Array) {
    body = opts.body;
    headers['Content-Length'] ??= String(opts.body.length);
  } else if (opts.body !== undefined) {
    body = JSON.stringify(opts.body);
    headers['Content-Type'] ??= 'application/json';
  }
  return app.request(`https://api.hitechviet.vn${path}`, { method: opts.method ?? 'GET', headers, body }, opts.env ?? testEnv);
}

/** Giả lập siteverify: token "bad" → thất bại, còn lại thành công. Request khác đi tiếp. */
export function mockTurnstile(): MockInstance<typeof fetch> {
  const real = globalThis.fetch;
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url === SITEVERIFY_URL) {
      const form = init?.body as FormData;
      const ok = form.get('response') !== 'bad' && form.get('secret') === testEnv.TURNSTILE_SECRET;
      return Response.json(ok ? { success: true } : { success: false, 'error-codes': ['invalid-input-response'] });
    }
    return real(input, init);
  });
}

/** Bắt OTP mà LogMailer in ra console.log. */
export function captureOtp(): { last: () => string | undefined; spy: MockInstance<typeof console.log> } {
  const spy = vi.spyOn(console, 'log').mockImplementation(() => {});
  return {
    spy,
    last: () => {
      for (let i = spy.mock.calls.length - 1; i >= 0; i--) {
        const m = /\[otp\].*otp=(\d{6})/.exec(String(spy.mock.calls[i]?.[0]));
        if (m) return m[1];
      }
      return undefined;
    },
  };
}

export function webpBytes(size = 64): Uint8Array {
  const b = new Uint8Array(size);
  b.set([0x52, 0x49, 0x46, 0x46], 0); // RIFF
  b.set([0x57, 0x45, 0x42, 0x50], 8); // WEBP
  return b;
}

export function jpegBytes(size = 64): Uint8Array {
  const b = new Uint8Array(size);
  b.set([0xff, 0xd8, 0xff, 0xe0], 0);
  return b;
}

export function avifBytes(size = 64): Uint8Array {
  const b = new Uint8Array(size);
  b.set([0, 0, 0, 0x1c], 0);
  b.set([...'ftypavif'].map((ch) => ch.charCodeAt(0)), 4);
  return b;
}

export function mp3Bytes(size = 64): Uint8Array {
  const b = new Uint8Array(size);
  b.set([0x49, 0x44, 0x33, 4, 0], 0); // ID3v2.4
  return b;
}

export async function createDraft(ip = '198.51.100.1', template = 'toi-gian') {
  const res = await call('/drafts', { method: 'POST', body: { template }, ip });
  if (res.status !== 201) throw new Error(`createDraft ${res.status}: ${await res.text()}`);
  return (await res.json()) as { code: string; editToken: string; editUrl: string };
}

export function userData(code: string, template = 'toi-gian') {
  return {
    template,
    couple: {
      groom: { fullName: 'Trần Đức Minh', shortName: 'Minh' },
      bride: { fullName: 'Nguyễn Ngọc Lan', shortName: 'Lan' },
      weddingDate: '2027-01-16',
    },
    events: [
      {
        id: 'tiec-cuoi',
        kind: 'tiec_cuoi',
        title: '',
        startsAt: '2027-01-16T18:00',
        venueName: 'Trung tâm tiệc cưới Hoa Sen',
        address: '88 Láng Hạ, Đống Đa, Hà Nội',
      },
    ],
    media: { hero: { key: `media/${code}/hero-ab12.webp`, url: `/media/${code}/hero-ab12.webp` }, sessions: [], gallery: [] },
    gift: {
      groom: { bankBin: '970436', bankName: 'Vietcombank', accountNumber: '0011004455667', accountName: 'TRAN DUC MINH' },
    },
    thanks: 'Cảm ơn bạn!',
    // Client cố đặt trường hệ thống – server phải ghi đè.
    invitationCode: 'hack',
    plan: 'paid',
    expiresAt: '2099-01-01T00:00:00Z',
    ga4MeasurementId: 'G-HACKER123',
  };
}

/** Xác minh email cho bản nháp qua OTP (LogMailer). */
export async function verifyEmail(code: string, token: string, email: string, ip = '198.51.100.1'): Promise<void> {
  const otp = captureOtp();
  try {
    const r1 = await call(`/drafts/${code}/otp`, { method: 'POST', token, body: { email }, ip });
    if (r1.status !== 200) throw new Error(`otp ${r1.status}: ${await r1.text()}`);
    const r2 = await call(`/drafts/${code}/otp/verify`, { method: 'POST', token, body: { email, otp: otp.last() }, ip });
    if (r2.status !== 200) throw new Error(`verify ${r2.status}: ${await r2.text()}`);
  } finally {
    otp.spy.mockRestore();
  }
}
