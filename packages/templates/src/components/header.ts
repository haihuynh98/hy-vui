import { html, raw, type SafeHtml } from '../lib/html';
import type { RenderContext } from '../types';

const NOTE_ICON = raw(
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
);

/** Có nhạc hợp lệ không. */
export function hasMusic(ctx: RenderContext): boolean {
  return !!ctx.data.music && !!ctx.mediaUrl(ctx.data.music.url);
}

/** Nút bật/tắt nhạc (ẩn nếu không có nhạc). `floating`: nút nổi góc dưới khi đã cuộn qua header. */
export function musicButton(ctx: RenderContext, floating = false): SafeHtml {
  if (!hasMusic(ctx)) return html``;
  return html`<button type="button" class="sh-music${floating ? ' sh-music--float' : ''}" data-sh-music aria-pressed="false" aria-label="Bật hoặc tắt nhạc"${
    floating ? html` hidden` : ''
  }>${NOTE_ICON}</button>`;
}

/** Thẻ audio: preload="none" – không tải, không phát cho tới khi khách bấm "Mở thiệp" / nút nhạc. */
export function audio(ctx: RenderContext): SafeHtml {
  if (!hasMusic(ctx)) return html``;
  const src = ctx.mediaUrl(ctx.data.music!.url)!;
  return html`<audio id="sh-audio" src="${src}" preload="none" loop playsinline></audio>`;
}

/** Header: nhãn bên trái (theme quyết định) + nút nhạc. */
export function header(ctx: RenderContext, brand: SafeHtml): SafeHtml {
  return html`<header class="sh-header" id="sh-header"><span class="sh-brand">${brand}</span>${musicButton(ctx)}</header>`;
}
