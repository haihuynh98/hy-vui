# apps/builder – trang công cụ tạo thiệp Song Hỷ

Vite + React SPA (tiếng Việt, mobile-first). Deploy thành Worker `songhy-web` (chỉ static assets) tại
`songhy.hitechviet.vn`. Gọi API theo hợp đồng `docs/phase-1-api.md`.

```bash
npm run mock -w @wedding/builder   # mock API theo hợp đồng ở http://localhost:8788 (OTP luôn là 123456)
npm run dev:builder                # http://localhost:5173 (proxy /media → :8788 cho khung xem trước)
npm run build:builder              # dist/
npm run deploy:builder             # build + wrangler deploy (chỉ master chạy)
```

- Route: `/` trang chủ, `/tao[?mau=<id>]` wizard, `/edit/<mã>#<editToken>` mở lại bản nháp, `/chinh-sach`.
- Biến môi trường (công khai): `VITE_API_BASE`, `VITE_TURNSTILE_SITE_KEY`, `VITE_MEDIA_ORIGIN`, `VITE_SITE_DOMAIN`
  – xem `.env.development` / `.env.production`.
- Nén ảnh: `src/lib/image.ts` (WebP ~0.8, cạnh dài 1920/1600, mục tiêu < 500 KB, fallback JPEG).
- Thư viện nhạc: `MUSIC_LIBRARY` trong `src/wizard/steps/StepThanks.tsx` (hiện 1 bài CC BY từ sampleData).
