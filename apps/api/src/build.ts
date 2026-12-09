import { validateInvitationData } from '@wedding/shared';
import { render, UnknownTemplateError } from '@wedding/templates';
import type { BuildMessage, Env } from './env';
import { buildSystemData } from './drafts';

export type BuildResult =
  | { ok: true; skipped?: false }
  | { ok: true; skipped: true; reason: string }
  | { ok: false; error: string };

/** Khoá R2 của trang đã build. */
export function siteKey(code: string): string {
  return `sites/${code}/index.html`;
}

async function markFailed(env: Env, code: string, error: string): Promise<void> {
  await env.DB.prepare(
    `UPDATE invitations SET status = 'failed', build_error = ?2, updated_at = ?3 WHERE code = ?1 AND status = 'building'`,
  )
    .bind(code, error.slice(0, 2000), Date.now())
    .run();
}

/**
 * Sinh `sites/<mã>/index.html` cho một thiệp đang `building`.
 *
 * - Lỗi dữ liệu/mẫu (vĩnh viễn) → `failed` + `build_error`, trả `{ ok: false }` (không retry).
 * - Lỗi hạ tầng (D1/R2) → ném lỗi để Queue retry.
 * - Thiệp không ở trạng thái `building` → bỏ qua (idempotent khi message bị giao lại).
 */
export async function buildInvitation(env: Env, code: string): Promise<BuildResult> {
  const row = await env.DB.prepare(
    'SELECT code, status, plan, data_json, expires_at FROM invitations WHERE code = ?1',
  )
    .bind(code)
    .first<{ code: string; status: string; plan: 'free' | 'paid'; data_json: string; expires_at: number | null }>();
  if (!row) return { ok: true, skipped: true, reason: 'not_found' };
  if (row.status !== 'building') return { ok: true, skipped: true, reason: `status_${row.status}` };

  let userData: unknown;
  try {
    userData = JSON.parse(row.data_json);
  } catch {
    await markFailed(env, code, 'data_json không phải JSON hợp lệ');
    return { ok: false, error: 'invalid_json' };
  }
  const merged = buildSystemData(env, userData, code, row.plan, row.expires_at ?? Date.now());
  const v = validateInvitationData(merged);
  if (!v.ok) {
    const error = v.errors.join('; ');
    await markFailed(env, code, error);
    return { ok: false, error };
  }

  let html: string;
  try {
    html = render(v.data, { baseUrl: `https://${code}.${env.ROOT_DOMAIN}` });
  } catch (e) {
    const error = e instanceof UnknownTemplateError ? e.message : `Lỗi render: ${String(e)}`;
    await markFailed(env, code, error);
    return { ok: false, error };
  }

  await env.BUCKET.put(siteKey(code), html, {
    httpMetadata: { contentType: 'text/html; charset=utf-8' },
  });
  const now = Date.now();
  await env.DB.prepare(
    `UPDATE invitations
       SET status = 'active', build_error = NULL, updated_at = ?2, published_at = COALESCE(published_at, ?2)
     WHERE code = ?1 AND status = 'building'`,
  )
    .bind(code, now)
    .run();
  return { ok: true };
}

/** Số lần thử tối đa (khớp `max_retries` + 1 trong wrangler.jsonc). */
export const BUILD_MAX_ATTEMPTS = 4;

/** Queue consumer `songhy-build`. */
export async function handleBuildBatch(batch: MessageBatch<BuildMessage>, env: Env): Promise<void> {
  for (const msg of batch.messages) {
    const code = msg.body?.code;
    if (typeof code !== 'string') {
      msg.ack();
      continue;
    }
    try {
      await buildInvitation(env, code);
      msg.ack();
    } catch (e) {
      console.error(`[build] ${code} lần ${msg.attempts} lỗi:`, e);
      if (msg.attempts >= BUILD_MAX_ATTEMPTS) {
        await markFailed(env, code, `Lỗi hệ thống khi build: ${String(e)}`).catch(() => {});
        msg.ack();
      } else {
        msg.retry({ delaySeconds: 5 * msg.attempts });
      }
    }
  }
}
