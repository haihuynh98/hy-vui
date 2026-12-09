import { Hono } from 'hono';

/** Bindings của Worker API (khớp với wrangler.jsonc). */
export interface Env {
  ROOT_DOMAIN: string;
}

export const app = new Hono<{ Bindings: Env }>();

/** Kiểm tra sống – dùng cho uptime monitor và kiểm tra sau deploy. */
app.get('/health', (c) =>
  c.json({ ok: true, service: 'wedding-api', time: new Date().toISOString() }),
);

app.notFound((c) => c.json({ ok: false, error: 'not_found' }, 404));
