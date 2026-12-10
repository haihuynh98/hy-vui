import { fmtDate } from '../lib/datetime';
import { html, type SafeHtml } from '../lib/html';
import type { RenderContext } from '../types';
import { image } from './media';

/** Tên gọi chú rể – cô dâu (thứ tự truyền thống: chú rể trước). */
export function names(ctx: RenderContext): { groom: string; bride: string } {
  return { groom: ctx.groom.shortName || ctx.groom.fullName, bride: ctx.bride.shortName || ctx.bride.fullName };
}

/** "Thứ Bảy · 16.01.2027" */
export function dateLine(ctx: RenderContext): string {
  return ctx.date ? `${ctx.date.weekday} · ${fmtDate(ctx.date)}` : '';
}

/**
 * "Nhằm ngày 09 tháng Chạp năm Bính Ngọ": ngày âm nhập tay, không có thì tự tính từ ngày cưới.
 * Rỗng nếu không có ngày cưới hợp lệ.
 */
export function lunarLine(ctx: RenderContext, prefix = 'Nhằm ngày'): SafeHtml {
  return ctx.lunar ? html`<p class="sh-lunar">${prefix} ${ctx.lunar}</p>` : html``;
}

/** Ảnh cưới chính (hoặc khối màu). */
export function heroImage(ctx: RenderContext, cls = 'sh-hero-media'): SafeHtml {
  const n = names(ctx);
  return image(ctx, ctx.data.media.hero, {
    cls,
    label: 'Ảnh cưới chính',
    priority: true,
    fallbackAlt: `Ảnh cưới ${n.groom} và ${n.bride}`,
  });
}

/** Đồng hồ đếm ngược (JS cập nhật mỗi giây). Ẩn nếu không có mốc thời gian. */
export function countdown(ctx: RenderContext): SafeHtml {
  if (ctx.countdownTarget === null) return html``;
  const cell = (unit: string, label: string) =>
    html`<div class="sh-cd-cell"><div class="sh-cd-num" data-cd="${unit}">00</div><div class="sh-cd-lbl">${label}</div></div>`;
  return html`<div class="sh-cd" role="timer" aria-label="Đếm ngược tới ngày cưới">${cell('d', 'Ngày')}${cell('h', 'Giờ')}${cell('m', 'Phút')}${cell('s', 'Giây')}</div>`;
}
