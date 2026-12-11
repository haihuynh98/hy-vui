import { fmtDate } from '../lib/datetime';
import { html, type SafeHtml } from '../lib/html';
import type { RenderContext } from '../types';
import { dateLine, names } from './hero';

export interface CoverOptions {
  kicker: string;
  /** Hoạ tiết tĩnh do theme cung cấp (SVG/ký tự), đặt trên tên. */
  ornament?: SafeHtml;
  /** Cách ghép tên, mặc định "A & B" trên một dòng. */
  stacked?: boolean;
  /** Chữ nút mở (mặc định "Mở thiệp"). */
  openLabel?: string;
  /** Lời chào trước tên khách mời riêng (mặc định "Thân gửi"). */
  guestPrefix?: string;
  /**
   * Nội dung lá thư trong phong bì (`envelope`) / mặt trong thiệp gấp (`fold`).
   * Mặc định: hoạ tiết + chữ lồng hai tên + ngày.
   */
  letter?: SafeHtml;
  /** Chữ trên dấu sáp (`seal`), mặc định chữ cái đầu hai tên, vd "M&L". */
  monogram?: string;
  /** Dòng gợi ý dưới dấu sáp / màn phim. */
  hint?: string;
}

function initial(s: string): string {
  return (Array.from(s.trim())[0] ?? '').toUpperCase();
}

/** Chữ cái đầu tên gọi của chú rể / cô dâu. */
export function monogramInitials(ctx: RenderContext): { groom: string; bride: string } {
  const n = names(ctx);
  return { groom: initial(n.groom), bride: initial(n.bride) };
}

/** Chữ lồng "M&L" từ tên gọi. */
export function monogram(ctx: RenderContext): string {
  const i = monogramInitials(ctx);
  return `${i.groom}&${i.bride}`;
}

/**
 * Phần chữ của màn mở: dòng "Thân gửi …" (khi bật tên khách mời), kicker, tên, ngày.
 * Dòng khách mời rỗng sẵn; JS điền tên bằng `textContent` khi `?g=<mã>` khớp danh sách.
 */
function coverText(ctx: RenderContext, o: CoverOptions): SafeHtml {
  const n = names(ctx);
  const br = o.stacked ? html`<br>` : ' ';
  return html`${
    ctx.guestNames ? html`<p class="sh-cover-guest" id="sh-guest" hidden>${o.guestPrefix ?? 'Thân gửi'} <span data-sh-guest></span></p>` : ''
  }<p class="sh-cover-kicker">${o.kicker}</p><p class="sh-cover-names">${n.groom}${br}<span class="sh-amp">&amp;</span>${br}${n.bride}</p>${
    ctx.date ? html`<p class="sh-cover-date">${dateLine(ctx)}</p>` : ''
  }`;
}

function openButton(o: CoverOptions): SafeHtml {
  return html`<button type="button" class="sh-open" id="sh-open">${o.openLabel ?? 'Mở thiệp'}</button>`;
}

function defaultLetter(ctx: RenderContext, o: CoverOptions): SafeHtml {
  return html`${o.ornament}<p class="sh-cv-mono">${o.monogram ?? monogram(ctx)}</p>${
    ctx.date ? html`<p class="sh-cv-ldate">${fmtDate(ctx.date)}</p>` : ''
  }`;
}

/**
 * Màn "Mở thiệp": phủ toàn màn hình, khoá cuộn. Cú bấm mở là thao tác của người dùng nên
 * trình duyệt (kể cả Safari iOS, Zalo) cho phép phát nhạc ngay sau đó – runtime phát nhạc và
 * gửi `invitation_open` đúng lúc bấm, rồi mới chạy hoạt cảnh của từng kiểu.
 *
 * Kiểu lấy từ `manifest.cover.variant` (hoặc `opts.overrides.cover`). Mọi kiểu dùng chung:
 * `#sh-cover.sh-cover.sh-cover--<kiểu>[data-cover]`, nút `#sh-open`, khối chữ `.sh-cover-inner`.
 */
export function cover(ctx: RenderContext, o: CoverOptions): SafeHtml {
  if (ctx.opts.skipCover) return html``;
  const v = ctx.coverVariant;
  const open = (inner: SafeHtml) =>
    html`<div class="sh-cover sh-cover--${v}" id="sh-cover" data-cover="${v}" role="dialog" aria-modal="true" aria-label="Thiệp mời">${inner}</div>`;
  const text = coverText(ctx, o);

  switch (v) {
    case 'envelope':
      return open(
        html`<div class="sh-cv-scene"><div class="sh-cv-env" aria-hidden="true"><div class="sh-cv-env-back"></div><div class="sh-cv-letter"><div class="sh-cv-letter-in">${
          o.letter ?? defaultLetter(ctx, o)
        }</div></div><div class="sh-cv-env-pocket"></div><div class="sh-cv-env-flap"></div></div><div class="sh-cover-inner">${text}${openButton(o)}</div></div>`,
      );
    case 'doors':
      return open(
        html`<div class="sh-cv-door sh-cv-door--l" aria-hidden="true"></div><div class="sh-cv-door sh-cv-door--r" aria-hidden="true"></div><div class="sh-cover-inner">${o.ornament}${text}${openButton(o)}</div>`,
      );
    case 'fold':
      return open(
        html`<div class="sh-cv-fold"><div class="sh-cv-fold-in" aria-hidden="true">${o.letter ?? defaultLetter(ctx, o)}</div><div class="sh-cv-fold-flap"><div class="sh-cv-fold-front"><div class="sh-cover-inner">${o.ornament}${text}${openButton(o)}</div></div><div class="sh-cv-fold-back" aria-hidden="true"></div></div></div>`,
      );
    case 'film':
      return open(
        html`<div class="sh-cv-bar sh-cv-bar--t" aria-hidden="true"></div><div class="sh-cv-bar sh-cv-bar--b" aria-hidden="true"></div><div class="sh-cv-count" aria-hidden="true"><span class="sh-cv-ring"></span><span class="sh-cv-sweep"></span><b>3</b><b>2</b><b>1</b></div><div class="sh-cover-inner">${o.ornament}${text}${openButton({
          ...o,
          openLabel: o.openLabel ?? '▶ Mở thiệp',
        })}${o.hint ? html`<p class="sh-cv-hint">${o.hint}</p>` : ''}</div><button type="button" class="sh-cv-skip" data-sh-skip hidden>Bỏ qua</button>`,
      );
    case 'seal': {
      const mono = o.monogram ?? monogram(ctx);
      const half = (side: 'l' | 'r') =>
        html`<span class="sh-cv-half sh-cv-half--${side}"><span class="sh-cv-disc">${mono}</span></span>`;
      return open(
        html`<div class="sh-cover-inner">${o.ornament}${text}<button type="button" class="sh-cv-seal" id="sh-open" aria-label="${
          o.openLabel ?? 'Mở thiệp'
        }">${half('l')}${half('r')}</button><p class="sh-cv-hint">${o.hint ?? 'Chạm vào dấu sáp để mở thiệp'}</p></div>`,
      );
    }
    default:
      return open(html`<div class="sh-cover-inner">${o.ornament}${text}${openButton(o)}</div>`);
  }
}
