import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Dev: API (thật hoặc mock) chạy ở http://localhost:8788. Ảnh `/media/…` trong khung xem trước
// được proxy sang đó (production thì đổi thành `https://<mã>.hitechviet.vn/media/…`, xem VITE_MEDIA_ORIGIN).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/media': { target: process.env.MEDIA_PROXY_TARGET ?? 'http://localhost:8788', changeOrigin: true },
    },
  },
  build: {
    target: 'es2020',
    sourcemap: false,
    chunkSizeWarningLimit: 400,
  },
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
  },
});
