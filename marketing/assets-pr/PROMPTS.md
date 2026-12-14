# Bộ asset & prompt tạo ảnh PR – Hỷ Vui, mẫu "Vườn tranh"

Cặp đôi demo (giả định): **Nam & Vy** – Đặng Hoàng Nam & Trịnh Thảo Vy, Chủ nhật 10.01.2027.

## 1. Asset có sẵn

| Thư mục | Nội dung | Kích thước |
| --- | --- | --- |
| `thiep-mobile/` | Thiệp trên điện thoại, 2 bảng màu `o-liu-*` (xanh ô liu) và `lam-su-*` (lam sứ): 01 cổng vườn (màn mở thiệp), 02 hero + đếm ngược, 04 lịch tháng + âm lịch, 05 thư mời hai họ, 06 lịch trình, 07 hộp mừng cưới QR, 08 lời cảm ơn | 1170×2532 (iPhone @3x) |
| `thiep-desktop/` | Thiệp trên máy tính: màn cổng vườn và hero | 2880×1800 |
| `builder/` | Trang tạo thiệp: trang chủ, lưới mẫu, các bước wizard (có xem trước trực tiếp), màn "Thiệp đã sẵn sàng" | 1920×1200 |
| `brand/` | Logo 囍 Hỷ Vui (SVG + PNG 1024 nền trong) | – |
| `../video-vuon-tranh/` | Video demo (đã có) | – |

**Màu**
- Thương hiệu Hỷ Vui: đỏ son `#8E2C2A` / `#9A2F2B`, vàng kim `#B48A4E`, kem `#FBF7F2`, mực `#2B2321`.
- Mẫu Vườn tranh – Ô liu: nền `#F4F1E6`, nét vẽ ô liu `#5D6B48`, mực `#2F3326`, điểm nhấn vàng đồng `#B08A4A`.
- Mẫu Vườn tranh – Lam sứ: nền `#F3F4F6`, nét `#2E4A7A`, điểm nhấn `#9C6B3C`.

**Font:** Cormorant Garamond (tiêu đề, serif thanh mảnh), Be Vietnam Pro (chữ thường).

**Câu chữ gợi ý (thêm bằng Canva/Figma, KHÔNG nhờ AI viết chữ tiếng Việt):**
- "Trọn niềm vui, gửi trong một đường link"
- "Thiệp cưới online – tạo trong 10 phút, miễn phí"
- "Mời bạn ghé vườn nhà" (đúng câu trên màn mở thiệp)
- "Không cần tài khoản · Gửi qua Zalo, Messenger · QR mừng cưới tự tạo"
- CTA: "Tạo thiệp miễn phí tại hyvui.com"

## 2. Cách làm để ảnh đẹp và đúng

1. **Dùng AI có nhận ảnh tham chiếu** (ChatGPT/GPT-image, Gemini "Nano Banana", Midjourney `--cref/--sref`, Ideogram…). Đính kèm ảnh màn hình và dặn *"dùng nguyên ảnh này làm màn hình, không vẽ lại chữ"*. AI tự vẽ giao diện sẽ ra chữ tiếng Việt lỗi.
2. Nếu AI vẫn vẽ sai màn hình: tạo ảnh **có màn hình trống/xanh lá**, rồi tự dán screenshot vào bằng Canva / Photoshop / Figma (Smart Object, mockup).
3. Chữ quảng cáo luôn tự thêm sau, đừng để AI viết.
4. **Che hoặc làm mờ mã QR mừng cưới** (`*-07-mung-cuoi.png`) trước khi đăng: số tài khoản demo là số bịa, nhưng có thể trùng tài khoản người thật.
5. Không dùng logo Zalo/Messenger/Apple trong ảnh nếu chưa rõ quyền; dùng điện thoại và bong bóng chat chung chung.

Mỗi prompt dưới đây viết bằng tiếng Anh (các model ảnh hiểu tốt hơn), kèm ghi chú tiếng Việt.

---

## 3. Prompt

### P1 – Ảnh chủ đạo: tay cầm điện thoại giữa khu vườn (banner web, ads)
Đính kèm: `thiep-mobile/o-liu-02-hero.png`
Tỉ lệ: 16:9 (banner), 1:1 (feed)

```
Photorealistic lifestyle photo, a young Vietnamese woman's hand with a delicate gold engagement ring holding a modern smartphone, the phone screen shows EXACTLY the attached screenshot (use it as-is, do not redraw or change any text). Background: a soft-focus romantic garden at golden hour, olive trees, eucalyptus leaves, a white wooden garden arch with climbing greenery, warm natural light, shallow depth of field. Color palette: cream #F4F1E6, olive green #5D6B48, muted gold #B08A4A. Elegant, calm, premium, airy, editorial wedding photography, 50mm lens, f/1.8. Leave clean empty space on the left third for headline text. No text, no logos, no watermark.
```

### P2 – Flat lay "thiệp cưới hiện đại" (ảnh bài đăng Facebook/Instagram)
Đính kèm: `thiep-mobile/o-liu-01-cong-vuon.png`
Tỉ lệ: 4:5

```
Top-down flat lay photograph on natural off-white linen fabric: a smartphone in the center whose screen shows EXACTLY the attached screenshot (keep all text unchanged). Around it: a kraft paper envelope with an olive-green wax seal, two gold wedding rings, sprigs of dried eucalyptus and olive branches, a small bundle of baby's breath, a thin silk ribbon in sage green, a vintage brass key. Soft diffused daylight from top-left, gentle shadows. Palette cream, sage/olive green, muted gold. Minimal, refined, wedding stationery editorial style. No text, no logos.
```

### P3 – Minh hoạ "Mời bạn ghé vườn nhà" (đồng bộ phong cách mẫu)
Đính kèm: `thiep-mobile/o-liu-02-hero.png` làm style reference
Tỉ lệ: 16:9 hoặc 1:1

```
Fine line-art illustration in the style of a vintage engraving, matching the attached reference: a romantic garden with a slender arched garden gate opening in the center, rolling hills with diagonal hatching, rounded trees, a few cypress trees, small round flowers on stems, a sun with rays, a few birds, falling olive leaves drifting through the air. Thin dark-olive strokes (#5D6B48) on a warm cream paper background (#F4F1E6), occasional muted gold accents (#B08A4A), lots of negative space, symmetrical composition, calm and poetic. No text.
```
Gợi ý: dùng làm nền cho tiêu đề "Mời bạn ghé vườn nhà" hoặc ảnh bìa.

### P4 – Laptop + điện thoại: "Tạo thiệp trong 10 phút"
Đính kèm: `builder/05-step3.png` (màn laptop) và `thiep-mobile/o-liu-06-lich-trinh.png` (màn điện thoại)
Tỉ lệ: 16:9

```
Clean product mockup photo: a silver laptop on a light oak desk showing EXACTLY the first attached screenshot on its screen, and a smartphone leaning against the laptop showing EXACTLY the second attached screenshot. Do not alter any on-screen text. Props: a ceramic cup of tea, a small vase with white lisianthus and eucalyptus, a linen napkin. Soft morning window light, warm cream background wall. Calm, organized, premium SaaS product shot. No extra text, no brand logos on devices.
```

### P5 – Hai bảng màu: Ô liu & Lam sứ
Đính kèm: `thiep-mobile/o-liu-02-hero.png`, `thiep-mobile/lam-su-02-hero.png`
Tỉ lệ: 1:1 hoặc 4:5

```
Two identical modern smartphones standing side by side at a slight angle on a seamless pale backdrop. Left phone screen shows EXACTLY the first attached screenshot, right phone shows EXACTLY the second. Left side of the scene styled with olive branches and cream linen; right side styled with a blue-and-white porcelain bowl and white peonies, splitting the background softly from warm cream to cool porcelain grey. Soft studio lighting, subtle reflections, elegant and minimal. No text, no logos.
```

### P6 – Mừng cưới qua QR (tính năng hộp mừng cưới)
Đính kèm: `thiep-mobile/o-liu-07-mung-cuoi.png` (**làm mờ QR trước**)
Tỉ lệ: 4:5

```
Close-up photo of a guest's hands holding a smartphone at a Vietnamese wedding reception; the screen shows EXACTLY the attached screenshot (QR code area blurred). Beside the phone on the table: a traditional red wedding envelope with a gold 囍 (double happiness) symbol, a glass of champagne, soft bokeh of warm string lights and white flowers in the background. Warm, joyful, intimate atmosphere, shallow depth of field. No extra text, no bank logos added.
```

### P7 – Gửi thiệp qua tin nhắn
Đính kèm: `thiep-mobile/o-liu-01-cong-vuon.png`
Tỉ lệ: 9:16 (story/reels cover)

```
Vertical photo of a smartphone held in one hand against a softly blurred cozy living room. On the screen: a generic, unbranded chat app conversation with a friendly message bubble and a link preview card whose image is EXACTLY the attached screenshot. Warm evening light, natural skin tones, modern and relatable. Do not show any real app logo or brand name. No other text.
```
Gợi ý: nếu AI vẽ chữ trong bong bóng chat bị lỗi, xoá bằng công cụ sửa ảnh rồi tự gõ "Thiệp cưới của tụi mình nè 💌".

### P8 – Ảnh cặp đôi Việt dùng cho quảng cáo (không cần điện thoại)
Tỉ lệ: 4:5 hoặc 16:9

```
Editorial pre-wedding photo of a young Vietnamese couple, the bride in a cream silk áo dài with subtle embroidery, the groom in an olive-green áo dài, walking hand in hand through a sunlit garden arch covered in greenery, falling leaves, golden hour backlight, film photography look, soft muted colors (cream, olive, gold), candid joyful expressions, wide shot with empty sky area for text. Natural, not overly retouched. No text.
```
Lưu ý: người trong ảnh do AI tạo, không đặt tên thật; tránh mô tả giống người nổi tiếng.

### P9 – Ảnh bìa Facebook (1640×624) / banner web
Đính kèm: `brand/logo-hyvui-1024.png` + `thiep-mobile/o-liu-02-hero.png`

```
Wide panoramic banner, 1640x624. Right third: a smartphone at a gentle 10° tilt showing EXACTLY the attached invitation screenshot, with a few olive leaves floating around it. Left two-thirds: clean warm cream background (#FBF7F2) with a very faint fine-line engraving of garden hills and an arched gate, plenty of empty space reserved for headline text. Small decorative gold (#B48A4E) leaf flourish. Elegant, minimal, premium. No text (text will be added later).
```
Sau đó thêm: logo 囍 Hỷ Vui + "Trọn niềm vui, gửi trong một đường link" + "hyvui.com".

---

## 4. Từ khoá phủ định (cho tool có ô negative prompt)

```
text, letters, watermark, logo, brand names, distorted UI, garbled Vietnamese text, extra fingers, deformed hands, oversaturated, neon colors, cluttered background, cartoonish, low resolution
```

## 5. Checklist trước khi đăng
- [ ] Màn hình điện thoại đúng y screenshot, chữ không bị méo.
- [ ] QR mừng cưới đã làm mờ.
- [ ] Không có logo bên thứ ba (Zalo, Apple, ngân hàng…) ngoài phần có sẵn trong screenshot.
- [ ] Câu chữ đúng thực tế: gói miễn phí 10 ngày; gói trả phí đang "Sắp có".
- [ ] Đường link ghi `hyvui.com`.
