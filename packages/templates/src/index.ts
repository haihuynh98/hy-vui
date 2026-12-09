/**
 * @wedding/templates – sinh trang thiệp tĩnh từ `InvitationData`.
 *
 * API công khai (giữ ổn định cho API/Queue consumer và wizard):
 * - `render(data, opts?)`  → chuỗi HTML hoàn chỉnh
 * - `listTemplates()`      → manifest các mẫu
 * - `sampleData(id?)`, `minimalData(id?)` → dữ liệu mẫu
 */
export { render, UnknownTemplateError } from './render';
export { listTemplates } from './themes';
export { sampleData, minimalData } from './sample';
export { escapeHtml } from './lib/html';
export { sanitizeMediaUrl, sanitizeLinkUrl } from './lib/url';
export { directionsUrl } from './components/schedule';
export type { RenderOptions, ThemeManifest, ThemePalette, SectionId } from './types';
