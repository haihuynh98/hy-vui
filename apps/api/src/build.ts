import { validateInvitationData } from '@wedding/shared';
import { render, UnknownTemplateError } from '@wedding/templates';
import type { BuildMessage, Env } from './env';
import { buildSystemData, publishedUrl } from './drafts';
import { notifyPublished } from './notify';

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

const INVALID_JSON = 'data_json không phải JSON hợp lệ';

interface SiteRow {
  code: string;
  plan: 'free' | 'paid';
  data_json: string;
  expires_at: number | null;
  slug: string | null;
}

/** Dữ liệu D1 → HTML (ghép trường hệ thống, validate, render). Không ghi gì. */
export function renderSite(env: Env, row: SiteRow): { ok: true; html: string } | { ok: false; error: string } {
  let userData: unknown;
  try {
    userData = JSON.parse(row.data_json);
  } catch {
    return { ok: false, error: INVALID_JSON };
  }
  const merged = buildSystemData(env, userData, row.code, row.plan, row.expires_at ?? Date.now());
  const v = validateInvitationData(merged);
  if (!v.ok) return { ok: false, error: v.errors.join('; ') };
  try {
    return { ok: true, html: render(v.data, { baseUrl: publishedUrl(env, row.code, row.slug) }) };
  } catch (e) {
    return { ok: false, error: e instanceof UnknownTemplateError ? e.message : `Lỗi render: ${String(e)}` };
  }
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
    'SELECT code, slug, status, plan, template, data_json, expires_at, published_at FROM invitations WHERE code = ?1',
  )
    .bind(code)
    .first<SiteRow & { status: string; template: string; published_at: number | null }>();
  if (!row) return { ok: true, skipped: true, reason: 'not_found' };
  if (row.status !== 'building') return { ok: true, skipped: true, reason: `status_${row.status}` };

  const r = renderSite(env, row);
  if (!r.ok) {
    await markFailed(env, code, r.error);
    return { ok: false, error: r.error === INVALID_JSON ? 'invalid_json' : r.error };
  }
  await env.BUCKET.put(siteKey(code), r.html, {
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
  if (row.published_at === null) {
    let data: unknown = null;
    try {
      data = JSON.parse(row.data_json);
    } catch {
      // đã parse được trong renderSite – không xảy ra
    }
    await notifyPublished(env, { code, slug: row.slug, plan: row.plan, template: row.template, expiresAt: row.expires_at, data });
  }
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
      if (msg.body.rebuild) {
        const r = await rebuildInvitation(env, code);
        if (!r.ok) console.error(`[build] build lại ${code} lỗi: ${r.error}`);
      } else {
        await buildInvitation(env, code);
      }
      msg.ack();
    } catch (e) {
      console.error(`[build] ${code} lần ${msg.attempts} lỗi:`, e);
      if (msg.attempts >= BUILD_MAX_ATTEMPTS) {
        if (!msg.body.rebuild) await markFailed(env, code, `Lỗi hệ thống khi build: ${String(e)}`).catch(() => {});
        msg.ack();
      } else {
        msg.retry({ delaySeconds: 5 * msg.attempts });
      }
    }
  }
}

export type RebuildResult =
  | { code: string; ok: true; bytes: number; written: boolean }
  | { code: string; ok: false; error: string };

/**
 * Build lại HTML của thiệp ĐÃ publish (`active`) – ví dụ sau khi bật GA4 hay sửa template.
 * Không đổi trạng thái, không đánh `failed`: dữ liệu lỗi chỉ được báo lại, HTML cũ giữ nguyên.
 * `dryRun` → chỉ render và báo kích thước, không ghi R2.
 */
export async function rebuildInvitation(env: Env, code: string, dryRun = false): Promise<RebuildResult> {
  const row = await env.DB.prepare('SELECT code, slug, status, plan, data_json, expires_at FROM invitations WHERE code = ?1')
    .bind(code)
    .first<SiteRow & { status: string }>();
  if (!row) return { code, ok: false, error: 'not_found' };
  if (row.status !== 'active') return { code, ok: false, error: `status_${row.status}` };
  const r = renderSite(env, row);
  if (!r.ok) return { code, ok: false, error: r.error };
  const bytes = new TextEncoder().encode(r.html).length;
  if (!dryRun) {
    await env.BUCKET.put(siteKey(code), r.html, { httpMetadata: { contentType: 'text/html; charset=utf-8' } });
    await env.DB.prepare('UPDATE invitations SET updated_at = ?2 WHERE code = ?1').bind(code, Date.now()).run();
  }
  return { code, ok: true, bytes, written: !dryRun };
}
