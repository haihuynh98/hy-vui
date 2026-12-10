import { buildVietQrImageUrl, findBankByBin, type BankAccount } from '@wedding/shared';
import { html, raw, type SafeHtml } from '../lib/html';
import type { RenderContext } from '../types';

export interface GiftOptions {
  groomLabel: string;
  brideLabel: string;
  copyBtnClass?: string;
  /** Chữ trên hộp quà đóng (mặc định "Nhấn để mở"). */
  boxLabel?: string;
  /** Biểu tượng trên hộp quà (SVG tĩnh của theme). Mặc định: hộp quà nét mảnh. */
  boxIcon?: SafeHtml;
}

const GIFT_ICON = raw(
  '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8c-1.5-3-5-3.5-5-1.2C7 8 9.5 8 12 8zm0 0c1.5-3 5-3.5 5-1.2C17 8 14.5 8 12 8z"/></svg>',
);

function validAccount(a: BankAccount | undefined): a is BankAccount {
  return !!a && /^\d{6}$/.test(a.bankBin) && /^\d{4,19}$/.test(a.accountNumber);
}

/**
 * Một thẻ mừng cưới. Thiệp thật: hộp quà đóng (`.sh-gift-box`, "Nhấn để mở"), bấm mới hiện
 * `.sh-gift-body` (QR + số TK + nút sao chép) và gửi `gift_qr_view`. Ảnh QR `loading="lazy"` trong khối
 * `hidden` nên chưa tải cho tới khi mở. Không có JS → `<noscript>` hiện sẵn. Preview của wizard: mở sẵn.
 */
function card(ctx: RenderContext, side: 'groom' | 'bride', label: string, a: BankAccount, o: GiftOptions): SafeHtml {
  const bankName = a.bankName || findBankByBin(a.bankBin)?.shortName || '';
  const qr = buildVietQrImageUrl(a);
  const closed = !ctx.opts.preview;
  return html`<div class="sh-gift"><p class="sh-gift-lbl">${label}</p>${
    closed
      ? html`<button type="button" class="sh-gift-box" data-sh-gift="${side}" aria-expanded="false" aria-controls="sh-gift-${side}"><span class="sh-gift-box-ic">${
          o.boxIcon ?? GIFT_ICON
        }</span><span class="sh-gift-box-txt">${o.boxLabel ?? 'Nhấn để mở'}</span></button>`
      : ''
  }<div class="sh-gift-body" id="sh-gift-${side}"${closed ? html` hidden` : ''}><div class="sh-qr" data-sh-qr="${side}"><img src="${qr}" alt="Mã VietQR ${bankName} – ${a.accountName}" width="540" height="640" loading="lazy" decoding="async"></div><p class="sh-gift-info">${bankName}<br><strong class="sh-acc">${a.accountNumber}</strong><br><span class="sh-acc-name">${a.accountName}</span></p><button type="button" class="sh-btn sh-copy ${
    o.copyBtnClass ?? ''
  }" data-sh-copy="${a.accountNumber}" data-side="${side}">Sao chép số tài khoản</button></div></div>`;
}

/** true nếu có ít nhất một tài khoản hợp lệ. */
export function hasGift(ctx: RenderContext): boolean {
  return validAccount(ctx.data.gift?.groom) || validAccount(ctx.data.gift?.bride);
}

/** Thẻ mừng cưới: chú rể trước, cô dâu sau. QR sinh từ BIN + số TK + tên chủ TK. */
export function giftCards(ctx: RenderContext, o: GiftOptions): SafeHtml {
  const g = ctx.data.gift ?? {};
  return html`<div class="sh-gifts">${validAccount(g.groom) ? card(ctx, 'groom', o.groomLabel, g.groom, o) : ''}${
    validAccount(g.bride) ? card(ctx, 'bride', o.brideLabel, g.bride, o) : ''
  }</div>`;
}
