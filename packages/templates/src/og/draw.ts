/**
 * Vẽ ảnh chia sẻ (og:image) 1200×630 bằng Canvas 2D API – một hàm dùng chung cho trình duyệt
 * (builder, `<canvas>`/`OffscreenCanvas`) và Node (`@napi-rs/canvas`, script seed + test).
 *
 * Mọi hoạ tiết là hình học đơn giản tự vẽ (khung, sao, cánh hoa, lá, lỗ phim, dấu sáp…).
 * Font phải được nạp TRƯỚC khi gọi (xem `ogFontRequests`): trình duyệt dùng Google Fonts,
 * Node đăng ký file TTF tải về.
 */
import { ellipsize, fitSize, fitTitle, type MeasureFn } from './fit';
import { cssFont, HY_CHAR, HY_FONT, type OgCardModel } from './model';
import { OG_HEIGHT as H, OG_WIDTH as W } from './size';
import type { OgFont } from '../types';

/** Phần Canvas 2D mà hàm vẽ cần – `CanvasRenderingContext2D` và `SKRSContext2D` đều khớp. */
export interface OgCanvas {
  fillStyle: unknown;
  strokeStyle: unknown;
  lineWidth: number;
  lineCap: unknown;
  font: string;
  textAlign: unknown;
  textBaseline: unknown;
  globalAlpha: number;
  letterSpacing?: string;
  save(): void;
  restore(): void;
  translate(x: number, y: number): void;
  rotate(a: number): void;
  fillRect(x: number, y: number, w: number, h: number): void;
  strokeRect(x: number, y: number, w: number, h: number): void;
  beginPath(): void;
  closePath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  quadraticCurveTo(cx: number, cy: number, x: number, y: number): void;
  arc(x: number, y: number, r: number, a0: number, a1: number, ccw?: boolean): void;
  ellipse(x: number, y: number, rx: number, ry: number, rot: number, a0: number, a1: number): void;
  fill(): void;
  stroke(): void;
  fillText(text: string, x: number, y: number): void;
  measureText(text: string): { width: number };
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export const TAU = Math.PI * 2;

export function inset(b: Box, dx: number, dy = dx): Box {
  return { x: b.x + dx, y: b.y + dy, w: b.w - 2 * dx, h: b.h - 2 * dy };
}

export function upper(s: string, f: OgFont): string {
  return f.upper ? s.toLocaleUpperCase('vi') : s;
}

export function setSpacing(c: OgCanvas, px: number): void {
  if ('letterSpacing' in c) c.letterSpacing = `${px}px`;
}

export function measurer(c: OgCanvas, f: OgFont, spacing = 0): MeasureFn {
  return (text, size) => {
    c.font = cssFont(f, size);
    setSpacing(c, spacing * (size / 100));
    const w = c.measureText(text).width;
    setSpacing(c, 0);
    return w;
  };
}

/** Đường tròn đặc. */
export function dot(c: OgCanvas, x: number, y: number, r: number): void {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}

/** Hình thoi nhỏ (hoạ tiết phân cách, góc khung). */
export function diamond(c: OgCanvas, x: number, y: number, r: number): void {
  c.beginPath();
  c.moveTo(x, y - r);
  c.lineTo(x + r, y);
  c.lineTo(x, y + r);
  c.lineTo(x - r, y);
  c.closePath();
  c.fill();
}

export function line(c: OgCanvas, x1: number, y1: number, x2: number, y2: number): void {
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
}

/** Bộ sinh số giả ngẫu nhiên cố định – cùng input → cùng ảnh. */
export function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// --- Khung ----------------------------------------------------------------------------------

export function drawFrame(c: OgCanvas, m: Pick<OgCardModel, 'colors' | 'frame'>, area: Box): number {
  c.strokeStyle = m.colors.line;
  c.fillStyle = m.colors.line;
  switch (m.frame) {
    case 'single': {
      c.lineWidth = 2;
      const b = inset(area, 22);
      c.strokeRect(b.x, b.y, b.w, b.h);
      return 22;
    }
    case 'double':
    case 'ornament': {
      c.lineWidth = 4;
      const o = inset(area, 18);
      c.strokeRect(o.x, o.y, o.w, o.h);
      c.lineWidth = 1.5;
      const i = inset(area, 30);
      c.strokeRect(i.x, i.y, i.w, i.h);
      if (m.frame === 'ornament') {
        // Góc: ô vuông nhỏ nối hai đường khung + hình thoi.
        for (const [x, y] of [
          [i.x, i.y],
          [i.x + i.w, i.y],
          [i.x, i.y + i.h],
          [i.x + i.w, i.y + i.h],
        ] as const) {
          diamond(c, x, y, 9);
          const sx = x < area.x + area.w / 2 ? 1 : -1;
          const sy = y < area.y + area.h / 2 ? 1 : -1;
          c.lineWidth = 1.5;
          c.strokeRect(Math.min(x, x + sx * 26), Math.min(y, y + sy * 26), 26, 26);
        }
      }
      return 30;
    }
    default:
      return 0;
  }
}

// --- Hoạ tiết -------------------------------------------------------------------------------

export function petalFlower(c: OgCanvas, x: number, y: number, r: number, rot: number, petal: string, center: string): void {
  c.fillStyle = petal;
  for (let k = 0; k < 5; k++) {
    const a = rot + (k * TAU) / 5;
    c.beginPath();
    c.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.55, r * 0.32, a, 0, TAU);
    c.fill();
  }
  c.fillStyle = center;
  dot(c, x, y, r * 0.18);
}

export function leaf(c: OgCanvas, x: number, y: number, len: number, angle: number, color: string): void {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(len * 0.5, -len * 0.32, len, 0);
  c.quadraticCurveTo(len * 0.5, len * 0.32, 0, 0);
  c.fill();
  c.restore();
}

/** Nhánh lá cong từ một góc. `dir` = hướng (radian) của nhánh. */
export function branch(c: OgCanvas, x: number, y: number, dir: number, len: number, color: string, berry: string): void {
  c.save();
  c.translate(x, y);
  c.rotate(dir);
  c.strokeStyle = color;
  c.lineWidth = 2.5;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(len * 0.5, -len * 0.18, len, 0);
  c.stroke();
  for (let k = 1; k <= 5; k++) {
    const t = k / 6;
    const px = len * t;
    const py = -len * 0.18 * 2 * t * (1 - t) * 2 * 0.5;
    const size = 30 - k * 2.5;
    leaf(c, px, py, size, -0.9, color);
    leaf(c, px, py, size, 0.9, color);
  }
  c.fillStyle = berry;
  dot(c, len + 6, 0, 5);
  c.restore();
}

export function sealShape(c: OgCanvas, x: number, y: number, r: number): void {
  c.beginPath();
  const n = 28;
  for (let k = 0; k <= n; k++) {
    const a = (k / n) * TAU;
    const rr = r * (k % 2 ? 0.94 : 1);
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (k === 0) c.moveTo(px, py);
    else c.lineTo(px, py);
  }
  c.closePath();
  c.fill();
}

/**
 * Nền + hoạ tiết phía sau chữ. Trả vùng nội dung (chữ) và bề rộng tối đa của dòng tên
 * (có thể rộng hơn vùng chữ, đè lên hoạ tiết mờ hai bên khi tên rất dài).
 */
function drawBackground(c: OgCanvas, m: OgCardModel): Box & { titleW: number } {
  const col = m.colors;
  c.fillStyle = col.bg;
  c.fillRect(0, 0, W, H);

  let area: Box = { x: 0, y: 0, w: W, h: H };

  // Hoạ tiết nền (trước tấm thiệp)
  if (m.motif === 'stars') {
    const r = rng(20261220);
    c.fillStyle = col.accent;
    for (let k = 0; k < 90; k++) {
      const x = r() * W;
      const y = r() * H;
      const big = r() > 0.9;
      c.globalAlpha = 0.25 + r() * 0.6;
      if (big) {
        // sao 4 cánh
        const s = 5 + r() * 4;
        c.beginPath();
        c.moveTo(x, y - s * 1.6);
        c.quadraticCurveTo(x, y, x + s * 1.6, y);
        c.quadraticCurveTo(x, y, x, y + s * 1.6);
        c.quadraticCurveTo(x, y, x - s * 1.6, y);
        c.quadraticCurveTo(x, y, x, y - s * 1.6);
        c.fill();
      } else dot(c, x, y, 0.8 + r() * 1.6);
    }
    c.globalAlpha = 1;
    // Trăng khuyết
    c.fillStyle = col.accent;
    dot(c, 1060, 128, 34);
    c.fillStyle = col.bg;
    dot(c, 1076, 116, 30);
  }

  if (m.motif === 'film') {
    // Dải lỗ phim trên/dưới
    c.fillStyle = col.ink;
    c.globalAlpha = 0.85;
    for (let x = 18; x < W; x += 52) {
      for (const y of [18, H - 18 - 22]) {
        c.beginPath();
        roundRectPath(c, x, y, 30, 22, 5);
        c.fill();
      }
    }
    c.globalAlpha = 0.28;
    c.strokeStyle = col.ink;
    c.lineWidth = 1.5;
    line(c, 0, 58, W, 58);
    line(c, 0, H - 58, W, H - 58);
    c.globalAlpha = 1;
  }

  if (col.panel) {
    area = inset(area, 38, 34);
    c.fillStyle = col.panel;
    c.fillRect(area.x, area.y, area.w, area.h);
  }

  if (m.motif === 'split') {
    c.fillStyle = col.accent;
    c.fillRect(0, 0, 420, H);
    c.strokeStyle = col.decor;
    c.globalAlpha = 0.5;
    c.lineWidth = 1.5;
    c.strokeRect(26, 26, 420 - 52, H - 52);
    c.globalAlpha = 1;
    c.fillStyle = col.decor;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = cssFont(m.display, 150);
    c.fillText(m.initials.groom, 210, 205);
    c.font = cssFont({ ...m.display, italic: true }, 64);
    c.fillText('&', 210, 318);
    c.font = cssFont(m.display, 150);
    c.fillText(m.initials.bride, 210, 430);
  }

  const fi = drawFrame(c, m, area);

  if (m.motif === 'hy') {
    // 囍 mờ hai bên
    c.fillStyle = col.accent;
    c.globalAlpha = 0.1;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = cssFont(HY_FONT, 220);
    c.fillText(HY_CHAR, 165, H / 2 + 6);
    c.fillText(HY_CHAR, W - 165, H / 2 + 6);
    c.globalAlpha = 1;
  }

  if (m.motif === 'petals') {
    const p = col.decor;
    const leafC = col.accent;
    leaf(c, 90, 150, 60, 1.2, leafC);
    leaf(c, 150, 92, 60, 0.35, leafC);
    petalFlower(c, 96, 96, 54, 0.3, p, leafC);
    petalFlower(c, 178, 70, 30, 1.1, p, leafC);
    petalFlower(c, 70, 182, 26, 0.6, p, leafC);
    leaf(c, W - 90, H - 150, 60, -1.95, leafC);
    leaf(c, W - 150, H - 92, 60, Math.PI + 0.35, leafC);
    petalFlower(c, W - 96, H - 96, 54, 0.9, p, leafC);
    petalFlower(c, W - 178, H - 70, 30, 0.2, p, leafC);
    petalFlower(c, W - 70, H - 182, 26, 1.4, p, leafC);
  }

  if (m.motif === 'leaves') {
    const a = inset(area, fi);
    branch(c, a.x + 8, a.y + 8, 0.55, 150, col.decor, col.accent);
    branch(c, a.x + 8, a.y + 8, 1.15, 110, col.decor, col.accent);
    branch(c, a.x + a.w - 8, a.y + a.h - 8, Math.PI + 0.55, 150, col.decor, col.accent);
    branch(c, a.x + a.w - 8, a.y + a.h - 8, Math.PI + 1.15, 110, col.decor, col.accent);
  }

  if (m.motif === 'rules') {
    c.fillStyle = col.line;
    c.fillRect(60, 52, W - 120, 8);
    c.fillRect(60, 68, W - 120, 2);
    c.fillRect(60, H - 70, W - 120, 2);
    c.fillRect(60, H - 60, W - 120, 8);
  }

  if (m.motif === 'masthead') {
    c.fillStyle = col.ink;
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.font = cssFont(m.display, 50);
    c.fillText('BÁO HỶ', W / 2, 74);
    c.font = cssFont(m.body, 17);
    c.fillStyle = col.muted;
    c.textAlign = 'left';
    c.fillText('Số đặc biệt', 64, 80);
    c.textAlign = 'right';
    if (m.date) c.fillText(m.date.split(' · ')[1] ?? '', W - 64, 80);
    c.fillStyle = col.line;
    c.fillRect(56, 112, W - 112, 5);
    c.fillRect(56, 122, W - 112, 1.5);
    c.fillRect(56, H - 62, W - 112, 1.5);
    c.fillRect(56, H - 56, W - 112, 5);
  }

  if (m.motif === 'film') {
    // REC
    c.fillStyle = col.decor;
    dot(c, 86, 98, 9);
    c.fillStyle = col.ink;
    c.font = cssFont(m.body, 18);
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText('REC', 104, 99);
  }

  // Vùng chữ
  let box = inset(area, fi + 60, fi + 30);
  const titleW = box.w;
  if (m.motif === 'film') box = { x: 90, y: 92, w: W - 180, h: H - 184 };
  if (m.motif === 'rules') box = { x: 90, y: 92, w: W - 180, h: H - 184 };
  if (m.motif === 'masthead') box = { x: 90, y: 140, w: W - 180, h: H - 214 };
  if (m.motif === 'split') box = { x: 470, y: 60, w: W - 470 - 50, h: H - 120 };
  if (m.motif === 'hy') box = { x: 290, y: box.y, w: W - 580, h: box.h };
  if (m.motif === 'petals') box = { x: 230, y: box.y, w: W - 460, h: box.h };
  if (m.motif === 'leaves') box = { x: 240, y: box.y, w: W - 480, h: box.h };
  return { ...box, titleW: Math.max(box.w, m.motif === 'split' ? box.w : titleW) };
}

export function roundRectPath(c: OgCanvas, x: number, y: number, w: number, h: number, r: number): void {
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y);
  c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r);
  c.quadraticCurveTo(x, y, x + r, y);
  c.closePath();
}

// --- Chữ ------------------------------------------------------------------------------------

/**
 * Vẽ ảnh OG lên `c` (canvas kích thước `OG_WIDTH`×`OG_HEIGHT`). Font cần được nạp trước.
 */
export function drawOgCard(c: OgCanvas, m: OgCardModel): void {
  c.save();
  const box = drawBackground(c, m);
  const col = m.colors;
  const cx = box.x + box.w / 2;
  c.textAlign = 'center';
  c.textBaseline = 'middle';

  // Huy hiệu trên cùng (囍 / dấu sáp)
  const badgeH = m.motif === 'hy' ? 74 : m.motif === 'seal' ? 96 : 0;

  // Dòng mời
  const kickerText = m.kicker.toLocaleUpperCase('vi');
  const kSpacing = 18; // letter-spacing = 0.18em
  const kMeasure = measurer(c, m.body, kSpacing);
  const kSize = fitSize(kMeasure, kickerText, box.w, 22, 14);
  const kText = ellipsize(kMeasure, kickerText, box.w, kSize);

  // Ngày + âm lịch
  const dSize = m.date ? fitSize(measurer(c, m.body), m.date, box.w, 36, 20) : 0;
  const lSize = m.lunar ? fitSize(measurer(c, m.body), m.lunar, box.w, 22, 15) : 0;

  const gap = { badge: 18, kicker: 26, title: 26, divider: 26, date: 12 };
  const fixed = (badgeH ? badgeH + gap.badge : 0) + kSize + gap.kicker + gap.title + 14 + (m.date ? gap.divider + dSize : 0);
  let showLunar = !!m.lunar;
  // Chữ hoa tiếng Việt có dấu chồng (Ễ, Ồ…) cần khoảng dòng rộng hơn khi xuống hai dòng.
  const lineHeight = m.display.family === 'Dancing Script' ? 1.18 : m.display.upper ? 1.16 : 1.1;
  const titleMax = (lunar: boolean) => box.h - fixed - (lunar ? gap.date + lSize : 0);
  if (showLunar && titleMax(true) < 150) showLunar = false;

  const tMeasure = measurer(c, m.display);
  const fitIn = (maxWidth: number) =>
    fitTitle(tMeasure, upper(m.groom, m.display), upper(m.bride, m.display), {
      maxWidth,
      maxHeight: titleMax(showLunar),
      maxSize: m.display.upper ? 104 : 112,
      minSize: 36,
      lineHeight,
    });
  // Tên ngắn nằm gọn trong vùng chữ; tên dài mới được tràn rộng ra (đè lên hoạ tiết mờ hai bên).
  let fit = fitIn(box.w);
  if (box.titleW > box.w && fit.size < 60) fit = fitIn(box.titleW);
  const titleH = fit.lines.length * fit.size * lineHeight;
  const total = fixed + titleH + (showLunar ? gap.date + lSize : 0);
  let y = box.y + Math.max(0, (box.h - total) / 2);

  if (m.motif === 'hy') {
    c.fillStyle = col.accent;
    c.font = cssFont(HY_FONT, 66);
    c.fillText(HY_CHAR, cx, y + badgeH / 2);
    y += badgeH + gap.badge;
  } else if (m.motif === 'seal') {
    const sy = y + badgeH / 2;
    c.fillStyle = col.accent;
    sealShape(c, cx, sy, 46);
    c.strokeStyle = col.decor;
    c.globalAlpha = 0.55;
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(cx, sy, 35, 0, TAU);
    c.stroke();
    c.globalAlpha = 1;
    c.fillStyle = col.decor;
    c.font = cssFont({ ...m.display, italic: true }, 30);
    c.fillText(`${m.initials.groom}&${m.initials.bride}`, cx, sy + 1);
    y += badgeH + gap.badge;
  }

  c.fillStyle = col.accent;
  c.font = cssFont(m.body, kSize);
  setSpacing(c, (kSpacing * kSize) / 100);
  // letter-spacing thêm khoảng trống sau ký tự cuối → dịch nửa khoảng để cân giữa.
  c.fillText(kText, cx + ('letterSpacing' in c ? (kSpacing * kSize) / 200 : 0), y + kSize / 2);
  setSpacing(c, 0);
  y += kSize + gap.kicker;

  c.fillStyle = col.title;
  c.font = cssFont(m.display, fit.size);
  const lh = fit.size * lineHeight;
  for (const l of fit.lines) {
    c.fillText(l, cx, y + lh / 2);
    y += lh;
  }
  y += gap.title;

  // Phân cách: — ◆ —
  c.strokeStyle = col.accent;
  c.fillStyle = col.accent;
  c.lineWidth = 1.5;
  line(c, cx - 90, y + 7, cx - 16, y + 7);
  line(c, cx + 16, y + 7, cx + 90, y + 7);
  diamond(c, cx, y + 7, 6);
  y += 14;

  if (m.date) {
    y += gap.divider;
    c.fillStyle = col.ink;
    c.font = cssFont(m.body, dSize);
    c.fillText(m.date, cx, y + dSize / 2);
    y += dSize;
  }
  if (showLunar) {
    y += gap.date;
    c.fillStyle = col.muted;
    c.font = cssFont({ ...m.body, italic: m.body.italic }, lSize);
    c.fillText(m.lunar, cx, y + lSize / 2);
  }
  c.restore();
}
