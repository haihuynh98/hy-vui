import { app } from './app';
import { handleBuildBatch } from './build';
import type { BuildMessage, Env } from './env';
import { sendDailySummary } from './notify';

export default {
  fetch: app.fetch,
  /** Consumer Queue `songhy-build` (cùng Worker với API). */
  queue: (batch, env) => handleBuildBatch(batch, env),
  /** Cron 01:00 UTC = 8:00 sáng giờ Việt Nam: tổng kết ngày hôm qua qua Telegram. */
  scheduled: (_event, env, ctx) => {
    ctx.waitUntil(sendDailySummary(env));
  },
} satisfies ExportedHandler<Env, BuildMessage>;
