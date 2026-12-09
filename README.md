# Song Hỷ

_Slug: `songhy`. Trang chủ: `https://songhy.hitechviet.vn`; thiệp: `https://<mã>.hitechviet.vn` (ví dụ `demo`)._

Nền tảng thiệp cưới online: chọn mẫu, nhập thông tin, bấm "Tạo thiệp" → trang thiệp tĩnh tại `<mã-thiệp>.<domain>`.
Kế hoạch: [`docs/plan.md`](docs/plan.md). Quy ước dự án: [`CLAUDE.md`](CLAUDE.md).
Hướng dẫn giai đoạn 0 (domain, DNS, deploy): [`docs/phase-0.md`](docs/phase-0.md).

## Cấu trúc repo

```
apps/
  site-worker/     Worker phục vụ thiệp (Hono) – <mã>.<ROOT_DOMAIN> và <PLATFORM_HOST>/t/<mã> (songhy-site)
  api/             Worker API (Hono) – hiện có GET /health (songhy-api)
  builder/         Trang công cụ tạo thiệp (placeholder, dựng ở giai đoạn 1)
packages/
  shared/          Types và hàm thuần dùng chung: hợp đồng InvitationData + validateInvitationData,
                   danh sách ngân hàng VietQR, parseHost, …
  templates/       Engine sinh trang thiệp (render(data) → 1 file HTML), 3 mẫu: toi-gian, truyen-thong, hoa-pastel
templates/         5 mẫu HTML tĩnh + ảnh chụp
docs/              plan.md, phase-0.md
```

Monorepo dùng npm workspaces, TypeScript, wrangler 4, vitest (site-worker chạy test trong runtime workerd
qua `@cloudflare/vitest-plugin`).

## Lệnh

Yêu cầu Node.js ≥ 20.

```bash
npm install
npm test             # test mọi workspace
npm run typecheck    # tsc --noEmit mọi workspace
npm run dev:site     # site-worker tại http://localhost:8787
npm run dev:api      # api tại http://localhost:8788
npm run render:sample -w @wedding/templates   # xuất thiệp mẫu ra packages/templates/dist-sample/
npm run deploy:site  # cần wrangler login + domain thật (xem docs/phase-0.md)
npm run deploy:api
```

Thử subdomain khi chạy cục bộ:

```bash
curl -i -H "Host: demo.hitechviet.vn" http://127.0.0.1:8787/
```
