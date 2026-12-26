import { html, raw, type SafeHtml } from '../lib/html';
import type { RenderContext } from '../types';

const SCROLL_BTN = raw(
  '<button type="button" class="sh-tool sh-tool--scroll" data-sh-scroll aria-label="Tự động cuộn" title="Tự động cuộn"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path class="sh-ic-play" d="M8 5v14l11-7z"/><path class="sh-ic-pause" d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg></button>',
);

/**
 * Cụm nút nhỏ góc dưới bên trái: "Chữ lớn" (A+/A−, nhớ bằng localStorage) và bật/tắt hiệu ứng
 * rơi (chỉ khi mẫu có `ambient`), và nút phát/tạm dừng tự động cuộn. Kèm canvas hiệu ứng. Engine tự chèn – theme không cần gọi.
 */
export function pageTools(ctx: RenderContext): SafeHtml {
  const fx = ctx.ambient !== 'none';
  return html`<div class="sh-tools"><button type="button" class="sh-tool" data-sh-fs aria-pressed="false" aria-label="Chữ lớn" title="Chữ lớn"><span class="sh-fs-up" aria-hidden="true">A+</span><span class="sh-fs-down" aria-hidden="true">A−</span></button>${
    fx ? html`<button type="button" class="sh-tool" data-sh-fx aria-pressed="true" aria-label="Bật hoặc tắt hiệu ứng" title="Hiệu ứng" hidden>✦</button>` : ''
  }${SCROLL_BTN}</div>${fx ? html`<canvas class="sh-fx" id="sh-fx" aria-hidden="true"></canvas>` : ''}`;
}
