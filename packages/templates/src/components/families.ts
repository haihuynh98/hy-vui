import type { PersonInfo } from '@wedding/shared';
import { html, type SafeHtml } from '../lib/html';
import type { RenderContext } from '../types';

function family(label: string, role: string, p: PersonInfo): SafeHtml {
  const lines: SafeHtml[] = [];
  if (p.father) lines.push(html`Ông ${p.father}`);
  if (p.mother) lines.push(html`Bà ${p.mother}`);
  return html`<div class="sh-fam"><p class="sh-fam-lbl">${label}</p><p class="sh-fam-body">${lines.map(
    (l, i) => html`${i ? html`<br>` : ''}${l}`,
  )}${p.address ? html`${lines.length ? html`<br>` : ''}<span class="sh-fam-addr">${p.address}</span>` : ''}</p><p class="sh-fam-child"><span class="sh-fam-role">${role}</span> <strong>${p.fullName}</strong></p></div>`;
}

/**
 * Hai cột nhà trai / nhà gái. Luôn có (họ tên đầy đủ là bắt buộc);
 * dòng bố, mẹ, địa chỉ chỉ hiện khi có dữ liệu.
 */
export function families(ctx: RenderContext): SafeHtml {
  return html`<div class="sh-fams">${family('Nhà trai', 'Chú rể', ctx.groom)}${family('Nhà gái', 'Cô dâu', ctx.bride)}</div>`;
}
