# Giai đoạn 0 – Chuẩn bị (runbook)

Mục tiêu: có domain, zone Cloudflare, wildcard DNS, Worker "hello" và repo.
**Điều kiện qua giai đoạn 0: mở được `https://test.<domain>` (có SSL hợp lệ) và thấy trang "Hello từ thiệp test".**

Phần code đã làm sẵn trong repo (chạy được hoàn toàn cục bộ, không cần tài khoản):

- `apps/site-worker` – Worker phục vụ thiệp (Hono). Đọc Host, tách subdomain theo `ROOT_DOMAIN`.
- `apps/api` – Worker API (Hono), mới có `GET /health`.
- `packages/shared` – type `InvitationStatus`, hàm `parseHost` / `isValidInvitationCode`.

Các bước bên dưới cần tài khoản Cloudflare và domain thật nên **người dùng phải tự làm**.
Trong toàn bộ tài liệu, thay `tendomain.vn` bằng domain bạn mua.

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
- Universal SSL **chỉ phủ wildcard cấp 1**: `test.tendomain.vn` có SSL, nhưng `a.test.tendomain.vn` thì không.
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
npx wrangler d1 create wedding-db
npx wrangler r2 bucket create wedding-assets
```

Lệnh `d1 create` in ra `database_id`. Mở `apps/site-worker/wrangler.jsonc` và thay
`"database_id": "00000000-0000-0000-0000-000000000000"` bằng id thật.

(Nếu tạm thời chưa muốn tạo, có thể comment khối `d1_databases` và `r2_buckets` trước khi deploy.)

## Bước 8. Sửa ROOT_DOMAIN và bật route

Trong `apps/site-worker/wrangler.jsonc`:

1. Đổi `"ROOT_DOMAIN": "example.vn"` → `"ROOT_DOMAIN": "tendomain.vn"`.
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
curl -sI https://test.tendomain.vn/            # 200, có header x-robots-tag: noindex
curl -s  https://test.tendomain.vn/ | grep -E 'robots|Hello'
curl -sI https://tendomain.vn/                 # 200, trang chào "Wedding Online"
curl -sI https://www.tendomain.vn/             # 200, trang chào
curl -sI https://tendomain.vn/t/test           # 200, trang hello (đường dẫn dự phòng)
curl -sI https://api.tendomain.vn/             # 404 (api là từ khoá dành riêng, nếu chưa bật Worker API)
curl -sI https://ab.tendomain.vn/              # 404 (mã quá ngắn)
curl -s  https://api.tendomain.vn/health       # {"ok":true,...} nếu đã deploy API
```

Mở thêm `https://test.tendomain.vn` trên điện thoại (Safari iOS, Chrome Android, gửi link qua Zalo/Messenger rồi bấm mở)
và xem ổ khoá SSL hợp lệ. Nếu báo lỗi chứng chỉ, chờ Universal SSL cấp xong (Bước 5).

Theo dõi log thật: `npx wrangler tail wedding-site`.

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
curl -i -H "Host: test.example.vn" http://127.0.0.1:8787/
curl -i -H "Host: example.vn"      http://127.0.0.1:8787/t/test
```

## Hành vi của site-worker ở giai đoạn 0

| Request | Kết quả |
| --- | --- |
| `ROOT_DOMAIN/` hoặc `www.ROOT_DOMAIN/` | 200 – trang chào "Wedding Online" (không noindex) |
| `<mã>.ROOT_DOMAIN/` (mã hợp lệ) | 200 – "Hello từ thiệp <mã>", `<meta name="robots" content="noindex">` + `X-Robots-Tag: noindex` |
| `ROOT_DOMAIN/t/<mã>` | Như trên (đường dẫn dự phòng, plan mục 4) |
| Mã sai, từ khoá dành riêng, subdomain nhiều cấp, Host lạ, đường dẫn lạ | 404 + noindex |
| Method khác GET/HEAD | 405 |

Quy tắc mã thiệp: `a–z`, `0–9`, `-`; dài 3–32; không bắt đầu/kết thúc bằng `-`, không có `--`;
không thuộc `RESERVED_SUBDOMAINS` (www, api, admin, app, mail, …).

---

## Checklist qua giai đoạn 0

- [x] Repo git, monorepo npm workspaces (`apps/site-worker`, `apps/api`, `apps/builder`, `packages/shared`)
- [x] Worker "hello" chạy cục bộ, test + typecheck xanh
- [ ] Đã mua domain
- [ ] Zone Cloudflare **Active** (nameserver đã đổi)
- [ ] Bản ghi `*`, `@`, `www` proxied
- [ ] Universal SSL đã cấp cho `tendomain.vn` và `*.tendomain.vn`
- [ ] `wrangler login` thành công
- [ ] Đã tạo D1 `wedding-db`, R2 `wedding-assets`, cập nhật `database_id`
- [ ] Đã sửa `ROOT_DOMAIN`, bật routes, deploy `wedding-site`
- [ ] **Mở được `https://test.tendomain.vn`** (ổ khoá hợp lệ, có `noindex`) trên máy tính và điện thoại
- [ ] `https://tendomain.vn` và `https://www.tendomain.vn` hiện trang chào; `https://tendomain.vn/t/test` hoạt động
