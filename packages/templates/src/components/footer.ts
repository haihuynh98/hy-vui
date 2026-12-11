import { html, type SafeHtml } from '../lib/html';
import type { RenderContext } from '../types';
import { musicButton } from './header';

/**
 * Chân trang: nút chia sẻ + ghi nguồn (link về trang chủ nền tảng, mở tab mới); kèm nút nhạc nổi.
 * Màu link kế thừa màu chữ của mẫu (`.sh-credit a` trong BASE_CSS), gạch chân khi rê chuột.
 */
export function footer(ctx: RenderContext): SafeHtml {
  return html`<footer class="sh-footer"><button type="button" class="sh-share" data-sh-share>Chia sẻ thiệp</button><p class="sh-credit"><a href="${ctx.opts.platformUrl}" target="_blank" rel="noopener">Thiệp cưới online · Hỷ Vui</a></p></footer>${musicButton(ctx, true)}`;
}

export function toast(): SafeHtml {
  return html`<div class="sh-toast" id="sh-toast" role="status" aria-live="polite"></div>`;
}
