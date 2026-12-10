import { monthCalendar } from '../../components/calendar';
import { composeBody } from '../../components/compose';
import { cover as coverBlock } from '../../components/cover';
import { families } from '../../components/families';
import { giftCards, hasGift } from '../../components/gift';
import { header } from '../../components/header';
import { dateLine, heroImage, lunarLine, names } from '../../components/hero';
import { image } from '../../components/media';
import { galleryGrid, sessionCards } from '../../components/photos';
import { scheduleCards } from '../../components/schedule';
import { section } from '../../components/section';
import { fmtDate } from '../../lib/datetime';
import { html, multiline, raw, type SafeHtml } from '../../lib/html';
import type { Theme, ThemeManifest } from '../../types';
import manifestJson from './manifest.json';

const SANS = "'Archivo',system-ui,-apple-system,'Segoe UI',sans-serif";
const SERIF = "'Newsreader',Georgia,serif";

/** Mũi tên mảnh trên hộp mừng cưới (SVG tự vẽ). */
const ARROW = raw(
  '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="6" width="18" height="12"/><path d="M3 6l9 7 9-7"/></svg>',
);

const css = String.raw`
:root{--tool-bg:var(--card);--tool-ink:var(--ink);--tool-line:var(--ink);--cal-accent:var(--accent);--cal-on-accent:var(--on-accent);--gift-radius:0}
body{font-family:${SANS}}
.sh-page{--wrap:1160px}
.sh-ph{color:var(--muted)}
.ed-hero{position:relative;display:flex;flex-direction:column;justify-content:space-between;min-height:560px;min-height:clamp(560px,92vh,820px);min-height:clamp(560px,92svh,820px);padding:0 clamp(20px,5vw,64px) clamp(28px,5vw,56px);background:var(--hero);color:#fff;overflow:hidden}
.ed-hero .sh-hero-media{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.ed-hero .sh-ph,.ed-cv-img.sh-ph{background:repeating-linear-gradient(135deg,rgba(255,255,255,.035) 0 2px,transparent 2px 14px),radial-gradient(ellipse at 70% 30%,rgba(255,255,255,.12),transparent 60%),var(--hero);color:rgba(255,255,255,.5)}
.ed-shade,.sh-cover--classic::before{position:absolute;inset:0;background:linear-gradient(rgba(0,0,0,.38),rgba(0,0,0,0) 26%,rgba(0,0,0,0) 45%,rgba(0,0,0,.62));pointer-events:none}
.ed-hero>*:not(.sh-hero-media):not(.ed-shade){position:relative}
.ed-hero .sh-header{width:100%;max-width:1160px;margin:0 auto}
.sh-brand{font-size:13px;letter-spacing:.3em;text-transform:uppercase}
.sh-music{border:1px solid currentColor;background:transparent;color:inherit}
.sh-music--float{background:var(--ink);color:var(--bg);border-color:var(--ink)}
.ed-hero-text{width:100%;max-width:1160px;margin:0 auto}
.sh-kicker{margin:0 0 16px;font-size:13px;font-weight:600;letter-spacing:.2em;text-transform:uppercase}
.sh-names{margin:0;font-weight:800;font-size:clamp(52px,12vw,168px);line-height:.92;letter-spacing:-.03em;text-transform:uppercase}
.sh-date{margin:20px 0 0;font-size:clamp(16px,2vw,20px)}
.ed-hero .sh-lunar{margin:6px 0 0;font-family:${SERIF};font-style:italic;font-size:16px;opacity:.85}
.sh-cd{display:flex;border-bottom:1px solid var(--ink)}
.sh-cd-cell{flex:1 1 0;min-width:0;padding:24px 0}
.sh-cd-num{font-size:clamp(36px,6vw,64px);font-weight:800;line-height:1;letter-spacing:-.02em}
.sh-cd-lbl{margin-top:6px;font-size:13px;color:var(--muted)}
.sh-sec{padding:clamp(56px,9vw,112px) 0;border-bottom:1px solid var(--ink)}
.sh-h2{margin:0 0 32px;font-size:14px;font-weight:600;letter-spacing:.1em;text-transform:uppercase}
.ed-no{display:block;margin-bottom:10px;font-size:clamp(48px,7vw,96px);font-weight:800;line-height:.9;letter-spacing:-.04em}
.sh-lead{margin:0 0 40px;font-size:clamp(24px,3.4vw,40px);font-weight:300;line-height:1.3;overflow-wrap:break-word}
.sh-fams{display:flex;flex-wrap:wrap;gap:32px}
.sh-fam{flex:1 1 220px;min-width:0}
.sh-fam-lbl{margin:0 0 8px;font-size:13px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
.sh-fam-body{margin:0;font-size:16px;line-height:1.7}
.sh-fam-child{margin:16px 0 0;font-size:13px;color:var(--muted)}
.sh-fam-role{display:block;font-weight:600;letter-spacing:.1em;text-transform:uppercase}
.sh-fam-child strong{display:block;margin-top:2px;font-family:${SERIF};font-style:italic;font-weight:400;font-size:26px;line-height:1.25;color:var(--ink)}
@media (min-width:900px){
.sh-sec--invitation,.sh-sec--calendar,.sh-sec--thanks{display:grid;grid-template-columns:1fr 3fr;column-gap:32px;align-items:start}
.sh-sec--invitation>*,.sh-sec--calendar>*,.sh-sec--thanks>*{grid-column:2}
.sh-sec--invitation>.sh-h2,.sh-sec--calendar>.sh-h2,.sh-sec--thanks>.sh-h2{grid-column:1;grid-row:1/span 3}
}
.sh-sec--calendar .sh-cal{margin:0;max-width:440px}
.sh-cal-head{text-align:left;font-weight:600;color:var(--ink)}
.sh-cal-d.is-wed::before{border-radius:0}
.sh-sec--calendar .sh-lunar{margin:20px 0 0;text-align:left;font-family:${SERIF};font-style:italic;font-size:18px}
.sh-ev{display:flex;flex-direction:column;padding:24px 0;border-top:1px solid var(--line)}
.sh-ev-lbl{order:-1;margin:0;font-size:20px;font-weight:600}
.sh-ev-time{order:-2;margin:0 0 4px;font-size:28px;font-weight:800}
.sh-ev-date,.sh-ev-lunar{margin:4px 0 0;font-size:14px;color:var(--muted)}
.sh-ev-lunar{font-family:${SERIF};font-style:italic;font-size:15px;opacity:1}
.sh-ev-place{margin:10px 0 16px;font-size:15px;line-height:1.6;color:var(--muted)}
@media (min-width:900px){
.sh-ev{display:grid;grid-template-columns:150px minmax(0,1fr) minmax(0,1.3fr) auto;column-gap:32px;align-items:center}
.sh-ev-time{grid-column:1;grid-row:1/span 3;margin:0}
.sh-ev-lbl{grid-column:2;grid-row:1}
.sh-ev-date{grid-column:2;grid-row:2}
.sh-ev-lunar{grid-column:2;grid-row:3;margin-bottom:0}
.sh-ev-place{grid-column:3;grid-row:1/span 3;margin:0}
.sh-ev-actions{grid-column:4;grid-row:1/span 3;justify-content:flex-end}
}
.sh-btn{padding:0 20px;font-weight:600;border-radius:0}
.sh-btn--solid{background:var(--accent);color:var(--on-accent);border:1px solid var(--accent)}
.sh-btn--solid::after{content:"\2192";margin-left:8px}
.sh-btn--outline{background:transparent;color:var(--ink);border:1px solid var(--ink)}
.sh-sessions{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:32px 24px;margin-bottom:40px}
.sh-session{min-width:0}
.sh-session-media{aspect-ratio:4/5;background:var(--ph)}
.sh-session:nth-child(2n) .sh-session-media{background:var(--ph2)}
.sh-session-text{padding-top:12px;border-top:1px solid var(--ink);margin-top:12px}
.sh-session-title{margin:0;font-size:15px;font-weight:600;letter-spacing:.04em;text-transform:uppercase}
.sh-session-count{display:inline;font-weight:400;color:var(--muted);text-transform:none;letter-spacing:0}
.sh-session-desc{margin:6px 0 0;font-family:${SERIF};font-style:italic;font-size:17px;line-height:1.5;color:var(--muted)}
.sh-gallery{grid-template-columns:repeat(auto-fill,minmax(150px,1fr));grid-auto-flow:dense}
.sh-gi:nth-child(7n+1),.sh-gi:nth-child(7n+5){grid-column:span 2;grid-row:span 2}
.sh-hint{margin:16px 0 0;font-family:${SERIF};font-style:italic;font-size:15px;color:var(--muted)}
.sh-gifts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:24px}
.sh-gift{padding:24px;border:1px solid var(--ink);background:var(--card)}
.sh-gift-lbl{margin:0 0 16px;font-size:13px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
.sh-gift-box{flex-direction:row;justify-content:flex-start;gap:16px;max-width:none;min-height:96px;padding:0 20px;border:1px solid var(--ink);background:var(--soft);text-align:left}
.sh-gift-box-txt{font-size:15px;font-weight:600;letter-spacing:.04em}
.sh-gift-body{display:grid;grid-template-columns:160px minmax(0,1fr);column-gap:20px;align-items:start}
.sh-qr{grid-row:1/span 2;width:160px;margin:0}
.sh-gift-info{margin:0;font-size:15px;line-height:1.7;overflow-wrap:anywhere}
.sh-copy{justify-self:start;margin-top:12px;border:1px solid var(--ink);background:transparent;color:var(--ink);font-weight:600}
@media (max-width:520px){.sh-gift-body{grid-template-columns:minmax(0,1fr);row-gap:16px}.sh-qr{grid-row:auto;width:200px}}
.sh-thanks-text{margin:0;max-width:820px;font-size:clamp(24px,3.4vw,40px);font-weight:300;line-height:1.3}
.sh-sign{margin:24px 0 0;font-family:${SERIF};font-style:italic;font-size:22px;color:var(--muted)}
.ed-bye{margin:0;padding:clamp(48px,8vw,96px) 0 0;font-size:clamp(36px,7vw,88px);font-weight:800;line-height:1;letter-spacing:-.015em;text-transform:uppercase}
.sh-footer{padding-top:clamp(40px,6vw,72px)}
.sh-share{color:var(--ink);border-radius:0}
.sh-cover--classic{justify-content:flex-start;align-items:flex-end;padding:24px clamp(20px,5vw,64px) clamp(32px,6vw,64px);background:var(--hero);color:#fff;text-align:left}
.sh-cover--classic::before{content:"";z-index:1}
.ed-cv-img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:0}
.sh-cover--classic .sh-cover-inner{max-width:1160px}
.sh-cover--classic .sh-cover-inner>*:not(.ed-cv-img){position:relative;z-index:2}
.sh-cover--classic .sh-cover-inner>.ed-mast{position:absolute;top:24px;left:clamp(20px,5vw,64px);right:clamp(20px,5vw,64px)}
.ed-mast{display:flex;justify-content:space-between;gap:16px;margin:0;padding-bottom:12px;border-bottom:1px solid rgba(255,255,255,.6);font-size:12px;font-weight:600;letter-spacing:.24em;text-transform:uppercase}
.sh-cover-guest{font-family:${SERIF};font-size:20px}
.sh-cover-kicker{margin:0 0 16px;font-size:13px;font-weight:600;letter-spacing:.2em;text-transform:uppercase}
.sh-cover-names{margin:0;font-weight:800;font-size:clamp(52px,12vw,150px);line-height:.92;letter-spacing:-.03em;text-transform:uppercase}
.sh-cover-date{margin:18px 0 0;font-family:${SERIF};font-style:italic;font-size:20px}
.sh-cover .sh-open{margin-top:28px;border:0;border-radius:0;background:#fff;color:#111;font-weight:600;letter-spacing:.04em}
.sh-cover:not(.sh-cover--classic){background:var(--bg);color:var(--ink)}
.sh-cover:not(.sh-cover--classic) .ed-cv-img,.sh-cover:not(.sh-cover--classic) .ed-mast{display:none}
.sh-cover:not(.sh-cover--classic) .sh-open{background:var(--ink);color:var(--bg)}
.sh-cv-mono{font-weight:800}
`;

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export const editorial: Theme = {
  manifest: manifestJson as ThemeManifest,
  fontsHref:
    'https://fonts.googleapis.com/css2?family=Archivo:wght@300;400;600;800&family=Newsreader:ital,wght@0,400;1,400&display=swap',
  css,
  cover: (ctx) =>
    coverBlock(ctx, {
      kicker: 'Số đặc biệt · Báo tin vui',
      openLabel: 'Mở số đặc biệt →',
      ornament: html`${image(ctx, ctx.data.media.hero, { cls: 'ed-cv-img', priority: true, fallbackAlt: '' })}<p class="ed-mast"><span>Số 01</span><span>${
        ctx.date ? fmtDate(ctx.date) : 'Ấn phẩm cưới'
      }</span></p>`,
      stacked: true,
    }),
  body(ctx) {
    let no = 0;
    const head = (label: string): SafeHtml => html`<h2 class="sh-h2"><span class="ed-no">${pad2(++no)}</span>${label}</h2>`;
    const sec = (id: string, label: string, inner: SafeHtml, lead?: string): SafeHtml =>
      section(id, undefined, html`${lead ? html`<p class="sh-lead">${lead}</p>` : ''}${inner}`, { before: head(label) });
    const n = names(ctx);
    const hero = html`<section class="sh-hero ed-hero">${heroImage(ctx)}<div class="ed-shade" aria-hidden="true"></div>${header(
      ctx,
      html`The Wedding`,
    )}<div class="ed-hero-text"><p class="sh-kicker">Báo tin vui</p><h1 class="sh-names">${n.groom}<br>&amp; ${n.bride}</h1>${
      ctx.date ? html`<p class="sh-date">${dateLine(ctx)}</p>` : ''
    }${lunarLine(ctx)}</div></section>`;
    return html`${hero}<div class="sh-wrap">
${composeBody(ctx, {
  labels: {
    invitation: 'Lời mời',
    invitationLead: 'Chúng tôi trân trọng mời bạn đến chung vui trong ngày cưới — một ngày đơn giản, ấm áp, có đủ những người thương.',
    calendar: 'Ngày trọng đại',
    schedule: 'Lịch trình',
    sessions: 'Khoảnh khắc',
    gallery: 'Album',
    giftGroom: 'Chú rể',
    giftBride: 'Cô dâu',
    gift: 'Mừng cưới',
    thanks: 'Cảm ơn',
  },
  overrides: {
    hero: () => html``,
    invitation: (c, l) => sec('invitation', l.invitation, families(c), l.invitationLead),
    calendar: (c, l) => {
      const cal = monthCalendar(c);
      return cal.value ? sec('calendar', l.calendar, html`${cal}${lunarLine(c)}`) : html``;
    },
    schedule: (c, l) => (c.events.length ? sec('schedule', l.schedule, scheduleCards(c, { lunarPrefix: 'Tức' })) : html``),
    sessions: (c, l) => (c.sessions.length ? sec('sessions', l.sessions, sessionCards(c)) : html``),
    gallery: (c, l) => {
      const g = galleryGrid(c, 'Chạm vào ảnh để xem lớn');
      return g.value ? sec('gallery', l.gallery, g) : html``;
    },
    gift: (c, l) =>
      hasGift(c)
        ? sec('gift', l.gift, giftCards(c, { groomLabel: l.giftGroom, brideLabel: l.giftBride, boxLabel: 'Mở phong bì mừng cưới', boxIcon: ARROW }))
        : html``,
    thanks: (c, l) =>
      c.data.thanks
        ? sec('thanks', l.thanks, html`<p class="sh-thanks-text">${multiline(c.data.thanks)}</p><p class="sh-sign">— ${n.groom} &amp; ${n.bride}</p>`)
        : html``,
  },
})}<p class="ed-bye">Hẹn gặp bạn<br>ngày vui.</p></div>`;
  },
};

