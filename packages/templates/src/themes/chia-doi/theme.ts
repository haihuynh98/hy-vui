import type { ImageRef } from '@wedding/shared';
import { monthCalendar } from '../../components/calendar';
import { cover as coverBlock } from '../../components/cover';
import { families } from '../../components/families';
import { giftCards, hasGift } from '../../components/gift';
import { header } from '../../components/header';
import { countdown, dateLine, heroImage, lunarLine, names } from '../../components/hero';
import { splitLayout, type SplitImage } from '../../components/layout';
import { galleryGrid, sessionCards } from '../../components/photos';
import { scheduleCards } from '../../components/schedule';
import { adSlot, section } from '../../components/section';
import { thanks } from '../../components/thanks';
import { fmtDate } from '../../lib/datetime';
import { html } from '../../lib/html';
import type { RenderContext, Theme, ThemeManifest } from '../../types';
import manifestJson from './manifest.json';

const SERIF = "'EB Garamond',Georgia,serif";

const css = String.raw`
:root{--split-aside:55%;--cal-accent:var(--accent);--cal-on-accent:var(--on);--cal-muted:var(--muted);--tool-bg:var(--bg);--tool-ink:var(--ink);--tool-line:var(--line);--gift-box-bg:var(--card);--gift-radius:2px}
body{font-family:'Plus Jakarta Sans',system-ui,sans-serif}
.sh-split-main .sh-wrap{--wrap:620px;padding:0 clamp(24px,6vw,72px)}
.sh-brand{font-size:12px;letter-spacing:.3em;text-transform:uppercase;color:var(--muted)}
.sh-music{border:1px solid var(--line);background:var(--bg);color:var(--ink)}
.sh-split-aside{background:var(--ph)}
.cd-ring{position:absolute;inset:0;z-index:-1;background:radial-gradient(circle,transparent 0 33%,var(--accent) 33.2% 33.5%,transparent 33.7% 38%,var(--line) 38.2% 38.5%,transparent 38.7%),var(--ph)}
.sh-split-over{padding:0}
.cd-over{padding:56px clamp(24px,4vw,48px) 28px;color:#fff;background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.45))}
.cd-mark{margin:0;font-family:${SERIF};font-size:34px;letter-spacing:.12em;line-height:1}
.cd-mark i,.sh-amp{font-weight:400;font-style:italic;letter-spacing:0;text-transform:none}
.cd-od{margin:10px 0 0;font-size:12px;letter-spacing:.32em}
.cd-over--mono{display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative;isolation:isolate;height:70vh;height:70svh;padding:0;text-align:center;color:var(--accent);background:none}
.cd-over--mono .cd-mark{font-size:clamp(44px,7vw,72px)}
.sh-hero{padding:clamp(16px,5vh,72px) 0 0}
.sh-kicker{margin:0 0 22px;font-size:12px;letter-spacing:.3em;text-transform:uppercase;color:var(--accent)}
.sh-names{margin:0;font-family:${SERIF};font-weight:400;font-size:clamp(44px,6.4vw,76px);line-height:1;letter-spacing:.06em;text-transform:uppercase}
.sh-names .sh-amp{display:block;margin:4px 0;font-size:.7em;color:var(--accent)}
.sh-date{margin:28px 0 0;padding-top:20px;border-top:1px solid var(--line);font-size:15px;letter-spacing:.08em}
.sh-lunar{margin:6px 0 0;font-size:14px;color:var(--muted)}
.sh-cd{display:flex;gap:clamp(16px,4vw,32px);margin:32px 0 0}
.sh-cd-num{font-family:${SERIF};font-size:38px;line-height:1}
.sh-cd-lbl{margin-top:6px;font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:var(--muted)}
.sh-sec{padding:clamp(80px,12vw,136px) 0 0}
.sh-h2{margin:0 0 28px;font-family:${SERIF};font-weight:400;font-size:clamp(34px,4.6vw,46px);line-height:1.1}
.sh-h2::before{content:"";display:block;width:36px;height:1px;margin-bottom:22px;background:var(--accent)}
.sh-lead{margin:-8px 0 32px;font-size:16px;line-height:1.85;color:var(--muted)}
.sh-cal{margin:0;padding:20px 0}
.sh-cal-head{text-align:left;color:var(--ink)}
.sh-cal-d.is-wed::before{border-radius:6px}
.sh-cal+.sh-lunar{text-align:left}
.sh-fams{display:grid}
.sh-fam{padding:24px 0;border-top:1px solid var(--line)}
.sh-fam:last-child{border-bottom:1px solid var(--line)}
.sh-fam-lbl{margin:0 0 8px;font-size:12px;letter-spacing:.28em;text-transform:uppercase;color:var(--accent)}
.sh-fam-body{margin:0;font-size:16px;line-height:1.8}
.sh-fam-addr{font-size:14px;color:var(--muted)}
.sh-fam-child{margin:14px 0 0;font-size:14px;color:var(--muted)}
.sh-fam-child strong{display:block;font-family:${SERIF};font-size:28px;font-weight:400;color:var(--ink)}
.sh-ev{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:22px;padding:26px 0;border-top:1px solid var(--line)}
.sh-ev:last-child{border-bottom:1px solid var(--line)}
.sh-ev>*{grid-column:2}
.sh-ev-time{grid-column:1;grid-row:1/span 5;margin:0;min-width:84px;font-family:${SERIF};font-size:36px;line-height:1}
.sh-ev-lbl{margin:0 0 6px;font-size:12px;letter-spacing:.26em;text-transform:uppercase;color:var(--accent)}
.sh-ev-date{margin:0 0 2px;font-size:14px}
.sh-ev-lunar{margin:0 0 8px;font-size:13px;color:var(--muted);opacity:1}
.sh-ev-place{margin:0 0 16px;font-size:15px;line-height:1.6;color:var(--muted)}
.sh-btn{padding:0 18px;border-radius:0;font-weight:500;letter-spacing:.04em}
.sh-btn--solid{background:var(--accent);color:var(--on);border:1px solid var(--accent)}
.sh-btn--outline{background:transparent;color:var(--ink);border:1px solid var(--line)}
.sh-sessions{display:grid;gap:48px}
.sh-session-media{aspect-ratio:4/5;background:var(--ph)}
.sh-session-title{margin:16px 0 0;font-family:${SERIF};font-style:italic;font-size:26px}
.sh-session-desc{margin:4px 0 0;font-size:15px;line-height:1.7;color:var(--muted)}
.sh-sessions+.sh-gallery{margin-top:48px}
.sh-gallery{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.sh-gi:nth-child(3n+1){grid-column:span 2;aspect-ratio:3/2}
.sh-hint{margin:14px 0 0;font-size:13px;color:var(--muted)}
.sh-gifts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:16px}
.sh-gift{padding:24px 18px;border:1px solid var(--line);text-align:center}
.sh-gift-lbl{margin:0 0 16px;font-size:12px;letter-spacing:.26em;text-transform:uppercase;color:var(--accent)}
.sh-gift-box{border:1px solid var(--line);color:var(--ink)}
.sh-qr{width:200px;padding:8px;border:1px solid var(--line)}
.sh-gift-info{margin:14px 0 0;font-size:14px;line-height:1.7}
.sh-acc{font-size:17px}
.sh-copy{margin-top:14px;border:1px solid var(--line);background:transparent;color:var(--ink);border-radius:0}
.sh-thanks-text{margin:0;font-size:16px;line-height:1.9;color:var(--muted)}
.sh-sign{margin:22px 0 0;font-family:${SERIF};font-style:italic;font-size:clamp(32px,4vw,40px)}
.sh-footer{margin-top:clamp(80px,12vw,136px);padding-top:40px;border-top:1px solid var(--line)}
.sh-share{border-radius:0}
@media (min-width:1024px){
.sh-split-main{min-height:100vh}
.cd-over--mono{height:100vh}
.sh-header{padding-top:40px}
}
.sh-cover{color:var(--ink)}
.sh-cv-door{background:var(--ph)}
.sh-cv-door--l{border-right:1px solid var(--line)}
.sh-cv-door::before{inset:20px;border-color:var(--line);opacity:1}
.sh-cv-door::after{display:none}
.sh-cover.sh-cover--doors.is-opening .sh-cv-door--l{transform:translateX(-100%);opacity:1}
.sh-cover.sh-cover--doors.is-opening .sh-cv-door--r{transform:translateX(100%);opacity:1}
.sh-cover-kicker{margin:0 0 22px;font-size:12px;letter-spacing:.3em;text-transform:uppercase;color:var(--accent)}
.sh-cover-names{margin:0;font-family:${SERIF};font-size:clamp(40px,11vw,60px);line-height:1.04;letter-spacing:.06em;text-transform:uppercase}
.sh-cover-names .sh-amp{font-size:.7em;color:var(--accent)}
.sh-cover-date{margin:24px 0 0;font-size:13px;letter-spacing:.24em}
.sh-open{margin-top:34px;padding:0 6px;min-height:44px;background:none;border:0;border-bottom:1px solid currentColor;font-size:12px;letter-spacing:.32em;text-transform:uppercase}
.sh-cv-mono{font-family:${SERIF}}
`;

/** Ảnh có URL hợp lệ (để chỉ đặt vào cột trái những ảnh thật). */
function real(ctx: RenderContext, ref: ImageRef | undefined): ImageRef | undefined {
  return ref && ctx.mediaUrl(ref.url) ? ref : undefined;
}

function initial(s: string): string {
  return (Array.from(s.trim())[0] ?? '').toUpperCase();
}

export const chiaDoi: Theme = {
  manifest: manifestJson as ThemeManifest,
  fontsHref:
    'https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;1,400&family=Plus+Jakarta+Sans:wght@400;500&display=swap',
  css,
  cover: (ctx) => coverBlock(ctx, { kicker: 'Chúng mình kết hôn', stacked: true }),
  body(ctx) {
    const n = names(ctx);
    const plan = ctx.data.plan;
    const m = ctx.data.media;
    const s0 = ctx.sessions[0]?.images;
    const hero = real(ctx, m.hero);
    // Ảnh cột trái đổi theo mục: ảnh chính → ảnh câu chuyện (lời mời) → ảnh tiệc (lịch trình) → album.
    const cands: [string, ImageRef | undefined][] = [
      ['invitation', real(ctx, s0?.[0])],
      ['schedule', real(ctx, ctx.gallery[0])],
      ['sessions', real(ctx, ctx.sessions[1]?.images[0]) ?? real(ctx, s0?.[1])],
      ['gallery', real(ctx, ctx.gallery[1])],
    ];
    const extra: SplitImage[] = cands.filter((c) => c[1]).map(([key, ref]) => ({ key, ref }));
    const keys = new Set(extra.map((e) => e.key));
    const sk = (k: string) => (keys.has(k) ? k : 'hero');
    const mark = html`<p class="cd-mark">${initial(n.groom)}<i> &amp; </i>${initial(n.bride)}</p>`;
    const cal = monthCalendar(ctx);
    const g = galleryGrid(ctx, 'Chạm vào ảnh để xem lớn');
    const main = html`<div class="sh-wrap">${header(ctx, html`${n.groom} &amp; ${n.bride}`)}
<section class="sh-hero" data-sh-split-key="hero"><p class="sh-kicker">Trân trọng báo tin lễ thành hôn</p><h1 class="sh-names">${n.groom}<span class="sh-amp">&amp;</span>${n.bride}</h1>${
      ctx.date ? html`<p class="sh-date">${dateLine(ctx)}</p>` : ''
    }${lunarLine(ctx)}${countdown(ctx)}</section>
${cal.value ? section('calendar', 'Ngày chung đôi', html`${cal}${lunarLine(ctx)}`, { splitKey: 'hero' }) : ''}
${section('invitation', 'Lời mời', families(ctx), {
  splitKey: sk('invitation'),
  lead: 'Sự hiện diện của bạn là niềm vinh hạnh cho gia đình chúng tôi. Trân trọng kính mời bạn đến chung vui trong ngày trọng đại.',
})}
${ctx.events.length ? section('schedule', 'Lịch trình', scheduleCards(ctx), { splitKey: sk('schedule') }) : ''}
${adSlot(plan, 'after-schedule')}
${ctx.sessions.length ? section('sessions', 'Những khoảnh khắc', sessionCards(ctx), { splitKey: sk('sessions') }) : ''}
${g.value ? section('gallery', 'Album ảnh', g, { splitKey: sk('gallery') }) : ''}
${adSlot(plan, 'after-gallery')}
${hasGift(ctx) ? section('gift', 'Mừng cưới', giftCards(ctx, { groomLabel: 'Chú rể', brideLabel: 'Cô dâu' }), { splitKey: 'hero', lead: 'Gửi lời chúc và quà mừng qua mã QR' }) : ''}
${thanks(ctx, { title: 'Lời cảm ơn', signature: true })}
</div>`;
    return splitLayout(ctx, {
      images: [{ key: 'hero', ref: hero }, ...extra],
      overlay: hero
        ? html`<div class="cd-over">${mark}${ctx.date ? html`<p class="cd-od">${fmtDate(ctx.date)}</p>` : ''}</div>`
        : html`<div class="cd-over cd-over--mono">${heroImage(ctx, 'cd-ring sh-hero-media')}${mark}${ctx.date ? html`<p class="cd-od">${fmtDate(ctx.date)}</p>` : ''}</div>`,
      main,
    });
  },
};
