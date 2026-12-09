import { cloudflareTest } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

// Test chạy bên trong runtime workerd (Miniflare) với bindings lấy từ wrangler.jsonc
// (ROOT_DOMAIN, D1 và R2 giả lập cục bộ) – không cần tài khoản Cloudflare.
export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: './wrangler.jsonc' },
    }),
  ],
});
