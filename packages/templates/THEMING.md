# Thêm một mẫu thiệp mới (theme) vào engine `@wedding/templates`

Tài liệu cho người dựng mẫu (kể cả subagent). Đọc hết trước khi viết dòng đầu tiên.
Mẫu tham chiếu ngắn nhất: `src/themes/toi-gian/` (dùng `composeBody`). Mẫu tự ghép thân trang:
`src/themes/truyen-thong/`, `src/themes/hoa-pastel/`.

---

## 1. Engine làm gì, theme làm gì

`render(data, opts)` (`src/render.ts`) sinh MỘT file HTML tĩnh:

```
<head>  meta (noindex, OG…) + Google Fonts + <style> BASE_CSS + CSS màn mở (đúng kiểu) + [SPLIT_CSS] + theme.css + :root{palette}
<body>  theme.cover(ctx)                      ← màn "Mở thiệp"
        <div class="sh-page [sh-layout-split]" data-template="<id>">
          theme.body(ctx)                     ← thân trang
          footer (nút chia sẻ, nút nhạc nổi)
        </div>
        .sh-tools (nút Chữ lớn, nút hiệu ứng, nút tự động cuộn) + canvas hiệu ứng + lightbox + toast + <audio>
        <script type="application/json" id="sh-data">…</script>
        <script>runtime</script>
```

Engine lo sẵn (theme KHÔNG tự viết lại): escape/sanitize, meta noindex + OG, nhạc (chỉ phát sau khi bấm mở),
đếm ngược, lightbox, sao chép STK, file .ics, chia sẻ, tracking 9 sự kiện GA4, hiệu ứng rơi, chữ lớn,
hiện dần khi cuộn, hộp mừng cưới "Nhấn để mở", lịch tháng + âm lịch, tên khách mời (ẩn), bố cục split.

Theme chỉ cung cấp: **manifest + CSS + cách ghép các component** (và hoạ tiết SVG tĩnh của riêng mình).
**Không thêm `<script>` nào**, không thêm thư viện, không gắn `on*=`.

---

## 2. Thư mục và đăng ký

```
src/themes/<id>/
  manifest.json     # cấu hình (mục 3)
  theme.ts          # export const <tênBiến>: Theme (mục 4)
  (tuỳ chọn) art.ts # SVG hoạ tiết tĩnh, nếu dài
test/themes/<id>.test.ts   # test riêng của mẫu (mục 12) – KHÔNG sửa test chung
```

Đăng ký: **một dòng** trong `src/themes/registry.ts`. 8 mẫu dự kiến đã có dòng giữ chỗ (đang `// `),
chỉ cần bỏ `// ` ở dòng của mình:

```ts
// export { temSap } from './tem-sap/theme';     →     export { temSap } from './tem-sap/theme';
```

Các dòng cách nhau một dòng trống để nhiều nhánh sửa song song vẫn merge không xung đột. Không sửa
`themes/index.ts`. Thứ tự trong thư viện mẫu theo `manifest.order` (mẫu gốc: 10/20/30). Gợi ý:
tem-sap 40, editorial 50, ruou-vang 60, bao-hy 70, cuon-phim 80, dem-sao 90, vuon-tranh 100, chia-doi 110.

Test chung (`test/render.test.ts`, `test/xss.test.ts`, `test/engine.test.ts`) tự chạy cho MỌI mẫu đã đăng ký:
manifest hợp lệ, fontsHref, render đủ khối, noindex, XSS, 6 kiểu màn mở, < 64 KB…

---

## 3. `manifest.json`

```json
{
  "id": "tem-sap",
  "name": "Tem sáp",
  "description": "Nền xanh rêu, thiệp ngà, mở bằng cách bấm vỡ dấu sáp đỏ đô.",
  "palettes": [
    { "id": "reu-do", "name": "Rêu – đỏ đô", "colors": { "bg": "#1E2A24", "ink": "#2A2420", "muted": "#6B625A", "ph": "#2B3A32", "accent": "#7A1F2B", "card": "#F2ECE0" } },
    { "id": "dem-dong", "name": "Xanh đêm – đồng", "colors": { "bg": "#1C2433", "ink": "#24262B", "muted": "#5E6878", "ph": "#263247", "accent": "#2F4A7A", "card": "#F3EEE4" } }
  ],
  "sections": ["cover", "hero", "countdown", "calendar", "invitation", "schedule", "sessions", "gallery", "gift", "thanks", "music"],
  "maxImages": { "sessions": 8, "gallery": 18 },
  "fonts": ["Cormorant Garamond", "Be Vietnam Pro"],
  "order": 40,
  "cover": { "variant": "seal" },
  "ambient": "none",
  "layout": "single"
}
```

| Trường | Bắt buộc | Ghi chú |
| --- | --- | --- |
| `id` | ✓ | Trùng tên thư mục, `[a-z0-9-]`. Là giá trị `data.template`. |
| `name`, `description` | ✓ | Hiện ở thư viện mẫu của wizard. |
| `palettes` | ✓ | ≥ 1, phần tử đầu là mặc định. Mỗi palette **cùng một bộ tên biến**, màu `#RRGGBB`. Biến bắt buộc: `bg`, `ink`, `muted`, `ph` (xem mục 5). |
| `sections` | ✓ | Thứ tự hiển thị + danh sách khối hỗ trợ. Phải có `cover`, `hero`, `invitation`, `gift`. Giá trị: `cover hero countdown calendar invitation schedule sessions gallery gift thanks music`. `composeBody` ghép theo đúng thứ tự này (= `sectionsOrder`). |
| `maxImages` | ✓ | `1 + sessions + gallery ≤ 30`. Engine tự cắt ảnh thừa. |
| `fonts` | ✓ | Tên family đúng như Google Fonts. **Mọi font phải có subset `vietnamese`** (mục 9). |
| `order` | ✓ | Số, thứ tự trong thư viện. |
| `isNew` | – | `true`: chip "Mẫu mới" + đứng đầu danh sách, mẫu `order` lớn hơn đứng trước. Mẫu đầu danh sách là mẫu chọn sẵn của wizard. Hết mới thì xoá dòng này. |
| `cover.variant` | ✓ | `classic` `envelope` `doors` `fold` `film` `seal` (mục 6). |
| `ambient` | ✓ | `petals` `leaves` `hy` `stars` `snow` `none` (mục 7). |
| `layout` | – | `single` (mặc định) hoặc `split` (mục 8). |

`validateManifest()` (`src/lib/manifest.ts`) kiểm tra tất cả điều trên; test chạy nó cho mọi mẫu.

---

## 4. `theme.ts`

```ts
import { composeBody } from '../../components/compose';
import { cover } from '../../components/cover';
import { header } from '../../components/header';
import { html, raw } from '../../lib/html';
import type { Theme, ThemeManifest } from '../../types';
import manifestJson from './manifest.json';

const SERIF = "'Cormorant Garamond',Georgia,serif";
const SEAL_ART = raw('<svg …aria-hidden="true">…</svg>'); // hoạ tiết TĨNH tự vẽ – chỉ raw() với chuỗi hằng

const css = String.raw`
body{font-family:'Be Vietnam Pro',system-ui,sans-serif}
.sh-cover{--cv-seal:var(--accent)}
…
`;

export const temSap: Theme = {
  manifest: manifestJson as ThemeManifest,
  fontsHref:
    'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Be+Vietnam+Pro:wght@300;400;500;600&display=swap',
  css,
  cover: (ctx) => cover(ctx, { kicker: 'Trân trọng kính mời', ornament: SEAL_ART, stacked: true }),
  body: (ctx) => html`<div class="sh-wrap">${header(ctx, html`Thư mời`)}
${composeBody(ctx, {
  labels: { invitation: 'Thư mời', thanks: 'Lời cảm ơn' },
  overrides: { invitation: (c, l) => myLetter(c, l) },
})}</div>`,
};
```

`Theme`:

| Thuộc tính | Ý nghĩa |
| --- | --- |
| `manifest` | import từ `manifest.json`. |
| `fontsHref` | URL Google Fonts **css2**, có `display=swap`, chứa `family=<Tên+Font>` cho mọi font trong `manifest.fonts` (test kiểm tra). Chỉ xin đúng các weight dùng. |
| `css` | CSS của mẫu (chuỗi hằng, `String.raw`). Dùng biến palette `var(--bg)`… |
| `cover(ctx)` | Gọi `cover(ctx, CoverOptions)` – kiểu lấy từ manifest. |
| `body(ctx)` | Thân trang. Dùng `composeBody` (khuyên dùng) hoặc tự ghép từ component. |

Quy tắc viết markup:
- **Chỉ** sinh markup bằng tagged template `html\`…\`` – mọi `${giá trị}` tự escape. Attribute luôn trong nháy kép.
- `raw()` CHỈ cho chuỗi hằng do mình viết (SVG, ký tự 囍). Không bao giờ `raw(dữ liệu người dùng)`.
- URL ảnh/nhạc luôn qua `ctx.mediaUrl()` hoặc component `image()`; link ngoài qua `sanitizeLinkUrl()`.
- Không `style="…"` chứa dữ liệu người dùng; không `on*=`; không `<script>`; không tải tài nguyên ngoài trừ Google Fonts.
- Không dùng API DOM/Node trong theme (render chạy cả trong Worker).

---

## 5. Biến CSS

### Palette (khai báo trong `manifest.palettes[].colors`, engine xuất thành `:root{--tên:màu}`)

| Biến | Bắt buộc | Dùng ở |
| --- | --- | --- |
| `--bg` | ✓ | nền trang, màn mở, `theme-color` |
| `--ink` | ✓ | chữ chính |
| `--muted` | ✓ | chữ phụ, nhãn lịch |
| `--ph` | ✓ | khối màu thay ảnh thiếu, nền giấy phụ |
| `--accent` | nên có | lịch (ngày cưới), dấu sáp, hiệu ứng rơi, nút công cụ |
| `--card` | nên có | giấy thiệp ở màn mở, nền nút công cụ |
| `--ph2`, `--line`, `--qrline` | tuỳ | ảnh thay thế xen kẽ, đường kẻ, viền QR/hộp quà |

Nền tối (dem-sao, chia-doi B): QR luôn nằm trên ô trắng (`.sh-qr` nền `#fff` sẵn) – giữ nguyên.

### Biến tính năng (đặt ở `:root`, `.sh-cover` hoặc selector cụ thể trong `theme.css`; đều có giá trị mặc định)

| Biến | Mặc định | Ý nghĩa |
| --- | --- | --- |
| `--wrap` | `1120px` | bề rộng tối đa `.sh-wrap` |
| `--fs` | `1` (`1.2` khi bật Chữ lớn) | engine tự dùng, theme không cần đụng |
| `--cv-bg` | `--bg` | nền màn mở (doors: màu cánh cửa nếu không có `--cv-door`) |
| `--cv-paper` | `--card` → `#fff` | giấy thiệp/lá thư/mặt trước thiệp gấp |
| `--cv-paper2` | `--ph` | lòng phong bì, mặt trong thiệp gấp |
| `--cv-env`, `--cv-flap` | `--cv-paper` | thân / nắp phong bì |
| `--cv-ink` | `--ink` | chữ trên giấy |
| `--cv-accent` | `--accent` | chữ lồng, chấm tay nắm cửa |
| `--cv-seal`, `--cv-seal-ink`, `--cv-seal-font` | `--cv-accent`, trắng, Georgia | dấu sáp |
| `--cv-door`, `--cv-line` | `--cv-bg`, `currentColor` | cánh cửa, khung viền cửa |
| `--cv-film`, `--cv-film-ink`, `--cv-film-font` | `#0d0c0b`, `#f3efe6`, monospace | màn phim |
| `--cal-accent`, `--cal-on-accent`, `--cal-muted`, `--cal-sun` | `--accent`, `--bg`, `--muted`, inherit | lịch tháng |
| `--fx-color` | `--accent` → hồng nhạt | màu hạt hiệu ứng rơi (đọc 1 lần lúc khởi động) |
| `--tool-bg`, `--tool-ink`, `--tool-line` | `--card`, `--ink`, viền mờ | nút Chữ lớn / hiệu ứng |
| `--gift-box-bg`, `--gift-box-ink`, `--gift-radius` | trong suốt, inherit, `12px` | hộp quà đóng |
| `--split-aside` | `50%` | bề rộng cột ảnh (layout split, desktop) |

---

## 6. Màn mở thiệp (`cover.variant`)

`cover(ctx, o: CoverOptions)` – `o.kicker` (bắt buộc), `o.ornament` (SVG/ký tự tĩnh), `o.stacked` (tên xuống dòng),
`o.openLabel` ("Mở thiệp"), `o.guestPrefix` ("Thân gửi"), `o.letter` (nội dung lá thư/mặt trong),
`o.monogram` (chữ trên dấu sáp, mặc định "M&L"), `o.hint` (dòng gợi ý).

Khung chung: `#sh-cover.sh-cover.sh-cover--<kiểu>[data-cover]` (fixed, z-index 60, khoá cuộn),
`.sh-cover-inner` chứa: `[#sh-guest.sh-cover-guest]` `.sh-cover-kicker` `.sh-cover-names` (`.sh-amp`) `.sh-cover-date` + nút `#sh-open.sh-open`.

| Kiểu | DOM riêng (con của `#sh-cover`) | Hoạt cảnh khi bấm | Thời gian |
| --- | --- | --- | --- |
| `classic` | `.sh-cover-inner` | mờ dần + phóng nhẹ | 0,65 s |
| `envelope` | `.sh-cv-scene > .sh-cv-env(.sh-cv-env-back, .sh-cv-letter > .sh-cv-letter-in, .sh-cv-env-pocket, .sh-cv-env-flap) + .sh-cover-inner`; dấu tròn là `.sh-cv-env::after` | nắp lật lên, lá thư trượt lên, chữ mờ | 1,4 s + 0,65 |
| `doors` | `.sh-cv-door--l`, `.sh-cv-door--r`, `.sh-cover-inner` (nền `#sh-cover` trong suốt → thấy trang phía sau) | hai cánh xoay ra hai bên | 1,15 s + 0,65 |
| `fold` | `.sh-cv-fold > (.sh-cv-fold-in, .sh-cv-fold-flap > (.sh-cv-fold-front > .sh-cover-inner, .sh-cv-fold-back))` | mặt trước lật lên quanh mép trên, lộ mặt trong | 1,05 s + 0,65 |
| `film` | `.sh-cv-bar--t/--b` (viền đen), `.sh-cv-count` (`.sh-cv-ring`, `.sh-cv-sweep`, `b`×3 = 3-2-1), `.sh-cover-inner`, nút `[data-sh-skip]` "Bỏ qua" | đếm 3-2-1, viền đen trượt ra; **bấm vào đâu cũng mở** | 2,45 s + 0,65 |
| `seal` | trong `.sh-cover-inner`: nút `#sh-open.sh-cv-seal` (KHÔNG có class `.sh-open`) gồm `.sh-cv-half--l/--r > .sh-cv-disc`, `.sh-cv-hint` | dấu sáp tách đôi, rơi sang hai bên | 0,75 s + 0,65 |

Trạng thái: runtime thêm `.is-opening` (bắt đầu hoạt cảnh) rồi `.is-leaving` (mờ dần), cuối cùng `hidden`.
Theme tô màu/thay hoạ tiết bằng biến `--cv-*` và CSS trên các class trên (vd thêm `background-image` cho
`.sh-cv-door`, viền cho `.sh-cv-fold-front`, font cho `.sh-cv-mono`). Theme có thể thêm hoạt cảnh riêng nhưng:
- chỉ animate `transform`/`opacity` (máy yếu, WebView Zalo);
- hoạt cảnh phải kết thúc trong thời gian của kiểu (runtime ẩn màn mở theo bảng trên);
- KHÔNG đổi id `sh-cover`, `sh-open`, `sh-guest`, không thêm JS.

Những điều runtime bảo đảm: bấm mở = thời điểm `play()` nhạc + gửi `invitation_open` (trước hoạt cảnh);
`prefers-reduced-motion` → ẩn màn mở ngay, không hoạt cảnh; không JS → `<noscript>` ẩn màn mở.

Chỉ CSS của kiểu đang dùng được nhúng (`src/client/feature-css.ts`). Muốn xem mẫu của mình với mọi kiểu:
`node scripts/render-sample.mjs --only <id> --variants --out <thư-mục>`.

---

## 7. Hiệu ứng rơi (`ambient`)

`petals` (cánh hoa), `leaves` (lá), `hy` (chữ 囍), `stars` (sao lấp lánh, rơi rất chậm), `snow` (chấm tuyết), `none`.
Canvas toàn màn hình (`#sh-fx`, `pointer-events:none`, z-index 30), 12 hạt (màn < 600px) / 18 hạt, ~30 khung/giây,
bắt đầu sau khi mở thiệp, dừng khi tab ẩn, tắt hẳn khi `prefers-reduced-motion`. Nút ✦ (`[data-sh-fx]`) cho
khách tắt/bật, nhớ bằng localStorage. Màu: `--fx-color`. QR (`.sh-qr`) nằm trên canvas nên không bị che.
Theme tông tối (dem-sao) nên chọn `stars`; mẫu đã có hoạ tiết dày nên chọn `none`.

---

## 8. Bố cục chia đôi (`layout: "split"`)

Engine nhúng `SPLIT_CSS` và thêm class `sh-layout-split` cho `.sh-page`. Theme dùng `splitLayout()`
(`src/components/layout.ts`):

```ts
body: (ctx) => splitLayout(ctx, {
  images: [
    { key: 'hero', ref: ctx.data.media.hero },
    { key: 'sessions', ref: ctx.sessions[0]?.images[0] },
    { key: 'gallery', ref: ctx.gallery[0] },
  ],
  overlay: html`<p class="my-names">${names(ctx).groom} &amp; ${names(ctx).bride}</p>`,
  main: html`<div class="sh-wrap">${composeBody(ctx, { overrides: { … } })}</div>`,
}),
```

Markup: `.sh-split > (aside.sh-split-aside > .sh-split-media > .sh-split-img[data-sh-split=key].is-on…, .sh-split-over) + .sh-split-main`.
Desktop ≥ 1024px: lưới `var(--split-aside,50%) | 1fr`, cột ảnh `position:sticky; height:100dvh`.
Mobile: ảnh cao 70svh ở trên, nội dung bên dưới. Đổi ảnh theo mục: section ở cột phải có
`data-sh-split-key="<key>"` – dùng `section(id, title, inner, { splitKey: 'sessions' })`, hoặc trong
override của `composeBody`. Runtime crossfade ảnh khi section đó qua giữa màn hình. Nút công cụ tự dời sang phải.

---

## 9. Font

- Chỉ dùng Google Fonts **có subset `vietnamese`**. Đã kiểm tra (10/12/2026) và dùng được: Cormorant Garamond,
  Cormorant Infant, Be Vietnam Pro, Playfair Display, Lora, Archivo, Newsreader, Oswald, Noto Serif, Xanh Mono,
  Bricolage Grotesque, Space Mono, Ephesis, Manrope, Corinthia, Fraunces, Literata, EB Garamond, Plus Jakarta Sans,
  Dancing Script, Nunito, Italianno, Mali, Charm, Faustina, Playwrite VN (một file duy nhất không chia subset, đủ dấu tiếng Việt). **Không** có tiếng Việt: Bodoni Moda, DM Serif Display, Cinzel, Marcellus, Tenor Sans,
  Instrument Serif, Gilda Display, Bellefair, Courier Prime, Special Elite, Cutive Mono, Syne, Young Serif,
  Gloock, Sacramento, Parisienne, Kalam, Libre Caslon Text, Inter Tight.
- Kiểm tra font mới: mở `https://fonts.googleapis.com/css2?family=<Tên+Font>` – phải thấy khối `/* vietnamese */`.
  Thử thêm chuỗi "Nguyễn Thị Phượng – Đặng Quốc Hưng – Lễ Vu Quy" ở 390px: dấu không rơi sang font khác.
- `fontsHref` dạng `https://fonts.googleapis.com/css2?family=A:wght@400;600&family=B+C:ital,wght@0,400;1,400&display=swap`.
  CSP của site-worker chỉ cho `fonts.googleapis.com` / `fonts.gstatic.com`.
- Luôn có font dự phòng hệ thống trong `font-family` (`…,Georgia,serif` / `…,system-ui,sans-serif`).

---

## 10. Component và hook tuỳ biến từng khối

`composeBody(ctx, { labels?, overrides?, order?, gift? })` (`src/components/compose.ts`) ghép thân trang theo
`manifest.sections`, tự chèn chỗ quảng cáo (gói free) sau `schedule` và `gallery`. Mỗi khối:
`overrides[id] = (ctx, labels) => SafeHtml` thay markup mặc định (`DEFAULT_SECTIONS[id]`); trả `html\`\`` để ẩn.
`labels` đổi câu chữ (`DEFAULT_LABELS`: heroKicker, calendar, invitation, invitationLead, schedule, sessions,
gallery, galleryHint, gift, giftLead, giftGroom, giftBride, thanks).

| Khối | Component (đều tự ẩn khi thiếu dữ liệu) | Hook class chính |
| --- | --- | --- |
| header | `header(ctx, brand)` – nhãn trái + nút nhạc | `.sh-header #sh-header .sh-brand .sh-music` |
| hero | `names(ctx)`, `dateLine(ctx)`, `lunarLine(ctx, prefix?)`, `heroImage(ctx, cls?)` | `.sh-hero .sh-kicker .sh-names .sh-amp .sh-date .sh-lunar .sh-hero-media` |
| countdown | `countdown(ctx)` | `.sh-cd .sh-cd-cell .sh-cd-num .sh-cd-lbl` |
| calendar | `monthCalendar(ctx, { lunar?, title? })` + `lunarLine` | `.sh-cal .sh-cal-head .sh-cal-grid .sh-cal-wd .sh-cal-d (b ngày, i âm) .is-wed .sh-cal-sun .sh-cal-e` |
| invitation | `families(ctx)` | `.sh-fams .sh-fam .sh-fam-lbl .sh-fam-body .sh-fam-addr .sh-fam-child .sh-fam-role` |
| schedule | `schedule(ctx, title, o?)` / `scheduleCards(ctx, { mapBtnClass, calBtnClass, lunar, lunarPrefix, icon })` | `.sh-events .sh-ev .sh-ev-lbl .sh-ev-time .sh-ev-date .sh-ev-lunar .sh-ev-place .sh-ev-actions .sh-btn--solid/--outline` |
| sessions | `sessionCards(ctx)` | `.sh-sessions .sh-session .sh-session-media .sh-session-text .sh-session-title .sh-session-desc .sh-session-thumbs .sh-thumb` |
| gallery | `galleryGrid(ctx, hint)` | `.sh-gallery .sh-gi .sh-gi--alt .sh-hint` |
| gift | `giftCards(ctx, { groomLabel, brideLabel, copyBtnClass?, boxLabel?, boxIcon? })`, `hasGift(ctx)` | `.sh-gifts .sh-gift .sh-gift-lbl .sh-gift-box .sh-gift-box-ic .sh-gift-box-txt .sh-gift-body .sh-qr .sh-gift-info .sh-acc .sh-copy` |
| thanks | `thanks(ctx, { title, before?, signature? })` | `.sh-sec--thanks .sh-thanks-text .sh-sign` |
| khung khối | `section(id, title, inner, { lead?, before?, splitKey? })` → `<section class="sh-sec sh-sec--<id>" id="sh-<id>">` + `h2.sh-h2` + `p.sh-lead` | |
| ảnh | `image(ctx, ref, { cls, label?, lazy?, priority?, fallbackAlt? })`, `placeholder()` | thiếu ảnh → `div.sh-ph` (khối màu) |

Giữ nguyên các id/attribute mà runtime và wizard dựa vào: `sh-<section>` (wizard cuộn tới `sh-schedule`,
`sh-sessions`, `sh-gallery`, `sh-gift`, `sh-thanks`), `data-cd`, `data-sh-ics`, `data-sh-map`, `data-sh-copy`,
`data-sh-gift`, `data-lb`, `data-full`, `data-sh-music`, `data-sh-share`. Tự viết markup khối thì vẫn dùng các
component trên cho phần có hành vi (nút, QR, ảnh) để không mất tracking.

Dữ liệu sẵn trong `ctx` (`RenderContext`): `data`, `groom`, `bride`, `date` (giờ VN), `lunar` (ngày âm: nhập tay
hoặc tự tính), `lunarOf(ms)`, `events` (đã sắp), `sessions`/`gallery` (đã cắt theo maxImages), `countdownTarget`,
`coverVariant`, `ambient`, `guestNames`, `opts.preview`, `mediaUrl(url)`.

---

## 11. Tính năng engine theme cần biết

- **Hiện dần khi cuộn**: mọi `.sh-sec` (và phần tử có class `.sh-rv`) mờ + trượt lên khi vào màn hình. Không JS,
  preview, reduced-motion → hiện ngay. Đừng đặt `opacity`/`transform` lên `.sh-sec` trong theme (sẽ bị đè khi ẩn);
  muốn hoạt cảnh khác thì style `html.sh-reveal .sh-sec:not(.is-in)` của riêng mẫu.
- **Tự động cuộn**: nút ▶/⏸ (`[data-sh-scroll]` trong `.sh-tools`) cuộn chậm xuống, dừng 2,5 s ở đầu mỗi `<section>`
  trong `.sh-page` – nên mỗi khối phải là một `<section>` (dùng `section()`). `data.autoScroll: true` → tự chạy ngay sau
  khi mở thiệp (không chạy ở preview / reduced-motion). Khách vuốt, lăn chuột hoặc bấm nút trong thiệp thì tạm dừng.
- **Chữ lớn**: nút A+/A− (`.sh-tools`, góc dưới trái) bật `html.sh-big` → `--fs:1.2`. Engine tự bọc mọi
  `font-size:<n>px` với n < 30 và `font-size:clamp(…, <30px)` thành `calc(… * var(--fs,1))`. Tiêu đề lớn (≥ 30px,
  hoặc clamp có trần ≥ 30px) giữ nguyên. Vì vậy: chữ đọc (thân, nhãn, địa chỉ, STK) viết bằng **px**; đừng dùng
  `font:` shorthand cho chữ đọc; kiểm tra bật Chữ lớn ở 390px không tràn ngang.
- **Hộp mừng cưới**: thiệp thật hiện hộp đóng "Nhấn để mở" (`button.sh-gift-box[data-sh-gift]`), bấm mới hiện
  `.sh-gift-body` (QR + STK + sao chép, có class `.is-open` để theme làm hoạt cảnh) và gửi `gift_qr_view`.
  Preview wizard mở sẵn. Style hộp bằng `--gift-*` hoặc trực tiếp `.sh-gift-box` (phong bì, hộp quà…).
- **Lịch tháng + âm lịch**: tuần bắt đầu Thứ Hai (T2…CN), ô ngày cưới `.is-wed` (vòng tròn `::before` – đổi
  hình bằng `border-radius`/`transform` của `.sh-cal-d.is-wed::before`). Mỗi sự kiện tự có `.sh-ev-lunar`.
  Âm lịch tính lúc build bằng `solarToLunar` (`@wedding/shared`).
- **Tên khách mời riêng – ĐANG ẨN**: chỉ khi `features.guestNames === true` (API hiện luôn ép `false`).
  Engine sinh `p#sh-guest.sh-cover-guest[hidden]` trong màn mở; JS điền tên bằng `textContent` khi `?g=<mã>`
  khớp. Theme chỉ cần style `.sh-cover-guest` cho đẹp; đừng tự hiển thị `data.guests`.

---

## 12. Test riêng của mẫu

Tạo `test/themes/<id>.test.ts` (đừng sửa test chung):

```ts
import { describe, expect, it } from 'vitest';
import { listTemplates, render, sampleData, minimalData } from '../../src/index';

describe('mẫu tem-sap', () => {
  it('đã đăng ký, kiểu mở seal', () => {
    expect(listTemplates().find((t) => t.id === 'tem-sap')?.cover.variant).toBe('seal');
  });
  it('render đủ khối riêng của mẫu', () => {
    const doc = render(sampleData('tem-sap'));
    expect(doc).toContain('sh-cover--seal');
    expect(doc).toContain('…class riêng…');
  });
  it('bản tối thiểu không vỡ', () => {
    expect(() => render(minimalData('tem-sap'))).not.toThrow();
  });
});
```

Chạy: `npm test -w @wedding/templates` và `npm run typecheck -w @wedding/templates` (root: `npm test`, `npm run typecheck`).

---

## 12b. Ảnh chia sẻ (`manifest.og`)

Mỗi mẫu khai báo `og` trong `manifest.json` để engine vẽ ảnh og:image 1200×630 (JPEG) đúng tông mẫu:

```json
"og": { "bg": "accent", "panel": "cream", "ink": "ink", "title": "accent", "muted": "muted", "accent": "accent",
        "line": "gold", "decor": "flower", "frame": "double", "motif": "none", "kicker": "Trân trọng kính mời",
        "display": { "family": "Playfair Display", "weight": 500, "italic": true }, "body": { "family": "Lora", "weight": 400 } }
```

- Màu là **tên biến palette** (không `--`) hoặc `#RRGGBB` → mỗi bảng màu cho một ảnh riêng. `bg` nền, `panel` tấm thiệp
  bên trong (tuỳ chọn), `ink` chữ ngày, `title` tên (mặc định `ink`), `muted` dòng âm lịch, `accent` dòng mời + phân cách,
  `line` khung, `decor` hoạ tiết riêng.
- `frame`: `none` `single` `double` `ornament`. `motif`: `none` `hy` (囍) `stars` `seal` (dấu sáp) `petals` `leaves` `film`
  `rules` `masthead` (Báo Hỷ) `split` (chữ lồng cột trái). Hoạ tiết là hình học đơn giản tự vẽ trong `src/og/draw.ts`.
- `display`/`body`: font Google (có subset vietnamese), `weight` 100–900, `italic`, `upper` (viết hoa tên).
- Nội dung: dòng mời (`kicker`), "Tên chú rể & Tên cô dâu" (tự co chữ, xuống 2 dòng, cắt "…" khi quá dài – `src/og/fit.ts`),
  "Thứ · dd.mm.yyyy" và dòng âm lịch (bỏ nếu chật).
- `validateManifest` kiểm tra `og`; test bắt buộc mọi mẫu có `og`. Xem ảnh mọi mẫu × bảng màu:
  `node scripts/render-og.mjs --out /tmp/og` (cần mạng lần đầu để tải font, cache ở `.cache/og-fonts/`).

## 13. Kiểm tra trực quan

```bash
node packages/templates/scripts/render-sample.mjs --only <id> --variants --out /tmp/…/site
cd /tmp/…/site && python3 -m http.server 8765     # mở http://127.0.0.1:8765/<id>.html
```

File xuất: `<id>.html` (đầy đủ), `<id>-toi-thieu.html` (chỉ tên + ngày), `<id>--<kiểu>.html` (6 kiểu mở),
`<id>--khach.html` (thêm `?g=tuan01` để thấy "Thân gửi …"). Lỗi console 501 của `POST /__ev` trên server tĩnh là bình thường.

---

## 14. Checklist trước khi bàn giao mẫu

- [ ] `manifest.json` qua `validateManifest` (test chung xanh); `order` không trùng mẫu khác.
- [ ] Đã bỏ `// ` đúng một dòng trong `themes/registry.ts`; không sửa file chung khác (trừ khi thật cần, ghi rõ lý do).
- [ ] Mọi font có subset **vietnamese**; `fontsHref` css2 + `display=swap`; có font dự phòng.
- [ ] `<meta name="robots" content="noindex">` có trong HTML (engine tự thêm – đừng tự tạo `<head>` riêng).
- [ ] Mọi chuỗi người dùng đi qua `html\`\``; không `raw()` dữ liệu; không `<script>`, `on*=`, tài nguyên ngoài (CSP).
- [ ] **Ảnh fallback**: `minimalData(id)` (không ảnh, không sự kiện, không quà) vẫn đẹp – khối màu `.sh-ph` đúng tông, không ô trống vỡ bố cục.
- [ ] **390px**: không tràn ngang (`document.documentElement.scrollWidth === 390`), kể cả khi bật Chữ lớn; tên dài
      ("Nguyễn Thị Phương Thảo") xuống dòng gọn; nút ≥ 44px.
- [ ] Desktop 1280px đẹp; `layout: split` thì cột ảnh sticky đúng.
- [ ] Màn mở: bấm được, hoạt cảnh mượt, nhạc phát, trang hiện sau khi mở; xem cả 6 kiểu bằng `--variants` không vỡ hẳn.
- [ ] **reduced-motion**: không có hoạt cảnh tự chạy riêng của mẫu ngoài `@media (prefers-reduced-motion:reduce)` mà BASE_CSS đã tắt
      (`animation`/`transition` đều bị tắt) – kiểm tra trang vẫn đọc được khi mọi hoạt cảnh tắt.
- [ ] Hộp mừng cưới mở ra QR rõ (QR trên nền trắng), nút sao chép hoạt động; lịch tháng đọc rõ trên nền mẫu.
- [ ] Không lỗi console; HTML bản đầy đủ < 64 KB (test chung kiểm tra với mọi kiểu mở; `hop-ky-vat` 71 KB, `vo-o-ly` 69 KB, `nhat-binh` 79 KB vì có nhiều tranh SVG).
- [ ] `npm test` + `npm run typecheck` ở root đều xanh.
