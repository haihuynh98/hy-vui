import { html, raw, type SafeHtml } from '../lib/html';
import type { RenderContext } from '../types';

/** Khung section chung: `<section class="sh-sec sh-<id>">` + tiêu đề h2 (tuỳ chọn). */
export function section(
  id: string,
  title: string | undefined,
  inner: SafeHtml,
  opts: {
    lead?: string;
    before?: SafeHtml;
    /** Bố cục split: khoá ảnh cột trái cần hiện khi section này vào giữa màn hình. */
    splitKey?: string;
  } = {},
): SafeHtml {
  return html`<section class="sh-sec sh-sec--${id}" id="sh-${id}"${
    opts.splitKey ? html` data-sh-split-key="${opts.splitKey}"` : ''
  }>${opts.before}${title ? html`<h2 class="sh-h2">${title}</h2>` : ''}${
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

const ADSENSE_CLIENT_RE = /^ca-pub-\d{10,20}$/;
const ADSENSE_SLOT_RE = /^\d{6,20}$/;

/** Cấu hình banner AdSense cuối thiệp nếu thiệp được phép có quảng cáo (gói free, đủ ID, không phải preview). */
export function adBannerConfig(ctx: RenderContext): { client: string; slot: string } | null {
  const { plan, adsenseClientId: client, adsenseSlotId: slot } = ctx.data;
  if (ctx.opts.preview || plan !== 'free' || !client || !slot) return null;
  if (!ADSENSE_CLIENT_RE.test(client) || !ADSENSE_SLOT_RE.test(slot)) return null;
  return { client, slot };
}

/**
 * Banner quảng cáo cuối thiệp (gói miễn phí), ngay trên chân trang "Chia sẻ thiệp".
 * Thẻ `<ins>` + hàm `shAds`; script AdSense chỉ được nạp SAU khi khách mở thiệp, nên quảng cáo
 * không bao giờ nằm trên màn "Mở thiệp" và không làm chậm lần tải đầu. Gói trả phí: rỗng.
 */
export function adBanner(ctx: RenderContext): SafeHtml {
  const cfg = adBannerConfig(ctx);
  if (cfg) {
    // Runtime gọi window.shAds() một lần sau khi khách mở thiệp (hoặc ngay khi thiệp không có màn mở).
    // client đã qua regex `ca-pub-<số>` nên ghép thẳng vào URL an toàn.
    const loader = `window.shAds=function(){window.shAds=null;var s=document.createElement('script');s.async=true;s.crossOrigin='anonymous';s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${cfg.client}';document.head.appendChild(s);(window.adsbygoogle=window.adsbygoogle||[]).push({})}`;
    return html`<aside class="sh-ad" aria-label="Quảng cáo"><p class="sh-ad-label">Quảng cáo</p><ins class="adsbygoogle sh-ad-unit" style="display:block" data-ad-client="${cfg.client}" data-ad-slot="${cfg.slot}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>${raw(loader)}</script></aside>`;
  }
  if (ctx.opts.preview && ctx.opts.adPlaceholder && ctx.data.plan === 'free') {
    return html`<aside class="sh-ad sh-ad--preview" aria-label="Quảng cáo"><p class="sh-ad-label">Quảng cáo</p><div class="sh-ad-box">Banner quảng cáo Google · chỉ có ở gói miễn phí</div></aside>`;
  }
  return html``;
}
