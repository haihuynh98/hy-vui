/** Lưu `{code, editToken}` của bản nháp gần nhất. localStorage có thể bị chặn (Safari riêng tư, WebView) → try/catch. */
import type { DraftAuth } from './api';

const KEY = 'songhy:draft';

export function loadDraftAuth(): DraftAuth | null {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<DraftAuth>;
    return typeof v.code === 'string' && typeof v.editToken === 'string' ? { code: v.code, editToken: v.editToken } : null;
  } catch {
    return null;
  }
}

export function saveDraftAuth(auth: DraftAuth): void {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(auth));
  } catch {
    /* bỏ qua: người dùng vẫn còn link bí mật */
  }
}

export function clearDraftAuth(): void {
  try {
    globalThis.localStorage?.removeItem(KEY);
  } catch {
    /* bỏ qua */
  }
}

/** Link bí mật mở lại bản nháp (token ở fragment, không lên server log). */
export function editLink(origin: string, auth: DraftAuth): string {
  return `${origin}/edit/${auth.code}#${auth.editToken}`;
}
