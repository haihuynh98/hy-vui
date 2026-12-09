import { html, type SafeHtml } from '../lib/html';
import type { RenderContext } from '../types';
import { musicButton } from './header';

/** Chân trang: nút chia sẻ + ghi nguồn; kèm nút nhạc nổi, toast và lightbox. */
export function footer(ctx: RenderContext): SafeHtml {
  return html`<footer class="sh-footer"><button type="button" class="sh-share" data-sh-share>Chia sẻ thiệp</button><p class="sh-credit">Thiệp cưới online · Song Hỷ</p></footer>${musicButton(ctx, true)}`;
}

export function toast(): SafeHtml {
  return html`<div class="sh-toast" id="sh-toast" role="status" aria-live="polite"></div>`;
}
