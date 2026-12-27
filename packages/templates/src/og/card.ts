/**
 * Ảnh thiệp dọc 5:7 để gửi Zalo hoặc in, vẽ bằng Canvas 2D cùng font, màu, hoạ tiết với ảnh OG.
 *
 * - `invite`: ảnh cưới (nếu có), tên, ngày, sự kiện chính, mã QR mở thiệp.
 * - `details`: hai họ, lịch trình đầy đủ, mã QR.
 *
 * Toạ độ tính theo khung `CARD_WIDTH`×`CARD_HEIGHT`; bên gọi tự `scale()` nếu cần ảnh lớn hơn.
 * Font phải được nạp trước (xem `ogFontRequests`, `cardText`).
 */
import type { InvitationData, PersonInfo, WeddingEvent } from '@wedding/shared';
import { eventTitle } from '../components/schedule';
import { buildContext } from '../context';
import { fmtDate, fmtDayMonth, fmtTime, parseVnDate, vnParts } from '../lib/datetime';
import { getTheme } from '../themes';
import {
  branch,
  diamond,
  dot,
  drawFrame,
  inset,
  leaf,
  line,
  measurer,
  petalFlower,
  rng,
  roundRectPath,
  sealShape,
  setSpacing,
  TAU,
  upper,
  type Box,
  type OgCanvas,
} from './draw';
import { ellipsize, fitSize, fitTitle, wrapText } from './fit';
import { cssFont, HY_CHAR, HY_FONT, ogCardModel, type OgCardModel } from './model';

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT = 1512;
const W = CARD_WIDTH;
const H = CARD_HEIGHT;

export type CardKind = 'invite' | 'details';
export const CARD_KINDS: readonly CardKind[] = ['invite', 'details'];

/** Ma trận QR (khớp `qrcode-generator`). */
export interface CardQr {
  size: number;
  isDark(row: number, col: number): boolean;
}

/** Ảnh đã giải mã (`HTMLImageElement`, `ImageBitmap`, `Image` của Node) + kích thước thật. */
export interface CardPhoto {
  image: unknown;
  width: number;
  height: number;
}

export interface CardCanvas extends OgCanvas {
  drawImage(image: never, sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number): void;
}

interface CardFamily {
  label: string;
  role: string;
  lines: string[];
  child: string;
}

interface CardEvent {
  time: string;
  day: string;
  title: string;
  venue: string;
  address: string;
}

export interface CardModel extends OgCardModel {
  /** Địa chỉ hiện cạnh QR, không có `https://`. */
  link: string;
  /** Dòng giới thiệu Hỷ Vui (gói miễn phí). */
  credit: string;
  families: [CardFamily, CardFamily];
  events: CardEvent[];
  main: CardEvent | null;
}

const SCAN_TEXT = 'Quét mã để mở thiệp';
const DETAILS_KICKER = 'Thông tin lễ cưới';
const MORE_TEXT = 'Xem lịch trình đầy đủ trong thiệp';
const CREDIT_TEXT = 'Tạo thiệp cưới online tại hyvui.com';

function family(label: string, role: string, p: PersonInfo): CardFamily {
  const lines: string[] = [];
  if (p.father?.trim()) lines.push(`Ông ${p.father.trim()}`);
  if (p.mother?.trim()) lines.push(`Bà ${p.mother.trim()}`);
  return { label, role, lines, child: p.fullName.trim() };
}

function cardEvent(e: WeddingEvent): CardEvent {
  const ms = parseVnDate(e.startsAt);
  const p = ms === null ? null : vnParts(ms);
  return {
    time: p ? fmtTime(p) : '',
    day: p ? fmtDayMonth(p) : '',
    title: eventTitle(e),
    venue: (e.venueName ?? '').trim(),
    address: (e.address ?? '').trim(),
  };
}

/** Dựng model từ dữ liệu thiệp. `url` = link thiệp đã xuất bản. */
export function cardModel(data: InvitationData, url: string): CardModel {
  const base = ogCardModel(data);
  const ctx = buildContext(data, getTheme(data.template)!.manifest, {});
  // Sự kiện mời khách: tiệc cưới, không có thì mục đầu tiên không dành riêng cho người nhà.
  const open = ctx.events.filter((e) => !e.hideActions);
  const main = open.find((e) => e.kind === 'tiec_cuoi') ?? open[0];
  const mainMs = main ? parseVnDate(main.startsAt) : null;
  const mainEvent = main ? cardEvent(main) : null;
  // Tiệc khác ngày cưới thì phải ghi rõ ngày, tránh khách đi nhầm hôm.
  if (mainEvent && mainMs !== null && ctx.date) {
    const p = vnParts(mainMs);
    mainEvent.day = fmtDate(p) === fmtDate(ctx.date) ? '' : `${p.weekday}, ${fmtDate(p)}`;
  }
  return {
    ...base,
    link: url.replace(/^https?:\/\//, '').replace(/\/$/, ''),
    credit: data.plan === 'paid' ? '' : CREDIT_TEXT,
    families: [family('Nhà trai', 'Chú rể', ctx.groom), family('Nhà gái', 'Cô dâu', ctx.bride)],
    events: ctx.events.map(cardEvent),
    main: mainEvent,
  };
}

/** Mọi chữ sẽ vẽ (thường + hoa) – để trình duyệt nạp đủ subset font. */
export function cardText(m: CardModel): string {
  const all = [
    m.kicker, m.groom, m.bride, m.date, m.lunar, m.link, m.credit, m.initials.groom, m.initials.bride,
    ...m.families.flatMap((f) => [f.label, f.role, f.child, ...f.lines]),
    ...[...m.events, ...(m.main ? [m.main] : [])].flatMap((e) => [e.time, e.day, e.title, e.venue, e.address]),
    SCAN_TEXT, DETAILS_KICKER, MORE_TEXT, 'BÁO HỶ', '&…·:.,-/0123456789',
  ].join(' ');
  return `${all} ${all.toLocaleUpperCase('vi')}`;
}

// --- Nền ------------------------------------------------------------------------------------

const SPLIT_H = 560;

function background(c: CardCanvas, m: CardModel, kind: CardKind): Box {
  const col = m.colors;
  c.fillStyle = col.bg;
  c.fillRect(0, 0, W, H);
  let area: Box = { x: 0, y: 0, w: W, h: H };

  if (m.motif === 'stars') {
    const r = rng(20261220);
    c.fillStyle = col.accent;
    for (let k = 0; k < 130; k++) {
      c.globalAlpha = 0.2 + r() * 0.55;
      dot(c, r() * W, r() * H, 0.9 + r() * 1.9);
    }
    c.globalAlpha = 1;
    if (kind === 'details') {
      dot(c, 990, 92, 30);
      c.fillStyle = col.bg;
      dot(c, 1004, 82, 27);
    }
  }

  if (m.motif === 'film') {
    c.fillStyle = col.ink;
    c.globalAlpha = 0.85;
    for (let y = 22; y < H - 20; y += 60) {
      for (const x of [20, W - 20 - 26]) {
        c.beginPath();
        roundRectPath(c, x, y, 26, 36, 6);
        c.fill();
      }
    }
    c.globalAlpha = 0.28;
    c.strokeStyle = col.ink;
    c.lineWidth = 1.5;
    line(c, 64, 0, 64, H);
    line(c, W - 64, 0, W - 64, H);
    c.globalAlpha = 1;
  }

  if (col.panel) {
    area = inset(area, 40);
    c.fillStyle = col.panel;
    c.fillRect(area.x, area.y, area.w, area.h);
  }
  const fi = drawFrame(c, m, area);

  if (m.motif === 'hy') {
    c.fillStyle = col.accent;
    c.globalAlpha = 0.06;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = cssFont(HY_FONT, 640);
    c.fillText(HY_CHAR, W / 2, H / 2 + 60);
    c.globalAlpha = 1;
  }
  if (m.motif === 'petals') {
    for (const [x, y, s] of [[96, 96, 1], [W - 96, H - 96, -1]] as const) {
      leaf(c, x - 6 * s, y + 54 * s, 62, s > 0 ? 1.2 : 1.2 + Math.PI, col.accent);
      leaf(c, x + 54 * s, y - 4 * s, 62, s > 0 ? 0.35 : 0.35 + Math.PI, col.accent);
      petalFlower(c, x, y, 54, 0.3, col.decor, col.accent);
      petalFlower(c, x + 84 * s, y - 24 * s, 30, 1.1, col.decor, col.accent);
      petalFlower(c, x - 24 * s, y + 88 * s, 26, 0.6, col.decor, col.accent);
    }
  }
  if (m.motif === 'leaves') {
    const a = inset(area, fi + 8);
    for (const [x, y, d] of [[a.x, a.y, 0], [a.x + a.w, a.y + a.h, Math.PI]] as const) {
      branch(c, x, y, d + 0.45, 150, col.decor, col.accent);
      branch(c, x, y, d + 1.1, 120, col.decor, col.accent);
    }
  }
  if (m.motif === 'rules') {
    c.fillStyle = col.line;
    c.fillRect(60, 56, W - 120, 10);
    c.fillRect(60, 74, W - 120, 2);
    c.fillRect(60, H - 76, W - 120, 2);
    c.fillRect(60, H - 66, W - 120, 10);
    return { x: 80, y: 108, w: W - 160, h: H - 216 };
  }
  if (m.motif === 'masthead') {
    c.fillStyle = col.ink;
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.font = cssFont(m.display, 84);
    c.fillText('BÁO HỶ', W / 2, 112);
    c.fillStyle = col.line;
    c.fillRect(60, 176, W - 120, 6);
    c.fillRect(60, 188, W - 120, 2);
    c.fillRect(60, H - 66, W - 120, 6);
    return { x: 80, y: 216, w: W - 160, h: H - 310 };
  }
  if (m.motif === 'split') return { x: 80, y: 80, w: W - 160, h: H - 150 };
  if (m.motif === 'film') return { x: 110, y: 70, w: W - 220, h: H - 140 };
  const corner = m.motif === 'petals' || m.motif === 'leaves' || m.motif === 'stars';
  return inset(area, fi + 52, fi + (corner && kind === 'details' ? 74 : 48));
}

// --- Khối xếp dọc ---------------------------------------------------------------------------

interface Block {
  /** Khoảng cách phía trên (bỏ qua ở khối đầu). */
  gap: number;
  h: number;
  draw(y: number): void;
}

function stackHeight(blocks: Block[]): number {
  return blocks.reduce((s, b, i) => s + b.h + (i ? b.gap : 0), 0);
}

function drawStack(blocks: Block[], y: number): void {
  blocks.forEach((b, i) => {
    if (i) y += b.gap;
    b.draw(y);
    y += b.h;
  });
}

function textBlock(c: CardCanvas, lines: string[], font: OgCardModel['body'], size: number, color: string, cx: number, gap: number, lh = 1.32): Block {
  return {
    gap,
    h: lines.length * size * lh,
    draw(y) {
      c.fillStyle = color;
      c.font = cssFont(font, size);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      lines.forEach((l, i) => c.fillText(l, cx, y + (i + 0.5) * size * lh));
    },
  };
}

function kickerBlock(c: CardCanvas, m: CardModel, text: string, box: Box, max: number, gap: number): Block {
  const spacing = 14;
  const t = text.toLocaleUpperCase('vi');
  const me = measurer(c, m.body, spacing);
  const size = fitSize(me, t, box.w, max, 20);
  const shown = ellipsize(me, t, box.w, size);
  return {
    gap,
    h: size * 1.3,
    draw(y) {
      c.fillStyle = m.colors.accent;
      c.font = cssFont(m.body, size);
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      setSpacing(c, (spacing * size) / 100);
      c.fillText(shown, box.x + box.w / 2 + ('letterSpacing' in c ? (spacing * size) / 200 : 0), y + size * 0.65);
      setSpacing(c, 0);
    },
  };
}

function titleBlock(c: CardCanvas, m: CardModel, box: Box, maxSize: number, maxHeight: number, gap: number): Block {
  const lh = m.display.family === 'Dancing Script' ? 1.18 : m.display.upper ? 1.18 : 1.1;
  const fit = fitTitle(measurer(c, m.display), upper(m.groom, m.display), upper(m.bride, m.display), {
    maxWidth: box.w,
    maxHeight,
    maxSize,
    minSize: 40,
    lineHeight: lh,
  });
  return textBlock(c, fit.lines, m.display, fit.size, m.colors.title, box.x + box.w / 2, gap, lh);
}

function dividerBlock(c: CardCanvas, m: CardModel, cx: number, gap: number): Block {
  return {
    gap,
    h: 14,
    draw(y) {
      c.strokeStyle = m.colors.accent;
      c.fillStyle = m.colors.accent;
      c.lineWidth = 2;
      line(c, cx - 130, y + 7, cx - 20, y + 7);
      line(c, cx + 20, y + 7, cx + 130, y + 7);
      diamond(c, cx, y + 7, 7);
    },
  };
}

/** Mã QR trên nền trắng (luôn đủ tương phản để quét) + lời nhắc + link + dòng giới thiệu. */
function qrBlock(c: CardCanvas, m: CardModel, qr: CardQr, box: Box, plate: number, gap: number): Block {
  const credit = m.credit ? 34 : 0;
  return {
    gap,
    h: plate + (credit ? credit + 12 : 0),
    draw(y) {
      const textW = box.w - plate - 32;
      const me = measurer(c, m.body);
      const s1 = fitSize(me, SCAN_TEXT, textW, 38, 22);
      const s2 = fitSize(me, m.link, textW, 32, 18);
      const link = ellipsize(me, m.link, textW, s2);
      const tw = Math.max(me(SCAN_TEXT, s1), me(link, s2));
      const x = box.x + (box.w - plate - 32 - tw) / 2;
      c.fillStyle = '#FFFFFF';
      c.beginPath();
      roundRectPath(c, x, y, plate, plate, 14);
      c.fill();
      c.strokeStyle = m.colors.line;
      c.lineWidth = 1.5;
      c.stroke();
      // Lề trắng 4 ô theo chuẩn QR; vẽ theo toạ độ nguyên để cạnh ô không bị nhoè.
      const cell = Math.floor((plate / (qr.size + 8)) * 2) / 2;
      const o = (plate - cell * qr.size) / 2;
      c.fillStyle = '#1F1A18';
      const x0 = Math.round(x + o);
      const y0 = Math.round(y + o);
      for (let r = 0; r < qr.size; r++) {
        for (let k = 0; k < qr.size; k++) if (qr.isDark(r, k)) c.fillRect(x0 + k * cell, y0 + r * cell, cell, cell);
      }
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      const tx = x + plate + 32;
      const mid = y + plate / 2;
      c.fillStyle = m.colors.ink;
      c.font = cssFont(m.body, s1);
      c.fillText(SCAN_TEXT, tx, mid - 26);
      c.fillStyle = m.colors.accent;
      c.font = cssFont(m.body, s2);
      c.fillText(link, tx, mid + 26);
      if (credit) {
        c.fillStyle = m.colors.muted;
        c.textAlign = 'center';
        c.font = cssFont(m.body, 22);
        c.fillText(m.credit, box.x + box.w / 2, y + plate + 12 + credit / 2);
      }
    },
  };
}

/** Huy hiệu 囍 / dấu sáp, tâm tại (cx, cy). */
function badge(c: CardCanvas, m: CardModel, cx: number, cy: number, r: number): void {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  if (m.motif === 'seal') {
    c.fillStyle = m.colors.accent;
    sealShape(c, cx, cy, r);
    c.strokeStyle = m.colors.decor;
    c.globalAlpha = 0.55;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(cx, cy, r * 0.77, 0, TAU);
    c.stroke();
    c.globalAlpha = 1;
    c.fillStyle = m.colors.decor;
    c.font = cssFont({ ...m.display, italic: true }, r * 0.64);
    c.fillText(`${m.initials.groom}&${m.initials.bride}`, cx, cy + 1);
    return;
  }
  c.fillStyle = m.colors.panel ?? m.colors.bg;
  dot(c, cx, cy, r);
  c.strokeStyle = m.colors.line;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(cx, cy, r - 1, 0, TAU);
  c.stroke();
  c.fillStyle = m.colors.accent;
  c.font = cssFont(HY_FONT, r * 1.05);
  c.fillText(HY_CHAR, cx, cy);
}

/** Vùng cắt ảnh kiểu `cover`; ảnh dọc ưu tiên phần trên vì mặt người thường ở đó. */
export function coverCrop(iw: number, ih: number, w: number, h: number): Box {
  const s = Math.max(w / iw, h / ih);
  const sw = w / s;
  const sh = h / s;
  return { x: (iw - sw) / 2, y: (ih - sh) * 0.35, w: sw, h: sh };
}

function drawPhoto(c: CardCanvas, p: CardPhoto, b: Box): void {
  const s = coverCrop(p.width, p.height, b.w, b.h);
  c.drawImage(p.image as never, s.x, s.y, s.w, s.h, b.x, b.y, b.w, b.h);
}

// --- Hai mặt ảnh ----------------------------------------------------------------------------

function drawInvite(c: CardCanvas, m: CardModel, qr: CardQr, photo: CardPhoto | null): void {
  let box = background(c, m, 'invite');
  const cx = W / 2;
  const split = m.motif === 'split';
  if (split) {
    // Mẫu Hai khung: nửa trên là ảnh tràn viền hoặc khối màu chữ lồng.
    if (photo) drawPhoto(c, photo, { x: 0, y: 0, w: W, h: SPLIT_H });
    else {
      c.fillStyle = m.colors.accent;
      c.fillRect(0, 0, W, SPLIT_H);
      c.fillStyle = m.colors.decor;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = cssFont(m.display, 230);
      c.fillText(`${m.initials.groom} & ${m.initials.bride}`, cx, SPLIT_H / 2);
    }
    box = { x: 80, y: SPLIT_H + 40, w: W - 160, h: H - SPLIT_H - 90 };
  }

  const showPhoto = !!photo && !split;
  const hasBadge = m.motif === 'hy' || m.motif === 'seal';
  const me = measurer(c, m.body);
  const text: Block[] = [kickerBlock(c, m, m.kicker, box, 32, showPhoto ? (hasBadge ? 76 : 36) : 40)];
  text.push(titleBlock(c, m, box, showPhoto || split ? 128 : 168, showPhoto || split ? 230 : 400, 14));
  text.push(dividerBlock(c, m, cx, 18));
  if (m.date) text.push(textBlock(c, [m.date], m.body, fitSize(me, m.date, box.w, 50, 24), m.colors.ink, cx, 22));
  if (m.lunar) text.push(textBlock(c, [m.lunar], m.body, fitSize(me, m.lunar, box.w, 30, 20), m.colors.muted, cx, 4));
  const e = m.main;
  if (e) {
    const head = [e.time, e.day, e.title].filter(Boolean).join(' · ');
    text.push(textBlock(c, wrapText(me, head, box.w, 36, 2), m.body, 36, m.colors.accent, cx, 24));
    if (e.venue) text.push(textBlock(c, wrapText(me, e.venue, box.w, 36, 2), m.body, 36, m.colors.ink, cx, 2));
    if (e.address) text.push(textBlock(c, wrapText(me, e.address, box.w, 29, 2), m.body, 29, m.colors.muted, cx, 2));
  }
  const foot = qrBlock(c, m, qr, box, 208, 28);
  const footY = box.y + box.h - foot.h;
  foot.draw(footY);

  const avail = footY - foot.gap - box.y;
  if (showPhoto) {
    const ph = Math.min(660, avail - stackHeight(text) - text[0]!.gap);
    if (ph >= 240) {
      const pw = Math.min(box.w, Math.max(ph * 1.25, 640));
      const b = { x: cx - pw / 2, y: box.y, w: pw, h: ph };
      text.unshift({
        gap: 0,
        h: ph,
        draw(y) {
          drawPhoto(c, photo!, { ...b, y });
          c.strokeStyle = m.colors.line;
          c.lineWidth = 3;
          c.strokeRect(b.x, y, b.w, b.h);
          if (hasBadge) badge(c, m, cx, y + ph, 56);
        },
      });
    }
  }
  if (!showPhoto && hasBadge) text.unshift({ gap: 0, h: 150, draw: (y) => badge(c, m, cx, y + 75, 75) });
  drawStack(text, box.y + Math.max(0, (avail - stackHeight(text)) / 2));
}

function familiesBlock(c: CardCanvas, m: CardModel, box: Box, k: number, gap: number): Block {
  const colW = (box.w - 40) / 2;
  const s = Math.round(31 * k);
  const rows = Math.max(...m.families.map((f) => f.lines.length));
  const me = measurer(c, m.body);
  const lh = s * 1.38;
  return {
    gap,
    h: lh * (rows + 2) + 14,
    draw(y) {
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      m.families.forEach((f, i) => {
        const cx = box.x + colW / 2 + i * (colW + 40);
        const put = (t: string, row: number, color: string, extra = 0) => {
          const size = fitSize(me, t, colW, s, 20);
          c.fillStyle = color;
          c.font = cssFont(m.body, size);
          c.fillText(ellipsize(me, t, colW, size), cx, y + extra + (row + 0.5) * lh);
        };
        put(f.label.toLocaleUpperCase('vi'), 0, m.colors.accent);
        f.lines.forEach((l, r) => put(l, r + 1, m.colors.muted));
        put(`${f.role} ${f.child}`, rows + 1, m.colors.ink, 14);
      });
      c.strokeStyle = m.colors.line;
      c.lineWidth = 1.5;
      line(c, W / 2, y + 6, W / 2, y + lh * (rows + 2) + 8);
    },
  };
}

function eventBlock(c: CardCanvas, m: CardModel, e: CardEvent, box: Box, k: number): Block {
  const me = measurer(c, m.body);
  const left = 170;
  const big = Math.round(42 * k);
  const mid = Math.round(34 * k);
  const small = Math.round(28 * k);
  const w = box.w - left - 36;
  const rows: { t: string; s: number; color: string }[] = [
    ...wrapText(me, e.title, w, mid, 2).map((t) => ({ t, s: mid, color: m.colors.accent })),
    ...wrapText(me, e.venue, w, mid, 2).map((t) => ({ t, s: mid, color: m.colors.ink })),
    ...wrapText(me, e.address, w, small, 2).map((t) => ({ t, s: small, color: m.colors.muted })),
  ];
  const h = Math.max(rows.reduce((a, r) => a + r.s * 1.32, 0), (big + small) * 1.32);
  return {
    gap: 34 * k,
    h,
    draw(y) {
      c.textBaseline = 'middle';
      c.textAlign = 'right';
      c.fillStyle = m.colors.ink;
      c.font = cssFont(m.body, fitSize(me, e.time, left - 10, big, 20));
      c.fillText(e.time, box.x + left, y + big * 0.66);
      c.fillStyle = m.colors.muted;
      c.font = cssFont(m.body, small);
      c.fillText(e.day, box.x + left, y + big * 1.32 + small * 0.66);
      c.strokeStyle = m.colors.line;
      c.lineWidth = 2;
      line(c, box.x + left + 18, y + 4, box.x + left + 18, y + h - 4);
      c.textAlign = 'left';
      let ry = y;
      for (const r of rows) {
        c.fillStyle = r.color;
        c.font = cssFont(m.body, r.s);
        c.fillText(r.t, box.x + left + 36, ry + r.s * 0.66);
        ry += r.s * 1.32;
      }
    },
  };
}

function drawDetails(c: CardCanvas, m: CardModel, qr: CardQr): void {
  const box = background(c, m, 'details');
  const foot = qrBlock(c, m, qr, box, 190, 30);
  const footY = box.y + box.h - foot.h;
  foot.draw(footY);
  const avail = footY - foot.gap - box.y;

  const build = (k: number, count: number): Block[] => {
    const blocks: Block[] = [
      kickerBlock(c, m, DETAILS_KICKER, box, 32 * k, 0),
      titleBlock(c, m, box, 104 * k, 200 * k, 12 * k),
      dividerBlock(c, m, W / 2, 18 * k),
      familiesBlock(c, m, box, k, 34 * k),
    ];
    m.events.slice(0, count).forEach((e, i) => {
      const b = eventBlock(c, m, e, box, k);
      blocks.push(i ? b : { ...b, gap: 52 * k });
    });
    if (count < m.events.length) blocks.push(textBlock(c, [MORE_TEXT], m.body, 28 * k, m.colors.muted, W / 2, 28 * k));
    return blocks;
  };
  // Thu nhỏ dần cho vừa; vẫn không vừa thì bớt sự kiện chứ không để chữ quá nhỏ.
  let blocks = build(1.12, m.events.length);
  for (const k of [1, 0.92, 0.84, 0.76]) {
    if (stackHeight(blocks) <= avail) break;
    blocks = build(k, m.events.length);
  }
  for (let n = m.events.length - 1; n >= 0 && stackHeight(blocks) > avail; n--) blocks = build(0.76, n);
  drawStack(blocks, box.y + Math.max(0, (avail - stackHeight(blocks)) / 2));
}

/** Vẽ một ảnh thiệp dọc. `photo` chỉ dùng cho `invite`; thiếu ảnh thì tên và hoạ tiết lớn hơn. */
export function drawCard(c: CardCanvas, m: CardModel, kind: CardKind, qr: CardQr, photo: CardPhoto | null = null): void {
  c.save();
  if (kind === 'invite') drawInvite(c, m, qr, photo);
  else drawDetails(c, m, qr);
  c.restore();
}
