import type { ImageRef } from '@wedding/shared';
import { html, type SafeHtml } from '../lib/html';
import type { RenderContext } from '../types';

export interface ImageOptions {
  /** class của thẻ bao (`img` hoặc khối màu thay thế). */
  cls: string;
  /** Nhãn hiện trong khối màu khi chưa có ảnh (chỉ ở preview). */
  label?: string;
  /** Biến thể màu của khối thay thế (`sh-ph--alt`). */
  alt?: boolean;
  /** Ảnh ngoài màn hình đầu → lazy. */
  lazy?: boolean;
  /** Mô tả mặc định khi ảnh không có `alt`. */
  fallbackAlt?: string;
  priority?: boolean;
}

/** Ảnh thật nếu có URL hợp lệ, không thì khối màu (giữ bố cục thiết kế gốc). */
export function image(ctx: RenderContext, ref: ImageRef | undefined, o: ImageOptions): SafeHtml {
  const src = ref ? ctx.mediaUrl(ref.url) : null;
  if (!ref || !src) return placeholder(ctx, o);
  return html`<img class="${o.cls}" src="${src}" alt="${ref.alt || o.fallbackAlt || ''}"${
    ref.width && ref.height ? html` width="${ref.width}" height="${ref.height}"` : ''
  }${o.lazy ? html` loading="lazy"` : ''} decoding="async"${o.priority ? html` fetchpriority="high"` : ''}>`;
}

export function placeholder(ctx: RenderContext, o: Pick<ImageOptions, 'cls' | 'label' | 'alt'>): SafeHtml {
  return html`<div class="${o.cls} sh-ph${o.alt ? ' sh-ph--alt' : ''}" aria-hidden="true">${
    ctx.opts.preview && o.label ? o.label : ''
  }</div>`;
}
