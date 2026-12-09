import { app } from './app';
import { handleBuildBatch } from './build';
import type { BuildMessage, Env } from './env';

export default {
  fetch: app.fetch,
  /** Consumer Queue `songhy-build` (cùng Worker với API). */
  queue: (batch, env) => handleBuildBatch(batch, env),
} satisfies ExportedHandler<Env, BuildMessage>;
