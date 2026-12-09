import type { Env } from '../env';

export interface OtpMail {
  to: string;
  otp: string;
  code: string;
  /** Phút hiệu lực. */
  ttlMinutes: number;
}

export interface Mailer {
  sendOtp(mail: OtpMail): Promise<void>;
}

export function otpSubject(otp: string): string {
  return `${otp} là mã xác minh Song Hỷ của bạn`;
}

export function otpText(m: OtpMail): string {
  return [
    'Xin chào,',
    '',
    `Mã xác minh để tạo thiệp cưới "${m.code}" trên Song Hỷ là: ${m.otp}`,
    `Mã có hiệu lực trong ${m.ttlMinutes} phút. Không chia sẻ mã này với bất kỳ ai.`,
    '',
    'Nếu bạn không yêu cầu mã này, hãy bỏ qua email.',
    '',
    'Song Hỷ – Thiệp cưới online',
  ].join('\n');
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
}

export function otpHtml(m: OtpMail): string {
  return `<!doctype html><html lang="vi"><body style="font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:#3a2e2a;background:#faf7f2;padding:24px">
<div style="max-width:480px;margin:0 auto;background:#fff;border-radius:12px;padding:24px">
<h1 style="font-size:20px;font-weight:600;margin:0 0 12px">Song Hỷ</h1>
<p>Mã xác minh để tạo thiệp cưới <strong>${escapeHtml(m.code)}</strong>:</p>
<p style="font-size:32px;letter-spacing:8px;font-weight:700;margin:16px 0">${escapeHtml(m.otp)}</p>
<p>Mã có hiệu lực trong ${m.ttlMinutes} phút. Không chia sẻ mã này với bất kỳ ai.</p>
<p style="color:#7a6a63;font-size:13px">Nếu bạn không yêu cầu mã này, hãy bỏ qua email.</p>
</div></body></html>`;
}

/** Che bớt email khi ghi log: `ab***@gmail.com`. */
export function maskEmail(email: string): string {
  const at = email.indexOf('@');
  if (at < 1) return '***';
  return `${email.slice(0, Math.min(2, at))}***${email.slice(at)}`;
}

/** Chế độ dev: in OTP ra log của Worker (`wrangler dev` / `wrangler tail`). */
export class LogMailer implements Mailer {
  async sendOtp(m: OtpMail): Promise<void> {
    console.log(`[otp] code=${m.code} to=${maskEmail(m.to)} otp=${m.otp}`);
  }
}

/** Gửi qua Resend (https://resend.com/docs/api-reference/emails/send-email). */
export class ResendMailer implements Mailer {
  constructor(
    private readonly apiKey: string,
    private readonly from: string,
  ) {}

  async sendOtp(m: OtpMail): Promise<void> {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: this.from,
        to: [m.to],
        subject: otpSubject(m.otp),
        text: otpText(m),
        html: otpHtml(m),
      }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`Resend ${res.status}: ${detail.slice(0, 300)}`);
    }
  }
}

/** Chọn mailer theo `OTP_DELIVERY` (`log` | `resend`). */
export function getMailer(env: Env): Mailer {
  const mode = (env.OTP_DELIVERY ?? 'log').trim().toLowerCase();
  if (mode === 'resend') {
    if (!env.RESEND_API_KEY) throw new Error('OTP_DELIVERY=resend nhưng thiếu secret RESEND_API_KEY');
    return new ResendMailer(env.RESEND_API_KEY, env.MAIL_FROM || 'Song Hỷ <no-reply@hitechviet.vn>');
  }
  return new LogMailer();
}
