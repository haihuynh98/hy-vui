import { html, type SafeHtml } from '../lib/html';
import type { RenderContext } from '../types';
import { image } from './media';

/**
 * Các session ảnh (lễ ăn hỏi, pre-wedding…). Ảnh đầu là bìa; ảnh còn lại thành hàng
 * thumbnail. Bấm ảnh mở lightbox theo nhóm `s<i>`. Rỗng nếu không có session.
 */
export function sessionCards(ctx: RenderContext): SafeHtml {
  if (!ctx.sessions.length) return html``;
  return html`<div class="sh-sessions">${ctx.sessions.map((s, i) => {
    const [cover, ...rest] = s.images;
    const group = `s${i}`;
    const coverHtml = cover && ctx.mediaUrl(cover.url)
      ? html`<button type="button" class="sh-session-media sh-lb-item" data-lb="${group}" data-full="${ctx.mediaUrl(cover.url)}" aria-label="Xem ảnh ${s.title}">${image(ctx, cover, { cls: 'sh-img', lazy: true, fallbackAlt: s.title })}</button>`
      : html`<div class="sh-session-media">${image(ctx, undefined, { cls: 'sh-img', label: `Ảnh ${s.title}`, alt: i % 2 === 1 })}</div>`;
    const thumbs = rest.filter((r) => ctx.mediaUrl(r.url));
    return html`<div class="sh-session">${coverHtml}<div class="sh-session-text"><p class="sh-session-title">${s.title}${
      thumbs.length ? html` <span class="sh-session-count">· ${thumbs.length + 1} ảnh</span>` : ''
    }</p>${
      s.description ? html`<p class="sh-session-desc">${s.description}</p>` : ''
    }</div>${
      thumbs.length
        ? html`<div class="sh-session-thumbs">${thumbs.map(
            (r, j) =>
              html`<button type="button" class="sh-thumb sh-lb-item" data-lb="${group}" data-full="${ctx.mediaUrl(r.url)}" aria-label="Xem ảnh ${j + 2} – ${s.title}">${image(ctx, r, { cls: 'sh-img', lazy: true, fallbackAlt: s.title })}</button>`,
          )}</div>`
        : ''
    }</div>`;
  })}</div>`;
}

/** Lưới gallery, bấm để mở lightbox (nhóm `gallery`). Rỗng nếu không có ảnh hợp lệ. */
export function galleryGrid(ctx: RenderContext, hint = 'Chạm vào ảnh để xem lớn'): SafeHtml {
  const imgs = ctx.gallery.filter((g) => ctx.mediaUrl(g.url));
  if (!imgs.length) return html``;
  return html`<div class="sh-gallery">${imgs.map(
    (g, i) =>
      html`<button type="button" class="sh-gi sh-lb-item${i % 2 ? ' sh-gi--alt' : ''}" data-lb="gallery" data-full="${ctx.mediaUrl(g.url)}" aria-label="Xem ảnh ${i + 1}">${image(ctx, g, { cls: 'sh-img', lazy: true, fallbackAlt: `Ảnh cưới ${i + 1}` })}</button>`,
  )}</div>${hint ? html`<p class="sh-hint">${hint}</p>` : ''}`;
}

/** Khung lightbox dùng chung (một lần mỗi trang). */
export function lightbox(): SafeHtml {
  return html`<div class="sh-lb" id="sh-lb" role="dialog" aria-modal="true" aria-label="Xem ảnh" hidden><button type="button" class="sh-lb-close" data-lb-close aria-label="Đóng">×</button><button type="button" class="sh-lb-nav sh-lb-prev" data-lb-prev aria-label="Ảnh trước">‹</button><img class="sh-lb-img" id="sh-lb-img" alt=""><button type="button" class="sh-lb-nav sh-lb-next" data-lb-next aria-label="Ảnh sau">›</button><p class="sh-lb-count" id="sh-lb-count"></p></div>`;
}
