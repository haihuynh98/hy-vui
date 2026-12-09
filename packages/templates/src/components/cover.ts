import { html, type SafeHtml } from '../lib/html';
import type { RenderContext } from '../types';
import { dateLine, names } from './hero';

export interface CoverOptions {
  kicker: string;
  /** Hoạ tiết tĩnh do theme cung cấp (SVG/ký tự), đặt trên tên. */
  ornament?: SafeHtml;
  /** Cách ghép tên, mặc định "A & B" trên một dòng. */
  stacked?: boolean;
}

/**
 * Màn "Mở thiệp": phủ toàn màn hình, khoá cuộn. Cú bấm nút là thao tác của người dùng
 * nên trình duyệt (kể cả Safari iOS, Zalo) cho phép phát nhạc ngay sau đó.
 */
export function cover(ctx: RenderContext, o: CoverOptions): SafeHtml {
  if (ctx.opts.skipCover) return html``;
  const n = names(ctx);
  return html`<div class="sh-cover" id="sh-cover"><div class="sh-cover-inner">${o.ornament}<p class="sh-cover-kicker">${o.kicker}</p><p class="sh-cover-names">${n.groom}${
    o.stacked ? html`<br>` : ' '
  }<span class="sh-amp">&amp;</span>${o.stacked ? html`<br>` : ' '}${n.bride}</p>${
    ctx.date ? html`<p class="sh-cover-date">${dateLine(ctx)}</p>` : ''
  }<button type="button" class="sh-open" id="sh-open">Mở thiệp</button></div></div>`;
}
