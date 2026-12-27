/** Message đẩy vào Queue `songhy-build`. */
export interface BuildMessage {
  code: string;
  /** `true` → build lại thiệp đang `active` (gia hạn / nâng cấp gói), không đổi trạng thái. */
  rebuild?: boolean;
}

/** Bindings của Worker API (khớp với wrangler.jsonc). */
export interface Env {
  /** Domain gốc, thiệp ở `<mã>.<ROOT_DOMAIN>`. */
  ROOT_DOMAIN: string;
  /** Origin của builder, ví dụ `https://hyvui.com` (CORS + link sửa bản nháp). */
  BUILDER_ORIGIN: string;
  /** `log` (mặc định, in OTP ra log) hoặc `resend`. */
  OTP_DELIVERY?: string;
  /** Địa chỉ gửi email OTP, ví dụ `Hỷ Vui <no-reply@hyvui.com>`. */
  MAIL_FROM?: string;
  /** Sitekey Turnstile công khai (tham khảo – builder tự nhúng). */
  TURNSTILE_SITE_KEY?: string;
  /** GA4 measurement id của nền tảng, chèn vào thiệp khi build (tuỳ chọn). */
  GA4_MEASUREMENT_ID?: string;
  /** AdSense publisher `ca-pub-…` – banner cuối thiệp gói miễn phí. Thiếu (hoặc thiếu slot) → không có quảng cáo. */
  ADSENSE_CLIENT_ID?: string;
  /** Mã ad unit (data-ad-slot) của banner cuối thiệp. */
  ADSENSE_SLOT_ID?: string;

  // Thanh toán gói trả phí (VietQR + SePay webhook) – src/payments.ts
  /** `true` → mở bán gói trả phí (publish `plan: 'paid'`, gia hạn). Khác → API trả `not_implemented`. */
  PAID_PLAN_OPEN?: string;
  /** Ngân hàng nhận tiền cho VietQR: `short_name` / `code` / `bin` theo https://vietqr.app/banks.json, ví dụ `MBBank`. */
  PAY_BANK?: string;
  /** Số tài khoản nhận tiền (đã liên kết SePay). Hiện công khai trên QR. */
  PAY_ACCOUNT_NUMBER?: string;
  /** Tên chủ tài khoản (không dấu) hiển thị cho khách đối chiếu. */
  PAY_ACCOUNT_NAME?: string;
  /** Chuỗi bắt buộc đặt trước mã đơn trong nội dung CK (VietinBank cá nhân cần `SEVQR`). Thường để trống. */
  PAY_MEMO_PREFIX?: string;

  // Secrets
  TURNSTILE_SECRET?: string;
  OTP_PEPPER?: string;
  RESEND_API_KEY?: string;
  /** Secret cho `POST /admin/*` (≥ 32 ký tự). Không đặt → các route admin trả 404. */
  ADMIN_TOKEN?: string;
  /** Bot Telegram báo thiệp mới + tổng kết mỗi sáng (từ @BotFather). Thiếu → không gửi. */
  TELEGRAM_BOT_TOKEN?: string;
  /** Chat nhận tin (id người dùng hoặc nhóm). */
  TELEGRAM_CHAT_ID?: string;
  /** Secret Key HMAC-SHA256 của webhook SePay (khuyến nghị). */
  SEPAY_WEBHOOK_SECRET?: string;
  /** API Key của webhook SePay (`Authorization: Apikey …`) – dùng khi không cấu hình HMAC. */
  SEPAY_API_KEY?: string;

  DB: D1Database;
  BUCKET: R2Bucket;
  /** Producer Queue `songhy-build`. Không có → build bằng `ctx.waitUntil` (fallback). */
  BUILD_QUEUE?: Queue<BuildMessage>;
}

export type AppEnv = { Bindings: Env };
