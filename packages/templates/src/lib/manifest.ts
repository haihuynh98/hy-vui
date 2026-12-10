import { AMBIENT_EFFECTS, COVER_VARIANTS, type SectionId, type ThemeManifest } from '../types';

const SECTION_IDS: readonly SectionId[] = [
  'cover',
  'hero',
  'countdown',
  'calendar',
  'invitation',
  'schedule',
  'sessions',
  'gallery',
  'gift',
  'thanks',
  'music',
];

/** Biến màu mọi palette phải có (BASE_CSS dùng trực tiếp). */
export const REQUIRED_PALETTE_VARS = ['bg', 'ink', 'muted', 'ph'] as const;

/**
 * Kiểm tra manifest của một mẫu. Trả danh sách lỗi (rỗng = hợp lệ).
 * Test `manifest.test.ts` chạy hàm này cho MỌI mẫu đã đăng ký.
 */
export function validateManifest(m: ThemeManifest): string[] {
  const errs: string[] = [];
  const id = m?.id;
  if (typeof id !== 'string' || !/^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/.test(id)) errs.push('id: dạng a-z0-9-');
  if (!m.name || typeof m.name !== 'string') errs.push('name: bắt buộc');
  if (!m.description || typeof m.description !== 'string') errs.push('description: bắt buộc');
  if (typeof m.order !== 'number' || !Number.isFinite(m.order)) errs.push('order: phải là số');
  if (!m.cover || !COVER_VARIANTS.includes(m.cover.variant)) errs.push(`cover.variant: một trong ${COVER_VARIANTS.join(', ')}`);
  if (!AMBIENT_EFFECTS.includes(m.ambient)) errs.push(`ambient: một trong ${AMBIENT_EFFECTS.join(', ')}`);
  if (m.layout !== undefined && m.layout !== 'single' && m.layout !== 'split') errs.push('layout: single hoặc split');
  if (!Array.isArray(m.fonts) || !m.fonts.length || !m.fonts.every((f) => typeof f === 'string' && f.trim())) {
    errs.push('fonts: danh sách tên font, ít nhất 1');
  }
  if (!Array.isArray(m.sections) || !m.sections.length) errs.push('sections: bắt buộc');
  else {
    for (const s of m.sections) if (!SECTION_IDS.includes(s)) errs.push(`sections: "${s}" không hợp lệ`);
    if (new Set(m.sections).size !== m.sections.length) errs.push('sections: bị trùng');
    for (const must of ['cover', 'hero', 'invitation', 'gift'] as const) {
      if (!m.sections.includes(must)) errs.push(`sections: thiếu "${must}"`);
    }
  }
  if (!m.maxImages || !(m.maxImages.sessions >= 0) || !(m.maxImages.gallery >= 0) || 1 + m.maxImages.sessions + m.maxImages.gallery > 30) {
    errs.push('maxImages: sessions + gallery + 1 ≤ 30');
  }
  if (!Array.isArray(m.palettes) || !m.palettes.length) errs.push('palettes: ít nhất 1');
  else {
    const keys0 = Object.keys(m.palettes[0]!.colors ?? {}).sort().join(',');
    const pids = new Set<string>();
    for (const p of m.palettes) {
      if (!/^[a-z0-9-]{1,40}$/.test(p.id ?? '')) errs.push(`palettes: id "${p.id}" không hợp lệ`);
      if (pids.has(p.id)) errs.push(`palettes: id "${p.id}" bị trùng`);
      pids.add(p.id);
      if (!p.name) errs.push(`palettes.${p.id}: thiếu name`);
      for (const [k, v] of Object.entries(p.colors ?? {})) {
        if (!/^[a-z][a-z0-9-]{0,30}$/.test(k)) errs.push(`palettes.${p.id}: tên biến "${k}" không hợp lệ`);
        if (!/^#[0-9a-fA-F]{6}$/.test(v)) errs.push(`palettes.${p.id}.${k}: màu dạng #RRGGBB`);
      }
      for (const r of REQUIRED_PALETTE_VARS) if (!(r in (p.colors ?? {}))) errs.push(`palettes.${p.id}: thiếu biến "${r}"`);
      if (Object.keys(p.colors ?? {}).sort().join(',') !== keys0) errs.push(`palettes.${p.id}: bộ biến khác palette đầu`);
    }
  }
  return errs;
}
