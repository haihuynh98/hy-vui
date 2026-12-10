import type { ImageRef } from '@wedding/shared';
import { html, type SafeHtml } from '../lib/html';
import type { RenderContext } from '../types';
import { names } from './hero';
import { image } from './media';

export interface SplitImage {
  /** Khoá khớp với `data-sh-split-key` của section ở cột phải (vd "hero", "sessions"). */
  key: string;
  ref: ImageRef | undefined;
}

export interface SplitOptions {
  /** Ảnh ở cột trái. Ảnh đầu hiện mặc định; cuộn tới section có `data-sh-split-key` = key → đổi ảnh (crossfade). */
  images: SplitImage[];
  /** Nội dung đè lên ảnh (tên, ngày…), tuỳ chọn. */
  overlay?: SafeHtml;
  /** Nội dung cột phải. */
  main: SafeHtml;
}

/**
 * Khung bố cục `layout: "split"`: desktop (≥ 1024px) ảnh trái đứng yên (sticky 100vh) – nội dung phải
 * cuộn; mobile xếp chồng (ảnh cao 70svh ở trên). CSS chỉ được nhúng khi manifest có `layout: "split"`.
 *
 * Để đổi ảnh theo mục: thêm `data-sh-split-key="<key>"` vào section ở cột phải (xem `splitKey()`).
 */
export function splitLayout(ctx: RenderContext, o: SplitOptions): SafeHtml {
  const n = names(ctx);
  const imgs = o.images.length ? o.images : [{ key: 'hero', ref: ctx.data.media.hero }];
  return html`<div class="sh-split"><aside class="sh-split-aside"><div class="sh-split-media">${imgs.map(
    (im, i) =>
      html`<div class="sh-split-img${i === 0 ? ' is-on' : ''}" data-sh-split="${im.key}">${image(ctx, im.ref, {
        cls: 'sh-img',
        label: i === 0 ? 'Ảnh cưới chính' : undefined,
        lazy: i > 0,
        priority: i === 0,
        fallbackAlt: `Ảnh cưới ${n.groom} và ${n.bride}`,
      })}</div>`,
  )}</div>${o.overlay ? html`<div class="sh-split-over">${o.overlay}</div>` : ''}</aside><div class="sh-split-main">${o.main}</div></div>`;
}
