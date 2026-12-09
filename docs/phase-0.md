# Giai đoạn 0 – Chuẩn bị (runbook)

Tên dự án: **Song Hỷ** (slug `songhy`). Worker: `songhy-site`, `songhy-api`; D1 `songhy-db`; R2 `songhy-assets`.
Tên package npm vẫn là `@wedding/*`.

Mục tiêu: có domain, zone Cloudflare, wildcard DNS, Worker "hello" và repo.
**Điều kiện qua giai đoạn 0: mở được `https://demo.<domain>` (có SSL hợp lệ) và thấy trang "Hello từ thiệp demo" — với hitechviet.vn: `https://demo.hitechviet.vn`.**

Phần code đã làm sẵn trong repo (chạy được hoàn toàn cục bộ, không cần tài khoản):

- `apps/site-worker` – Worker phục vụ thiệp (Hono). Đọc Host, tách subdomain theo `ROOT_DOMAIN`.
- `apps/api` – Worker API (Hono), mới có `GET /health`.
- `packages/shared` – type `InvitationStatus`, hàm `parseHost` / `isValidInvitationCode`.

Các bước bên dưới cần tài khoản Cloudflare và domain thật nên **người dùng phải tự làm**.
Trong toàn bộ tài liệu, thay `tendomain.vn` bằng domain bạn mua.

---

## Áp dụng thực tế: `hitechviet.vn` (domain dùng chung với website tin tức)

Giai đoạn 0 đang chạy trên `hitechviet.vn` – domain này **đã có website "HiTech Việt News"** ở
`hitechviet.vn` và `www.hitechviet.vn` (proxied qua Cloudflare). Vì vậy site-worker chạy ở
**chế độ passthrough** và các bước 1–5, 8 bên dưới được thay bằng phần này.

| Thành phần | Giá trị |
| --- | --- |
| Account Cloudflare | `88765c3943a12796b64544c2b60bf7bf` (khai báo `account_id` trong `wrangler.jsonc` của site-worker và api) |
| `ROOT_DOMAIN` | `hitechviet.vn` |
| `PLATFORM_HOST` | `songhy.hitechviet.vn` – trang chủ Song Hỷ + `/t/<mã>` (**đã bỏ ở giai đoạn 1**: `songhy.hitechviet.vn` do Worker `songhy-web` của builder phục vụ, xem `docs/phase-1-api.md`) |
| `PASSTHROUGH_NON_INVITATION` | `"true"` |
| `EXTRA_RESERVED` | `""` – thêm subdomain đang dùng cho dịch vụ khác, phân tách bằng dấu phẩy |
| Route | **chỉ** `*.hitechviet.vn/*` (KHÔNG có route `hitechviet.vn/*`) |
| D1 / R2 | `songhy-db` (`f388d83e-ab89-429c-a3eb-2c5f6bea089c`) / `songhy-assets` |
| Thiệp mẫu | `demo.hitechviet.vn` |

Chế độ passthrough:

- Host **là thiệp hợp lệ** (`<mã>.hitechviet.vn`) → Worker trả trang thiệp (noindex).
- Host **là `PLATFORM_HOST`** → Worker trả trang chủ Song Hỷ / `/t/<mã>`.
- **Mọi Host khác** – `hitechviet.vn`, `www`, subdomain dành riêng (`api`, `mail`, `songhy`…, cộng
  `EXTRA_RESERVED`), subdomain nhiều cấp, Host lạ – được chuyển nguyên về origin bằng `fetch(request)`,
  với **mọi method** (kiểm tra Host đặt trước kiểm tra 405). Subrequest tới cùng zone không kích hoạt lại
  Worker nên không lặp. Fallback `/t/<mã>` trên domain gốc bị bỏ qua (domain gốc là website tin tức).
- Route `*.hitechviet.vn/*` cũng khớp `www.hitechviet.vn`, nhưng `www` là từ khoá dành riêng → passthrough,
  website tin tức không bị ảnh hưởng. Domain gốc `hitechviet.vn` không có route nên không đi qua Worker.
- Subdomain dành riêng chưa có bản ghi DNS riêng (ví dụ `api`) sẽ rơi vào wildcard `100::` và trả **522**
  khi passthrough – đúng như mong đợi cho tới khi dịch vụ đó được dựng.
- Nếu sau này dùng thêm subdomain cho dịch vụ khác trên zone mà KHÔNG có bản ghi riêng, thêm tên vào
  `EXTRA_RESERVED` để Worker không coi nó là thiệp.

DNS **người dùng tự tạo** (token OAuth của wrangler không có quyền DNS). **Không** sửa bản ghi `@` và `www`
của website tin tức; không cần bản ghi riêng cho `songhy` vì wildcard phủ:

| Type | Name | Content | Proxy |
| --- | --- | --- | --- |
| AAAA | `*` | `100::` | Proxied |

Kiểm tra sau deploy (bắt buộc – website tin tức phải giữ nguyên):

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://hitechviet.vn        # 200
curl -s -o /dev/null -w "%{http_code}\n" https://www.hitechviet.vn    # 301 → https://hitechviet.vn/ (như trước khi deploy)
curl -s https://hitechviet.vn | grep -o '<title>[^<]*</title>'         # HiTech Việt News…
curl -s https://songhy.hitechviet.vn/ | grep '<h1>'                    # Song Hỷ
curl -sI https://demo.hitechviet.vn/ | grep -i x-robots-tag            # noindex
curl -s https://demo.hitechviet.vn/ | grep -E 'robots|Hello'           # Hello từ thiệp demo + meta noindex
curl -s https://songhy.hitechviet.vn/t/demo | grep Hello               # đường dẫn dự phòng
# Khi DNS wildcard chưa có, ép qua IP edge của zone:
curl -s https://demo.hitechviet.vn/ --resolve demo.hitechviet.vn:443:104.21.66.175
```

Rollback nếu website tin tức bị ảnh hưởng: xoá khối `routes` trong `apps/site-worker/wrangler.jsonc` rồi
`npm run deploy:site`, hoặc `npx wrangler delete songhy-site`.

Phần còn lại của tài liệu là runbook tổng quát cho domain dành riêng (thay `tendomain.vn` bằng domain thật).

---

## Bước 1. Mua domain

- Domain `.vn` phải mua qua nhà đăng ký được VNNIC uỷ quyền (Mắt Bão, PA Vietnam, Nhân Hòa, iNET, Tenten…),
  cần CCCD/giấy tờ chủ thể. Cloudflare Registrar **không** bán `.vn`.
- Domain quốc tế (`.com`, `.net`, …) có thể mua thẳng ở Cloudflare Registrar (bỏ qua bước 3).
- Chọn tên ngắn, dễ gõ trên điện thoại vì khách sẽ thấy `<mã>.tendomain.vn`.

## Bước 2. Thêm zone vào Cloudflare

1. Đăng nhập dashboard Cloudflare → **Add a domain** → nhập `tendomain.vn` → chọn gói **Free**.
2. Cloudflare quét DNS cũ; xoá các bản ghi mặc định của nhà đăng ký nếu không dùng (trang đỗ domain…).
3. Ghi lại 2 nameserver Cloudflare cấp (dạng `xxx.ns.cloudflare.com`).

## Bước 3. Đổi nameserver tại nhà đăng ký

1. Vào trang quản lý domain ở nhà đăng ký → mục **Nameserver / DNS server** → thay bằng 2 nameserver của Cloudflare.
2. Với `.vn`, thay đổi phải được VNNIC cập nhật, thường mất vài giờ (có thể tới 24–48 giờ).
3. Kiểm tra: `dig NS tendomain.vn +short` trả về nameserver Cloudflare, và dashboard báo zone **Active**.

## Bước 4. Tạo bản ghi DNS

Worker chạy qua route, nên bản ghi chỉ cần tồn tại và được **proxied (đám mây cam)**; địa chỉ đích không quan trọng.
Dùng địa chỉ "rỗng" IPv6 `100::` (dải discard, không trỏ tới server nào):

| Type | Name | Content | Proxy |
| --- | --- | --- | --- |
| AAAA | `*` | `100::` | Proxied |
| AAAA | `@` | `100::` | Proxied |
| AAAA | `www` | `100::` | Proxied |

Lưu ý:

- **Không tạo bản ghi riêng cho từng thiệp** – wildcard `*` phủ toàn bộ `<mã>.tendomain.vn`.
- Bản ghi cụ thể (ví dụ `api`, `mail`) luôn được ưu tiên hơn wildcard. Các tên này nằm trong danh sách dành riêng
  (`RESERVED_SUBDOMAINS` trong `packages/shared/src/host.ts`) nên không bao giờ thành mã thiệp.
- Nếu sau này dùng email theo domain, thêm MX/TXT bình thường; wildcard không ảnh hưởng MX.

## Bước 5. SSL/TLS

- **SSL/TLS → Edge Certificates**: Universal SSL tự cấp chứng chỉ cho `tendomain.vn` và `*.tendomain.vn`
  (thường xong trong vài phút đến vài giờ sau khi zone Active).
- Universal SSL **chỉ phủ wildcard cấp 1**: `demo.tendomain.vn` có SSL, nhưng `a.demo.tendomain.vn` thì không.
  Như vậy đủ cho `<mã>.tendomain.vn`; site-worker cũng từ chối subdomain nhiều cấp (trả 404).
- Bật **Always Use HTTPS** và đặt **Minimum TLS Version** = 1.2.

## Bước 6. Cài đặt và đăng nhập wrangler

```bash
npm install              # tại thư mục gốc repo – wrangler đã nằm trong devDependencies
npx wrangler login       # mở trình duyệt để cấp quyền cho tài khoản Cloudflare
npx wrangler whoami      # kiểm tra đã đăng nhập đúng tài khoản
```

## Bước 7. Tạo D1 và R2

Giai đoạn 0 chưa dùng D1/R2, nhưng site-worker đã khai báo sẵn binding `DB` và `BUCKET`,
nên phải tạo tài nguyên thật trước khi deploy:

```bash
npx wrangler d1 create songhy-db
npx wrangler r2 bucket create songhy-assets
```

Lệnh `d1 create` in ra `database_id`. Mở `apps/site-worker/wrangler.jsonc` và thay
`"database_id": "00000000-0000-0000-0000-000000000000"` bằng id thật.

(Nếu tạm thời chưa muốn tạo, có thể comment khối `d1_databases` và `r2_buckets` trước khi deploy.)

## Bước 8. Sửa ROOT_DOMAIN và bật route

Trong `apps/site-worker/wrangler.jsonc`:

1. Đổi `"ROOT_DOMAIN"` thành `"ROOT_DOMAIN": "tendomain.vn"`.
2. Bỏ comment khối `routes` và đổi domain:

```jsonc
"routes": [
  { "pattern": "*.tendomain.vn/*", "zone_name": "tendomain.vn" },
  { "pattern": "tendomain.vn/*", "zone_name": "tendomain.vn" }
],
```

Route `*.tendomain.vn/*` khớp cả `www.tendomain.vn` – Worker tự trả trang chào cho `www`.

Trong `apps/api/wrangler.jsonc` (tuỳ chọn ở giai đoạn 0): đổi `ROOT_DOMAIN` và bỏ comment
route `api.tendomain.vn` với `"custom_domain": true`. Custom Domain tự tạo bản ghi DNS và chứng chỉ,
và được ưu tiên hơn route wildcard của site-worker.

## Bước 9. Deploy

```bash
npm test && npm run typecheck
npm run deploy:site
npm run deploy:api       # tuỳ chọn
```

`site-worker` đặt `workers_dev: false`, nên chỉ truy cập được qua domain thật.

## Bước 10. Kiểm tra

```bash
curl -sI https://demo.tendomain.vn/            # 200, có header x-robots-tag: noindex
curl -s  https://demo.tendomain.vn/ | grep -E 'robots|Hello'
curl -sI https://tendomain.vn/                 # 200, trang chủ "Song Hỷ"
curl -sI https://www.tendomain.vn/             # 200, trang chào
curl -sI https://tendomain.vn/t/demo           # 200, trang hello (đường dẫn dự phòng)
curl -sI https://api.tendomain.vn/             # 404 (api là từ khoá dành riêng, nếu chưa bật Worker API)
curl -sI https://ab.tendomain.vn/              # 404 (mã quá ngắn)
curl -s  https://api.tendomain.vn/health       # {"ok":true,...} nếu đã deploy API
```

Mở thêm `https://demo.tendomain.vn` trên điện thoại (Safari iOS, Chrome Android, gửi link qua Zalo/Messenger rồi bấm mở)
và xem ổ khoá SSL hợp lệ. Nếu báo lỗi chứng chỉ, chờ Universal SSL cấp xong (Bước 5).

Theo dõi log thật: `npx wrangler tail songhy-site`.

---

## Chạy cục bộ (không cần tài khoản)

```bash
npm install
npm test
npm run typecheck
npm run dev:site    # http://localhost:8787 – D1/R2 giả lập trong .wrangler/state
npm run dev:api     # http://localhost:8788
```

Giả lập subdomain bằng header Host:

```bash
curl -i -H "Host: demo.hitechviet.vn"   http://127.0.0.1:8787/
curl -i -H "Host: songhy.hitechviet.vn" http://127.0.0.1:8787/t/demo
# Host khác (hitechviet.vn, www…) sẽ được passthrough tới origin thật vì PASSTHROUGH_NON_INVITATION = "true".
```

## Hành vi của site-worker ở giai đoạn 0

Biến: `ROOT_DOMAIN`, `PLATFORM_HOST` (tuỳ chọn), `PASSTHROUGH_NON_INVITATION` (`"true"`/`"false"`),
`EXTRA_RESERVED` (tuỳ chọn, phân tách bằng dấu phẩy). Khi `PASSTHROUGH_NON_INVITATION = "true"`,
mọi Host không phải thiệp và không phải `PLATFORM_HOST` được chuyển nguyên về origin (bảng dưới chỉ áp dụng
cho thiệp và `PLATFORM_HOST`). Bảng dưới là chế độ domain dành riêng (`"false"`):

| Request | Kết quả |
| --- | --- |
| `ROOT_DOMAIN/` hoặc `www.ROOT_DOMAIN/` | 200 – trang chủ "Song Hỷ" (không noindex) |
| `<mã>.ROOT_DOMAIN/` (mã hợp lệ) | 200 – "Hello từ thiệp <mã>", `<meta name="robots" content="noindex">` + `X-Robots-Tag: noindex` |
| `PLATFORM_HOST/` | 200 – trang chủ "Song Hỷ" (không noindex) |
| `PLATFORM_HOST/t/<mã>`, hoặc `ROOT_DOMAIN/t/<mã>` khi không có `PLATFORM_HOST` | Như trang thiệp (đường dẫn dự phòng, plan mục 4) |
| Mã sai, từ khoá dành riêng, subdomain nhiều cấp, Host lạ, đường dẫn lạ | 404 + noindex |
| Method khác GET/HEAD | 405 |

Quy tắc mã thiệp: `a–z`, `0–9`, `-`; dài 3–32; không bắt đầu/kết thúc bằng `-`, không có `--`;
không thuộc `RESERVED_SUBDOMAINS` (www, api, admin, app, mail, songhy, …) hay `EXTRA_RESERVED`.

---

## Checklist qua giai đoạn 0

- [x] Repo git, monorepo npm workspaces (`apps/site-worker`, `apps/api`, `apps/builder`, `packages/shared`)
- [x] Worker "hello" chạy cục bộ, test + typecheck xanh
Áp dụng cho `hitechviet.vn` (chế độ passthrough):

- [x] Domain `hitechviet.vn`, zone Cloudflare Active (account `88765c39…bf7bf`)
- [x] `wrangler login` thành công
- [x] Đã tạo D1 `songhy-db`, R2 `songhy-assets`, cập nhật `database_id`
- [x] Đặt `ROOT_DOMAIN`, `PLATFORM_HOST`, `PASSTHROUGH_NON_INVITATION`, route `*.hitechviet.vn/*`, deploy `songhy-site`
- [x] Bản ghi wildcard `*` proxied (người dùng tạo) – `demo`/`songhy.hitechviet.vn` đã resolve
- [x] Universal SSL phủ `*.hitechviet.vn` (curl HTTPS không `-k` thành công)
- [x] `https://hitechviet.vn` và `https://www.hitechviet.vn` vẫn là website tin tức như trước deploy
- [x] `https://songhy.hitechviet.vn` hiện trang chủ Song Hỷ; `/t/demo` hoạt động
- [x] `https://demo.hitechviet.vn` hiện "Hello từ thiệp demo" có `noindex` (header + meta)
- [ ] Mở `https://demo.hitechviet.vn` trên điện thoại (Safari iOS, Chrome Android, trong app Zalo/Messenger)

Runbook tổng quát (domain dành riêng):

- [ ] Đã mua domain
- [ ] Zone Cloudflare **Active** (nameserver đã đổi)
- [ ] Bản ghi `*`, `@`, `www` proxied
- [ ] Universal SSL đã cấp cho `tendomain.vn` và `*.tendomain.vn`
- [ ] Đã tạo D1, R2, cập nhật `database_id`
- [ ] Đã sửa `ROOT_DOMAIN`, bật routes, deploy `songhy-site`
- [ ] **Mở được `https://demo.tendomain.vn`** (ổ khoá hợp lệ, có `noindex`) trên máy tính và điện thoại
- [ ] `https://tendomain.vn` và `https://www.tendomain.vn` hiện trang chủ; `https://tendomain.vn/t/demo` hoạt động
