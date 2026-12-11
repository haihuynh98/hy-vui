import type { InvitationData } from '@wedding/shared';
import { names } from '../components/hero';
import { monogramInitials } from '../components/cover';
import { buildContext } from '../context';
import { fmtDate } from '../lib/datetime';
import { getTheme } from '../themes';
import type { OgFont, OgFrame, OgMotif, OgSpec, ThemeManifest } from '../types';

export { OG_HEIGHT, OG_WIDTH } from './size';

/** Font chữ 囍 (chỉ tải đúng một ký tự qua tham số `text=` của Google Fonts). */
export const HY_FONT: OgFont = { family: 'Noto Serif TC', weight: 700 };
export const HY_CHAR = '囍';

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

/** Spec dự phòng cho mẫu chưa khai báo `og` (không nên xảy ra – test bắt buộc mọi mẫu có). */
const FALLBACK_SPEC: OgSpec = {
  bg: 'bg',
  ink: 'ink',
  muted: 'muted',
  accent: 'accent',
  line: 'accent',
  frame: 'single',
  motif: 'none',
  kicker: 'Trân trọng kính mời',
  display: { family: 'Playfair Display', weight: 600 },
  body: { family: 'Be Vietnam Pro', weight: 400 },
};

export interface OgColors {
  bg: string;
  panel: string | null;
  ink: string;
  title: string;
  muted: string;
  accent: string;
  line: string;
  decor: string;
}

/** Mọi thứ cần để vẽ một ảnh OG – dữ liệu thuần (JSON được), không phụ thuộc canvas. */
export interface OgCardModel {
  themeId: string;
  paletteId: string;
  colors: OgColors;
  frame: OgFrame;
  motif: OgMotif;
  kicker: string;
  display: OgFont;
  body: OgFont;
  groom: string;
  bride: string;
  /** Chữ cái đầu tên gọi (dấu sáp, chữ lồng). */
  initials: { groom: string; bride: string };
  /** "Chủ Nhật · 20.12.2026" hoặc rỗng. */
  date: string;
  /** "Nhằm ngày 01 tháng Mười Một năm Bính Ngọ" hoặc rỗng. */
  lunar: string;
}

/** Màu từ spec: tên biến palette hoặc `#RRGGBB`; thiếu thì dùng `fallback`. */
export function resolveOgColor(ref: string | undefined, colors: Record<string, string>, fallback: string): string {
  if (!ref) return fallback;
  if (HEX_RE.test(ref)) return ref;
  const v = colors[ref];
  return v && HEX_RE.test(v) ? v : fallback;
}

/** Dựng model ảnh OG từ dữ liệu thiệp (mẫu + bảng màu đang chọn). */
export function ogCardModel(data: InvitationData): OgCardModel {
  const theme = getTheme(data.template);
  if (!theme) throw new Error(`Không có mẫu "${String(data.template)}"`);
  const manifest: ThemeManifest = theme.manifest;
  const spec = manifest.og ?? FALLBACK_SPEC;
  const palette = manifest.palettes.find((p) => p.id === data.palette) ?? manifest.palettes[0]!;
  const pc = palette.colors;
  const ink = resolveOgColor(spec.ink, pc, '#222222');
  const accent = resolveOgColor(spec.accent, pc, ink);
  const colors: OgColors = {
    bg: resolveOgColor(spec.bg, pc, '#FFFFFF'),
    panel: spec.panel ? resolveOgColor(spec.panel, pc, '#FFFFFF') : null,
    ink,
    title: resolveOgColor(spec.title, pc, ink),
    muted: resolveOgColor(spec.muted, pc, ink),
    accent,
    line: resolveOgColor(spec.line, pc, accent),
    decor: resolveOgColor(spec.decor, pc, accent),
  };
  const ctx = buildContext(data, manifest, {});
  const n = names(ctx);
  const ini = monogramInitials(ctx);
  return {
    themeId: manifest.id,
    paletteId: palette.id,
    colors,
    frame: spec.frame,
    motif: spec.motif,
    kicker: spec.kicker,
    display: spec.display,
    body: spec.body,
    groom: n.groom.trim(),
    bride: n.bride.trim(),
    initials: ini,
    date: ctx.date ? `${ctx.date.weekday} · ${fmtDate(ctx.date)}` : '',
    lunar: ctx.lunar ? `Nhằm ngày ${ctx.lunar}` : '',
  };
}

/** Một font cần nạp trước khi vẽ. `text` → chỉ xin đúng các ký tự đó (Google Fonts `text=`). */
export interface OgFontRequest {
  font: OgFont;
  text?: string;
}

/** Các font ảnh OG cần (theo model). */
export function ogFontRequests(model: OgCardModel): OgFontRequest[] {
  const out: OgFontRequest[] = [{ font: model.display }];
  if (model.body.family !== model.display.family || model.body.weight !== model.display.weight || !!model.body.italic !== !!model.display.italic) {
    out.push({ font: model.body });
  }
  if (model.motif === 'hy') out.push({ font: HY_FONT, text: HY_CHAR });
  return out;
}

/** URL Google Fonts css2 cho một font (một weight/kiểu). */
export function googleFontCssUrl(req: OgFontRequest): string {
  const fam = req.font.family.trim().replace(/\s+/g, '+');
  const text = req.text ? `&text=${encodeURIComponent(req.text)}` : '';
  return `https://fonts.googleapis.com/css2?family=${fam}:ital,wght@${req.font.italic ? 1 : 0},${req.font.weight}${text}&display=swap`;
}

/** Chuỗi `font` của canvas 2D. */
export function cssFont(f: OgFont, size: number): string {
  return `${f.italic ? 'italic ' : ''}${f.weight} ${Math.round(size)}px "${f.family}", Georgia, serif`;
}
