import { html, raw, type SafeHtml } from '../lib/html';

/** Khung section chung: `<section class="sh-sec sh-<id>">` + tiêu đề h2 (tuỳ chọn). */
export function section(
  id: string,
  title: string | undefined,
  inner: SafeHtml,
  opts: { lead?: string; before?: SafeHtml } = {},
): SafeHtml {
  return html`<section class="sh-sec sh-sec--${id}" id="sh-${id}">${opts.before}${title ? html`<h2 class="sh-h2">${title}</h2>` : ''}${
    opts.lead ? html`<p class="sh-lead">${opts.lead}</p>` : ''
  }${inner}</section>`;
}

/**
 * Chỗ đặt quảng cáo AdSense (giai đoạn 3). Hiện chỉ là comment HTML, chỉ có ở gói free.
 * Không bao giờ đặt trong/che màn "Mở thiệp" hay hộp mừng cưới.
 */
export function adSlot(plan: string, name: 'after-schedule' | 'after-gallery'): SafeHtml {
  return plan === 'free' ? raw(`<!-- ADSENSE_SLOT:${name} -->`) : html``;
}
