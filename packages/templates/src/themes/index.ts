import type { Theme, ThemeManifest } from '../types';
import * as REGISTRY from './registry';

/**
 * Đăng ký mẫu: tạo thư mục `themes/<id>/` (manifest.json + theme.ts) rồi thêm MỘT dòng vào
 * `registry.ts`. Không cần sửa file này. Thứ tự: mẫu mới (`isNew`) đứng đầu, mẫu ra
 * sau cùng trước tiên; rồi các mẫu còn lại theo `manifest.order` tăng dần.
 */
function byLibraryOrder({ manifest: a }: Theme, { manifest: b }: Theme): number {
  if (!!a.isNew !== !!b.isNew) return a.isNew ? -1 : 1;
  return (a.isNew ? b.order - a.order : a.order - b.order) || a.id.localeCompare(b.id);
}

const THEMES: readonly Theme[] = (Object.values(REGISTRY) as Theme[])
  .filter((t) => t && typeof t === 'object' && t.manifest)
  .sort(byLibraryOrder);

const BY_ID = new Map(THEMES.map((t) => [t.manifest.id, t]));

export function getTheme(id: string): Theme | undefined {
  return BY_ID.get(id);
}

/** Theme đầy đủ (manifest + css + hàm render) – dùng cho test. */
export function allThemes(): readonly Theme[] {
  return THEMES;
}

/** Manifest của mọi mẫu (bản sao, sửa không ảnh hưởng registry). */
export function listTemplates(): ThemeManifest[] {
  return THEMES.map((t) => structuredCloneSafe(t.manifest));
}

function structuredCloneSafe<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}
