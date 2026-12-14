import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

// Test chạy trong runtime workerd (Miniflare): D1, R2, Queue giả lập cục bộ.
export default defineConfig(async () => {
  const migrations = await readD1Migrations('./migrations');
  return {
    plugins: [
      cloudflareTest({
        wrangler: { configPath: './wrangler.jsonc' },
        miniflare: {
          bindings: {
            TEST_MIGRATIONS: migrations,
            TURNSTILE_SECRET: '1x0000000000000000000000000000000AA',
            OTP_PEPPER: 'test-pepper',
            // Production gửi OTP qua Resend; test in OTP ra log để đọc lại.
            OTP_DELIVERY: 'log',
            ADMIN_TOKEN: 'test-admin-token-0123456789abcdefghij',
          },
        },
      }),
    ],
    test: { setupFiles: ['./test/apply-migrations.ts'] },
  };
});
