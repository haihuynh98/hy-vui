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
| `PUT /drafts/:code/media/:name` | Bearer | Body là bytes. `Content-Type` ∈ `image/webp`, `image/avif`, `image/jpeg`, `audio/mpeg`. Ảnh ≤ 2 MB (đã nén ở client), MP3 ≤ 8 MB. `:name` theo `[a-z0-9-]{1,40}\.(webp|avif|jpg|mp3)`. Tối đa 31 file ảnh + 1 nhạc mỗi thiệp. Trả `{ key, url: "/media/<mã>/<name>" }`. |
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
- Header bảo mật: CSP phù hợp với template (inline script/style của chính trang, img.vietqr.io, fonts.googleapis/gstatic, googletagmanager khi có GA4), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`.
