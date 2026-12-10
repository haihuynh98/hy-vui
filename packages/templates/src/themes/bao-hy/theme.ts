import { monthCalendar } from '../../components/calendar';
import { composeBody } from '../../components/compose';
import { cover as coverBlock } from '../../components/cover';
import { families } from '../../components/families';
import { header } from '../../components/header';
import { countdown, dateLine, heroImage, lunarLine, names } from '../../components/hero';
import { section } from '../../components/section';
import { html, multiline, raw } from '../../lib/html';
import type { Theme, ThemeManifest } from '../../types';
import manifestJson from './manifest.json';

/**
 * Báo hỷ – một tờ báo nhỏ do chính gia đình "phát hành" để báo tin vui.
 * Măng-sét in hoa condensed, tít lớn, sapo nghiêng; mỗi khối là một "Trang 0N" (đánh số bằng CSS counter);
 * ảnh có lưới chấm in lưới (halftone) nhẹ; tờ lịch xé ngày cưới với số ngày cực lớn + âm lịch;
 * hộp mừng cưới là "phiếu" cắt rời viền đứt; lời cảm ơn là mục rao vặt.
 * Màn mở: tờ báo gấp đôi nằm trên mặt bàn, bấm → mở nếp gấp (kiểu `fold`).
 */

const OS = "'Oswald','Arial Narrow',sans-serif";
const MONO = "'Xanh Mono',ui-monospace,monospace";

/** Măng-sét trên mặt trước tờ báo gấp (chuỗi hằng). */
const MAST = raw('<p class="bh-cv-meta"><span>Số đặc biệt</span><span>Phát hành tại gia</span></p><p class="bh-cv-title">Báo Hỷ</p>');

/** Phong bì nét mảnh cho "phiếu mừng cưới" (tự vẽ). */
const ENV = raw(
  '<svg width="54" height="40" viewBox="0 0 54 40" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="1" y="1" width="52" height="38"/><path d="m1 1 26 21L53 1M1 39l19-21M53 39 34 18"/><circle cx="27" cy="22" r="5" fill="currentColor"/></svg>',
);

const css = String.raw`
:root{--cal-accent:var(--accent);--cal-on-accent:var(--card);--cal-sun:var(--accent);--tool-bg:var(--card);--tool-ink:var(--ink);--tool-line:var(--ink);--gift-radius:0}
body{font-family:'Noto Serif',Georgia,serif}
.sh-page{--wrap:1080px;counter-reset:pg 1;background:radial-gradient(rgba(0,0,0,.035) 1px,#0000 1px) 0 0/5px 5px,var(--bg)}
.sh-brand,.bh-meta,.sh-cd-lbl,.sh-h2::before,.sh-ev-time,.bh-cap,.sh-hint,.sh-acc,.bh-leaf-m,.sh-cal-head,.sh-cv-ldate,.bh-cv-meta{font-family:${MONO}}
.sh-names,.bh-title,.sh-kicker,.sh-cd-num,.sh-h2,.sh-fam-lbl,.sh-ev-lbl,.sh-btn,.sh-session-title,.sh-gift-lbl,.bh-leaf-d,.bh-leaf-w,.sh-gift-box-txt,.sh-open,.bh-cv-title,.sh-cover-names,.bh-cv-h,.sh-cv-mono{font-family:${OS};text-transform:uppercase}
.sh-header{min-height:64px;padding:16px 0 10px}
.sh-brand{font-size:13px;letter-spacing:.06em;color:var(--muted)}
.sh-music{border:1px solid var(--ink);background:var(--card);color:var(--ink)}
.sh-ph{background:repeating-linear-gradient(0deg,#0000 0 9px,rgba(0,0,0,.06) 9px 10px),var(--ph)}
.sh-ph--alt{background-color:var(--ph2)}
.bh-mast{text-align:center;border-top:6px solid var(--ink);border-bottom:1px solid var(--ink);box-shadow:0 3px 0 var(--bg),0 4px 0 var(--ink)}
.bh-meta{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 16px;margin:0;padding:8px 0;border-bottom:1px solid var(--ink);font-size:13px}
.bh-title{margin:0;padding:6px 0 0;font-weight:700;font-size:clamp(76px,17vw,176px);line-height:1;letter-spacing:.02em}
.bh-sub{margin:0;padding:4px 0 10px;font-size:14px;font-style:italic;color:var(--muted)}
.sh-kicker{display:inline-block;margin:32px 0 0;padding:4px 10px;background:var(--accent);color:var(--card);font-size:14px;letter-spacing:.12em}
.sh-names{margin:14px 0 0;font-weight:700;font-size:clamp(44px,8.4vw,92px);line-height:1.02;letter-spacing:-.005em}
.sh-amp{color:var(--accent)}
.bh-head2{display:block;font-weight:500;font-size:.52em;color:var(--muted)}
.bh-deck{margin:16px 0 0;max-width:760px;font-size:18px;font-style:italic;line-height:1.6}
.bh-front{display:grid;gap:24px;margin-top:28px;padding-top:24px;border-top:1px solid var(--ink)}
@media (min-width:860px){.bh-front{grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:0}.bh-side{padding-left:28px;margin-left:28px;border-left:1px solid var(--ink)}}
.bh-photo{margin:0}
.bh-ht{position:relative}
.bh-ht::after{content:"";position:absolute;inset:0;background:radial-gradient(rgba(0,0,0,.5) 28%,#0000 32%) 0 0/4px 4px;mix-blend-mode:multiply;opacity:.16;pointer-events:none}
.sh-hero-media{width:100%;aspect-ratio:4/3;height:auto;object-fit:cover;filter:sepia(.25) contrast(1.05)}
.bh-cap{margin:8px 0 0;font-size:13px;color:var(--muted)}
.bh-side h3,.bh-box-t{margin:0 0 10px;font-family:${OS};font-size:18px;font-weight:500;text-transform:uppercase;letter-spacing:.08em;border-bottom:3px double var(--ink);padding-bottom:6px}
.bh-side p{margin:0 0 14px;font-size:15px;line-height:1.7}
.bh-side .sh-date{font-weight:700}
.sh-lunar{margin:0 0 14px;font-size:15px;color:var(--muted)}
.sh-cd{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));border:1px solid var(--ink);text-align:center;margin:8px 0 0}
.sh-cd-cell{padding:10px 0}
.sh-cd-cell+.sh-cd-cell{border-left:1px solid var(--ink)}
.sh-cd-num{font-size:30px;font-weight:700;line-height:1.1;color:var(--accent)}
.sh-cd-lbl{font-size:12px}
.sh-sec{counter-increment:pg;padding:clamp(56px,9vw,96px) 0 0}
.sh-h2{margin:0 0 28px;padding:10px 0 8px;border-top:4px solid var(--ink);border-bottom:1px solid var(--ink);font-weight:700;font-size:clamp(28px,4.6vw,44px);line-height:1.1;letter-spacing:.01em}
.sh-h2::before{content:"Trang " counter(pg,decimal-leading-zero);display:block;margin-bottom:4px;font-size:13px;font-weight:400;letter-spacing:.1em;color:var(--accent)}
.sh-lead{margin:0 0 28px;font-size:17px;line-height:1.75}
.sh-sec--invitation .sh-lead::first-letter{float:left;margin:6px 10px 0 0;font-family:${OS};font-weight:700;font-size:64px;line-height:.8;color:var(--accent)}
.bh-cal{display:grid;gap:28px;align-items:start}
@media (min-width:760px){.bh-cal{grid-template-columns:300px minmax(0,1fr);gap:48px}}
.bh-leaf{position:relative;max-width:300px;width:100%;margin:0 auto;padding:34px 18px 30px;background:var(--card);text-align:center;box-shadow:0 10px 24px rgba(0,0,0,.12);-webkit-mask:linear-gradient(#000 0 0) top/100% calc(100% - 8px) no-repeat,conic-gradient(from 135deg at top,#000 90deg,#0000 0) bottom/14px 8px repeat-x;mask:linear-gradient(#000 0 0) top/100% calc(100% - 8px) no-repeat,conic-gradient(from 135deg at top,#000 90deg,#0000 0) bottom/14px 8px repeat-x}
.bh-leaf::before{content:"";position:absolute;left:0;right:0;top:0;height:18px;background:radial-gradient(circle,var(--bg) 4px,#0000 5px) 50% 50%/56px 18px space,var(--accent)}
.bh-leaf-m{margin:0;padding-bottom:8px;border-bottom:1px solid var(--ink);font-size:14px}
.bh-leaf-d{margin:6px 0 0;font-weight:700;font-size:clamp(120px,30vw,168px);line-height:1;color:var(--accent)}
.bh-leaf-w{margin:0;font-size:24px;letter-spacing:.12em}
.bh-leaf .sh-lunar{margin:14px 0 0;padding-top:12px;border-top:1px dashed var(--muted);font-size:15px;font-style:italic}
.sh-cal{max-width:440px;width:100%;padding:18px 0 0;border-top:1px solid var(--ink)}
.sh-cal-head{font-size:15px;letter-spacing:.06em;color:var(--ink)}
.sh-cal-d.is-wed::before{border-radius:0;transform:rotate(45deg) scale(.82)}
.sh-fams{display:grid;gap:24px}
@media (min-width:720px){.sh-fams{grid-template-columns:1fr 1fr;gap:0}.sh-fam+.sh-fam{padding-left:28px;margin-left:28px;border-left:1px solid var(--ink)}}
.sh-fam-lbl{margin:0 0 8px;font-size:20px;letter-spacing:.06em;border-bottom:1px solid var(--ink);padding-bottom:6px}
.sh-fam-body{margin:0;font-size:16px;line-height:1.75}
.sh-fam-addr{font-style:italic;color:var(--muted)}
.sh-fam-child{margin:14px 0 0;font-size:15px}
.sh-fam-role{font-style:italic;color:var(--muted)}
.sh-fam-child strong{display:block;font-family:${OS};font-size:28px;font-weight:700;text-transform:uppercase;line-height:1.15;color:var(--accent)}
.sh-events{display:grid;gap:0}
@media (min-width:760px){.sh-events{grid-template-columns:repeat(auto-fit,minmax(0,1fr))}.sh-ev+.sh-ev{border-left:1px solid var(--ink)}.sh-ev{padding:0 22px}.sh-ev:first-child{padding-left:0}}
.sh-ev{padding:18px 0;min-width:0}
.sh-ev+.sh-ev{border-top:1px solid var(--ink)}
@media (min-width:760px){.sh-ev+.sh-ev{border-top:0}}
.sh-ev-lbl{margin:0;font-size:22px;font-weight:700;line-height:1.15}
.sh-ev-time{margin:6px 0 2px;font-size:40px;line-height:1;color:var(--accent)}
.sh-ev-date{margin:0;font-size:14px;font-weight:700}
.sh-ev-lunar{margin:2px 0 0;font-size:13px;font-style:italic}
.sh-ev-place{margin:10px 0 14px;font-size:15px;line-height:1.6}
.sh-btn{padding:0 16px;font-size:14px;letter-spacing:.08em;border:1px solid var(--ink)}
.sh-btn--solid{background:var(--ink);color:var(--card)}
.sh-btn--outline,.sh-copy{background:#0000;color:var(--ink)}
.sh-sessions{display:grid;gap:28px}
@media (min-width:760px){.sh-sessions{grid-template-columns:1fr 1fr}.sh-session:first-child{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:0 28px}.sh-session:first-child .sh-session-media{grid-row:1/span 2}}
.sh-session{min-width:0}
.sh-session-media{aspect-ratio:4/3;border:1px solid var(--ink);filter:sepia(.2)}
.sh-session-text{padding-top:10px}
.sh-session-title{margin:0;font-size:24px;font-weight:700;line-height:1.15}
.sh-session-desc{margin:6px 0 0;font-size:16px;line-height:1.7}
.sh-session-desc::before{content:"Phóng sự – ";font-weight:700;color:var(--accent)}
.sh-thumb{border:1px solid var(--ink)}
.sh-sessions+.sh-gallery{margin-top:40px}
.sh-gallery{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
@media (min-width:720px){.sh-gallery{grid-template-columns:repeat(4,minmax(0,1fr))}}
.sh-gi{padding:5px;background:var(--card);border:1px solid var(--ink)}
.sh-gi img{filter:sepia(.2)}
.sh-hint{margin:12px 0 0;font-size:13px;color:var(--muted)}
.sh-gifts{display:grid;gap:24px}
@media (min-width:720px){.sh-gifts{grid-template-columns:repeat(auto-fit,minmax(0,1fr))}}
.sh-gift{position:relative;padding:28px 20px 24px;border:2px dashed var(--ink);background:var(--card);text-align:center}
.sh-gift::before{content:"✂";position:absolute;top:-15px;left:18px;padding:0 6px;background:var(--bg);font-size:20px;line-height:1}
.sh-gift-lbl{margin:0 0 14px;font-size:24px;font-weight:700}
.sh-gift-box{max-width:260px;min-height:150px;border:3px double var(--ink);color:var(--accent);background:repeating-linear-gradient(-45deg,#0000 0 10px,rgba(0,0,0,.03) 10px 20px)}
.sh-gift-box-txt{font-size:16px;letter-spacing:.1em;color:var(--ink)}
.sh-qr{border:1px solid var(--ink);padding:6px}
.sh-gift-info{margin:14px 0 0;font-size:15px;line-height:1.7}
.sh-acc{font-size:19px}
.sh-copy{margin-top:14px}
.sh-sec--thanks .sh-h2::after{content:"Rao vặt";float:right;margin-top:-1.05em;padding:2px 8px;background:var(--ink);color:var(--bg);font-size:13px;font-family:${MONO};letter-spacing:.1em}
.bh-ad{position:relative;padding:22px clamp(18px,4vw,32px);border:3px solid var(--ink);background:var(--card)}
.bh-ad .sh-thanks-text{margin:0;font-size:18px;line-height:1.8}
.sh-sign{margin:16px 0 0;text-align:right;font-family:${OS};font-size:22px;text-transform:uppercase;letter-spacing:.06em;color:var(--accent)}
.sh-footer{padding-top:clamp(56px,9vw,96px)}
.sh-share{color:var(--ink);border-radius:0}
.sh-cover{background:radial-gradient(120% 90% at 50% 30%,rgba(255,255,255,.08),#0000 60%),var(--desk);color:var(--card);--cv-paper:var(--card);--cv-paper2:var(--ph);--cv-ink:var(--ink);--cv-accent:var(--accent);--cv-seal:var(--accent);--cv-env:var(--card);--cv-door:var(--card);--cv-line:var(--ink)}
.sh-cover-inner{color:inherit}
.sh-cv-fold-front,.sh-cover--classic .sh-cover-inner,.sh-cover--doors .sh-cover-inner{color:var(--ink);background:linear-gradient(#0000 calc(50% - 1px),rgba(0,0,0,.14) 50%,rgba(255,255,255,.4) calc(50% + 1px),#0000 calc(50% + 2px)),var(--card)}
.sh-cover--classic .sh-cover-inner,.sh-cover--doors .sh-cover-inner{padding:36px 22px;max-width:440px;box-shadow:0 18px 40px rgba(0,0,0,.4)}
.sh-cv-fold-front{padding:26px 22px 32px;box-shadow:0 18px 40px rgba(0,0,0,.4)}
.bh-cv-meta{display:flex;justify-content:space-between;margin:0;padding-bottom:6px;border-bottom:1px solid currentColor;font-size:12px}
.bh-cv-title{margin:0;padding:4px 0;border-bottom:4px double currentColor;font-weight:700;font-size:clamp(58px,17vw,84px);line-height:1}
.sh-cover-kicker{display:inline-block;margin:20px 0 0;padding:3px 10px;background:var(--accent);color:var(--card);font-family:${MONO};font-size:13px;letter-spacing:.1em}
.sh-cover-names{margin:10px 0 0;font-weight:700;font-size:clamp(40px,11vw,56px);line-height:1.05}
.sh-cover .sh-amp{color:var(--accent)}
.sh-cover-date{margin:12px 0 0;font-size:15px;font-style:italic}
.sh-open{margin-top:24px;background:var(--ink);color:var(--card);border:0;font-size:16px;letter-spacing:.12em}
.sh-cover:not(.sh-cover--fold):not(.sh-cover--classic):not(.sh-cover--doors) .sh-cover-inner{color:var(--card)}
.sh-cover:not(.sh-cover--fold):not(.sh-cover--classic):not(.sh-cover--doors) .sh-open{background:var(--card);color:var(--ink)}
.sh-cv-fold-in{padding:24px 18px;background:repeating-linear-gradient(90deg,#0000 0 calc(33.3% - 1px),rgba(0,0,0,.12) 0 33.3%),var(--card);transform:scale(.96);transition:transform .8s ease .3s}
.sh-cover--fold.is-opening .sh-cv-fold-in{transform:none}
.sh-cv-fold-back{background:repeating-linear-gradient(0deg,#0000 0 7px,rgba(0,0,0,.08) 7px 8px),var(--card)}
.sh-cv-mono{margin:0;padding:6px 12px;background:var(--card);font-weight:700;font-size:42px;color:var(--accent)}
.sh-cv-ldate{padding:4px 12px;background:var(--card)}
`;

export const baoHy: Theme = {
  manifest: manifestJson as ThemeManifest,
  fontsHref:
    'https://fonts.googleapis.com/css2?family=Oswald:wght@500;700&family=Noto+Serif:ital,wght@0,400;0,700;1,400&family=Xanh+Mono&display=swap',
  css,
  cover: (ctx) => {
    const n = names(ctx);
    return coverBlock(ctx, {
      kicker: 'Tin vui',
      ornament: MAST,
      openLabel: 'Mở báo',
      letter: html`<p class="sh-cv-mono">${n.groom} &amp; ${n.bride}</p>${ctx.date ? html`<p class="sh-cv-ldate">${dateLine(ctx)}</p>` : ''}`,
    });
  },
  body(ctx) {
    const n = names(ctx);
    const d = ctx.date;
    return html`<div class="sh-wrap">${header(ctx, html`Báo Hỷ · Tin vui nhà ${n.groom} &amp; ${n.bride}`)}
${composeBody(ctx, {
  labels: {
    calendar: 'Lịch ngày cưới',
    invitation: 'Thông cáo của hai gia đình',
    invitationLead:
      'Hai gia đình hân hoan báo tin lễ thành hôn của con cái và trân trọng kính mời quý khách đến chung vui. Sự hiện diện của quý khách là niềm vinh hạnh cho gia đình chúng tôi.',
    schedule: 'Lịch trình sự kiện',
    sessions: 'Phóng sự ảnh',
    gallery: 'Ảnh tư liệu',
    galleryHint: 'Chạm vào ảnh để xem khổ lớn',
    gift: 'Phiếu mừng cưới',
    giftLead: 'Quý khách ở xa có thể gửi quà mừng qua phiếu dưới đây.',
    giftGroom: 'Gửi chú rể',
    giftBride: 'Gửi cô dâu',
    thanks: 'Lời cảm ơn',
  },
  gift: { boxIcon: ENV, boxLabel: 'Mở phong bì mừng' },
  overrides: {
    hero: (c) =>
      html`<section class="sh-hero"><div class="bh-mast"><p class="bh-meta"><span>Số đặc biệt</span><span>${
        d ? dateLine(c) : 'Phát hành tại gia'
      }</span><span>Giá: một lời chúc</span></p><p class="bh-title">Báo Hỷ</p><p class="bh-sub">Tin vui của hai gia đình · Phát hành tại gia</p></div>
<p class="sh-kicker">Tin vui</p><h1 class="sh-names">${n.groom} <span class="sh-amp">&amp;</span> ${n.bride}<span class="bh-head2">Chính thức về chung một nhà</span></h1><p class="bh-deck">Hai gia đình trân trọng báo tin lễ thành hôn của ${c.groom.fullName} và ${c.bride.fullName}.</p>
<div class="bh-front"><figure class="bh-photo"><div class="bh-ht">${heroImage(c)}</div><figcaption class="bh-cap">Ảnh: ${n.groom} và ${n.bride}.</figcaption></figure><div class="bh-side"><h3>Ngày trọng đại</h3>${
        d ? html`<p class="sh-date">${dateLine(c)}</p>` : ''
      }${lunarLine(c)}${c.countdownTarget !== null ? html`<h3>Đếm ngược</h3>${countdown(c)}` : ''}</div></div></section>`,
    countdown: () => html``,
    calendar: (c, l) => {
      const cal = monthCalendar(c);
      if (!cal.value || !d) return html``;
      return section(
        'calendar',
        l.calendar,
        html`<div class="bh-cal"><div class="bh-leaf"><p class="bh-leaf-m">Tháng ${d.month} · ${d.year}</p><p class="bh-leaf-d">${d.day}</p><p class="bh-leaf-w">${d.weekday}</p>${lunarLine(
          c,
          'Âm lịch:',
        )}</div>${cal}</div>`,
      );
    },
    invitation: (c, l) => section('invitation', l.invitation, families(c), { lead: l.invitationLead }),
    thanks: (c, l) =>
      c.data.thanks ? section('thanks', l.thanks, html`<div class="bh-ad"><p class="sh-thanks-text">${multiline(c.data.thanks)}</p><p class="sh-sign">${n.groom} &amp; ${n.bride}</p></div>`) : html``,
  },
})}</div>`;
  },
};
