/**
 * @wedding/templates – sinh trang thiệp tĩnh từ `InvitationData`.
 *
 * API công khai (giữ ổn định cho API/Queue consumer và wizard):
 * - `render(data, opts?)`  → chuỗi HTML hoàn chỉnh
 * - `listTemplates()`      → manifest các mẫu
 * - `sampleData(id?)`, `minimalData(id?)` → dữ liệu mẫu
 *
 * Thêm mẫu mới: xem `THEMING.md`.
 */
export { render, UnknownTemplateError, scaleFontSizes } from './render';
export { listTemplates } from './themes';
export { sampleData, minimalData } from './sample';
export { escapeHtml } from './lib/html';
export { sanitizeMediaUrl, sanitizeLinkUrl } from './lib/url';
export { validateManifest, REQUIRED_PALETTE_VARS } from './lib/manifest';
export { directionsUrl } from './components/schedule';
export { COVER_VARIANTS, AMBIENT_EFFECTS } from './types';
export type {
  RenderOptions,
  ThemeManifest,
  ThemePalette,
  SectionId,
  CoverVariant,
  AmbientEffect,
  ThemeLayout,
} from './types';
