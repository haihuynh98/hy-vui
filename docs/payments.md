# Thanh toán gói trả phí (VietQR + SePay)

Giai đoạn 2 trong `docs/plan.md` §5. Code: `apps/api/src/payments.ts`, route trong `apps/api/src/app.ts`,
giao diện `apps/builder/src/wizard/PaymentPanel.tsx`, migration `apps/api/migrations/0004_payments.sql`.

## Luồng

1. Chủ thiệp chọn **Trả phí** + số ngày (30/60/90/180/365, bảng giá ở `packages/shared/src/pricing.ts`) + tên miền theo tên (tuỳ chọn) → `POST /drafts/:code/publish { plan: 'paid', days, subdomain }`.
2. API tạo đơn mã `HV` + 8 ký tự (vd `HVK7M2Q9XA`), thiệp chuyển `pending_payment`, trả QR `https://vietqr.app/img?...` với số tiền + nội dung = mã đơn. Đơn có hạn chuyển khoản 3 ngày.
3. Khách mời mở link lúc này thấy trang "Thiệp sắp ra mắt".
4. SePay gọi `POST https://api.hyvui.com/webhooks/sepay`. API xác thực HMAC, chống trùng theo `id`, cộng tiền vào đơn theo `code`.
5. Đủ tiền → đơn `paid`, thiệp `building` → build không quảng cáo → `active`, hạn = bây giờ + số ngày. Báo Telegram "💰 Đã nhận thanh toán".
6. Trang thanh toán hỏi `GET /orders/:mã` mỗi 3 giây, tự chuyển sang màn "Thiệp đã sẵn sàng".

Gia hạn / nâng cấp thiệp miễn phí (giữ link): nút trên màn quản lý thiệp → `POST /drafts/:code/orders { days }` → cùng luồng QR; ngày cộng vào hạn hiện tại (hoặc từ hôm nay nếu đã hết hạn), gói thành `paid`, build lại bỏ quảng cáo.

## Chính sách tiền

| Trường hợp | Xử lý | Trả SePay |
| --- | --- | --- |
| Chuyển đủ | Đơn `paid`, kích hoạt | `success: true` |
| Chuyển thiếu | Cộng dồn, QR mới cho phần còn thiếu | `success: true` |
| Chuyển dư | Vẫn kích hoạt, phần dư quy ra ngày (1.000 đ/ngày) | `success: true` |
| Đơn đã trả rồi, đơn huỷ, quá hạn, mã lạ, không có mã, sai tài khoản | Ghi `sepay_events.verdict = unmatched`, báo Telegram "⚠️ Giao dịch cần duyệt" | `success: false` |
| Cùng `id` gửi lại (retry, replay) | Không cộng lần hai, trả lại verdict cũ | như lần đầu |

Duyệt tay: `GET /admin/payments` (danh sách unmatched), `POST /admin/orders/<MÃ>/confirm {"amount":30000}` để cộng tiền cho đơn (bỏ qua hạn, mở lại đơn đã huỷ nếu thiệp còn chờ). Hoàn tiền làm tay trong app ngân hàng.

## Cấu hình my.sepay.vn (làm trong Test mode trước)

1. **Công ty → Cấu hình chung → Cấu trúc mã thanh toán**: thêm tiền tố `HV`, kiểu **Số và chữ**, độ dài tối thiểu = tối đa = 8.
2. **Webhooks → Thêm webhook**:
   - URL: `https://api.hyvui.com/webhooks/sepay`
   - **Tiền vào**, chỉ chọn tài khoản nhận tiền của Hỷ Vui.
   - Bật **Dùng để xác thực thanh toán**.
   - Để TẮT "Chỉ gửi khi có mã thanh toán" và "Lọc theo mã thanh toán" (để giao dịch sai nội dung vẫn tới và được báo duyệt tay).
   - Bảo mật: **HMAC-SHA256**, bấm tạo Secret Key, chép ngay (chỉ hiện một lần).
3. Đặt secret cho API: `npx wrangler secret put SEPAY_WEBHOOK_SECRET` (trong `apps/api`).
4. Điền `PAY_BANK` (tên theo https://vietqr.app/banks.json, ví dụ `MBBank`), `PAY_ACCOUNT_NUMBER`, `PAY_ACCOUNT_NAME` trong `apps/api/wrangler.jsonc`. Ngân hàng bắt buộc VA (OCB, MSB, KienlongBank, BIDV cá nhân) thì `PAY_ACCOUNT_NUMBER` là số VA; VietinBank cá nhân đặt `PAY_MEMO_PREFIX=SEVQR`.

## Thử nghiệm

- Tự động: `npm test -w @wedding/api` (test/payments.test.ts: chữ ký sai, replay, chuyển thiếu/dư, hai giao dịch song song, đơn huỷ/quá hạn, gia hạn).
- Giao diện với mock: `MOCK_PAID=1 MOCK_SEED_ACTIVE=1 npm run mock -w @wedding/builder` + `npm run dev:builder`; giả lập tiền vào bằng `curl -XPOST localhost:8788/mock/pay/<MÃ ĐƠN> -d '{"amount":30000}'`.
- SePay Test mode trên máy Mac: `wrangler dev` (API, D1 cục bộ) + `sepay webhook listen --forward localhost:8788/webhooks/sepay`, tạo đơn rồi **Mô phỏng giao dịch** với nội dung là mã đơn. Không trỏ webhook Test mode vào api.hyvui.com (production DB).

## Go-live

1. Merge PR → GitHub Actions chạy migration `0004_payments` remote + deploy.
2. Làm bước cấu hình SePay ở trên với tài khoản thật, đặt secret.
3. Đổi `PAID_PLAN_OPEN` thành `"true"`, merge → deploy.
4. Tự mua một gói 30 ngày bằng tiền thật, kiểm tra: thiệp hiện, Telegram báo, my.sepay.vn ghi **Thành công** ở "Xác thực tự động".
5. Bật **Tự động gửi lại khi server trả lỗi** và cảnh báo lỗi webhook trong my.sepay.vn.

## Chưa làm

- Đối soát định kỳ qua SePay API (`GET /v2/transactions`) để bắt giao dịch webhook bị lỡ. Hiện dựa vào retry của SePay + duyệt tay.
- Cron đánh dấu `expired` và email nhắc gia hạn trước 2 ngày.
- Tên khách mời riêng (`GUEST_NAMES_SELLABLE`) vẫn ẩn.
