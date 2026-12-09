import { html, multiline, type SafeHtml } from '../lib/html';
import type { RenderContext } from '../types';
import { section } from './section';
import { names } from './hero';

/** Lời cảm ơn – ẩn nếu không có `thanks`. */
export function thanks(ctx: RenderContext, o: { title: string; before?: SafeHtml; signature?: boolean }): SafeHtml {
  if (!ctx.data.thanks) return html``;
  const n = names(ctx);
  return section(
    'thanks',
    o.title,
    html`<p class="sh-thanks-text">${multiline(ctx.data.thanks)}</p>${o.signature ? html`<p class="sh-sign">${n.groom} &amp; ${n.bride}</p>` : ''}`,
    { before: o.before },
  );
}
