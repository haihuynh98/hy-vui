import { monthCalendar } from '../../components/calendar';
import { composeBody } from '../../components/compose';
import { cover as coverBlock, monogram } from '../../components/cover';
import { families } from '../../components/families';
import { header } from '../../components/header';
import { dateLine, heroImage, lunarLine, names } from '../../components/hero';
import { section } from '../../components/section';
import { html, multiline, raw, type SafeHtml } from '../../lib/html';
import type { RenderContext, Theme, ThemeManifest } from '../../types';
import manifestJson from './manifest.json';

const SERIF = "'Cormorant Garamond',Georgia,serif";

/** Dấu sáp nhỏ trên phong bì mừng cưới (SVG tự vẽ). */
const SEAL_ICON = raw(
  '<svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true"><path fill="var(--accent)" d="M22 2c3 0 4 2.6 6.6 3.4 2.7.8 5-1 7.3.7 2.3 1.7 1.3 4.4 2.5 6.9 1.2 2.4 4 3.2 4 6.2s-2.6 3.8-3.4 6.4c-.8 2.6 1 5-.7 7.3-1.7 2.3-4.5 1.4-6.9 2.6-2.4 1.2-3.3 4.5-6.4 4.5s-4-2.9-6.4-4.1c-2.4-1.2-5.3-.3-7-2.6-1.7-2.3.1-4.7-.7-7.3C4.6 23.4 2 22.4 2 19.4s2.8-3.8 4-6.2c1.2-2.5.2-5.2 2.5-6.9 2.3-1.7 4.6.1 7.3-.7C18.4 4.6 19 2 22 2z"/><circle cx="22" cy="21" r="12" fill="none" stroke="var(--sealink)" stroke-opacity=".7" stroke-width="1.2"/><path d="M22 15.5c-1.4-2.3-5.6-1.6-5.2 1.6.3 2.6 3.4 4.4 5.2 6.4 1.8-2 4.9-3.8 5.2-6.4.4-3.2-3.8-3.9-5.2-1.6z" fill="var(--sealink)" fill-opacity=".85"/></svg>',
);

const css = String.raw`
:root{--fx-color:var(--gold);--tool-bg:var(--card);--tool-ink:var(--paper-ink);--tool-line:var(--gold);--cal-accent:var(--accent);--cal-on-accent:#fff;--cal-muted:var(--paper-muted);--gift-radius:0}
body{font-family:'Be Vietnam Pro',system-ui,sans-serif;font-weight:300}
.sh-page{--wrap:1080px}
.sh-brand{font-size:12px;letter-spacing:.3em;text-transform:uppercase;color:var(--gold)}
.sh-music{border:1px solid var(--gold);background:transparent;color:var(--gold)}
.sh-music--float{background:var(--bg)}
.sh-ph{color:var(--muted);border:1px solid var(--line)}
.ts-card{position:relative;background:var(--card);color:var(--paper-ink);box-shadow:0 24px 48px rgba(0,0,0,.35)}
.ts-card::after{content:"";position:absolute;inset:10px;border:1px solid var(--gold);opacity:.55;pointer-events:none}
.ts-seal{display:flex;align-items:center;justify-content:center;width:96px;height:96px;border-radius:50%;background:radial-gradient(circle at 34% 28%,rgba(255,255,255,.24),rgba(255,255,255,0) 46%),var(--accent);box-shadow:inset 0 0 0 6px rgba(0,0,0,.16),inset 0 0 0 8px rgba(255,255,255,.12),0 6px 14px rgba(0,0,0,.35);font-family:${SERIF};font-size:30px;font-weight:700;color:var(--sealink)}
.ts-seal--sm{width:64px;height:64px;margin:0 auto 20px;font-size:22px}
.sh-hero{margin:clamp(48px,8vw,88px) auto 0;max-width:720px;padding:clamp(72px,9vw,96px) clamp(24px,6vw,64px) clamp(40px,6vw,64px);text-align:center}
.sh-hero .ts-seal{position:absolute;left:50%;top:-48px;margin-left:-48px;z-index:1}
.sh-kicker{margin:0;font-size:12px;letter-spacing:.3em;text-transform:uppercase;color:var(--paper-muted)}
.sh-names{margin:20px 0 0;font-family:${SERIF};font-weight:600;font-size:clamp(44px,8vw,88px);line-height:1.05}
.sh-amp{font-style:italic;font-weight:500;font-size:.6em;color:var(--paper-muted)}
.ts-rule{width:120px;height:1px;margin:28px auto;background:var(--gold)}
.sh-date{margin:0;font-family:${SERIF};font-size:clamp(22px,3vw,28px);font-weight:600}
.sh-lunar{margin:6px 0 0;font-size:14px;color:var(--paper-muted)}
.ts-hero-media{margin-top:clamp(56px,9vw,96px);padding:10px;border:1px solid var(--gold)}
.sh-hero-media{width:100%;aspect-ratio:4/5;max-height:600px;border:0}
img.sh-hero-media{object-fit:cover;height:auto}
.ts-hero-media .sh-ph{border:0;background:radial-gradient(circle at 50% 50%,transparent 0 46px,var(--gold) 47px 48px,transparent 49px),repeating-linear-gradient(45deg,transparent 0 21px,rgba(255,255,255,.05) 21px 22px),repeating-linear-gradient(-45deg,transparent 0 21px,rgba(255,255,255,.05) 21px 22px),var(--ph)}
@media (min-width:700px){.sh-hero-media{aspect-ratio:16/9}}
.sh-cd{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));max-width:520px;margin:40px auto 0;text-align:center;border-top:1px solid var(--gold);border-bottom:1px solid var(--gold)}
.sh-cd-cell{padding:16px 0}
.sh-cd-num{font-family:${SERIF};font-size:36px;font-weight:600;line-height:1.2;color:var(--gold)}
.sh-cd-lbl{font-size:12px}
.sh-sec{padding:clamp(64px,10vw,112px) 0 0}
.sh-h2{margin:0 0 40px;text-align:center;font-family:${SERIF};font-weight:500;font-size:clamp(34px,5vw,48px);line-height:1.2;color:var(--gold)}
.sh-h2::after{content:"";display:block;width:72px;height:12px;margin:14px auto 0;background:radial-gradient(circle,var(--accent) 4.5px,var(--gold) 5px,var(--gold) 5.5px,transparent 6px) center/12px 12px no-repeat,linear-gradient(var(--gold),var(--gold)) center/100% 1px no-repeat}
.sh-lead{margin:0 auto 40px;max-width:560px;font-size:16px;line-height:1.9;text-align:center}
.sh-cal-card{max-width:440px;margin:0 auto;padding:32px 20px 24px}
.sh-cal-head{font-family:${SERIF};font-size:22px;letter-spacing:.06em;text-transform:none;color:var(--paper-ink)}
.sh-cal-d.is-wed::before{box-shadow:inset 0 0 0 3px rgba(0,0,0,.16),0 3px 8px rgba(0,0,0,.25)}
.sh-sec--calendar .sh-lunar{margin:20px 0 0;text-align:center;color:var(--muted)}
.ts-letter{max-width:760px;margin:0 auto;padding:clamp(40px,7vw,72px) clamp(24px,6vw,64px)}
.ts-letter .sh-h2{color:var(--paper-ink)}
.ts-letter .sh-h2::after{margin-top:12px}
.ts-dear{margin:0 0 12px;font-family:${SERIF};font-style:italic;font-size:24px;color:var(--paper-muted)}
.ts-letter .sh-lead{margin:0 0 36px;text-align:left;max-width:none}
.sh-fams{display:flex;flex-wrap:wrap;gap:28px}
.sh-fam{flex:1 1 240px;min-width:0;padding-top:20px;border-top:1px solid var(--gold)}
.sh-fam-lbl{margin:0 0 10px;font-family:${SERIF};font-size:24px;font-weight:600;color:var(--accent)}
.sh-fam-body{margin:0;font-size:15px;line-height:1.8}
.sh-fam-addr{color:var(--paper-muted)}
.sh-fam-child{margin:16px 0 0;font-size:13px;color:var(--paper-muted)}
.sh-fam-role{display:block;letter-spacing:.2em;text-transform:uppercase;font-size:12px}
.sh-fam-child strong{display:block;margin-top:4px;font-family:${SERIF};font-size:26px;font-weight:600;line-height:1.2;color:var(--paper-ink)}
.ts-sign{display:flex;align-items:center;justify-content:flex-end;gap:14px;margin:40px 0 0;font-family:${SERIF};font-style:italic;font-size:28px;line-height:1.2;text-align:right}
.ts-sign svg{flex:none}
.sh-events{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:20px}
.sh-ev{position:relative;padding:36px 28px;background:var(--card);color:var(--paper-ink);text-align:center;box-shadow:0 16px 32px rgba(0,0,0,.28)}
.sh-ev-lbl{margin:0;font-size:12px;letter-spacing:.25em;text-transform:uppercase;color:var(--paper-muted)}
.sh-ev-time{margin:12px 0 4px;font-family:${SERIF};font-size:34px;font-weight:600;line-height:1.2}
.sh-ev-date{margin:0 0 4px;font-size:14px}
.sh-ev-lunar{color:var(--paper-muted)}
.sh-ev-place{margin:0 0 20px;font-size:15px;line-height:1.6}
.sh-ev-actions{justify-content:center}
.sh-btn{padding:0 22px;letter-spacing:.04em}
.sh-btn--solid{background:var(--bg);color:var(--card);border:1px solid var(--bg)}
.sh-btn--outline{background:transparent;color:var(--paper-ink);border:1px solid var(--paper-ink)}
.sh-sessions{display:flex;flex-wrap:wrap;gap:20px}
.sh-session{flex:1 1 300px;min-width:0;display:grid;align-self:flex-start}
.sh-session-media{grid-area:1/1;aspect-ratio:3/2;border:1px solid var(--line);background:var(--ph)}
.sh-session:nth-child(2n) .sh-session-media{background:var(--ph2)}
.sh-session-media .sh-ph{border:0;font-size:0}
.sh-session-text{grid-area:1/1;align-self:end;padding:40px 16px 14px;pointer-events:none;background:linear-gradient(rgba(0,0,0,0),rgba(10,14,12,.6))}
.sh-session-title{margin:0;font-family:${SERIF};font-style:italic;font-size:24px;line-height:1.2;color:#F7F2E8}
.sh-session-count{display:inline;font-size:15px;opacity:.85}
.sh-session-desc{margin:4px 0 0;font-size:13px;line-height:1.5;color:#E9E2D4}
.sh-session-thumbs{grid-row:2}
.sh-gallery{grid-template-columns:repeat(auto-fill,minmax(150px,1fr));margin-top:20px}
.sh-gi{border:0}
.sh-hint{margin:16px 0 0;text-align:center;font-size:13px;color:var(--muted)}
.sh-gifts{display:flex;flex-wrap:wrap;gap:24px;justify-content:center}
.sh-gift{position:relative;flex:1 1 280px;max-width:400px;padding:32px 28px;background:var(--card);color:var(--paper-ink);text-align:center;box-shadow:0 16px 32px rgba(0,0,0,.28)}
.sh-gift-lbl{margin:0 0 16px;font-family:${SERIF};font-size:24px;font-weight:600}
.sh-gift-box{position:relative;justify-content:flex-start;gap:12px;max-width:260px;min-height:170px;padding:0 12px 18px;border:1px solid var(--gold);background:var(--paper2);overflow:hidden}
.sh-gift-box::before{content:"";position:absolute;left:0;right:0;top:0;height:88px;background:var(--card);clip-path:polygon(0 0,100% 0,50% 100%);box-shadow:none}
.sh-gift-box-ic{position:relative;margin-top:66px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.3))}
.sh-gift-box-txt{position:relative;font-size:13px;letter-spacing:.2em;text-transform:uppercase;color:var(--paper-muted)}
.sh-qr{border:1px solid var(--gold);padding:6px}
.sh-gift-info{margin:16px 0 0;font-size:15px;line-height:1.7}
.sh-acc{font-weight:500}
.sh-copy{margin-top:16px;padding:0 20px;border:1px solid var(--paper-ink);background:transparent;color:var(--paper-ink)}
.sh-sec--thanks{text-align:center;padding-bottom:clamp(48px,8vw,80px)}
.sh-sec--thanks .sh-h2{margin-bottom:16px;font-style:italic;font-size:clamp(36px,6vw,56px);color:var(--ink)}
.sh-thanks-text{margin:0 auto;max-width:560px;font-size:16px;line-height:1.9}
.sh-sign{margin:24px 0 0;font-family:${SERIF};font-style:italic;font-size:28px;color:var(--gold)}
.sh-footer{padding-top:clamp(48px,8vw,80px)}
.sh-share{color:var(--gold)}
.sh-cover{background:radial-gradient(ellipse at 50% 38%,var(--ph),var(--bg) 72%);color:var(--paper-ink);--cv-ink:var(--paper-ink);--cv-seal:var(--accent);--cv-seal-ink:var(--sealink);--cv-seal-font:${SERIF}}
.sh-cover--seal .sh-cover-inner{position:relative;display:flex;flex-direction:column;align-items:center;max-width:440px;padding:0 28px 36px;background:var(--card);box-shadow:0 24px 56px rgba(0,0,0,.45)}
.sh-cover--seal .sh-cover-inner::before{content:"";position:absolute;left:0;right:0;top:0;height:150px;background:var(--paper2);clip-path:polygon(0 0,100% 0,50% 100%);transform-origin:50% 0;transition:transform .6s ease .1s,opacity .6s ease .1s}
.sh-cover--seal .sh-cover-inner::after{content:"";position:absolute;inset:10px;border:1px solid var(--gold);opacity:.5;pointer-events:none}
.sh-cover--seal .sh-cover-inner>*{position:relative}
.sh-cover--envelope{color:var(--ink)}
.sh-cover--film .sh-cover-inner{color:var(--paper-ink)}
.sh-cover--seal .sh-cv-seal{order:-1;margin:102px auto 4px;z-index:1;filter:drop-shadow(0 6px 10px rgba(0,0,0,.35))}
.sh-cv-disc{font-size:26px;font-weight:700}
.sh-cover-kicker{margin:22px 0 0;font-size:12px;letter-spacing:.3em;text-transform:uppercase;color:var(--paper-muted)}
.sh-cover-names{margin:14px 0 0;font-family:${SERIF};font-weight:600;font-size:clamp(40px,11vw,60px);line-height:1.05}
.sh-cover-date{margin:0;font-family:${SERIF};font-size:20px;font-weight:600}
.sh-cover-date::before{content:"";display:block;width:80px;height:1px;margin:20px auto 16px;background:var(--gold)}
.sh-cover-guest{margin:20px 0 0;font-family:${SERIF};font-size:20px;color:var(--accent)}
.sh-cover .sh-cv-hint{margin:18px 0 0;font-size:13px;color:var(--paper-muted)}
.sh-cover .sh-open{background:var(--bg);color:var(--card);border:0;letter-spacing:.1em}
.sh-cover--seal.is-opening .sh-cover-inner::before{transform:perspective(900px) rotateX(-180deg);opacity:.6}
.sh-cover--classic .sh-cover-inner,.sh-cover--doors .sh-cover-inner,.sh-cover--film .sh-cover-inner{position:relative;max-width:440px;padding:48px 24px 40px;background:var(--card);box-shadow:0 24px 56px rgba(0,0,0,.45)}
.sh-cover--doors{--cv-door:var(--bg);--cv-line:var(--gold)}
.sh-cv-mono{font-family:${SERIF};font-size:32px;color:var(--accent)}
`;

function letter(ctx: RenderContext, title: string, lead: string): SafeHtml {
  const n = names(ctx);
  return section(
    'invitation',
    undefined,
    html`<div class="ts-card ts-letter"><h2 class="sh-h2">${title}</h2><p class="ts-dear">Kính gửi quý khách,</p><p class="sh-lead">${lead}</p>${families(
      ctx,
    )}<p class="ts-sign"><span>${n.groom} &amp; ${n.bride}</span>${SEAL_ICON}</p></div>`,
  );
}

export const temSap: Theme = {
  manifest: manifestJson as ThemeManifest,
  fontsHref:
    'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Be+Vietnam+Pro:wght@300;400;500&display=swap',
  css,
  cover: (ctx) => coverBlock(ctx, { kicker: 'Trân trọng kính mời', stacked: true, hint: 'Chạm vào dấu sáp để mở thiệp' }),
  body(ctx) {
    const mono = monogram(ctx);
    return html`<div class="sh-wrap">${header(ctx, html`Thiệp mời cưới`)}
${composeBody(ctx, {
  labels: {
    heroKicker: 'Trân trọng kính mời',
    invitation: 'Lời mời',
    invitationLead:
      'Gia đình hai họ trân trọng kính mời quý khách tới dự lễ thành hôn và bữa tiệc thân mật của chúng tôi. Sự hiện diện của quý khách là niềm vinh hạnh cho gia đình.',
    schedule: 'Chương trình',
    sessions: 'Kỷ niệm',
    gallery: 'Album ảnh',
    giftGroom: 'Chú rể',
    giftBride: 'Cô dâu',
    giftLead: 'Mở phong bì để xem mã QR mừng cưới',
    thanks: 'Trân trọng cảm ơn',
  },
  gift: { boxIcon: SEAL_ICON, boxLabel: 'Mở phong bì' },
  overrides: {
    hero: (c, l) => {
      const n = names(c);
      return html`<section class="sh-hero ts-card"><div class="ts-seal" aria-hidden="true">${mono}</div><p class="sh-kicker">${l.heroKicker}</p><h1 class="sh-names">${n.groom}<br><span class="sh-amp">và</span><br>${n.bride}</h1><div class="ts-rule"></div>${
        c.date ? html`<p class="sh-date">${dateLine(c)}</p>` : ''
      }${lunarLine(c)}</section>
<div class="ts-hero-media">${heroImage(c)}</div>`;
    },
    invitation: (c, l) => letter(c, l.invitation, l.invitationLead),
    calendar: (c, l) => {
      const cal = monthCalendarCard(c);
      return cal ? section('calendar', l.calendar, html`${cal}${lunarLine(c)}`) : html``;
    },
    thanks: (c, l) =>
      c.data.thanks
        ? section(
            'thanks',
            l.thanks,
            html`<p class="sh-thanks-text">${multilineThanks(c)}</p><p class="sh-sign">${names(c).groom} &amp; ${names(c).bride}</p>`,
            { before: html`<div class="ts-seal ts-seal--sm" aria-hidden="true">${mono}</div>` },
          )
        : html``,
  },
})}</div>`;
  },
};

function monthCalendarCard(ctx: RenderContext): SafeHtml | null {
  const cal = monthCalendar(ctx);
  return cal.value ? html`<div class="ts-card sh-cal-card">${cal}</div>` : null;
}

function multilineThanks(ctx: RenderContext): SafeHtml {
  return multiline(ctx.data.thanks);
}
