import { buildVietQrImageUrl, findBankByBin, type BankAccount } from '@wedding/shared';
import { html, type SafeHtml } from '../lib/html';
import type { RenderContext } from '../types';

export interface GiftOptions {
  groomLabel: string;
  brideLabel: string;
  copyBtnClass?: string;
}

function validAccount(a: BankAccount | undefined): a is BankAccount {
  return !!a && /^\d{6}$/.test(a.bankBin) && /^\d{4,19}$/.test(a.accountNumber);
}

function card(side: 'groom' | 'bride', label: string, a: BankAccount, o: GiftOptions): SafeHtml {
  const bankName = a.bankName || findBankByBin(a.bankBin)?.shortName || '';
  const qr = buildVietQrImageUrl(a);
  return html`<div class="sh-gift"><p class="sh-gift-lbl">${label}</p><div class="sh-qr" data-sh-qr="${side}"><img src="${qr}" alt="Mã VietQR ${bankName} – ${a.accountName}" width="540" height="640" loading="lazy" decoding="async"></div><p class="sh-gift-info">${bankName}<br><strong class="sh-acc">${a.accountNumber}</strong><br><span class="sh-acc-name">${a.accountName}</span></p><button type="button" class="sh-btn sh-copy ${
    o.copyBtnClass ?? ''
  }" data-sh-copy="${a.accountNumber}" data-side="${side}">Sao chép số tài khoản</button></div>`;
}

/** true nếu có ít nhất một tài khoản hợp lệ. */
export function hasGift(ctx: RenderContext): boolean {
  return validAccount(ctx.data.gift?.groom) || validAccount(ctx.data.gift?.bride);
}

/** Thẻ mừng cưới: chú rể trước, cô dâu sau. QR sinh từ BIN + số TK + tên chủ TK. */
export function giftCards(ctx: RenderContext, o: GiftOptions): SafeHtml {
  const g = ctx.data.gift ?? {};
  return html`<div class="sh-gifts">${validAccount(g.groom) ? card('groom', o.groomLabel, g.groom, o) : ''}${
    validAccount(g.bride) ? card('bride', o.brideLabel, g.bride, o) : ''
  }</div>`;
}
