# Hỷ Vui

_Slug: `songhy`. Trang chủ: `https://hyvui.com`; thiệp: `https://<mã>.hyvui.com` (ví dụ `demo`)._

Nền tảng thiệp cưới online: chọn mẫu, nhập thông tin, bấm "Tạo thiệp" → trang thiệp tĩnh tại `<mã-thiệp>.<domain>`.
Kế hoạch: [`docs/plan.md`](docs/plan.md). Quy ước dự án: [`CLAUDE.md`](CLAUDE.md).
Hướng dẫn giai đoạn 0 (domain, DNS, deploy): [`docs/phase-0.md`](docs/phase-0.md).
Deploy tự động khi merge vào `main`: [`docs/deploy.md`](docs/deploy.md).

## Cấu trúc repo

```
apps/
  site-worker/     Worker phục vụ thiệp (Hono) – <mã>.<ROOT_DOMAIN>: tra D1, trả HTML/media từ R2 (songhy-site)
  api/             Worker API (Hono) – bản nháp, upload R2, OTP, publish → Queue build (songhy-api, api.<ROOT_DOMAIN>)
                   Migration D1: apps/api/migrations
  builder/         Trang công cụ tạo thiệp (placeholder, dựng ở giai đoạn 1)
packages/
  shared/          Types và hàm thuần dùng chung: hợp đồng InvitationData + validateInvitationData,
                   danh sách ngân hàng VietQR, parseHost, …
  templates/       Engine sinh trang thiệp (render(data) → 1 file HTML), 3 mẫu: toi-gian, truyen-thong, hoa-pastel
templates/         5 mẫu HTML tĩnh + ảnh chụp
docs/              plan.md, phase-0.md, phase-1-api.md (hợp đồng API giai đoạn 1)
```

Monorepo dùng npm workspaces, TypeScript, wrangler 4, vitest (api và site-worker chạy test trong runtime workerd
qua `@cloudflare/vitest-plugin`, D1/R2/Queue giả lập).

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
npm run db:migrate:remote -w @wedding/api      # apply migration D1 (local: db:migrate:local)
```

Chạy API cục bộ: `cp apps/api/.dev.vars.example apps/api/.dev.vars` (Turnstile test secret + OTP_PEPPER dev).
OTP in ra log của `wrangler dev` (`OTP_DELIVERY=log`). Chi tiết: [`docs/phase-1-api.md`](docs/phase-1-api.md).

Thử subdomain khi chạy cục bộ:

```bash
# wrangler dev ghi đè Host theo zone của route → dùng --local-upstream để giả lập một subdomain thiệp:
npx wrangler dev --port 8787 --local-upstream <mã>.hyvui.com   # trong apps/site-worker
curl -i http://127.0.0.1:8787/
```
