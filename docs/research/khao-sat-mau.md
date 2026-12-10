# Khảo sát giao diện thiệp cưới online – tham khảo cho Song Hỷ

Ngày khảo sát: 10/12/2026. Xem bằng trình duyệt thật ở khổ hẹp (~570px, gần khổ điện thoại) và desktop.
Ảnh chụp nằm ở `docs/research/screens/` (ảnh của bên thứ ba, chỉ dùng tham khảo nội bộ, đã đưa vào `.gitignore` và không commit).

> Nguyên tắc: ghi lại **ý tưởng, cấu trúc, kiểu tương tác** để học. Không sao chép bố cục chi tiết, hình minh hoạ, font thương mại, tên mẫu hay thương hiệu của nền tảng nào. Mã hex bên dưới là **ước lượng bằng mắt** từ ảnh chụp.

## 0. Tóm tắt nhanh

| Nền tảng | Kết quả | Demo đã xem |
| --- | --- | --- |
| mayhen.vn | Xem được | 3 demo |
| chungdoi.com | Xem được | 3 demo |
| iwedding.online | **Không tải được** (trang treo ở trạng thái loading, thử 2 lần với `iwedding.online` và `www.`) | 0 |
| zenlove.me | Xem được | 2 demo |
| cinelove.me (site chính thức) | Xem được | 2 demo |
| thiepcuoiviet.net | **Không tải được** (treo loading, thử 2 lần) | 0 |
| vesey.vn | Xem được | 2 demo (modal xem trước) |
| Canva | Xem được (chỉ ảnh xem trước của mẫu, editor cần đăng nhập) | 3 mẫu |
| The Knot | Xem được (ảnh mẫu + trang chi tiết; bản live cần tạo tài khoản) | 3 mẫu |
| Zola | Xem được, có trang sample live | 3 demo |
| Joy (withjoy.com) | Xem được danh sách; bấm mẫu là sang luồng tạo tài khoản nên chỉ xem ảnh mẫu | 3 mẫu |
| Squarespace | Xem được, có demo live `*-fluid-demo.squarespace.com` | 2 demo (+2 demo không phải cưới) |

10/12 nền tảng xem được, 2 nền tảng không tải được.

---

## 1. Các nền tảng Việt Nam

### 1.1 Mây Hẹn (mayhen.vn)

Kho mẫu lớn, mỗi mẫu có trang mô tả “hồ sơ thiết kế” (tông màu chủ đạo, kiểu chữ, hiệu ứng mở, tương tác) và trang xem thử `/xem-thu/<slug>`. Đây là nền tảng đầu tư hiệu ứng nhiều nhất trong nhóm VN.

**Demo đã xem**
- https://mayhen.vn/xem-thu/vom-troi-may-ao-cuoi – Quiet Luxury xanh xô thơm
- https://mayhen.vn/xem-thu/tinh-yeu-qua-tung-dong-thu – “Nhật báo Sài Gòn xưa”, gạch bông
- https://mayhen.vn/xem-thu/mam-trau-do-chu-duyen – truyền thống đỏ, long phụng

**Demo 1 – xanh xô thơm, phong bì sáp**
- Phong cách: sang trọng tĩnh (quiet luxury), thực vật vẽ nét.
- Màu: nền xanh xô thơm `#8FAE92` → `#618768`, thẻ trắng ngà `#F7F8F4`, phong bì be `#E3CDB0`, chữ xanh rêu `#4E6B52`.
- Chữ: script hoa mỹ cho tiêu đề “Wedding Invitation”, serif nghiêng cho đoạn văn, sans in hoa giãn chữ cho nhãn (CÔ DÂU, CHÚ RỂ).
- Cấu trúc: màn phong bì (thư lộ ảnh + “Thân gửi Bạn và Gia đình” + nút “Ấn vào để xem”) → hero ảnh trong khung vòm dạng viên thuốc, ngày viết dọc hai bên, hoa lá line-art ở góc → máy phát đĩa than xoay (ảnh cưới làm nhãn đĩa, cần kim, nút pause) → giới thiệu cô dâu / chú rể (ảnh + tên script + một câu) → đếm ngược ô vuông + lịch tháng khoanh ngày → các lễ (gia tiên, thành hôn) có icon nhẫn, âm lịch → Love Story kiểu ảnh Polaroid kẹp gỗ → album coverflow 3D có nút trái/phải và chấm trang → form lời chúc + sổ lưu bút → RSVP → bản đồ nhúng Google Maps + nút “Mở Google Maps chỉ đường” → dresscode (mảnh vải ghim) → hộp quà mở ra QR → Thank you trên ảnh.
- Hiệu ứng: phong bì 3D, lá bay nhẹ khi cuộn, hoa “nở” theo cuộn, đĩa than xoay khi phát nhạc, coverflow 3D.
- Tính năng: nhạc nền, đếm ngược, lịch, bản đồ, RSVP, sổ lưu bút (ký tên điện tử), QR mừng cưới (hộp quà), dresscode, nút “Chữ lớn” (accessibility cho người lớn tuổi), chọn ngôn ngữ VI/EN.

**Demo 2 – Nhật báo tình yêu (retro Sài Gòn)**
- Phong cách: tờ báo cũ, gạch bông, hoài cổ có cá tính.
- Màu: nền gạch bông đỏ gạch `#B4553F` + xanh cổ vịt `#3F6E8C` + kem `#EFE6D2`; giấy báo `#F3ECDD`; chữ đen nâu `#2A2420`; nhấn đỏ `#B23A2E`, xanh navy `#1F4466`.
- Chữ: sans condensed in hoa đậm cho “măng-sét” báo, script tròn nét cho tên, serif cho thân bài.
- Cấu trúc: bìa tờ báo gấp + tem đỏ “TIN VUI TRỌNG ĐẠI” + nhãn “Kính gửi Quý khách” → mở thành trang nhất (măng-sét, hai ô “ấn phẩm kỷ niệm / phát hành ngày lành”, tên cặp đôi, tít lớn, ảnh có dấu ngày tròn) → “Trang 2” lời mời → các “bài báo” kể chuyện (mỗi bài: dòng thời gian + tít in hoa + ảnh) → “Trang 5” lịch bloc xé tay (số ngày cực lớn, âm lịch, “ngày hoàng đạo”) → bảng lịch trình nền navy viền vàng (Lễ vu quy / Thành hôn / Tiệc cưới) → bưu điện (hộp thư mở ra QR) …
- Hiệu ứng: lá rơi nhẹ, đánh số “Trang N” như tờ báo, đường viền hoa văn gạch bông giữa các trang.
- Điểm học: **kể toàn bộ thiệp như một vật thể có ngữ cảnh** (tờ báo) – rất hợp gu “hoài niệm Sài Gòn” của người Việt.

**Demo 3 – Mâm trầu đỏ**
- Màu: đỏ son `#9E1B1B` / `#7E1010`, vàng kim `#E8C77A`, chữ kem `#FBEBD0`.
- Chữ: script vàng cho tên, serif in hoa cho tên trên hero.
- Cấu trúc: thẻ đỏ với minh hoạ phượng (góc trên) và rồng (góc dưới), chữ Hỷ trong vòng tròn, nút “Mở thiệp” vàng → hero ảnh trong khung tròn hoa văn, rồng phượng ôm hai bên → đếm ngược + lịch → album lưới khung viền vàng → hộp “Mừng cưới đôi uyên ương”.
- Hiệu ứng: chữ 囍 mờ rải nền, nhạc.

**Ảnh**: `mayhen-vom-troi-*.jpg` (5), `mayhen-nhat-bao-*.jpg` (3), `mayhen-mam-trau-*.jpg` (2).

### 1.2 Chung Đôi (chungdoi.com)

Kho mẫu chia theo bộ sưu tập: Màu đỏ, Màu xanh lá, Xanh dương, Vàng kim, Long phụng, Truyền thống, Tối giản, Hoa, Vườn thiên nhiên, Hoàng gia châu Âu, Boho. Mỗi mẫu có nhiều biến thể màu (vd. “Minimalism – Đỏ đậm / Nâu / Xanh / Lam đậm”). Demo ở `/vi/mau-thiep/<slug>/demo`. Có chế độ sáng/tối cho trang chủ.

**Demo đã xem**
- https://chungdoi.com/vi/mau-thiep/minimalism-do-dam/demo
- https://chungdoi.com/vi/mau-thiep/nhat-binh-do/demo
- https://chungdoi.com/vi/mau-thiep/cam-thach-xanh-nhat/demo

**Màn mở thiệp chung**: nền tối màu chủ đạo, thẻ nhỏ ở giữa (icon tròn – trái tim / chữ Hỷ, tên hai người, ngày, “Thân mời”, **tên khách mời riêng** vd. “Gia đình em Tình & Tuyết”, nút “Mở thiệp”), tim hoặc chữ Hỷ nhỏ trôi lơ lửng trên nền. Cùng một khung cho mọi mẫu, chỉ đổi màu và trang trí góc.

**Minimalism – Đỏ đậm**
- Màu: đỏ rượu `#5E1A1E` / `#6B1F24`, kem `#F4EDE6`, hoa đỏ đô + be khô.
- Chữ: serif cao cổ điển (tên), sans in hoa nhỏ cho nhãn.
- Cấu trúc: “SAVE THE DATE” + phong bì đỏ có dấu sáp vàng, ảnh thò ra, hoa khô cắm bên → tên lớn → khối đỏ “Thông tin lễ cưới” (hai cột ông bà nhà trai / nhà gái, “Trân trọng báo tin”, tên đầy đủ + trưởng nam / út nữ, giờ, ngày dương + âm) → album → thông tin tiệc (đón khách / khai tiệc) → lịch tháng + “Thêm vào lịch” → địa điểm + “Chỉ đường” → dress code → lịch trình theo giờ (đón khách, khai tiệc, nghi thức, cắt bánh, kết thúc) → sổ lưu bút có sẵn lời chúc mẫu → hộp quà “Nhấn để mở” → lời cảm ơn.

**Nhật Bình – Đỏ**
- Phong cách: minh hoạ cổ phục (áo nhật bình, áo dài, quạt), giấy kem, mây cát tường.
- Màu: giấy kem `#F3E7CF`, đỏ son `#C8281E`, mây cam nhạt `#F0C9A0`, nền ngoài nâu socola `#3B2621`.
- Chữ: display tròn đậm in hoa đỏ cho tên (mang hơi hướng bảng hiệu), sans cho thân.
- Cấu trúc: minh hoạ cặp đôi cổ phục trước chữ Hỷ lớn, đèn lồng, hoa đào → hai họ → tên in hoa lớn → khung góc kiểu song cửa → album carousel “1/10” → tiệc.
- Điểm học: **minh hoạ thay ảnh** cho người chưa có ảnh cưới; viền góc kiểu hoa văn cửa gỗ.

**Cẩm Thạch – Xanh nhạt**
- Màu: nền đá cẩm thạch kem `#EEEEE2`, ngọc bích `#8BA38A`, ô liu `#6E7A3E`, vàng nhũ `#C9AE6A`.
- Hero: hai ảnh nghiêng chồng nhau, viền vàng, đá quý / pha lê ở góc, chữ serif in hoa giãn.

**Tính năng chung**: tên khách riêng, nhạc (nút tròn nổi góc phải), RSVP, sổ lưu bút, hộp quà QR, lịch + thêm vào lịch, chỉ đường, dress code, lịch trình theo giờ, dữ liệu âm lịch.

**Ảnh**: `chungdoi-*.jpg` (6).

### 1.3 iwedding.online
Không tải được (2 lần, trang không hoàn tất tải). Bỏ qua.

### 1.4 ZenLove (zenlove.me)

Kho mẫu `/templates`, trang chi tiết `/template/<id>` ghi rõ “Có trong mẫu này: Xác nhận tham dự / Sổ lưu bút / Tên khách mời riêng”, bản xem trước ở `/template/<id>/preview`. Cùng họ giao diện (overlay, thanh công cụ dưới) với CineLove – có vẻ dùng chung một engine.

**Demo đã xem**
- https://zenlove.me/template/thiep-cuoi-42-pre/preview – “máy ảnh phim cổ điển”
- https://zenlove.me/template/thiep-cuoi-127-pre/preview – “voan bay hoàng hôn đỏ vang”

**Phim cổ điển**: nền kem `#F6EEDC`, chữ xanh rêu đậm `#2F4A35` viết tay rất lớn “Save the Date!”, minh hoạ máy chiếu phim, cuộn phim; ảnh ghép kiểu tạp chí; đỏ rượu `#8B2332` cho tên. Khối nội dung trượt vào từ hai bên khi cuộn.
**Voan bay**: màn mở thẻ đỏ mận `#8E2433` + chữ Hỷ lớn mờ, nút vàng; hero ảnh hoàng hôn toàn màn hình, tên serif in hoa + script “are getting married”; phong bì kem có hoa rum đỏ đô cắm.

**Lớp tương tác nổi (rất đáng chú ý)**: thanh dưới cố định gồm ô “Gửi lời chúc…”, nút “Bắn tim” (bắn tim bay lên màn hình), nút quà (QR), nút like có đếm, avatar cặp đôi; **lời chúc của khách chạy lên như bình luận livestream** ở góc trái. Nút RSVP nổi. Đây là cảm giác “sống”, mạng xã hội – hợp với khách trẻ.

**Ảnh**: `zenlove-*.jpg` (4).

### 1.5 CineLove (cinelove.me)

Site chính thức: https://cinelove.me. Kho mẫu `/template/thiep-cuoi-<n>`, có cả “thiệp tiêu biểu” của khách thật.

**Demo đã xem**
- https://cinelove.me/template/thiep-cuoi-61 – “tạp chí Our Love Begins”
- https://cinelove.me/template/thiep-cuoi-47 – “minh hoạ xe hoa”

**Tạp chí**: **intro kiểu story/video** với nút SKIP – ảnh toàn màn hình, chữ serif in hoa lớn chuyển cảnh (“Blessing Begins” → “Our Love Begins”), tiêu đề vàng nhũ đè lên ảnh. Sau đó: lời mời → **mục “Interview – Câu chuyện của chúng mình”** (hỏi đáp như phỏng vấn tạp chí) → …
- Màu: kem hồng `#F6ECE6`, vàng nhũ `#D9C38A`, nâu ấm `#8A5A3A`.
- Chữ: serif cao tương phản (tiêu đề), script mảnh (tên), serif thường (thân).
**Xe hoa**: nền trắng, ảnh studio, minh hoạ đường xe hoa; **tim đỏ bay khắp màn hình** khi bắn tim.

**Tính năng**: như ZenLove (lời chúc nổi, bắn tim, quà, nhạc dạng đĩa xoay), “Xem giao diện trên máy tính”.

**Ảnh**: `cinelove-*.jpg` (4).

### 1.6 Thiepcuoiviet.net
Không tải được (2 lần). Bỏ qua.

### 1.7 Vesey (vesey.vn)

Trang chọn mẫu `/mau-thiep/chon-mau-thiep/`, xem trước trong modal toàn màn hình có nút “Sử dụng mẫu này” và nút gọi điện tư vấn. Gói trả phí “chỉ 129k”. Mô tả mẫu ghi thẳng tên font.

**Demo đã xem** (modal trên trang chọn mẫu)
- Wine Rustic – rustic đỏ rượu: tiêu đề sans in hoa mảnh rất lớn “WE GOT MARRIED” + dòng script mảnh, ảnh trong **vòm tròn đỏ gạch** `#A6352B` / hồng đất `#C98B80`, nền trắng xám `#F4F4F4`; đoạn văn thơ ngắn kiểu tâm sự (“Này, kể bạn nghe nè…”); tên script hồng phấn `#D9A1A1`; ngày giờ, địa điểm dạng nhãn đỏ.
- Vintage Red Letter – vintage đỏ: nền kem `#FBF1E4`, “INVITATION” serif in hoa đen, ngày đỏ `#C0262D`, tên viết tay, đường cong đỏ trang trí, “Xin chào” script đỏ + đoạn thơ, **con dấu Hỷ tròn đỏ** như triện.
- Tính năng thấy được: nút nhạc dạng đĩa than, RSVP, nút chia sẻ.

**Ảnh**: `vesey-*.jpg` (2).

---

## 2. Các nền tảng quốc tế

### 2.1 Canva – Wedding website templates
Trang: https://www.canva.com/website-builder/templates/wedding/ . Chỉ xem được ảnh xem trước (editor cần đăng nhập). Nhóm mẫu: Luxurious, Scrapbook, Minimalist, Watercolor, Destination, Save the Date microsite, Reception-only, Filipino traditional.

- **Scrapbook beige–đen** (`canva-scrapbook.jpg`): nền giấy kem `#EFEBDD`, ảnh cắt xé mép, sticker hoa, **chữ máy đánh chữ (monospace) đậm** “said ‘i do!’”, nút RSVP đen nhỏ. Rất trẻ, vui.
- **Đen trắng sang trọng** (`canva-den-trang-sang-trong.jpg`): ảnh đen trắng toàn khung, tên sans mảnh in hoa + ký tự & serif nghiêng, góc ghi ngày / hashtag.
- **Hồng – xanh tối giản** (`canva-hong-xanh-toi-gian.jpg`): nền hồng phấn `#F6E4EE`, tên serif condensed xanh rêu `#3E5A47`, ảnh ngang dưới tên.
- Tính năng nền tảng: Google Maps, QR ngân hàng, form xác nhận, nhạc nền (theo `docs/plan.md`).

### 2.2 The Knot – Wedding websites
Trang: https://www.theknot.com/gs/wedding-websites/designs (lọc theo Style / Color / Season / Special Collections). Trang chi tiết (vd. `/designs/721`) cho xem mockup desktop + mobile, **chấm chọn 3 phối màu** cho cùng mẫu, rồi tới form tạo site (không điền).

- **Romantic Calligraphy – Grey** (`theknot-romantic-calligraphy.jpg`): chữ thư pháp lớn “the wedding of”, tên serif in hoa giãn chữ, dòng “… days to go!” (đếm ngược bằng chữ), thanh menu chữ nhỏ: Home / Our Story / Travel / Things to Do / Photos / Wedding Party / Registry / RSVP.
- **Beloved Floral – Red** (`theknot-beloved-floral.jpg`): hoa mẫu đơn đỏ đô watercolor ở hai góc trên, tên script.
- **Marble and Gold – Green** (`theknot-marble-gold-mau.jpg`): header xanh rừng `#23382C`, script vàng, ảnh đen trắng, 3 phối màu (xanh / đỏ rượu / đen).
- Điểm học: **mỗi mẫu web khớp với bộ thiệp giấy** (“See matching invitations”); dòng đếm ngược bằng chữ dưới tên.

### 2.3 Zola – Wedding website designs
Trang: https://www.zola.com/wedding-planning/website/designs (1683 kết quả, mỗi mẫu có 4–5 màu, layout **Single page / Multi page**). Sample live: `/wedding-planning/website/sample/<slug>?layout=…`.

- **Buxton** (multi page, `zola-buxton-desktop.jpg`): header nền be `#E3E0DA`, tên serif in hoa, menu ngang (Home, Wedding Party, Schedule, Travel, Gallery, Registry, FAQs, Things To Do, RSVP), ảnh tràn viền, khối lá watercolor.
- **Poet** (single page, `zola-poet-chia-doi.jpg`): **màn hình chia đôi** – ảnh bên trái, cột phải nền đen `#111` viền hoa hồng kem, tên serif mảnh in hoa xếp hai dòng, mũi tên xuống.
- **Galata** (single page, `zola-galata-chia-doi.jpg`): chia đôi, ảnh trái **đứng yên (sticky)** khi cột phải cuộn; cột phải trắng, vòng lá khuynh diệp trên/dưới tên serif in hoa.
- Cấu trúc nội dung: Tên + hashtag + ngày + nơi + RSVP → How we met / The proposal (kèm ngày) → Wedding party (ảnh + 1 câu mỗi người) → Schedule nhiều ngày (welcome drinks, lễ, tiệc, brunch) → Travel → Registry → FAQs → Things to do.
- Tính năng nền tảng: mật khẩu bảo vệ site, tên miền riêng, RSVP có câu hỏi tuỳ biến (chọn món), ẩn/hiện/sắp xếp trang.

### 2.4 Joy (withjoy.com) – Wedding website designs
Trang: https://withjoy.com/wedding-website-designs . Bấm vào mẫu dẫn sang luồng tạo tài khoản nên chỉ xem ảnh mẫu. Có nhãn **Video** (nền video), **Animated**, nút “Preview with Your Photo” (xem mẫu với ảnh của chính mình), mỗi mẫu mockup đồng thời desktop + điện thoại, chọn màu bằng chấm.

- **Golden Reverie** (`joy-golden-reverie-video.jpg`): hero video toàn khung, tên serif in hoa trắng đè lên.
- **Stamp Papaya** (`joy-stamp-papaya.jpg`): nền đu đủ `#D9694D`, monogram A+J trong vòng tròn như con dấu, chữ kem.
- **Toile Green** (`joy-toile-green.jpg`): nền hoạ tiết toile (tranh khắc phong cảnh) xanh ô liu nhạt `#DDE3C8`, tên serif in hoa nâu.
- Danh sách mẫu cho thấy nhóm phổ biến: monogram, arch, toile, boho / pampas, disco, sakura, metallic dipped gold, desert.

### 2.5 Squarespace – Wedding templates
Trang: https://www.squarespace.com/templates/browse/topic/weddings (11 mẫu). Demo live `https://<ten>-fluid-demo.squarespace.com`.

- **Collette** (`squarespace-collette.jpg`): nền hồng phấn `#F8DCD8`, chữ **đỏ cam tươi `#E8312A`** – serif condensed in hoa cực lớn “ELENA & COLLETTE”, **dải chữ chạy (marquee) cong** “We're getting married ❤”, chữ đoạn lớn. Táo bạo kiểu poster.
- **Morais** (`squarespace-morais.jpg`): nền kem xám `#F3F0EA`, sans grotesk lớn “We’re Getting Married!”, ảnh đen trắng, thân bài serif; cấu trúc Save the date → Ceremony → Reception → RSVP → Travel → Registry. Typography là nhân vật chính.
- (Quincy, Selene trong danh mục là mẫu nhiếp ảnh / nội thất, không phải web cưới.)

---

## 3. Tổng hợp xu hướng

### 3.1 Nhóm phong cách phổ biến ở Việt Nam
1. **Truyền thống đỏ – vàng** (long phụng, song hỷ, mâm trầu, đèn lồng, mây cát tường). Nhiều biến thể nhất, có cả bản xanh ngọc.
2. **Đỏ rượu / đỏ đô sang trọng** (burgundy + kem, hoa mẫu đơn đỏ đô, dấu sáp vàng). Rất phổ biến 2025–2026, nằm giữa truyền thống và hiện đại.
3. **Tối giản kem / nâu** (serif cao, nhiều khoảng trắng).
4. **Quiet luxury xanh xô thơm / ô liu** (thực vật vẽ nét, phong bì sáp).
5. **Hoa watercolor pastel** (hồng, rum, sen, lan).
6. **Hoài cổ Việt** (Sài Gòn xưa, gạch bông, tờ báo, lịch bloc, tem bưu điện, cổ phục nhật bình).
7. **Điện ảnh / tạp chí** (intro dạng story, chữ lớn đè ảnh, phim nhựa, “interview”).
8. **Châu Âu hoàng gia / lâu đài / cẩm thạch / pha lê**.
9. **Dễ thương / chibi / minh hoạ** cho cặp không có ảnh cưới.

### 3.2 Nhóm phong cách quốc tế
1. **Typography poster** (chữ cực lớn, màu táo bạo, marquee) – Squarespace.
2. **Split-screen** ảnh sticky + cột nội dung – Zola.
3. **Monogram / con dấu** – Joy, The Knot.
4. **Toile / hoạ tiết in** – Joy.
5. **Scrapbook / máy đánh chữ** – Canva.
6. **Đen trắng ảnh lớn** – Canva, Squarespace.
7. **Nền video / animated** – Joy.

### 3.3 Mẫu hình chung đáng học
- **Màn mở thiệp** là chuẩn ở VN: thẻ nhỏ/phong bì + tên khách mời riêng + nút “Mở thiệp”. Đây cũng là cú click mở khoá âm thanh.
- **Cá nhân hoá tên khách** (“Thân gửi: Gia đình em Tình & Tuyết”) có ở Chung Đôi, ZenLove, CineLove, Mây Hẹn.
- **Âm lịch** đi kèm ngày dương ở mọi mẫu VN; “ngày hoàng đạo” là chi tiết dễ thương.
- **Lịch tháng khoanh ngày cưới + “Thêm vào lịch”**, đếm ngược ô vuông.
- **Hộp quà “nhấn để mở”** thay vì phơi thẳng QR – vừa tế nhị vừa có tương tác.
- **Sổ lưu bút công khai** + lời chúc nổi kiểu livestream + bắn tim (ZenLove/CineLove).
- **Nút “Chữ lớn”** cho người lớn tuổi (Mây Hẹn) – rất hợp người dùng VN.
- **Nhạc nền dạng đĩa than xoay**.
- Quốc tế mạnh về **nội dung tổ chức** (FAQ, travel, wedding party, nhiều ngày, mật khẩu site, chọn món khi RSVP) và **typography**; VN mạnh về **hiệu ứng, cảm xúc, tính “vật thể”**.

### 3.4 Chỗ trống của bộ mẫu hiện có
Engine đang có 3 mẫu: **Tối giản** (kem / xám tro), **Truyền thống đỏ – vàng** (đỏ son / xanh ngọc), **Hoa pastel** (hồng – xô thơm / oải hương). Chưa phủ:
- Đỏ rượu sang trọng hiện đại (nhóm hot nhất ở VN hiện nay).
- Xanh xô thơm / ô liu quiet luxury với phong bì sáp (đã có thiết kế tĩnh `5-tem-sap.html` nhưng chưa vào engine).
- Typography / editorial ảnh lớn (đã có `4-editorial.html` nhưng chưa vào engine).
- Hoài cổ Việt (báo, gạch bông, lịch bloc, tem thư).
- Điện ảnh / phim nhựa / tạp chí.
- Minh hoạ không cần ảnh (cho cặp chưa chụp ảnh cưới, hoặc dùng làm thiệp báo hỷ sớm).
- Tông tối (đêm sao, đen – vàng) – không mẫu nào của ta dùng nền tối toàn trang ngoài đỏ son.
- Bố cục desktop đặc trưng (split-screen) – mẫu hiện có đều là cột giữa phóng to.

---

## 4. Đề xuất 8 mẫu mới cho Song Hỷ

Mọi font dưới đây **đã kiểm tra có subset `vietnamese` trên Google Fonts** (gọi `fonts.googleapis.com/css2` ngày 10/12/2026). Các font **không** có subset vietnamese (tránh dùng): Bodoni Moda, DM Serif Display, Cinzel, Marcellus, Tenor Sans, Instrument Serif, Gilda Display, Bellefair, Courier Prime, Special Elite, Cutive Mono, Syne, Young Serif, Gloock, Sacramento, Parisienne, Kalam, Libre Caslon Text, và **Inter Tight** (đang dùng trong `templates/4-editorial.html`, cần đổi khi đưa vào engine).

Về hai thiết kế tĩnh đã có: **đưa cả hai vào danh sách** (mẫu 1 và 2 dưới đây) vì chúng lấp đúng hai chỗ trống lớn nhất và đã có HTML, chi phí thấp nhất.

| # | id | Tên | Mô tả 1 dòng |
| --- | --- | --- | --- |
| 1 | `tem-sap` | Tem sáp | (Có sẵn thiết kế) Nền xanh rêu, thiệp ngà, mở bằng cách bấm vỡ dấu sáp đỏ đô. |
| 2 | `editorial` | Tạp chí | (Có sẵn thiết kế) Ảnh tràn viền, chữ in hoa cực lớn, các mục đánh số như tạp chí. |
| 3 | `ruou-vang` | Rượu vang | Đỏ rượu và kem, hoa đỏ đô, sang trọng hiện đại – nhóm đang chuộng nhất ở VN. |
| 4 | `bao-hy` | Báo hỷ | Thiệp kể như một tờ báo Tết xưa tự làm: măng-sét, cột tin, lịch bloc. |
| 5 | `cuon-phim` | Cuộn phim | Điện ảnh: intro như đoạn mở phim, ảnh trong khung phim nhựa, chữ phụ đề. |
| 6 | `dem-sao` | Đêm sao | Nền xanh đêm, vàng nhạt, chòm sao nối tên hai người – mẫu tông tối đầu tiên. |
| 7 | `vuon-tranh` | Vườn tranh | Minh hoạ phong cảnh vẽ nét (kiểu tranh khắc) thay ảnh, dùng tốt khi ít ảnh. |
| 8 | `chia-doi` | Hai khung | Bố cục desktop chia đôi: ảnh đứng yên bên trái, nội dung cuộn bên phải. |

### 4.1 `tem-sap` – Tem sáp (đưa `5-tem-sap.html` vào engine)
- Ý tưởng: lá thư tay được niêm phong; sự trân trọng nằm ở nghi thức mở thư.
- Bảng màu A “Rêu – đỏ đô”: nền `#1E2A24`, nền phụ `#2B3A32`, giấy ngà `#F2ECE0`, chữ `#2A2420`, vàng đồng `#C9A96A`, sáp `#7A1F2B`.
  Bảng màu B “Xanh đêm – đồng”: nền `#1C2433`, nền phụ `#263247`, giấy `#F3EEE4`, chữ `#24262B`, đồng `#B8895A`, sáp `#2F4A7A`.
- Font: Cormorant Garamond (tiêu đề) + Be Vietnam Pro (thân) – giữ như bản tĩnh.
- Màn mở: phong bì đóng nằm giữa nền tối; bấm vào dấu sáp → dấu nứt đôi, nắp lật lên, thiệp trượt ra và phóng to thành trang.
- Điểm nhấn bố cục: mỗi khối nội dung là một “tấm thiệp ngà” nổi trên nền tối, có bóng mềm; ngăn khối bằng hoạ tiết dấu sáp nhỏ.
- Khối nổi bật: màn mở, lời mời hai họ (trình bày như thư tay có chữ ký), hộp mừng cưới (phong bì thứ hai mở ra QR).

### 4.2 `editorial` – Tạp chí (đưa `4-editorial.html` vào engine)
- Ý tưởng: số tạp chí đặc biệt về hai người; ảnh là nhân vật chính, chữ cực lớn làm khung.
- Bảng màu A “Đen trắng”: nền `#FFFFFF`, nền phụ `#F2F2F2`, chữ `#111111`, phụ `#5C5C5C`, đường kẻ `#D4D4D4`.
  Bảng màu B “Giấy báo ấm”: nền `#F4F0E8`, nền phụ `#E9E3D7`, chữ `#1A1714`, phụ `#6B6358`, nhấn `#B0412E`.
- Font: **Archivo** (thay Inter Tight vì Inter Tight thiếu tiếng Việt; Archivo có độ rộng và weight 800 tương đương) + **Newsreader** cho đoạn trích, chú thích nghiêng.
- Màn mở: “bìa tạp chí” – ảnh hero full màn hình, tên in hoa khổng lồ, mã số “Số 01 · 20.12.2026”, nút “Mở số đặc biệt”.
- Điểm nhấn: mục đánh số 01–08 cỡ lớn, đường kẻ mảnh, chú thích ảnh kiểu báo; gallery dạng lưới bất đối xứng.
- Khối nổi bật: hero, câu chuyện dạng **hỏi – đáp** (phỏng vấn cặp đôi), gallery.

### 4.3 `ruou-vang` – Rượu vang
- Ý tưởng: bữa tiệc tối ấm cúng dưới ánh nến; đỏ rượu là màu chủ, kem là ánh sáng.
- Bảng màu A “Vang đỏ”: nền `#F6EFE8`, khối đậm `#5E1A22`, chữ `#2E1A1C`, phụ `#7A5A58`, nhấn vàng `#C8A46A`, hoa `#8C2A35`.
  Bảng màu B “Vang hồng (rosé)”: nền `#FBF3F0`, khối đậm `#9C4A55`, chữ `#3A2428`, phụ `#86676B`, nhấn `#D2A679`, hoa `#C77A84`.
- Font: **Playfair Display** (tên, tiêu đề, dùng italic cho &) + **Lora** (thân).
- Màn mở: tấm thẻ kem nhỏ treo bằng dải ruy băng đỏ; bấm → ruy băng tuột nút thắt, thẻ mở đôi như cửa sổ.
- Điểm nhấn: các khối “đảo màu” – xen kẽ nền kem và khối đỏ rượu chữ kem; hai cột “nhà trai / nhà gái” ngăn bởi đường kẻ dọc mảnh.
- Khối nổi bật: lời mời hai họ trên khối đỏ, lịch trình dạng thực đơn tiệc (giờ ở cột trái như giá món), hộp mừng cưới.

### 4.4 `bao-hy` – Báo hỷ
- Ý tưởng: một tờ báo nhỏ do chính gia đình “phát hành” để báo tin vui – lấy cảm hứng chung từ báo giấy và lịch treo tường Việt Nam, tự phát triển hoạ tiết riêng (không dùng gạch bông, không dùng bưu điện/xe cổ để tránh giống mẫu đã thấy).
- Bảng màu A “Giấy báo – mực đỏ”: giấy `#F1E9D6`, giấy phụ `#E6DBC2`, mực `#1F1B16`, phụ `#5E5446`, đỏ `#B3261E`.
  Bảng màu B “Giấy báo – mực xanh”: giấy `#EEEADF`, giấy phụ `#DFD9C8`, mực `#1A2430`, phụ `#4F5866`, xanh `#1F4E79`.
- Font: **Oswald** (măng-sét, tít in hoa condensed) + **Noto Serif** (thân bài cột báo); điểm xuyết **Xanh Mono** cho số trang, ngày phát hành.
- Màn mở: tờ báo gấp làm tư nằm trên mặt bàn; bấm → mở gấp từng nếp (2 bước) thành trang nhất.
- Điểm nhấn: lưới 2 cột kiểu báo trên desktop, 1 cột trên mobile; “Trang 1, Trang 2…” làm tiêu đề mục; tờ lịch xé với số ngày cực lớn + âm lịch.
- Khối nổi bật: trang nhất (tên + tít), tờ lịch ngày cưới, “mục rao vặt” cho lời cảm ơn / dresscode.

### 4.5 `cuon-phim` – Cuộn phim
- Ý tưởng: thiệp như một bộ phim ngắn của hai người: mở bằng “đoạn mở phim”, chuyện tình là các cảnh, gallery là cuộn phim nhựa.
- Bảng màu A “Phim ấm”: nền `#F3EBDD`, khung phim `#1C1A17`, chữ `#2B2620`, phụ `#7A6E5E`, nhấn `#C2803A`.
  Bảng màu B “Phim đen trắng”: nền `#ECECEA`, khung phim `#121212`, chữ `#1A1A1A`, phụ `#6B6B6B`, nhấn `#A33A2C`.
- Font: **Bricolage Grotesque** (tiêu đề) + **Space Mono** (chữ “phụ đề”, mã cảnh, giờ) + **Ephesis** (chữ ký tên).
- Màn mở: màn đen + đếm 3–2–1 trong vòng tròn kiểu đầu phim, rồi tên hai người hiện như title card; nút “Bỏ qua” góc trên. Bấm vào đâu cũng mở (để bật nhạc).
- Điểm nhấn: ảnh câu chuyện đặt trong khung phim có lỗ răng cưa hai bên, caption “CẢNH 01 – 2019 – Hà Nội”; gallery cuộn ngang như dải phim; hạt nhiễu phim nhẹ.
- Khối nổi bật: màn mở, timeline câu chuyện, gallery dải phim.

### 4.6 `dem-sao` – Đêm sao
- Ý tưởng: lễ cưới buổi tối dưới bầu trời sao; hai người là hai ngôi sao nối thành một chòm.
- Bảng màu A “Xanh đêm – vàng nhạt”: nền `#0F1A2E`, nền phụ `#182640`, chữ `#EDE6D3`, phụ `#A9B1C2`, vàng `#E3C98B`.
  Bảng màu B “Tím than – bạc”: nền `#1B1626`, nền phụ `#262036`, chữ `#ECE8F2`, phụ `#ABA4BC`, bạc `#C9CCD6`.
- Font: **Cormorant Infant** (tiêu đề) + **Manrope** (thân) + **Corinthia** (tên ký).
- Màn mở: bầu trời tối với vài ngôi sao lấp lánh; bấm → các sao nối dây thành hình trái tim/chữ cái đầu hai tên, rồi trang hiện ra.
- Điểm nhấn: nền gradient đêm, sao lấp lánh rất nhẹ (CSS, tắt khi `prefers-reduced-motion`); đếm ngược là “số đêm nữa”; lịch trình như các “chòm sao” nối điểm.
- Khối nổi bật: màn mở, hero + đếm ngược, lịch trình.
- Lưu ý: kiểm tra độ tương phản chữ trên nền tối và màu QR (QR luôn đặt trên ô sáng).

### 4.7 `vuon-tranh` – Vườn tranh
- Ý tưởng: khu vườn vẽ bằng nét khắc / bút sắt (tự vẽ, không mượn tranh có bản quyền); hợp với cặp ít ảnh, hoặc gửi “báo hỷ sớm” trước khi chụp ảnh cưới.
- Bảng màu A “Ô liu”: nền `#F4F1E6`, nét vẽ `#5D6B48`, chữ `#2F3326`, phụ `#6E705F`, nhấn `#B08A4A`.
  Bảng màu B “Lam sứ”: nền `#F3F4F6`, nét vẽ `#2E4A7A`, chữ `#1E2633`, phụ `#5E6878`, nhấn `#9C6B3C`.
- Font: **Fraunces** (tiêu đề, dùng optical size lớn) + **Literata** (thân).
- Màn mở: cổng vòm hàng rào vườn khép; bấm → hai cánh cổng mở vào trong, cây lá trượt sang hai bên.
- Điểm nhấn: hoạ tiết phong cảnh lặp (như vải in) làm nền hero và dải phân cách; ảnh (nếu có) đặt trong khung tranh treo; nhiều khoảng trống.
- Khối nổi bật: hero minh hoạ (không bắt buộc ảnh), lời mời hai họ, lời cảm ơn.

### 4.8 `chia-doi` – Hai khung
- Ý tưởng: bố cục đặc trưng cho desktop: ảnh cặp đôi đứng yên bên trái, cột phải cuộn nội dung; trên mobile tự gập thành ảnh trên – nội dung dưới.
- Bảng màu A “Trắng – lá”: nền `#FFFFFF`, nền phụ `#F3F5F1`, chữ `#1E231F`, phụ `#5F685F`, nhấn `#4F6F57`.
  Bảng màu B “Đen – hồng kem”: nền `#121212`, nền phụ `#1D1D1D`, chữ `#F1E9E2`, phụ `#A79E97`, nhấn `#D9B8A8`.
- Font: **EB Garamond** (tên in hoa, tiêu đề) + **Plus Jakarta Sans** (thân).
- Màn mở: màn che chia đôi; bấm → hai nửa trượt ra hai bên (trái / phải) để lộ trang.
- Điểm nhấn: ảnh bên trái **đổi theo mục đang xem** (hero → ảnh câu chuyện → ảnh tiệc) bằng crossfade; cột phải hẹp, nhiều khoảng trắng.
- Khối nổi bật: hero, lịch trình, gallery mở lightbox.

---

## 5. Tính năng tương tác nên thêm vào engine dùng chung

Ưu tiên: **P1** = làm cùng đợt đưa mẫu mới vào; **P2** = giai đoạn 3; **P3** = giai đoạn 4 trở đi.

| Tính năng | Mô tả | Ưu tiên | Ghi chú triển khai |
| --- | --- | --- | --- |
| Màn mở thiệp có “kiểu” | Component `cover` nhận tham số `variant`: `card` (hiện tại), `envelope` (phong bì + dấu sáp), `doors` (hai cánh / chia đôi), `fold` (gấp giấy), `intro` (title card như phim). Mỗi mẫu chọn variant + trang trí riêng. | P1 | CSS transform 3D + một lần click; vẫn là cú click mở khoá nhạc. Có nút “Bỏ qua”. |
| Tên khách mời riêng | `?k=<mã>` hoặc `?to=` trên link, hiện “Thân gửi …” ở màn mở. | P1 | Mã ngắn tra trong D1 để tránh khách tự sửa tên tuỳ ý / chèn nội dung; escape HTML. |
| Âm lịch tự động | Tính ngày âm từ ngày dương cho mọi sự kiện. | P1 | Thư viện nhỏ chạy lúc build, không cần ở client. |
| Lịch tháng khoanh ngày + “Thêm vào lịch” | Lịch tháng có ô ngày cưới nổi bật; nút tạo file `.ics` / link Google Calendar. | P1 | Sự kiện GA4 `calendar_add` đã có trong danh sách. |
| Hộp mừng cưới “nhấn để mở” | QR ẩn sau phong bì / hộp quà, bấm mới hiện, có nút sao chép STK. | P1 | Giữ quy tắc QR sinh từ STK, sự kiện `gift_qr_view`, `account_copy`. |
| Nút “Chữ lớn” | Tăng cỡ chữ toàn trang 1 bậc, lưu localStorage. | P1 | Rất hợp khách lớn tuổi; chỉ là một class trên `<html>`. |
| Hiệu ứng rơi nhẹ | Cánh hoa / lá / chữ Hỷ / sao rơi chậm, số lượng ít, theo mẫu. | P1 | Canvas hoặc CSS, giới hạn ~12 phần tử, dừng khi tab ẩn, tắt khi `prefers-reduced-motion`; thử trên in-app browser Zalo. |
| Hiện dần khi cuộn | Khối trượt/hiện dần khi vào khung nhìn. | P1 | IntersectionObserver, một lần. |
| Nút nhạc dạng đĩa xoay | Nút nhạc nổi, xoay khi phát. | P2 | Chỉ là skin của nút nhạc hiện có. |
| Timeline câu chuyện | Các mốc (năm, nơi, ảnh, 1–2 câu) theo trục dọc; biến thể Polaroid / khung phim / cột báo theo mẫu. | P2 | Thêm khoá JSON `story[]` (tách khỏi `media.sessions`). |
| Hỏi – đáp cặp đôi | Mục “phỏng vấn” 3–6 câu hỏi. | P2 | Khoá `qa[]`; hợp mẫu `editorial`. |
| Gallery dải ngang / coverflow | Ngoài lưới + lightbox hiện có, thêm kiểu cuộn ngang có snap. | P2 | CSS scroll-snap, không cần thư viện. |
| Lịch trình theo giờ | Danh sách giờ trong tiệc (đón khách, làm lễ, khai tiệc…). | P2 | Khoá `events[].timeline[]`. |
| Dresscode | Dải màu gợi ý trang phục + một câu. | P2 | Khoá `dresscode { colors[], note }`. |
| Ảnh sticky đổi theo mục | Cho mẫu `chia-doi`. | P2 | Chỉ desktop ≥ 1024px. |
| RSVP | Form xác nhận tham dự (số người, bên nào, ghi chú). | P3 | Đúng lộ trình giai đoạn 4. Cần Turnstile + rate limit. |
| Sổ lưu bút + lời chúc nổi | Lời chúc hiện dạng bong bóng chạy lên, có nút “bắn tim”. | P3 | Cần kiểm duyệt (lọc từ, chủ thiệp ẩn được), chống spam. Tắt mặc định. |
| Chọn ngôn ngữ VI/EN | Cho khách nước ngoài. | P3 | Chỉ nhãn tĩnh; nội dung do chủ thiệp nhập. |

---

## 6. Danh sách ảnh chụp (40 ảnh, `docs/research/screens/`)

- Mây Hẹn (10): `mayhen-vom-troi-phong-bi`, `-hero-vom`, `-dia-than`, `-polaroid`, `-ban-do`; `mayhen-nhat-bao-cover`, `-trang-nhat`, `-lich-bloc`; `mayhen-mam-trau-cover`, `-hero`.
- Chung Đôi (6): `chungdoi-minimalism-do-cover`, `-phong-bi`; `chungdoi-nhat-binh-cover`, `-hero`, `-loi-moi`; `chungdoi-cam-thach-hero`.
- ZenLove (4): `zenlove-phim-co-dien-hero`, `-thanh-tuong-tac`; `zenlove-voan-bay-hero`, `-phong-bi`.
- CineLove (4): `cinelove-tap-chi-intro`, `-hero`, `-interview`; `cinelove-xe-hoa-tim-bay`.
- Vesey (2): `vesey-wine-rustic-hero`, `vesey-vintage-red-letter-hero`.
- Canva (3), The Knot (3), Zola (3), Joy (3), Squarespace (2).
