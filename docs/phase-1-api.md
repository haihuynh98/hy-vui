# Giai đoạn 1 – Hợp đồng API (master chốt)

Hai phần làm song song dựa trên tài liệu này: **B** (apps/api + apps/site-worker) và **C** (apps/builder). Đổi hợp đồng thì phải báo master.

## Địa chỉ

| Host | Thành phần | Route Worker |
| --- | --- | --- |
| `songhy.hitechviet.vn` | Builder (Vite + React, Worker `songhy-web` có static assets, SPA) | `songhy.hitechviet.vn/*` |
| `api.hitechviet.vn` | API (Hono, Worker `songhy-api`) | `api.hitechviet.vn/*` |
| `<mã>.hitechviet.vn` | Thiệp (Worker `songhy-site`) | `*.hitechviet.vn/*` |

Route cụ thể thắng route wildcard nên không cần thêm DNS (đã có `AAAA * 100::` proxied).
Dev: API `http://localhost:8788`, builder `http://localhost:5173`, site `http://localhost:8787`.

## Quy ước chung

- JSON, lỗi dạng `{ "error": { "code": "string", "message": "tiếng Việt", "details"?: any } }`.
- CORS: chỉ `https://songhy.hitechviet.vn` và `http://localhost:5173`. Header `Authorization`, `Content-Type`, `CF-Turnstile-Response`.
- Quyền sửa bản nháp: `Authorization: Bearer <editToken>` (token ngẫu nhiên 32 byte base64url, DB chỉ lưu SHA-256). Link bí mật mở lại bản nháp: `https://songhy.hitechviet.vn/edit/<mã>#<editToken>` (token ở fragment, không lên server log).
- Turnstile: header `CF-Turnstile-Response` bắt buộc ở các endpoint có đánh dấu (T). Dev dùng test key `1x00000000000000000000AA` / secret `1x0000000000000000000000000000000AA`.
  **Production sitekey: `0x4AAAAAAGn0hSCShHkOtook`** (widget `songhy-builder`, mode managed, domain `songhy.hitechviet.vn`; secret đã đặt cho `songhy-api`).
- Dữ liệu thiệp = `InvitationData` của `@wedding/shared`. Các trường hệ thống (`invitationCode`, `plan`, `expiresAt`) do server điền; client gửi gì cũng bị ghi đè.
- Ảnh/nhạc đã upload có URL tương đối `/media/<mã>/<tên-file>` (site-worker phục vụ từ R2 key `media/<mã>/<tên-file>`). Builder xem trước thì dùng `https://<mã>.hitechviet.vn/media/...` hoặc blob URL.

## Endpoint

| Method & path | Auth | Mô tả |
| --- | --- | --- |
| `GET /health` | – | `{ ok: true }` |
| `GET /templates` | – | `listTemplates()` |
| `GET /banks` | – | `VIETQR_BANKS` |
| `POST /drafts` (T) | – | Body `{ template }`. Tạo bản nháp, sinh mã thiệp ngẫu nhiên 6–8 ký tự `[a-z0-9]` không trùng/không reserved. Trả `{ code, editToken, editUrl }`. Rate limit theo IP. |
| `GET /drafts/:code` | Bearer | `{ code, status, plan, data, email?, emailVerified, expiresAt?, publishedUrl? }` |
| `PUT /drafts/:code` | Bearer | Body `{ data: Partial<InvitationData> }` (toàn bộ dữ liệu người dùng). Lưu bản nháp (cho phép chưa đủ trường bắt buộc). Trả `{ ok, savedAt }`. Không sửa được khi đã `active` → 409 ở giai đoạn 1. |
| `PUT /drafts/:code/media/:name` | Bearer | Body là bytes. `Content-Type` ∈ `image/webp`, `image/avif`, `image/jpeg`, `audio/mpeg`. Ảnh ≤ 2 MB (đã nén ở client), MP3 ≤ 8 MB. `:name` theo `[a-z0-9-]{1,40}\.(webp|avif|jpg|mp3)`. Tối đa 31 file ảnh + 1 nhạc mỗi thiệp, cộng tối đa 2 ảnh chia sẻ `og-*.jpg` (hạn mức riêng, xem dưới). Trả `{ key, url: "/media/<mã>/<name>" }`. |
| `DELETE /drafts/:code/media/:name` | Bearer | Xoá file. |
| `POST /drafts/:code/otp` (T) | Bearer | Body `{ email }`. Gửi OTP 6 số, hiệu lực 10 phút, tối đa 5 lần nhập sai, gửi lại sau 60 giây. Mailer: Resend nếu có secret `RESEND_API_KEY`, nếu không thì `console.log` (chế độ dev, var `OTP_DELIVERY=log`). |
| `POST /drafts/:code/otp/verify` | Bearer | Body `{ email, otp }` → `{ ok: true }` và đánh dấu email đã xác minh cho bản nháp. |
| `POST /drafts/:code/publish` (T) | Bearer | Body `{ plan: "free", consent: true }`. Yêu cầu: email đã xác minh, `validateInvitationData` pass, rate limit 3 thiệp miễn phí / email / 30 ngày. Đặt `expiresAt = now + 10 ngày`, status `building`, đẩy job vào Queue. Trả `{ status: "building" }`. Gói `paid` → 400 `not_implemented` (giai đoạn 2). |
| `GET /drafts/:code/status` | Bearer | `{ status, publishedUrl?, expiresAt? }` — builder poll 2 giây/lần sau publish. |

Trạng thái (`InvitationStatus` mở rộng): `draft` → `building` → `active` → `expired`; `pending_payment` để dành giai đoạn 2; `failed` khi build lỗi.

## site-worker

- `<mã>.hitechviet.vn/`: tra D1. `active` và chưa hết hạn → R2 `sites/<mã>/index.html`; `expired` hoặc quá `expires_at` → trang "Thiệp đã hết hạn"; `building` → trang "Thiệp đang được tạo" tự reload; còn lại → 404. Mọi trang có noindex.
- `<mã>.hitechviet.vn/media/<mã>/<file>`: trả từ R2 (chỉ khi mã trong path = mã subdomain), cache dài, hỗ trợ Range cho mp3.
- `POST /__ev`: trả 204 (bộ đếm làm ở giai đoạn 3).
- `<mã>.<domain>/favicon.ico`, `/apple-touch-icon.png`, `/apple-touch-icon-precomposed.png` → 301 sang file cùng tên
  của builder (`BUILDER_ORIGIN`, mặc định `https://<domain>`), cache 1 ngày. Trang thiệp và trang hệ thống (404, hết hạn,
  đang tạo) đều có `<link rel="icon">` SVG + PNG 32 px + `apple-touch-icon` trỏ về builder.
- Header bảo mật: CSP phù hợp với template (inline script/style của chính trang, img.vietqr.io, fonts.googleapis/gstatic, googletagmanager khi có GA4), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`.

## Ghi chú triển khai phần B (đã làm, bổ sung hợp đồng – không đổi nghĩa trường cũ)

**Mã lỗi** (`error.code`): `unauthorized` 401 (thiếu Bearer) · `forbidden` 403 (sai token) · `not_found` 404 ·
`turnstile_required` / `turnstile_failed` 403 · `rate_limited` 429 (+ `Retry-After`, `details.retryAfter`) ·
`invalid_json` / `invalid_data` 400 · `unknown_template` 400 · `not_editable` 409 · `payload_too_large` 413 ·
`invalid_name` 400 · `unsupported_type` 415 (Content-Type không khớp đuôi) · `invalid_file` 415 (magic bytes sai) ·
`length_required` 411 · `file_too_large` 413 · `media_limit` 409 · `upload_failed` 400 ·
`invalid_email` / `invalid_otp` 400 · `otp_cooldown` 429 · `otp_not_found` / `otp_expired` / `otp_invalid` 400
(`details.attemptsLeft`) · `otp_locked` 429 · `mail_failed` 502 · `email_not_verified` 403 · `consent_required` /
`invalid_plan` / `not_implemented` 400 · `invalid_data` 422 khi publish (`details.errors: string[]` = lỗi của
`validateInvitationData`) · `email_quota` 429 · `conflict` 409.

**Chi tiết endpoint:**

- `POST /drafts` → **201**. Mã 7 ký tự `[a-z0-9]`.
- `GET /drafts/:code` có thêm `buildError?` khi `status = failed`. `email` chỉ có khi đã xác minh.
  `status` = `expired` nếu `active` mà đã quá `expiresAt`.
- `PUT /drafts/:code`: chỉ khi `draft`/`failed` (còn lại 409 `not_editable`); lưu khi `failed` thì về `draft`.
  `data` ≤ 256 KB. Server bỏ `invitationCode`, `plan`, `expiresAt`, `ga4MeasurementId`, `adsenseClientId` khỏi dữ liệu
  client (GA4 do server điền từ var `GA4_MEASUREMENT_ID` khi build).
- `PUT …/media/:name`: bắt buộc `Content-Length` (fetch với Blob/File tự gửi). `Content-Type` phải đúng loại của đuôi.
  Ghi đè cùng tên được; nhạc thứ 2 khác tên → 409 (xoá nhạc cũ trước). **Đổi nội dung thì đổi tên file** (site-worker cache
  media 1 năm). Lưu ý: `validateInvitationData` giới hạn 30 ảnh trong thiệp, upload cho tối đa 31 file ảnh.
- **Ảnh chia sẻ (og:image):** tên `og-<hash>.jpg` (JPEG 1200×630, < 200 KB). Không tính vào 31 ảnh; tối đa 2 file og
  mỗi thiệp (file mới + file cũ trong lúc thay) – quá thì 409 `media_limit`. Builder, khi bấm "Tạo thiệp": vẽ ảnh bằng
  `drawOgCard` (`@wedding/templates`, canvas trình duyệt) theo mẫu + bảng màu → upload → `PUT /drafts/:code` với
  `data.media.og = { key, url, width: 1200, height: 630, alt }` → xoá file og cũ → `publish`. Tạo ảnh lỗi thì vẫn publish
  (thiệp dùng ảnh cưới chính). `media.og` không tính vào giới hạn 30 ảnh của validator; URL phải thuộc đúng thiệp như mọi
  media khác.
- `POST …/otp` → `{ ok, expiresIn: 600, resendAfter: 60 }`. Hạn mức: 10 lần/giờ/IP, 5 lần/giờ/bản nháp, 5 lần/giờ/email.
- `POST …/otp/verify`: OTP lưu dạng HMAC-SHA256(`OTP_PEPPER`, `mã:email:otp`), so sánh constant-time; lần thử được
  "giữ chỗ" nguyên tử trước khi so sánh. Sai 5 lần → `otp_locked` tới khi yêu cầu mã mới.
- `POST …/publish`: đang `building` → trả lại `{ status: "building" }` (idempotent); `active`/`expired` → 409.
  Ngoài validator còn kiểm tra mọi URL `/media/…` phải là `/media/<mã>/…` và mẫu tồn tại. Hạn mức free tính theo email
  chuẩn hoá (chữ thường, bỏ `+tag`). Trả **200** `{ status: "building" }`.
- `GET …/status` có thêm `error?` khi `failed`.
- Rate limit khác (theo `CF-Connecting-IP`): tạo nháp 10/giờ + 30/ngày, publish 10/ngày, upload 300/giờ, lưu 1200/giờ,
  verify 30/giờ.

**Build:** Queue `songhy-build` (DLQ `songhy-build-dlq`, `max_retries` 3), consumer trong cùng Worker `songhy-api`.
`buildInvitation(env, code)` idempotent (chỉ build khi `building`). Lỗi dữ liệu/mẫu → `failed` ngay; lỗi R2/D1 → retry
(5 s × lần thử), hết lượt → `failed`. Không có binding Queue → build bằng `ctx.waitUntil` (fallback).

**site-worker:** `expired`/quá hạn → **410** "Thiệp đã hết hạn"; `building` → 200 trang "đang được tạo" (refresh 3 s,
`no-store`); `active` → HTML từ R2 (`Cache-Control: no-cache` + ETag/304). Media phục vụ cho mọi trạng thái trừ
`expired`/không tồn tại (để builder xem trước bản nháp). Đã bỏ `PLATFORM_HOST` (trang chủ) và fallback `/t/<mã>`:
`songhy.hitechviet.vn` passthrough cho tới khi Worker `songhy-web` có route riêng (hiện trả 522).
CSP: `default-src 'none'; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com; style-src 'self' 'unsafe-inline'
https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob: https:; media-src 'self' blob: https:;
connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com; …;
frame-ancestors 'self' https://songhy.hitechviet.vn` (AdSense ở giai đoạn 3 sẽ phải mở thêm `frame-src`).

**D1** (`apps/api/migrations/0001_init.sql`): `invitations`, `otp_codes`, `rate_limits`, `media`; mốc thời gian là epoch ms.
`InvitationStatus` trong `@wedding/shared` đã thêm `draft`, `building`, `failed`.

**Email OTP:** `OTP_DELIVERY=log` (OTP chỉ in ra log Worker – xem bằng `npx wrangler tail songhy-api`). Khi có Resend:
xác minh domain gửi trên Resend, `npx wrangler secret put RESEND_API_KEY` (trong `apps/api`), đổi `OTP_DELIVERY` thành
`resend` (và `MAIL_FROM` nếu cần) trong `apps/api/wrangler.jsonc`, rồi `npm run deploy:api`.
