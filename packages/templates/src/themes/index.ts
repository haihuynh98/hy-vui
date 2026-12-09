import type { Theme, ThemeManifest } from '../types';
import { hoaPastel } from './hoa-pastel/theme';
import { toiGian } from './toi-gian/theme';
import { truyenThong } from './truyen-thong/theme';

/** Đăng ký mẫu. Thêm mẫu mới: tạo thư mục `themes/<id>/` (manifest.json + theme.ts) rồi thêm vào đây. */
const THEMES: readonly Theme[] = [toiGian, truyenThong, hoaPastel];

const BY_ID = new Map(THEMES.map((t) => [t.manifest.id, t]));

export function getTheme(id: string): Theme | undefined {
  return BY_ID.get(id);
}

/** Manifest của mọi mẫu (bản sao, sửa không ảnh hưởng registry). */
export function listTemplates(): ThemeManifest[] {
  return THEMES.map((t) => structuredCloneSafe(t.manifest));
}

function structuredCloneSafe<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}
