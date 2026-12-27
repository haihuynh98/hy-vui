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
export { COVER_VARIANTS, AMBIENT_EFFECTS, OG_FRAMES, OG_MOTIFS, DEFAULT_PLATFORM_URL } from './types';
export {
  ogCardModel,
  ogFontRequests,
  googleFontCssUrl,
  cssFont,
  resolveOgColor,
  OG_WIDTH,
  OG_HEIGHT,
  type OgCardModel,
  type OgColors,
  type OgFontRequest,
} from './og/model';
export { drawOgCard, type OgCanvas } from './og/draw';
export {
  cardModel,
  cardText,
  drawCard,
  CARD_HEIGHT,
  CARD_KINDS,
  CARD_WIDTH,
  type CardCanvas,
  type CardKind,
  type CardModel,
  type CardPhoto,
  type CardQr,
} from './og/card';
export { fitTitle, fitSize, ellipsize, wrapText, type MeasureFn, type TitleFit } from './og/fit';
export type {
  RenderOptions,
  ThemeManifest,
  ThemePalette,
  SectionId,
  CoverVariant,
  AmbientEffect,
  ThemeLayout,
  OgSpec,
  OgFont,
  OgFrame,
  OgMotif,
} from './types';
