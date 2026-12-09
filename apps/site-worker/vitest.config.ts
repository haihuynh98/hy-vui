import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

// Test chạy bên trong runtime workerd (Miniflare) với bindings lấy từ wrangler.jsonc
// (ROOT_DOMAIN, D1 và R2 giả lập cục bộ) – không cần tài khoản Cloudflare.
// Schema D1 dùng chung với API: apps/api/migrations.
export default defineConfig(async () => {
  const migrations = await readD1Migrations('../api/migrations');
  return {
    plugins: [
      cloudflareTest({
        wrangler: { configPath: './wrangler.jsonc' },
        miniflare: { bindings: { TEST_MIGRATIONS: migrations } },
      }),
    ],
    test: { setupFiles: ['./test/apply-migrations.ts'] },
  };
});
