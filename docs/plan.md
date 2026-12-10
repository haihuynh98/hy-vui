# Kế hoạch phát triển hệ thống thiệp cưới online

Bản gốc (có sơ đồ kiến trúc): https://claude.ai/artifact/PwQNmKB7nuTPKN9CH2B4d8 — cập nhật 09/12/2026.

## 1. Tổng quan sản phẩm

Bất kỳ ai cũng tạo được thiệp mà không cần đăng ký: chọn mẫu, điền thông tin, bấm "Tạo thiệp". Kết quả là một trang web thiệp cưới tĩnh chạy tại `<mã-thiệp>.tendomain.vn`.

- Gói miễn phí sống 10 ngày và có quảng cáo Google.
- Gói trả phí 1.000 đ/ngày, không quảng cáo, chỉ publish sau khi xác nhận tiền đã về.

Nguyên tắc:

- **Một thiệp là một file HTML tĩnh**, sinh từ JSON + template, để tải nhanh trên điện thoại (khách mở chủ yếu qua Zalo/Messenger).
- **Không tạo project hay bản ghi DNS riêng cho từng thiệp.** Dùng một wildcard `*.tendomain.vn` trỏ vào một Cloudflare Worker.
- **Tự động trọn vòng:** tạo → thanh toán → publish → hết hạn → gỡ.

| Hạng mục | MVP (v1) | Sau MVP |
| --- | --- | --- |
| Số mẫu | 3–5 | 15+ |
| Tên miền | Subdomain theo mã thiệp | Tên miền riêng (trả thêm) |
| Tương tác khách | Xem, bản đồ, QR mừng cưới, nhạc | RSVP, sổ lưu bút, lịch Google |
| Thống kê | Lượt xem cơ bản | Biểu đồ theo ngày, nguồn truy cập |

## 2. Mẫu tham khảo

Học bố cục và luồng tính năng từ các nền tảng dưới đây, nhưng không sao chép giao diện, hình minh hoạ hay font có bản quyền của họ.

| Nền tảng | Thị trường | Điểm đáng học |
| --- | --- | --- |
| Mây Hẹn (mayhen.vn) | VN | Thiệp + quản lý khách mời; Quiet Luxury, Minimalist, Editorial, tem sáp |
| ChungDoi (chungdoi.com) | VN | Tạo thiệp miễn phí trong 10 phút |
| iwedding.online | VN | Kho mẫu miễn phí cập nhật liên tục |
| ZenLove.me | VN | Thiệp cưới dạng web |
| CineLove | VN | Nền tảng chuyên thiệp cưới |
| Thiepcuoiviet.net, Vesey.vn | VN | Freemium: miễn phí có logo, trả phí để gỡ (Vesey 99.000 đ) |
| Canva | Toàn cầu | Google Maps, QR ngân hàng, form xác nhận tham dự, nhạc nền |
| The Knot | Mỹ | URL theo tên cặp đôi, mẫu khớp với thiệp in |
| Zola | Mỹ | 100+ mẫu theo phong cách, RSVP nhiều sự kiện |
| Joy (withjoy.com) | Mỹ | Khoảng 600 mẫu, RSVP theo từng sự kiện |
| Squarespace | Toàn cầu | Typography và gallery tràn viền đẹp |

Các khối dùng chung cho mọi template:

1. Màn mở thiệp (đồng thời là cú click cho phép phát nhạc).
2. Hero: ảnh chính, tên cô dâu – chú rể, ngày cưới, đếm ngược.
3. Lời mời và thông tin hai họ.
4. Lịch trình: lễ gia tiên, lễ thành hôn, tiệc cưới (giờ, địa điểm, nút chỉ đường, thêm vào lịch).
5. Câu chuyện / các session ảnh phụ.
6. Gallery (lightbox, vuốt trên mobile).
7. Hộp mừng cưới: QR của cô dâu và chú rể, nút sao chép số tài khoản.
8. Lời cảm ơn; RSVP và sổ lưu bút làm sau.

Bộ mẫu MVP (có trong `templates/`): Tối giản, Truyền thống đỏ–vàng, Hoa pastel, Editorial, Tem sáp.

## 3. Trang công cụ tạo thiệp

Wizard 6 bước, có xem trước trực tiếp. Bản nháp tự lưu và mở lại được qua link bí mật.

| Bước | Trường nhập | Xử lý |
| --- | --- | --- |
| 1. Chọn mẫu | Mẫu, bảng màu, font | Mỗi mẫu khai báo section và số ảnh tối đa trong `manifest.json` |
| 2. Cô dâu – chú rể | Họ tên, tên gọi, tên bố mẹ hai bên, ngày cưới (dương + âm tuỳ chọn) | Bắt buộc: 2 tên + ngày cưới |
| 3. Sự kiện & địa điểm | Tên, giờ, địa chỉ, link Google Maps hoặc toạ độ | Tự sinh nút chỉ đường và file .ics |
| 4. Hình ảnh | Ảnh hero, ảnh theo session (ăn hỏi, pre-wedding…), gallery | Nén WebP/AVIF ngay trên trình duyệt; ví dụ tối đa 30 ảnh, 10 MB mỗi ảnh gốc |
| 5. Mừng cưới | Ngân hàng, số tài khoản, tên chủ tài khoản của cô dâu và chú rể | Sinh QR VietQR từ dữ liệu, không nhận ảnh QR upload |
| 6. Lời cảm ơn & nhạc | Lời cảm ơn, nhạc từ thư viện hoặc MP3 tự upload | MP3 ≤ 8 MB; chỉ phát sau khi khách bấm mở thiệp |

Sau bước 6: chọn gói (miễn phí 10 ngày hoặc trả phí N ngày), nhập email/SĐT để nhận link quản lý, rồi bấm "Tạo thiệp online". Nhạc nên lấy từ thư viện không bản quyền; với file người dùng upload, bắt tick xác nhận có quyền sử dụng.

## 4. Kiến trúc kỹ thuật

1. DNS: một bản ghi wildcard `*.tendomain.vn` (proxied).
2. Worker gắn route `*.tendomain.vn/*`: đọc subdomain → tra D1 → `active` thì trả `sites/<mã>/index.html` từ R2; `pending_payment` thì trả trang chờ thanh toán; `expired` thì trả trang mời gia hạn.
3. Gỡ thiệp chỉ cần đổi trạng thái trong D1, không phải xoá DNS.
4. Phương án dự phòng: đường dẫn `tendomain.vn/t/<mã>`.

Lý do: Cloudflare Pages không cho gắn custom domain dạng wildcard, nên cách "mỗi thiệp một Pages project + một bản ghi CNAME" sẽ chạm giới hạn và chậm. Tên miền riêng của khách (gói nâng cao) xử lý bằng Cloudflare for SaaS (Custom Hostnames).

| Thành phần | Công nghệ | Ghi chú |
| --- | --- | --- |
| Builder | Vite + React hoặc Next.js trên Cloudflare Pages | Xem trước bằng template thật |
| API | Cloudflare Workers (Hono) | Tạo đơn, cấp URL upload, webhook |
| CSDL | D1 | `invitations`, `orders`, `payments`, `page_views` |
| File | R2 | Upload trực tiếp bằng presigned URL |
| Sinh trang | Handlebars/Eta/Astro + JSON | Mỗi mẫu một thư mục `templates/<tên>/` |
| Hàng đợi | Cloudflare Queues | Tách build khỏi request |
| Hết hạn | Cron Trigger mỗi giờ | `active → expired`, email nhắc trước 2 ngày |

Nếu chạy trên VPS: Node.js + MinIO + Nginx `server_name *.tendomain.vn` + chứng chỉ wildcard Let's Encrypt (DNS-01).

## 5. Kiếm tiền và thanh toán

| Gói | Thời gian | Giá | Quảng cáo | Publish khi |
| --- | --- | --- | --- | --- |
| Miễn phí | 10 ngày | 0 đ | Có (AdSense) | Ngay sau khi tạo |
| Trả phí | Khách chọn | 1.000 đ × số ngày | Không | Webhook xác nhận đủ tiền |

Điều chỉnh đề xuất:

- Mức tối thiểu 30 ngày (30.000 đ).
- Các gói làm tròn 30/60/90/180/365 ngày, có thể giảm giá gói dài (ví dụ 365 ngày = 250.000 đ).
- Nâng cấp từ gói miễn phí mà vẫn giữ nguyên link.
- Gia hạn thì cộng thêm vào `expiresAt` hiện tại.

Luồng thanh toán (SePay):

1. Tạo `order` có mã duy nhất (ví dụ `TC8F3K2`), trạng thái `pending_payment`.
2. Hiện QR VietQR, nội dung chuyển khoản là mã đơn.
3. SePay gọi `POST /webhook/sepay`.
4. Worker xác thực, khớp mã đơn, kiểm tra số tiền ≥ giá đơn, chống xử lý trùng.
5. Đơn chuyển `paid` → job build → upload R2 → thiệp `active`, `expiresAt = now + số ngày`.
6. Trang thanh toán poll `GET /api/orders/<mã>/status` rồi hiện link thiệp và mã QR để chia sẻ.

Trường hợp lệch: chuyển thiếu thì giữ `pending` và hiện số tiền còn thiếu; chuyển dư thì vẫn kích hoạt và quy phần dư ra ngày; sai nội dung thì đưa vào hàng chờ admin. Dùng SePay Test mode để kiểm thử.

AdSense: duyệt cho tên miền gốc trước. Không đặt quảng cáo che màn mở thiệp hay hộp mừng cưới.

Tuỳ chọn trả phí dự kiến – **tên khách mời riêng** (đã xây trong engine, đang ẨN): mỗi khách có link `?g=<mã>`, màn mở thiệp hiện "Thân gửi <tên>". Dữ liệu: `InvitationData.features.guestNames` + `guests[] { code [a-z0-9]{3,12}, name }` (tối đa 300). Hiện API luôn ép `features.guestNames=false` và bỏ `guests` khi publish/build (`GUEST_NAMES_SELLABLE = false` trong `apps/api/src/drafts.ts`); wizard chưa có giao diện. Khi mở bán: thêm UI nhập danh sách + sinh link, chỉ bật cờ khi đơn đã thanh toán có tuỳ chọn này.

## 6. Tracking

| Công cụ | Dùng cho | Ghi chú |
| --- | --- | --- |
| GA4 | Toàn nền tảng | Một property; lọc theo `hostname` hoặc custom dimension `invitation_id`; cần banner cookie |
| Bộ đếm tự xây (Worker + D1 hoặc Analytics Engine) | Số liệu cho từng chủ thiệp | Đếm phía server, phải tự lọc bot |
| Umami (tự host) | Thay GA4 nếu không muốn cookie | Mã nguồn mở, chạy được trên VPS 1 GB |
| Cloudflare Web Analytics | Theo dõi nhanh | Lấy mẫu khoảng 10% |

Sự kiện: `invitation_view`, `invitation_open`, `map_click`, `calendar_add`, `gift_qr_view`, `account_copy`, `music_play`, `gallery_open`, `share_click`. Trang thiệp đặt `noindex`.

## 7. Bảo mật, chống lạm dụng, pháp lý

- Xác minh OTP trước khi publish.
- Rate limit (ví dụ 3 thiệp miễn phí / email / tháng) và Turnstile.
- QR sinh từ dữ liệu, hiện rõ tên chủ tài khoản.
- Kiểm duyệt nội dung: quét ảnh, lọc từ khoá, nút "Báo cáo thiệp", admin gỡ trong 1 click.
- Link quản lý dùng token bí mật dài.
- Dữ liệu cá nhân theo Nghị định 13/2023/NĐ-CP: có chính sách quyền riêng tư, checkbox đồng ý, tự xoá dữ liệu sau khi hết hạn khoảng 30 ngày.
- Khi doanh thu đều: đăng ký hộ kinh doanh hoặc công ty để xuất hoá đơn.

Đây là các điểm lưu ý, không phải tư vấn pháp lý.

## 8. Lộ trình

| Giai đoạn | Thời lượng | Đầu ra | Điều kiện qua |
| --- | --- | --- | --- |
| 0. Chuẩn bị | 1 tuần | Domain, zone, wildcard DNS, Worker hello, repo | Mở được `test.tendomain.vn` |
| 1. MVP miễn phí | 3–4 tuần | Wizard, R2, build HTML, 3 mẫu, gói 10 ngày, OTP | Tạo được thiệp thật và mở được trên Zalo |
| 2. Thanh toán | 2 tuần | VietQR + SePay, gia hạn, cron | 10 giao dịch test + 3 giao dịch thật tự publish |
| 3. Đo lường & quản lý | 1–2 tuần | GA4, bộ đếm, trang quản lý, AdSense | Chủ thiệp xem được lượt xem |
| 4. Mở rộng | Liên tục | Thêm mẫu, RSVP, sổ lưu bút, tên miền riêng | Theo phản hồi |

### Checklist trước khi mở bán

- [ ] Hiển thị đúng trên trình duyệt trong app Zalo, Messenger, Safari iOS, Chrome Android
- [ ] Ảnh 10 MB nén xuống dưới 500 KB; lần tải đầu dưới 3 giây trên 4G
- [ ] Nhạc chỉ phát sau khi bấm mở thiệp, có nút bật/tắt
- [ ] QR quét được bằng app của ít nhất 5 ngân hàng, đúng tên chủ tài khoản
- [ ] Webhook xử lý đúng khi chuyển đủ, thiếu, dư, sai nội dung, và khi bị gửi lại 2 lần
- [ ] Hết hạn đúng giờ; gia hạn vẫn giữ link
- [ ] Gói miễn phí có quảng cáo, gói trả phí không có
- [ ] Trang thiệp có `noindex`; link quản lý không đoán được
- [ ] Rate limit và OTP chặn được việc tạo hàng loạt
- [ ] Sự kiện tracking ghi nhận đủ
