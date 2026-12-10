import { html, type SafeHtml } from '../lib/html';
import type { RenderContext } from '../types';

/**
 * Cụm nút nhỏ góc dưới bên trái: "Chữ lớn" (A+/A−, nhớ bằng localStorage) và bật/tắt hiệu ứng
 * rơi (chỉ khi mẫu có `ambient`). Kèm canvas hiệu ứng. Engine tự chèn – theme không cần gọi.
 */
export function pageTools(ctx: RenderContext): SafeHtml {
  const fx = ctx.ambient !== 'none';
  return html`<div class="sh-tools"><button type="button" class="sh-tool" data-sh-fs aria-pressed="false" aria-label="Chữ lớn" title="Chữ lớn"><span class="sh-fs-up" aria-hidden="true">A+</span><span class="sh-fs-down" aria-hidden="true">A−</span></button>${
    fx ? html`<button type="button" class="sh-tool" data-sh-fx aria-pressed="true" aria-label="Bật hoặc tắt hiệu ứng" title="Hiệu ứng" hidden>✦</button>` : ''
  }</div>${fx ? html`<canvas class="sh-fx" id="sh-fx" aria-hidden="true"></canvas>` : ''}`;
}
