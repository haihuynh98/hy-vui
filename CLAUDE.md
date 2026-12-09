# Wedding Online – nền tảng thiệp cưới online

Ai cũng có thể vào trang công cụ, chọn mẫu, nhập thông tin cô dâu chú rể và bấm "Tạo thiệp". Hệ thống sinh ra một trang web thiệp cưới tĩnh tại `<mã-thiệp>.<domain>`.

- Gói miễn phí: sống 10 ngày, có Google AdSense.
- Gói trả phí: 1.000 đ/ngày (đề xuất tối thiểu 30 ngày), không quảng cáo. Chỉ publish sau khi webhook xác nhận đã nhận đủ tiền.

Kế hoạch đầy đủ nằm trong `docs/plan.md`. Đọc file đó trước khi làm bất kỳ giai đoạn nào.

## Kiến trúc đã chốt

- **Cloudflare** cho toàn bộ hệ thống: Workers (API, viết bằng Hono), D1 (metadata), R2 (ảnh, nhạc, HTML đã build), Queues (job build), Cron Triggers (xử lý hết hạn).
- **Không tạo DNS hay Pages project riêng cho từng thiệp.** Dùng một bản ghi wildcard `*.<domain>` và một Worker phục vụ thiệp. Worker đọc subdomain → tra trạng thái trong D1 (`active` / `pending_payment` / `expired`) → trả `sites/<mã>/index.html` từ R2 hoặc trang tương ứng.
- **Sinh trang:** dữ liệu JSON của một thiệp + thư mục template → một file HTML tĩnh. Các khoá JSON chính: `template`, `couple`, `events[]`, `media.hero`, `media.sessions[]`, `media.gallery[]`, `gift.bride`, `gift.groom`, `thanks`, `music`, `plan`, `expiresAt`.
- **Thanh toán:** QR VietQR có nội dung chuyển khoản là mã đơn, kèm webhook SePay. Webhook phải xác thực, chống xử lý trùng và xử lý các trường hợp chuyển thiếu, dư, sai nội dung. Dùng SePay Test mode khi phát triển.
- **Tracking:** GA4 cho toàn hệ thống, cộng một bộ đếm riêng trong Worker để hiện lượt xem cho từng chủ thiệp. Tên sự kiện: `invitation_view`, `invitation_open`, `map_click`, `calendar_add`, `gift_qr_view`, `account_copy`, `music_play`, `gallery_open`, `share_click`.
- **Builder:** Vite + React (hoặc Next.js), deploy lên Cloudflare Pages. Wizard gồm 6 bước, có xem trước bằng chính template thật.

## Quy tắc bắt buộc

- Mọi trang thiệp có `<meta name="robots" content="noindex">`.
- QR mừng cưới sinh từ số tài khoản người dùng nhập. Không cho upload ảnh QR, để tránh bị dùng làm trang lừa đảo.
- Xác minh OTP (email hoặc SĐT) trước khi publish, kể cả gói miễn phí. Dùng Turnstile và rate limit trên form.
- Nén ảnh ngay trên trình duyệt (WebP/AVIF) trước khi upload. Nhạc chỉ phát sau khi khách bấm "Mở thiệp".
- Thiệp phải hiển thị tốt trên trình duyệt trong app Zalo, Messenger, Safari iOS và Chrome Android.

## Mẫu giao diện

`templates/` có 5 mẫu HTML tĩnh. Mỗi mẫu tự co giãn từ khổ điện thoại 390px đến máy tính, kèm ảnh chụp trong `templates/screenshots/`. Chữ trong ngoặc vuông như `[Ngân hàng]` là chỗ để đổ dữ liệu. Khi dựng engine template, tách các khối dùng chung thành component: màn mở thiệp, hero và đếm ngược, lời mời hai họ, lịch trình, câu chuyện/session ảnh, gallery, hộp mừng cưới, lời cảm ơn, nút nhạc.

## Lộ trình

0. Chuẩn bị: domain, zone Cloudflare, wildcard DNS, Worker "hello", repo.
1. MVP miễn phí: wizard, upload R2, build HTML, 3 mẫu, gói 10 ngày, OTP.
2. Thanh toán: VietQR + SePay, gia hạn, cron hết hạn.
3. Đo lường và quản lý: GA4, bộ đếm nội bộ, trang quản lý thiệp, AdSense.
4. Mở rộng: thêm mẫu, RSVP, sổ lưu bút, tên miền riêng (Cloudflare for SaaS).

Làm từng giai đoạn. Cuối mỗi giai đoạn phải có bản chạy được và kiểm tra theo checklist trong `docs/plan.md`.
