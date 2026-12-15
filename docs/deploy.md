# Deploy tự động (GitHub Actions)

Mỗi commit vào `main` (kể cả khi merge PR) chạy workflow `.github/workflows/deploy.yml`:

1. `npm run typecheck` + `npm test` (lỗi là dừng, không deploy).
2. `wrangler d1 migrations apply songhy-db --remote` (chỉ chạy migration mới).
3. Deploy `songhy-api` → `songhy-site` → `songhy-web` (builder build với `apps/builder/.env.production`).

Chạy lại tay: tab **Actions → Deploy production → Run workflow**.

Secret của Worker (`TURNSTILE_SECRET`, `OTP_PEPPER`, `RESEND_API_KEY`, `GA4_MEASUREMENT_ID`,
`ADMIN_TOKEN`, `TELEGRAM_*`) đã nằm trên Cloudflare, `wrangler deploy` giữ nguyên, không cần đưa vào GitHub.
Biến trong `vars` của `wrangler.jsonc` thì ghi đè mỗi lần deploy, nên sửa ở file chứ không sửa trên dashboard.

## Thiết lập một lần: Cloudflare API token

1. Vào https://dash.cloudflare.com/profile/api-tokens → **Create Token** → mẫu **Edit Cloudflare Workers** → *Use template*.
2. Thêm quyền (nút *+ Add more*):
   - Account · **D1** · Edit
   - Account · **Queues** · Edit
   - Zone · **DNS** · Edit (Custom Domain `hyvui.com`, `api.hyvui.com`)
3. **Account Resources:** Include → account chứa hyvui.com (id `88765c39…`).
   **Zone Resources:** Include → Specific zone → `hyvui.com`, thêm dòng nữa cho `hitechviet.vn` (route chuyển hướng domain cũ).
4. Continue → Create Token → copy token (chỉ hiện một lần).
5. GitHub repo → **Settings → Secrets and variables → Actions → New repository secret**:
   tên `CLOUDFLARE_API_TOKEN`, dán token.

Không cần `CLOUDFLARE_ACCOUNT_ID`: `account_id` đã ghi trong cả ba `wrangler.jsonc`.

## Lưu ý

- Merge vào `main` = lên production. PR có migration (vd PR #5) sẽ được migrate rồi mới deploy site-worker,
  nên chỉ merge khi đã sẵn sàng phát hành.
- Deploy tay từ máy Mac (`npm run deploy:*`) vẫn dùng được như cũ.
