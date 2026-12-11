import { monthCalendar } from '../../components/calendar';
import { composeBody } from '../../components/compose';
import { cover as coverBlock } from '../../components/cover';
import { families } from '../../components/families';
import { giftCards, hasGift } from '../../components/gift';
import { header } from '../../components/header';
import { countdown, dateLine, heroImage, lunarLine, names } from '../../components/hero';
import { scheduleCards } from '../../components/schedule';
import { section } from '../../components/section';
import { thanks } from '../../components/thanks';
import { html, raw } from '../../lib/html';
import type { Theme, ThemeManifest } from '../../types';
import manifestJson from './manifest.json';

/**
 * Rượu vang – bữa tiệc tối dưới ánh nến. Đỏ rượu là màu chủ, kem là ánh sáng.
 * Khối kem và khối đỏ rượu đảo xen kẽ (lời mời, hộp mừng cưới tràn viền); ảnh trong khung
 * "nhãn vang" cắt góc lõm; lịch trình như thực đơn (giờ ở cột trái như giá món).
 * Màn mở: thẻ kem treo bằng ruy băng giữa hai cánh cửa nhung đỏ (kiểu `doors`).
 */

const PF = "'Playfair Display',Georgia,serif";

const BOW_PATHS =
  '<path d="M42 22C31 7 9 3 7 14s15 17 35 8zm0 0c11-15 33-19 35-8s-15 17-35 8zM39 24 28 50l7-3 5 5 2-27zm6 0 11 26-7-3-5 5-2-27z" fill="currentColor"/><path d="M42 22C33 12 17 9 15 15s11 10 27 7zm0 0c9-10 25-13 27-7s-11 10-27 7z" fill-opacity=".18"/><ellipse cx="42" cy="23" rx="6" ry="7" fill="currentColor"/>';

/**
 * Hoạ tiết tự vẽ, khai báo MỘT lần (symbol) rồi dùng lại bằng <use> để HTML nhẹ:
 * `#rv-r` nhành hồng vẽ nét, `#rv-b` nơ ruy băng.
 */
const SPRITE = raw(
  `<svg class="rv-sprite" aria-hidden="true"><symbol id="rv-r" viewBox="0 0 132 36"><g fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"><path d="M2 18h34M96 18h34" opacity=".6"/><path d="M38 18c5-6 11-7 14-3-4 5-10 6-14 3zM94 18c-5-6-11-7-14-3 4 5 10 6 14 3z" fill="currentColor" fill-opacity=".18"/><path d="M52 18c0-7 6-12 14-12s14 5 14 12-6 12-14 12-14-5-14-12zM66 11c-4 0-7 3-7 7 0 3 3 5 6 5s5-2 5-5-2-4-4-4-3 1-3 3M53 15c4 0 7 4 7 9M79 15c-4 0-7 4-7 9M58 9c3 2 5 4 6 7M74 9c-3 2-5 4-6 7"/></g></symbol><symbol id="rv-b" viewBox="0 0 84 52">${BOW_PATHS}</symbol></svg>`,
);
const ROSE = raw('<svg class="rv-rose" width="132" height="36" aria-hidden="true"><use href="#rv-r"/></svg>');
const BOW = raw('<svg class="rv-bow" width="84" height="52" aria-hidden="true"><use href="#rv-b"/></svg>');
/** Nơ ở màn mở: vẽ trọn (màn mở có thể render mà không có thân trang). */
const BOW_COVER = raw(`<svg class="rv-bow" width="84" height="52" viewBox="0 0 84 52" aria-hidden="true">${BOW_PATHS}</svg>`);

/** Góc lõm của "nhãn vang" (mask 4 góc, bán kính qua biến --n). */
const NOTCH = ['0 0', '100% 0', '0 100%', '100% 100%']
  .map((p) => `radial-gradient(var(--n) at ${p},#0000 98%,#000) ${p}/51% 51% no-repeat`)
  .join(',');

const css = String.raw`
:root{--fx-color:var(--flower);--cal-accent:var(--accent);--cal-on-accent:var(--cream);--cal-sun:var(--flower);--tool-bg:var(--card);--tool-ink:var(--accent);--tool-line:var(--gold);--gift-radius:4px}
body{font-family:'Lora',Georgia,serif}
.sh-page{--wrap:1100px}
.rv-sprite{position:absolute;width:0;height:0}
.sh-brand,.sh-names,.rv-vintage,.sh-cd-num,.sh-h2,.sh-cal-head,.sh-fam-child strong,.rv-menu,.sh-ev-time,.sh-ev-lbl,.sh-session-title,.sh-gift-lbl,.sh-sign,.sh-cover-names,.sh-cv-mono{font-family:${PF};font-weight:400}
.sh-brand,.sh-amp,.sh-lunar,.rv-vintage,.sh-lead,.sh-cal-head,.sh-fam-addr,.sh-fam-child strong,.rv-menu,.sh-ev-lunar,.sh-session-title,.sh-hint,.sh-gift-lbl,.sh-thanks-text,.sh-sign,.sh-cv-mono{font-style:italic}
.sh-kicker,.sh-date,.sh-cd-lbl,.sh-fam-lbl,.sh-fam-child,.sh-btn,.sh-gift-box-txt,.sh-cover-kicker,.sh-cover-date,.sh-open{text-transform:uppercase;letter-spacing:.2em}
.sh-brand{font-size:22px;color:var(--accent)}
.sh-music{border:1px solid var(--gold);background:var(--card);color:var(--accent)}
.sh-ph{background:repeating-linear-gradient(45deg,#0000 0 13px,rgba(140,42,53,.06) 0 14px),repeating-linear-gradient(-45deg,#0000 0 13px,rgba(140,42,53,.06) 0 14px),var(--ph)}
.sh-ph--alt{background-color:var(--ph2)}
.rv-label,.rv-label::after,.sh-hero-media,.sh-session-media{-webkit-mask:${NOTCH};mask:${NOTCH}}
.rv-rose{display:block;margin:0 auto;color:var(--flower);max-width:100%}
.rv-hero{display:grid;gap:clamp(32px,6vw,80px);align-items:center;padding-top:clamp(16px,4vw,48px)}
@media (min-width:900px){.rv-hero{grid-template-columns:1.05fr .95fr}}
.rv-hero-text{text-align:center;min-width:0}
.sh-kicker{margin:0 0 20px;font-size:12px;letter-spacing:.3em;color:var(--muted)}
.sh-names{margin:0;font-size:clamp(56px,9vw,104px);line-height:1.02;color:var(--accent)}
.sh-names span{display:block}
.sh-amp{font-size:.62em;color:var(--flower);line-height:1.25}
.rv-hero .rv-rose{margin-top:22px}
.sh-date{margin:18px 0 0;font-size:17px;letter-spacing:.14em}
.sh-lunar{margin:8px 0 0;font-size:15px;color:var(--muted)}
.rv-label{position:relative;max-width:460px;margin:0 auto;padding:12px;background:var(--accent);--n:30px}
.rv-label::after{content:"";position:absolute;inset:6px;border:1px solid var(--gold);opacity:.7;--n:26px}
.sh-hero-media{width:100%;aspect-ratio:4/5;height:auto;object-fit:cover;--n:22px}
.rv-vintage{margin:16px 0 0;text-align:center;font-size:15px;color:var(--muted)}
.sh-cd{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));max-width:440px;margin:32px auto 0;border:solid var(--gold);border-width:1px 0}
.sh-cd-cell{padding:14px 0 12px}
.sh-cd-cell+.sh-cd-cell{border-left:1px solid var(--line)}
.sh-cd-num{font-size:34px;line-height:1.15;color:var(--accent)}
.sh-cd-lbl{font-size:11px;color:var(--muted)}
.sh-sec{padding:clamp(72px,11vw,128px) 0 0}
.sh-h2{margin:0 0 40px;text-align:center;font-size:clamp(34px,5.2vw,52px);line-height:1.15;color:var(--accent)}
.sh-h2::after{content:"";display:block;width:64px;height:1px;margin:20px auto 0;background:var(--gold)}
.sh-lead{margin:-12px auto 40px;max-width:560px;text-align:center;font-size:16px;line-height:1.85;color:var(--muted)}
.sh-cal,.rv-menu-card,.sh-gift{background:var(--card);outline:1px solid var(--gold);outline-offset:-9px}
.sh-cal{max-width:420px;padding:28px 18px 18px}
.sh-cal-head{font-size:20px;letter-spacing:.04em;text-transform:none;color:var(--accent)}
.sh-cal-d.is-wed::before{box-shadow:0 0 0 3px var(--card),0 0 0 4px var(--gold)}
.rv-band{margin:clamp(72px,11vw,128px) calc(50% - 50vw) 0;padding:clamp(64px,10vw,112px) clamp(20px,5vw,64px);background:radial-gradient(90% 60% at 50% 0,rgba(255,255,255,.07),#0000 70%),var(--accent);color:var(--cream)}
.rv-band>*{max-width:900px;margin-left:auto;margin-right:auto}
.rv-band .sh-h2,.rv-band .sh-lead{color:var(--cream)}
.rv-band .rv-rose{color:var(--glow);margin-bottom:28px}
.sh-fams{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);text-align:center}
.sh-fam{min-width:0;padding:0 clamp(4px,2vw,40px)}
.sh-fam-body,.sh-fam-addr,.sh-fam-child strong{text-wrap:balance}
.sh-fam+.sh-fam{border-left:1px solid rgba(226,197,144,.45)}
.sh-fam-lbl{margin:0 0 12px;font-size:clamp(11px,2.8vw,12px);letter-spacing:clamp(.18em,1vw,.32em);color:var(--glow)}
.sh-fam-body{margin:0;font-size:clamp(12.5px,3.5vw,16px);line-height:1.7}
.sh-fam-addr{display:inline-block;margin-top:6px;font-size:clamp(12px,3.3vw,14px);opacity:.8}
.sh-fam-child{margin:20px 0 0;font-size:clamp(11px,3vw,13px);color:var(--glow)}
.sh-fam-child strong{display:block;margin-top:6px;font-size:clamp(19px,5.2vw,34px);letter-spacing:0;text-transform:none;line-height:1.2;color:var(--cream)}
.rv-menu-card{max-width:760px;margin:0 auto;padding:clamp(28px,5vw,52px) clamp(20px,5vw,56px);box-shadow:0 18px 50px rgba(94,26,34,.08)}
.rv-menu{margin:0 0 8px;text-align:center;font-size:26px;color:var(--flower)}
.sh-ev{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:clamp(16px,4vw,36px);padding:26px 0}
.sh-ev+.sh-ev{border-top:1px dashed var(--line)}
.sh-ev>*{grid-column:2;min-width:0}
.sh-ev-time{grid-column:1;grid-row:1/span 6;margin:0;padding-right:clamp(14px,3vw,30px);border-right:1px solid var(--gold);font-size:clamp(24px,4vw,34px);line-height:1.1;color:var(--accent)}
.sh-ev-lbl{margin:0;font-size:22px;line-height:1.25}
.sh-ev-date{margin:6px 0 0;font-size:14px;color:var(--muted)}
.sh-ev-lunar{margin:2px 0 0;font-size:13px}
.sh-ev-place{margin:10px 0 16px;font-size:15px;line-height:1.65}
.sh-btn{padding:0 20px;border-radius:2px;font-size:12px;letter-spacing:.16em;border:1px solid var(--gold)}
.sh-btn--solid{background:var(--accent);color:var(--cream);border-color:var(--accent)}
.sh-btn--outline,.sh-copy{background:#0000;color:var(--accent)}
.sh-sessions{display:grid;gap:clamp(48px,8vw,96px)}
.sh-session{display:grid;gap:20px 56px;align-items:center}
@media (min-width:820px){.sh-session{grid-template-columns:1fr 1fr}.sh-session-media{grid-row:1/span 2}.sh-session:nth-child(2n) .sh-session-media{grid-column:2}.sh-session:nth-child(2n)>:not(.sh-session-media){grid-column:1}}
.sh-session-media{aspect-ratio:4/5;max-width:440px;margin:0 auto;--n:26px}
.sh-session-text{align-self:end;text-align:center}
.sh-session-title{margin:0;font-size:clamp(28px,3.6vw,38px);line-height:1.2;color:var(--accent)}
.sh-session-desc{margin:12px auto 0;max-width:380px;font-size:16px;line-height:1.8;color:var(--muted)}
.sh-session-thumbs{align-self:start;grid-template-columns:repeat(auto-fill,minmax(70px,1fr));max-width:360px;width:100%;margin:0 auto}
.sh-thumb{border-radius:50%}
.sh-sessions+.sh-gallery{margin-top:clamp(48px,8vw,96px)}
.sh-gallery{grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:clamp(150px,22vw,250px);grid-auto-flow:dense;gap:10px}
@media (min-width:720px){.sh-gallery{grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}}
.sh-gi{aspect-ratio:auto;height:100%}
.sh-gi:nth-child(5n+1){grid-row:span 2}
.sh-hint{margin:18px 0 0;text-align:center;font-size:14px;color:var(--muted)}
.sh-gifts{display:grid;gap:24px;justify-content:center;grid-template-columns:minmax(0,380px)}
@media (min-width:760px){.sh-gifts{grid-template-columns:repeat(auto-fit,minmax(0,380px))}}
.sh-gift{padding:32px 24px;color:var(--ink);text-align:center}
.sh-gift-lbl{margin:0 0 18px;font-size:24px;color:var(--accent)}
.sh-gift-box{position:relative;max-width:220px;min-height:180px;justify-content:flex-end;border:0;color:var(--flower);background:linear-gradient(90deg,#0000 calc(50% - 8px),currentColor 0 calc(50% + 8px),#0000 0),linear-gradient(#0000 calc(42% - 8px),currentColor 0 calc(42% + 8px),#0000 0),var(--ph)}
.sh-gift-box-ic{position:absolute;left:50%;top:42%;transform:translate(-50%,-62%)}
.sh-gift-box-txt{position:relative;padding:6px 14px;background:var(--card);color:var(--accent);font-size:13px}
.rv-bow{display:block;transition:transform .3s,opacity .3s}
.sh-gift-box:hover .rv-bow{transform:rotate(-5deg)}
.sh-qr{padding:8px;border:1px solid var(--gold)}
.sh-gift-info{margin:18px 0 0;font-size:15px;line-height:1.75}
.sh-acc{font-size:19px}
.sh-copy{margin-top:16px}
.sh-sec--thanks{text-align:center}
.sh-sec--thanks .rv-rose{margin-bottom:28px}
.sh-thanks-text{margin:0 auto;max-width:560px;font-size:17px;line-height:1.95}
.sh-sign{margin:28px 0 0;font-size:clamp(30px,4vw,40px);color:var(--flower)}
.sh-footer{padding-top:clamp(64px,10vw,112px)}
.sh-share{color:var(--accent);border-color:var(--gold)}
.sh-cover{background:var(--accent);color:var(--cream);--cv-door:var(--accent);--cv-line:var(--gold);--cv-accent:var(--gold);--cv-paper:var(--card);--cv-paper2:var(--ph);--cv-ink:var(--ink);--cv-seal:var(--flower);--cv-seal-font:${PF}}
.sh-cover-kicker{margin:0 0 16px;font-size:11px;letter-spacing:.3em;opacity:.85}
.sh-cover-names{margin:0;font-size:clamp(42px,12vw,64px);line-height:1.08}
.sh-cover .sh-amp{display:inline-block;margin:2px 0;font-size:.7em}
.sh-cover-date{margin:18px 0 0;font-size:13px}
.sh-open{background:var(--cream);color:var(--accent);border:0;border-radius:2px;font-size:12px;letter-spacing:.24em}
.sh-cv-door--l{background:linear-gradient(90deg,rgba(0,0,0,.2),rgba(255,255,255,.07) 92%,rgba(0,0,0,.25)),var(--accent)}
.sh-cv-door--r{background:linear-gradient(270deg,rgba(0,0,0,.2),rgba(255,255,255,.07) 92%,rgba(0,0,0,.25)),var(--accent)}
.sh-cv-door::after{width:8px;height:44px;bottom:calc(50% - 22px);border-radius:4px;background:var(--gold)}
.sh-cover--doors .sh-cover-inner,.sh-cover--classic .sh-cover-inner{position:relative;max-width:340px;padding:64px 26px 34px;background:var(--card);color:var(--ink);box-shadow:0 30px 70px rgba(0,0,0,.4);outline:1px solid var(--gold);outline-offset:-9px}
.sh-cover-inner::before{content:"";position:absolute;left:50%;bottom:100%;width:12px;height:100vh;margin-left:-6px;background:linear-gradient(90deg,rgba(0,0,0,.12),#0000 40%,rgba(0,0,0,.15)),var(--flower)}
.sh-cover-inner>.rv-bow{position:absolute;left:50%;top:-26px;margin-left:-42px;color:var(--flower)}
.sh-cover--doors.is-opening .rv-bow{transform:translateY(-14px) scale(.5) rotate(25deg);opacity:0}
.sh-cover--doors .sh-cover-names,.sh-cover--classic .sh-cover-names{color:var(--accent)}
.sh-cover--doors .sh-amp,.sh-cover--classic .sh-amp{color:var(--flower)}
.sh-cover--doors .sh-open,.sh-cover--classic .sh-open{background:var(--accent);color:var(--cream);margin-top:28px}
.sh-cover--doors .sh-cover-kicker,.sh-cover--classic .sh-cover-kicker{color:var(--muted)}
.sh-cover:not(.sh-cover--doors):not(.sh-cover--classic) .sh-cover-inner>.rv-bow,.sh-cover:not(.sh-cover--doors):not(.sh-cover--classic) .sh-cover-inner::before{display:none}
`;

export const ruouVang: Theme = {
  manifest: manifestJson as ThemeManifest,
  fontsHref:
    'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;1,400&family=Lora:ital,wght@0,400;0,500;1,400&display=swap',
  css,
  cover: (ctx) => coverBlock(ctx, { kicker: 'Trân trọng kính mời', ornament: BOW_COVER, stacked: true, hint: 'Chạm để mở thiệp' }),
  body(ctx) {
    const n = names(ctx);
    const year = ctx.date?.year;
    return html`${SPRITE}<div class="sh-wrap">${header(ctx, html`${n.groom} &amp; ${n.bride}`)}
${composeBody(ctx, {
  labels: {
    calendar: 'Lưu lại ngày này',
    invitation: 'Thân mời',
    invitationLead:
      'Hai gia đình trân trọng kính mời quý khách đến dự buổi tiệc mừng lễ thành hôn, cùng nâng ly chúc phúc cho đôi trẻ.',
    schedule: 'Trình tự hôn lễ',
    sessions: 'Chuyện của chúng mình',
    gallery: 'Khoảnh khắc',
    gift: 'Gửi lời chúc',
    giftLead: 'Nếu không thể đến chung vui, bạn có thể gửi lời chúc qua hộp quà nhỏ dưới đây.',
    giftGroom: 'Gửi chú rể',
    giftBride: 'Gửi cô dâu',
    thanks: 'Cảm ơn bạn',
  },
  overrides: {
    hero: (c, l) =>
      html`<section class="sh-hero rv-hero"><div class="rv-hero-text"><p class="sh-kicker">${l.heroKicker}</p><h1 class="sh-names"><span>${n.groom}</span><span class="sh-amp">&amp;</span><span>${n.bride}</span></h1>${ROSE}${
        c.date ? html`<p class="sh-date">${dateLine(c)}</p>` : ''
      }${lunarLine(c)}${countdown(c)}</div><div><div class="rv-label">${heroImage(c)}</div>${
        year ? html`<p class="rv-vintage">Niên vụ ${year}</p>` : ''
      }</div></section>`,
    countdown: () => html``,
    calendar: (c, l) => {
      const cal = monthCalendar(c);
      return cal.value ? section('calendar', l.calendar, cal) : html``;
    },
    invitation: (c, l) =>
      html`<section class="sh-sec sh-sec--invitation rv-band" id="sh-invitation">${ROSE}<h2 class="sh-h2">${l.invitation}</h2><p class="sh-lead">${l.invitationLead}</p>${families(c)}</section>`,
    schedule: (c, l) =>
      c.events.length
        ? section('schedule', l.schedule, html`<div class="rv-menu-card"><p class="rv-menu">Thực đơn ngày vui</p>${scheduleCards(c)}</div>`)
        : html``,
    gift: (c, l) =>
      hasGift(c)
        ? html`<section class="sh-sec sh-sec--gift rv-band" id="sh-gift"><h2 class="sh-h2">${l.gift}</h2><p class="sh-lead">${l.giftLead}</p>${giftCards(
            c,
            { groomLabel: l.giftGroom, brideLabel: l.giftBride, boxIcon: BOW },
          )}</section>`
        : html``,
    thanks: (c, l) => thanks(c, { title: l.thanks, before: ROSE, signature: true }),
  },
})}</div>`;
  },
};
