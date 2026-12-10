import { monthCalendar } from '../../components/calendar';
import { cover as coverBlock, monogram } from '../../components/cover';
import { families } from '../../components/families';
import { giftCards, hasGift } from '../../components/gift';
import { header } from '../../components/header';
import { countdown, dateLine, heroImage, lunarLine, names } from '../../components/hero';
import { galleryGrid, sessionCards } from '../../components/photos';
import { schedule } from '../../components/schedule-section';
import { adSlot, section } from '../../components/section';
import { thanks } from '../../components/thanks';
import { fmtDate } from '../../lib/datetime';
import { html, raw } from '../../lib/html';
import type { Theme, ThemeManifest } from '../../types';
import manifestJson from './manifest.json';

const SERIF = "'Cormorant Infant',Georgia,serif";
const SCRIPT = "'Corinthia',cursive";

/** Ngôi sao 4 cánh tại (x, y), bán kính s. */
const spark = (x: number, y: number, s: number) =>
  `M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}Z`;

/** Chòm sao hình trái tim (tự vẽ): 14 sao nối dây, hai sao sáng ở hai đỉnh là cô dâu – chú rể. */
const PTS = [
  [60, 30], [50, 16], [34, 10], [18, 18], [12, 36], [22, 56], [40, 74],
  [60, 94], [80, 74], [98, 56], [108, 36], [102, 18], [86, 10], [70, 16],
];
const CST = raw(
  `<svg class="ds-cst" viewBox="0 0 120 104" fill="currentColor" aria-hidden="true"><polyline class="ds-cst-l" points="${PTS.map((p) => p.join(',')).join(' ')} 60,30" fill="none" stroke="currentColor" stroke-width=".5"/><g class="ds-cst-s">${PTS.filter((_, i) => i !== 2 && i !== 12)
    .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.5"/>`)
    .join('')}<circle cx="6" cy="90" r=".9"/><circle cx="114" cy="96" r=".9"/><circle cx="112" cy="4" r=".9"/></g><path class="ds-cst-b" d="${spark(34, 10, 6)}${spark(86, 10, 6)}"/></svg>`,
);

/** Nền sao tĩnh (CSS thuần, lặp ô). */
const SKY =
  'radial-gradient(1px 1px at 23px 41px,var(--muted) 98%,transparent),radial-gradient(1px 1px at 151px 97px,var(--muted) 98%,transparent),radial-gradient(1.5px 1.5px at 97px 183px,var(--accent) 98%,transparent),radial-gradient(1px 1px at 211px 229px,var(--ink) 98%,transparent)';
const SKY2 =
  'radial-gradient(1.5px 1.5px at 61px 23px,var(--ink) 98%,transparent),radial-gradient(1px 1px at 187px 151px,var(--accent) 98%,transparent),radial-gradient(1px 1px at 13px 199px,var(--ink) 98%,transparent)';

const css = String.raw`
:root{--fx-color:var(--accent);--cal-accent:var(--accent);--cal-on-accent:var(--on);--cal-muted:var(--muted);--cal-sun:var(--accent);--tool-bg:var(--card);--tool-ink:var(--accent);--tool-line:var(--line);--gift-box-bg:var(--ph);--gift-box-ink:var(--accent);--gift-radius:16px}
body{font-family:'Manrope',system-ui,sans-serif;background:var(--deep)}
.sh-page{--wrap:1040px;background:${SKY},linear-gradient(var(--deep),var(--bg) 70vh);background-size:239px 251px,239px 251px,239px 251px,239px 251px,100% 100%}
@keyframes ds-tw{0%,100%{opacity:.25}50%{opacity:1}}
.sh-brand{font-family:${SERIF};font-size:15px;letter-spacing:.32em;text-transform:uppercase;color:var(--accent)}
.sh-music{border:1px solid var(--line);background:var(--card);color:var(--accent)}
.ds-cst{display:block;width:120px;height:auto;margin:0 auto;color:var(--accent);overflow:visible}
.ds-cst-l{opacity:.55}
.ds-cst-s circle{animation:ds-tw 3.2s ease-in-out infinite}
.ds-cst-s circle:nth-child(3n){animation-delay:-1.1s}
.ds-cst-s circle:nth-child(3n+1){animation-delay:-2.2s}
.ds-cst-b{filter:drop-shadow(0 0 3px var(--accent))}
.sh-hero{position:relative;padding:clamp(24px,6vw,64px) 0 0;text-align:center}
.sh-hero::before{content:"";position:absolute;inset:0;background:${SKY2};background-size:251px 263px;animation:ds-tw 6s ease-in-out infinite;pointer-events:none}
.ds-hero .ds-cst{width:clamp(120px,20vw,168px)}
.sh-kicker{margin:28px 0 14px;font-size:12px;letter-spacing:.34em;text-transform:uppercase;color:var(--muted)}
.sh-names{margin:0;font-family:${SERIF};font-weight:400;font-size:clamp(54px,10vw,104px);line-height:1;letter-spacing:.01em}
.sh-amp{font-family:${SCRIPT};font-size:.82em;color:var(--accent)}
.sh-names .sh-amp{display:block;margin:6px 0 2px;line-height:.9}
.sh-date{display:flex;align-items:center;justify-content:center;gap:14px;margin:30px 0 0;font-size:14px;letter-spacing:.22em;text-transform:uppercase;color:var(--accent)}
.sh-date::before,.sh-date::after{content:"";width:40px;height:1px;background:var(--accent);opacity:.5}
.sh-lunar{margin:10px 0 0;font-size:14px;color:var(--muted)}
.ds-moon{position:relative;width:min(76vw,360px);aspect-ratio:1;margin:56px auto 0;border-radius:50%;box-shadow:0 0 90px -20px var(--accent)}
.ds-moon::before{content:"";position:absolute;inset:-16px;border:1px dashed var(--accent);border-radius:50%;opacity:.35}
.ds-moon .sh-hero-media{width:100%;height:100%;border-radius:50%;object-fit:cover}
.ds-moon .sh-ph{background:radial-gradient(circle at 36% 34%,var(--ph2),var(--ph) 55%,var(--deep));box-shadow:inset -18px -14px 40px rgba(0,0,0,.35)}
.ds-cd{margin:56px auto 0;text-align:center}
.ds-cd-t{margin:0;font-family:${SERIF};font-style:italic;font-size:21px;color:var(--muted)}
.sh-cd{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));max-width:440px;margin:12px auto}
.sh-cd-cell+.sh-cd-cell{border-left:1px solid var(--line)}
.sh-cd-num{font-family:${SERIF};font-size:44px;line-height:1.1;color:var(--accent)}
.sh-cd-lbl{font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:var(--muted)}
.sh-cd-cell:first-child .sh-cd-lbl{font-size:0}
.sh-cd-cell:first-child .sh-cd-lbl::after{content:"Đêm";font-size:11px}
.sh-sec{padding:clamp(72px,11vw,128px) 0 0}
.sh-h2{margin:0 0 36px;text-align:center;font-family:${SERIF};font-weight:400;font-size:clamp(36px,5.4vw,52px);line-height:1.15}
.sh-h2::before{content:"";display:block;width:14px;height:14px;margin:0 auto 18px;background:var(--accent)}
.sh-lead{margin:-16px auto 36px;max-width:540px;text-align:center;font-size:16px;line-height:1.85;color:var(--muted)}
.sh-cal{padding:28px 18px 20px;background:var(--card);border:1px solid var(--line);border-radius:20px}
.sh-cal-head{color:var(--accent)}
.sh-cal-d.is-wed::before{box-shadow:0 0 0 4px var(--card),0 0 0 5px var(--accent),0 0 26px var(--accent)}
.sh-sec--invitation .sh-fams{padding:clamp(32px,6vw,56px) clamp(20px,5vw,56px);background:var(--card);border:1px solid var(--line);border-radius:24px;display:grid;gap:28px;text-align:center}
.sh-fam+.sh-fam{padding-top:28px;border-top:1px solid var(--line)}
.sh-fam-lbl{margin:0 0 10px;font-size:12px;letter-spacing:.3em;text-transform:uppercase;color:var(--accent)}
.sh-fam-body{margin:0;font-size:16px;line-height:1.8}
.sh-fam-addr{color:var(--muted);font-size:14px}
.sh-fam-child{margin:16px 0 0;font-size:14px;color:var(--muted)}
.sh-fam-child strong{display:block;margin-top:2px;font-family:${SERIF};font-size:30px;font-weight:600;color:var(--ink)}
.sh-events{position:relative;display:grid;gap:36px;padding-left:34px}
.sh-events::before{content:"";position:absolute;left:9px;top:10px;bottom:10px;border-left:1px dashed var(--accent);opacity:.5}
.sh-ev{position:relative}
.sh-h2::before,.sh-ev::before{-webkit-clip-path:polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%);clip-path:polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%)}
.sh-ev::before{content:"";position:absolute;left:-33px;top:2px;width:20px;height:20px;background:var(--accent)}
.sh-ev-lbl{margin:0;font-size:12px;letter-spacing:.28em;text-transform:uppercase;color:var(--accent)}
.sh-ev-time{margin:6px 0 2px;font-family:${SERIF};font-size:48px;line-height:1}
.sh-ev-date{margin:0 0 4px;font-size:14px;color:var(--muted)}
.sh-ev-lunar{color:var(--muted)}
.sh-ev-place{margin:0 0 18px;font-size:15px;line-height:1.65}
.sh-btn{padding:0 22px;border-radius:999px;font-weight:600;letter-spacing:.04em}
.sh-btn--solid{background:var(--accent);color:var(--on);border:1px solid var(--accent)}
.sh-btn--outline{background:transparent;color:var(--accent);border:1px solid var(--accent)}
@media (min-width:860px){
.sh-events{grid-template-columns:1fr 1fr;column-gap:96px;padding:0}
.sh-events::before{left:50%}
.sh-ev:nth-child(odd){grid-column:1;text-align:right}
.sh-ev:nth-child(odd) .sh-ev-actions{justify-content:flex-end}
.sh-ev:nth-child(odd)::before{left:auto;right:-58px}
.sh-ev:nth-child(even){grid-column:2;margin-top:120px}
.sh-ev:nth-child(even)::before{left:-58px}
.sh-sec--invitation .sh-fams{grid-template-columns:1fr 1fr;gap:0}
.sh-fam+.sh-fam{padding:0 0 0 32px;margin-left:32px;border:0;border-left:1px solid var(--line)}
}
.sh-sessions{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:48px 32px}
.sh-session-media{aspect-ratio:4/5;border-radius:6px;outline:1px solid var(--line);outline-offset:7px;background:var(--ph)}
.sh-session-title{margin:22px 0 0;font-family:${SERIF};font-style:italic;font-size:28px;line-height:1.2}
.sh-session-desc{margin:6px 0 0;font-size:15px;line-height:1.7;color:var(--muted)}
.sh-thumb{border-radius:4px;overflow:hidden}
.sh-sessions+.sh-gallery{margin-top:48px}
.sh-gallery{grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-flow:dense;gap:8px}
.sh-gi{border-radius:4px}
.sh-gi:nth-child(7n+1){grid-column:span 2;grid-row:span 2}
@media (min-width:760px){.sh-gallery{grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}}
.sh-hint{margin:18px 0 0;text-align:center;font-size:13px;color:var(--muted)}
.sh-gifts{display:flex;flex-wrap:wrap;gap:24px;justify-content:center}
.sh-gift{flex:1 1 280px;max-width:400px;padding:28px 22px;background:var(--card);border:1px solid var(--line);border-radius:22px;text-align:center}
.sh-gift-lbl{margin:0 0 18px;font-family:${SERIF};font-size:24px;color:var(--accent)}
.sh-gift-box{border:1px solid var(--line)}
.sh-qr{width:224px;padding:12px;border-radius:14px;box-shadow:0 0 0 1px var(--accent),0 0 40px -12px var(--accent)}
.sh-gift-info{margin:18px 0 0;font-size:15px;line-height:1.7}
.sh-acc{font-size:18px;color:var(--accent)}
.sh-copy{margin-top:16px;border:1px solid var(--accent);background:transparent;color:var(--accent);border-radius:999px;padding:0 22px}
.sh-sec--thanks{text-align:center}
.sh-thanks-text{margin:0 auto;max-width:540px;font-size:16px;line-height:1.9;color:var(--muted)}
.sh-sign{margin:22px 0 0;font-family:${SCRIPT};font-size:clamp(48px,9vw,68px);line-height:1.1;color:var(--accent)}
.sh-footer{padding-top:clamp(72px,11vw,128px)}
.sh-share{color:var(--accent)}
.sh-ph{color:var(--muted)}
.sh-cover{--cv-paper:var(--card);--cv-paper2:var(--deep);--cv-ink:var(--ink);--cv-accent:var(--accent);--cv-door:var(--bg);--cv-line:var(--accent);background:radial-gradient(ellipse at 50% -10%,var(--ph2),var(--bg) 50%,var(--deep));color:var(--ink)}
.sh-cover::before{content:"";position:absolute;inset:0;background:${SKY};background-size:239px 251px;animation:ds-tw 5s ease-in-out infinite;pointer-events:none}
.sh-cover--classic .sh-cover-inner,.sh-cv-fold{position:relative}
.sh-cv-fold-front,.sh-cv-fold-in{border:1px solid var(--line);border-radius:6px}
.sh-cv-fold-front{box-shadow:0 24px 70px rgba(0,0,0,.5)}
.sh-cv-fold-front::before{content:"";position:absolute;inset:9px;border:1px solid var(--accent);border-radius:3px;opacity:.4;pointer-events:none}
.sh-cover .ds-cst{width:84px}
.sh-cover-kicker{margin:22px 0 14px;font-size:12px;letter-spacing:.3em;text-transform:uppercase;color:var(--muted)}
.sh-cover-names{margin:0;font-family:${SERIF};font-size:clamp(44px,12vw,60px);line-height:1.02}
.sh-cover-date{margin:22px 0 0;font-size:13px;letter-spacing:.26em;color:var(--accent)}
.sh-cover-guest{color:var(--accent)}
.sh-open{margin-top:30px;border:1px solid var(--accent);background:transparent;color:var(--accent);border-radius:999px;font-size:13px;letter-spacing:.24em;text-transform:uppercase}
.sh-cv-mono{font-family:${SCRIPT};font-size:52px;color:var(--accent)}
.sh-cv-ldate{color:var(--muted)}
.sh-cv-fold-in .ds-cst{width:min(56vw,230px);transition:transform 1.4s ease}
.sh-cv-fold-in .ds-cst-l{opacity:.15;transition:opacity .7s ease .45s}
.sh-cover.is-opening .sh-cv-fold-in .ds-cst-l{opacity:1}
.sh-cover.is-opening .sh-cv-fold-in .ds-cst{transform:scale(1.08)}
`;

export const demSao: Theme = {
  manifest: manifestJson as ThemeManifest,
  fontsHref:
    'https://fonts.googleapis.com/css2?family=Cormorant+Infant:ital,wght@0,400;0,600;1,400&family=Manrope:wght@400;500;600&family=Corinthia&display=swap',
  css,
  cover: (ctx) =>
    coverBlock(ctx, {
      kicker: 'Dưới cùng một bầu trời sao',
      ornament: CST,
      stacked: true,
      letter: html`${CST}<p class="sh-cv-mono">${monogram(ctx).replace('&', ' & ')}</p>${
        ctx.date ? html`<p class="sh-cv-ldate">${fmtDate(ctx.date)}</p>` : ''
      }`,
    }),
  body(ctx) {
    const n = names(ctx);
    const plan = ctx.data.plan;
    const cal = monthCalendar(ctx);
    const cd = countdown(ctx);
    return html`<div class="sh-wrap">${header(ctx, html`${monogram(ctx).replace('&', ' ✦ ')}`)}
<section class="sh-hero ds-hero">${CST}<p class="sh-kicker">Trân trọng báo tin lễ thành hôn</p><h1 class="sh-names">${n.groom}<span class="sh-amp">&amp;</span>${n.bride}</h1>${
      ctx.date ? html`<p class="sh-date">${dateLine(ctx)}</p>` : ''
    }${lunarLine(ctx)}<div class="ds-moon">${heroImage(ctx)}</div>${
      cd.value ? html`<div class="ds-cd"><p class="ds-cd-t">Chỉ còn</p>${cd}<p class="ds-cd-t">là tới đêm chung đôi</p></div>` : ''
    }</section>
${cal.value ? section('calendar', 'Đêm ấy', html`${cal}${lunarLine(ctx)}`) : ''}
${section('invitation', 'Lời mời', families(ctx), {
  lead: 'Giữa muôn vì sao, hai chúng tôi đã tìm thấy nhau. Trân trọng kính mời bạn đến chung vui và cùng thắp sáng đêm trọng đại này.',
})}
${schedule(ctx, 'Hành trình ngày cưới', { lunarPrefix: 'Tức ngày' })}
${adSlot(plan, 'after-schedule')}
${ctx.sessions.length ? section('sessions', 'Những khoảnh khắc', sessionCards(ctx)) : ''}
${(() => {
  const g = galleryGrid(ctx, 'Chạm vào ảnh để xem lớn');
  return g.value ? section('gallery', 'Album ảnh', g) : '';
})()}
${adSlot(plan, 'after-gallery')}
${hasGift(ctx) ? section('gift', 'Hộp mừng cưới', giftCards(ctx, { groomLabel: 'Gửi chú rể', brideLabel: 'Gửi cô dâu' }), { lead: 'Gửi lời chúc và quà mừng qua mã QR' }) : ''}
${thanks(ctx, { title: 'Cảm ơn bạn', signature: true })}
</div>`;
  },
};
