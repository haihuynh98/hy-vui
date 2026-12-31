# Tiến độ Hỷ Vui (trước đây Song Hỷ) – cập nhật 11/12/2026

## 27/12 – bộ ảnh thiệp gửi Zalo

- Trang sau khi tạo thiệp có nút "Tạo ảnh thiệp": hai ảnh dọc 2160×3024 (5:7) theo mẫu + bảng màu, gồm "Thiệp mời"
  (ảnh cưới, tên, ngày, tiệc chính) và "Lịch trình" (hai họ, các lễ), đều có mã QR mở thiệp. Vẽ trên trình duyệt, không upload.
- Vẽ: `packages/templates/src/og/card.ts` (dùng chung font, màu, hoạ tiết khai báo trong `manifest.og`, mẫu mới tự có ảnh).
  Xem mọi mẫu: `node packages/templates/scripts/render-card.mjs --out /tmp/card [--photo anh.webp] [--long]`.
- Gói miễn phí có dòng "Tạo thiệp cưới online tại hyvui.com"; gói trả phí không có.
- Site-worker: `/media/…` thêm `Access-Control-Allow-Origin: *` để builder đọc được ảnh cưới vào canvas.
- Sự kiện GA4 của builder: `share_card_create`, `share_card_download`, `share_card_share`.

## 15/12 – tên miền thiệp theo tên cô dâu chú rể (gói trả phí)

- D1 migration `0003_custom_subdomain.sql`: cột `invitations.slug` (UNIQUE). `code` ngẫu nhiên vẫn là khoá chính (media, link sửa, thống kê); `slug` là subdomain thứ hai trỏ về cùng thiệp, `code` và `slug` không được trùng nhau.
- `@wedding/shared` `slug.ts`: `slugify` (bỏ dấu, đ → d), `checkCustomSubdomain` (4–32 ký tự, chặn tên dành riêng), `suggestCustomSubdomains` (minh-lan, lan-minh, minhlan, minh-lan-2027, …).
- API: `GET /drafts/:code/subdomain?name=` (kiểm tra + gợi ý), `POST /admin/subdomain` `{code, subdomain}` (gắn tay, `null` để gỡ, build lại HTML). Link chia sẻ, ảnh OG, file lịch, tin Telegram dùng tên mới.
- Site-worker: `<slug>.hyvui.com` phục vụ thiệp; `<mã cũ>.hyvui.com/` chuyển 301 về tên mới (media vẫn mở được qua mã cũ).
- Builder: thẻ "Trả phí" ghi ví dụ tên miền từ tên cặp đôi; ô `SubdomainPicker` làm sẵn nhưng ẩn sau cờ `PAID_PLAN_OPEN = false` (StepFinish) và `CUSTOM_SUBDOMAIN_SELLABLE = false` (API). Khi làm thanh toán GĐ 2: bật cờ, `publish` plan=paid nhận `subdomain` và gọi `claimSlug`.
- Deploy cần: `npm run db:migrate:remote` (apps/api) TRƯỚC khi deploy api + site-worker.

## 11/12 – chuyển sang domain riêng hyvui.com, thương hiệu "Hỷ Vui"

| Thành phần | Worker | Địa chỉ mới | Cách gắn |
| --- | --- | --- | --- |
| Builder | `songhy-web` | https://hyvui.com | Custom Domain (DNS tự tạo) |
| API | `songhy-api` | https://api.hyvui.com | Custom Domain (DNS tự tạo) + route `api.hyvui.com/*` (route wildcard thắng Custom Domain) |
| Thiệp | `songhy-site` | https://`<mã>`.hyvui.com, www → 301 apex | route `*.hyvui.com/*`, **cần DNS `AAAA * 100::` proxied** |

- Tên Worker / D1 / R2 / Queue giữ tiền tố `songhy-` (tên nội bộ, đổi sẽ phải chuyển dữ liệu).
- (Đã bỏ 29/12/2026, xem route trong `apps/site-worker/wrangler.jsonc`: hitechviet.vn không còn chuyển sang hyvui.com.)
  Domain cũ: `songhy-site` vẫn nhận `*.hitechviet.vn/*` với `LEGACY_DOMAINS=hitechviet.vn`:
  `<mã>.hitechviet.vn` → 301 `<mã>.hyvui.com`, `songhy.hitechviet.vn` → 301 `hyvui.com`,
  `api.hitechviet.vn` → 308 `api.hyvui.com`; apex/www hitechviet.vn vẫn passthrough về trang tin tức.
- Turnstile widget đổi tên `hyvui-builder`, domains `hyvui.com` + `songhy.hitechviet.vn`.
- Email: `MAIL_FROM` = `no-reply@hyvui.com`, trang chính sách ghi `hotro@hyvui.com` – chưa có hộp thư/Email Routing.
- DNS `AAAA * 100::` proxied và Email Routing `hotro@hyvui.com` → Gmail đã bật (11/12). Đã kiểm tra: mọi địa chỉ mới 200, địa chỉ cũ 301/308 đúng, trang tin tức hitechviet.vn nguyên vẹn.
- Thiệp demo: `ngoclythanhvan` (mẫu Rượu vang, gói paid demo) – `scripts/seed-demo.mjs`.

## 31/12 – mẫu Nhật Bình, chip "Mẫu mới" (tổng 14 mẫu)

- `nhat-binh` (Nhật Bình): tự vẽ, lấy ý từ áo Nhật Bình; màn mở `doors` là hai vạt áo tách ra. Bảng màu: Đỏ son, Tím Huế, Xanh ngọc.
- `manifest.isNew: true` → chip "Mẫu mới" ở trang chủ và bước chọn mẫu, mẫu đứng đầu danh sách (mẫu ra sau đứng trước).
  Đang bật cho Nhật Bình, Vở ô ly, Hộp kỷ vật. Mẫu đầu danh sách (Nhật Bình) là mẫu chọn sẵn của wizard.

## 23/12 – hai mẫu mới: Hộp kỷ vật, Vở ô ly (tổng 13 mẫu)

- `hop-ky-vat`: hộp nhung buộc nơ, bên trong là trầu cau, đồng hồ quả quýt (chỉ đúng giờ lễ đầu tiên), máy ảnh phim, phong bao,
  băng cassette (bật nhạc); chạm mỗi món nhảy tới mục tương ứng. Bảng màu: Xanh cổ vịt, Mận chín, Trầm hương.
- `vo-o-ly`: quyển vở có nhãn vở, giấy ô ly, đôi uyên ương áo dài đi xe máy tự vẽ nét khi mở, lịch lễ dạng thời khoá biểu.
  Bảng màu: Mực tím, Mực xanh, Phấn trắng bảng xanh.
- Lấy cảm hứng từ hướng "bàn kỷ vật" và "vẽ tay" của các nền tảng khác; hình vẽ, bố cục, câu chữ, mã nguồn đều tự làm.
- Engine: bỏ chú thích CSS khi render; `scheduleCards` nhận `icon(kind)`; hai mẫu này có mức dung lượng HTML riêng (68/66 KB).

## 11/12 – link chân thiệp, ảnh chia sẻ theo mẫu (og:image), favicon Hỷ Vui

- Chân thiệp "Thiệp cưới online · Hỷ Vui" là link về `https://hyvui.com` (tab mới, `rel="noopener"`), lấy từ
  `RenderOptions.platformUrl` (mặc định `DEFAULT_PLATFORM_URL`). Màu kế thừa từng mẫu, gạch chân khi rê chuột.
- **Ảnh chia sẻ 1200×630 JPEG** thay ảnh hero bị cắt xấu: `manifest.og` của 11 mẫu (màu theo palette, khung, hoạ tiết
  tự vẽ, font Google) + hàm vẽ chung `drawOgCard` (Canvas 2D, `packages/templates/src/og/`). Builder vẽ trên trình duyệt
  khi bấm "Tạo thiệp" → upload `og-<hash>.jpg` → `data.media.og` → publish (lỗi thì vẫn publish, dùng hero). Script
  `seed-demo.mjs` vẽ bằng `@napi-rs/canvas` (devDependency). Renderer: `og:image` = `media.og` (+ type/width/height,
  `twitter:image`), không có thì hero. API: `og-*.jpg` không tính vào 31 ảnh, tối đa 2 file og/thiệp.
  Xem mọi mẫu: `node packages/templates/scripts/render-og.mjs --out /tmp/og`.
- **Favicon Hỷ Vui** trên mọi thiệp + trang hệ thống (404/hết hạn/đang tạo): SVG + PNG 32 px + apple-touch-icon 180 px
  (file ở builder, sinh bằng `apps/builder/scripts/gen-icons.mjs`); `<mã>.hyvui.com/favicon.ico`, `/apple-touch-icon*.png`
  → 301 về `hyvui.com`.
- Thiệp demo `ngoclythanhvan` đã publish lại với ảnh chia sẻ mới. Facebook/Zalo cache preview cũ: chạy lại
  Facebook Sharing Debugger ("Scrape Again"); Zalo tự làm mới sau một thời gian.

## Lịch sử (trước 11/12, domain hitechviet.vn)

## Đã xong

**Giai đoạn 0 – đã qua.** Domain dùng chung `hitechviet.vn` (apex + www là trang HiTech Việt News, Worker chuyển thẳng về origin). DNS `AAAA * 100::` proxied.

**Giai đoạn 1 – code xong, đã deploy, CHƯA qua điều kiện** ("tạo được thiệp thật và mở được trên Zalo").

| Thành phần | Worker | Địa chỉ |
| --- | --- | --- |
| Builder (wizard 6 bước, xem trước bằng template thật, nén ảnh WebP) | `songhy-web` | https://songhy.hitechviet.vn |
| API (D1, R2, OTP, Turnstile, rate limit, Queue build) | `songhy-api` | https://api.hitechviet.vn |
| Thiệp | `songhy-site` | https://`<mã>`.hitechviet.vn |

- Engine template `@wedding/templates`: **11 mẫu** (10/12): Tối giản, Truyền thống, Hoa pastel, Tem sáp, Tạp chí, Rượu vang, Báo hỷ, Cuộn phim, Đêm sao, Vườn tranh, Hai khung. Khảo sát tham khảo: `docs/research/khao-sat-mau.md`.
- **10/12 – mở rộng engine (phần D)** cho 8 mẫu mới: 6 kiểu màn mở (`classic/envelope/doors/fold/film/seal`),
  lịch tháng + âm lịch tự tính (`solarToLunar` trong shared, wizard tự gợi ý ngày âm), hiệu ứng rơi theo mẫu,
  hiện dần khi cuộn, nút Chữ lớn, hộp mừng cưới "Nhấn để mở", khung bố cục split, `composeBody` + registry
  một dòng/mẫu. Hướng dẫn dựng mẫu: `packages/templates/THEMING.md`.
  **Tên khách mời riêng (`features.guestNames` + `guests`) đã xây nhưng ẨN** – API ép tắt khi build
  (`GUEST_NAMES_SELLABLE = false`), wizard chưa có UI; dự kiến bán như tuỳ chọn trả phí (xem plan mục 5).
- Tài nguyên Cloudflare (account `88765c39…`): D1 `songhy-db`, R2 `songhy-assets`, Queue `songhy-build` + DLQ, Turnstile widget `songhy-builder` (sitekey `0x4AAAAAAGn0hSCShHkOtook`).
- Test: shared 86, templates 213, api 35, builder 44, site-worker 52 – pass. Typecheck sạch.
- Chưa push lên remote nào (repo chỉ có ở máy).

## Đang chờ người dùng

1. **Chạy thử tạo thiệp thật trên production.** Lần thử tự động bị Turnstile yêu cầu bấm checkbox "Xác minh bạn là con người", máy không được tự giải. Bạn mở https://songhy.hitechviet.vn → Tạo thiệp, đi hết các bước, bấm xác minh khi hộp nổi hiện ra.
2. **OTP đang ở chế độ log** (chưa có Resend). Khi tới bước nhập OTP, lấy mã bằng:
   ```bash
   cd /Volumes/HARISSD/TigerProjects/wedding-online/apps/api && npx wrangler tail songhy-api --format pretty
   ```
   (tìm dòng `[otp] ... otp=XXXXXX`). Hoặc nhờ Claude chạy lệnh này và đọc giúp.
3. **Resend:** tạo tài khoản, xác minh domain gửi, rồi `npx wrangler secret put RESEND_API_KEY` trong `apps/api`, đổi `OTP_DELIVERY` thành `resend`, `npm run deploy:api`.
4. Mở thiệp vừa tạo trên điện thoại thật: Zalo, Messenger, Safari iOS, Chrome Android.
5. Rà nội dung trang `/chinh-sach` (email liên hệ `hotro@hitechviet.vn`, thời hạn giữ dữ liệu) về mặt pháp lý.

## Việc kỹ thuật còn tồn (làm tiếp)

- Engine: dung lượng HTML các mẫu 50–58 KB, sát trần 60 KB → minify BASE_CSS/runtime; thêm kiểu mở `slide` (trượt ngang), nhãn đếm ngược tuỳ theme, `splitKey` cho khối cảm ơn, cờ "không cần ảnh hero", fold 2 bước, hook theo bảng màu; thống nhất vị trí test theme (THEMING.md ghi `test/themes/<id>.test.ts`, thực tế `test/themes-<id>.test.ts`).

- Wizard: dữ liệu nhập trước khi có bản nháp trên server mất khi tải lại trang → lưu tạm localStorage.
- Turnstile được nạp ngay ở bước 1; nên chỉ hiện khi cần token.
- Chưa có cron dọn bản nháp bỏ dở, `rate_limits` cũ, và xoá dữ liệu ~30 ngày sau hết hạn (khớp với trang chính sách) → giai đoạn 2.
- Ảnh/nhạc mẫu đang dùng picsum + Wikimedia (giấy phép CC) → thay bằng tài nguyên tự host trước khi mở bán.
- Giới hạn ảnh: validate 30, upload cho phép 31 file (dư 1 để thay ảnh) – giữ nguyên.

## Ngày mai bắt đầu

Mở lại session, nói "tiếp tục". Master đọc file này, làm cùng bạn bước 1–2 ở trên để chốt giai đoạn 1, rồi sang giai đoạn 2 (VietQR + SePay, gia hạn, cron).
