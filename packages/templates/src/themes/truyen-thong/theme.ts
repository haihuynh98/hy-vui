import { monthCalendar } from '../../components/calendar';
import { cover as coverBlock } from '../../components/cover';
import { families } from '../../components/families';
import { giftCards, hasGift } from '../../components/gift';
import { header } from '../../components/header';
import { countdown, heroImage, lunarLine, names } from '../../components/hero';
import { galleryGrid, sessionCards } from '../../components/photos';
import { schedule } from '../../components/schedule-section';
import { adSlot, section } from '../../components/section';
import { thanks } from '../../components/thanks';
import { fmtDayMonth } from '../../lib/datetime';
import { html, raw } from '../../lib/html';
import type { Theme, ThemeManifest } from '../../types';
import manifestJson from './manifest.json';

const SERIF = "'Playfair Display',Georgia,serif";
/** Chữ song hỷ – ký tự Unicode U+56CD, hiển thị bằng font serif hệ thống. */
const HY = raw('<div class="sh-hy" aria-hidden="true">囍</div>');

const css = String.raw`
:root{--fx-color:var(--gold);--cal-accent:var(--gold);--cal-on-accent:var(--btnink);--cal-muted:var(--soft);--tool-bg:var(--bg);--tool-ink:var(--gold);--tool-line:var(--gold)}
body{font-family:'Be Vietnam Pro',system-ui,sans-serif}
.sh-header{border-bottom:1px solid var(--line)}
.sh-brand{font-family:${SERIF};font-size:18px;color:var(--gold)}
.sh-music{border:1px solid var(--gold);background:transparent;color:var(--gold)}
.sh-music--float{background:var(--bg)}
.sh-hy{font-family:serif;font-size:clamp(88px,14vw,140px);line-height:1;color:var(--gold)}
.sh-hero{display:flex;flex-wrap:wrap;align-items:center;gap:clamp(32px,5vw,64px);padding:clamp(40px,8vw,96px) 0}
.sh-hero-text{flex:1 1 320px;text-align:center}
.sh-kicker{margin:24px 0 8px;font-size:13px;letter-spacing:.25em;text-transform:uppercase;color:var(--gold)}
.sh-names{margin:0;font-family:${SERIF};font-weight:700;font-size:clamp(44px,7vw,76px);line-height:1.1;color:var(--cream)}
.sh-amp{font-style:italic;font-weight:500;color:var(--gold)}
.sh-datebox{display:inline-flex;align-items:center;gap:16px;margin-top:28px;padding:12px 24px;border:1px solid var(--gold)}
.sh-datebox span{font-size:15px}
.sh-datebox .sh-dm{font-family:${SERIF};font-size:28px;color:var(--gold)}
.sh-lunar{margin:12px 0 0;font-size:14px;color:var(--soft)}
.sh-hero-media{flex:1 1 320px;aspect-ratio:4/5;max-height:640px;border:6px solid var(--gold);min-width:0}
img.sh-hero-media{object-fit:cover;height:auto;width:100%}
.sh-ph{color:var(--ink)}
.sh-cd{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;max-width:520px;margin:0 auto;text-align:center}
.sh-cd-cell{padding:14px 0;background:var(--cream);color:var(--accent)}
.sh-cd-num{font-family:${SERIF};font-size:32px;font-weight:700;line-height:1.3}
.sh-cd-lbl{font-size:12px}
.sh-sec{padding:clamp(64px,10vw,112px) 0 0}
.sh-h2{margin:0 0 40px;text-align:center;font-family:${SERIF};font-weight:700;font-size:clamp(30px,5vw,44px);line-height:1.2;color:var(--gold)}
.sh-sec--invitation{margin-top:clamp(64px,10vw,112px);padding:clamp(32px,6vw,64px);background:var(--cream);color:var(--creamink);text-align:center;outline:1px solid var(--gold);outline-offset:-12px}
.sh-sec--invitation .sh-h2{margin-bottom:16px;color:var(--accent)}
.sh-lead{margin:0 auto 40px;max-width:560px;font-size:16px;line-height:1.8}
.sh-fams{display:flex;flex-wrap:wrap;gap:24px;justify-content:center}
.sh-fam{flex:1 1 260px;max-width:380px}
.sh-fam-lbl{margin:0 0 8px;font-family:${SERIF};font-size:22px;color:var(--accent)}
.sh-fam-body{margin:0;font-size:16px;line-height:1.8}
.sh-fam-child{margin:14px 0 0;font-size:15px}
.sh-fam-role{color:var(--accent)}
.sh-fam-child strong{font-family:${SERIF};font-size:20px;font-weight:700;color:var(--accent)}
.sh-events{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:20px}
.sh-ev{padding:28px;border:1px solid var(--gold);text-align:center}
.sh-ev-lbl{margin:0;font-size:13px;letter-spacing:.2em;text-transform:uppercase;color:var(--gold)}
.sh-ev-time{margin:12px 0 4px;font-family:${SERIF};font-size:32px;color:var(--cream)}
.sh-ev-date{margin:0 0 6px;font-size:13px;color:var(--soft)}
.sh-ev-place{margin:0 0 20px;font-size:15px;line-height:1.6}
.sh-ev-actions{justify-content:center}
.sh-btn{padding:0 22px}
.sh-btn--solid{background:var(--gold);color:var(--btnink);font-weight:600;border:1px solid var(--gold)}
.sh-btn--outline{background:transparent;color:var(--gold);border:1px solid var(--gold)}
.sh-sessions{display:flex;flex-wrap:wrap;gap:16px;margin-bottom:16px}
.sh-session{position:relative;flex:1 1 300px;min-width:0;aspect-ratio:3/2;border:1px solid var(--gold);background:var(--ph);overflow:hidden}
.sh-session-media{position:absolute;inset:0;height:100%}
.sh-session-media .sh-ph{font-size:0}
.sh-session-text{position:absolute;left:0;right:0;bottom:0;padding:16px;pointer-events:none;background:linear-gradient(rgba(0,0,0,0),rgba(40,6,6,.55))}
.sh-session-title{margin:0;font-size:14px}
.sh-session-count{display:inline;opacity:.8}
.sh-session-desc{margin:4px 0 0;font-size:13px;line-height:1.5;color:var(--soft)}
.sh-session-thumbs{display:none}
.sh-gallery{grid-template-columns:repeat(auto-fill,minmax(160px,1fr))}
.sh-hint{margin:16px 0 0;text-align:center;font-size:13px;color:var(--soft)}
.sh-gifts{display:flex;flex-wrap:wrap;gap:24px;justify-content:center}
.sh-gift{flex:1 1 280px;max-width:400px;padding:28px;background:var(--cream);color:var(--creamink);text-align:center}
.sh-gift-lbl{margin:0 0 16px;font-family:${SERIF};font-size:22px;color:var(--accent)}
.sh-qr{border:2px solid var(--accent);padding:6px}
.sh-gift-info{margin:16px 0 0;font-size:15px;line-height:1.7}
.sh-acc{font-weight:700}
.sh-copy{margin-top:16px;padding:0 20px;border:none;background:var(--accent);color:var(--cream)}
.sh-sec--thanks{text-align:center}
.sh-sec--thanks .sh-hy{font-size:56px}
.sh-sec--thanks .sh-h2{margin:12px 0 16px;font-style:italic;font-weight:500;font-size:clamp(32px,5vw,48px);color:var(--cream)}
.sh-thanks-text{margin:0 auto;max-width:560px;font-size:16px;line-height:1.9}
.sh-footer{padding-top:clamp(64px,10vw,112px)}
.sh-share{color:var(--gold)}
.sh-sec--calendar .sh-h2{margin-bottom:24px}
.sh-cal{padding:24px 16px;border:1px solid var(--gold)}
.sh-cal-head{font-family:${SERIF};font-size:20px;letter-spacing:.06em;text-transform:none;color:var(--gold)}
.sh-sec--calendar .sh-lunar{color:var(--soft)}
.sh-gift-box{border:1px solid var(--accent);color:var(--accent);background:transparent;border-radius:0}
.sh-cover{background:var(--bg);color:var(--ink);--cv-door:var(--bg);--cv-line:var(--gold);--cv-accent:var(--gold)}
.sh-cv-door{background-image:radial-gradient(circle at 50% 50%,rgba(226,193,125,.14),rgba(226,193,125,0) 60%)}
.sh-cover::before,.sh-cover::after{content:"";position:absolute;pointer-events:none;border:1px solid var(--gold)}
.sh-cover::before{inset:14px}
.sh-cover::after{inset:20px;opacity:.5}
.sh-cover .sh-hy{font-size:clamp(96px,22vw,150px)}
.sh-cover-kicker{margin:20px 0 12px;font-size:13px;letter-spacing:.25em;text-transform:uppercase;color:var(--gold)}
.sh-cover-names{margin:0;font-family:${SERIF};font-weight:700;font-size:clamp(44px,11vw,80px);line-height:1.1;color:var(--cream)}
.sh-cover-date{margin:24px 0 0;font-size:16px;letter-spacing:.06em;color:var(--soft)}
.sh-open{background:var(--gold);color:var(--btnink);border:none;font-weight:600;letter-spacing:.08em}
`;

export const truyenThong: Theme = {
  manifest: manifestJson as ThemeManifest,
  fontsHref:
    'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,500;0,700;1,500&family=Be+Vietnam+Pro:wght@400;500;600&display=swap',
  css,
  cover: (ctx) => coverBlock(ctx, { kicker: 'Trân trọng kính mời', ornament: HY, stacked: true }),
  body(ctx) {
    const n = names(ctx);
    const plan = ctx.data.plan;
    const d = ctx.date;
    const lunar = ctx.lunar;
    const cal = monthCalendar(ctx);
    const media = html`${sessionCards(ctx)}${galleryGrid(ctx, '')}`;
    return html`<div class="sh-wrap">${header(ctx, html`Vu Quy · Tân Hôn`)}
<section class="sh-hero"><div class="sh-hero-text">${HY}<p class="sh-kicker">Lễ thành hôn</p><h1 class="sh-names">${n.groom}<br><span class="sh-amp">&amp;</span> ${n.bride}</h1>${
      d ? html`<div class="sh-datebox"><span>${d.weekday}</span><span class="sh-dm">${fmtDayMonth(d)}</span><span>${d.year}</span></div>` : ''
    }${lunar ? html`<p class="sh-lunar">Tức ngày ${lunar}</p>` : ''}</div>${heroImage(ctx)}</section>
${countdown(ctx)}
${cal.value ? section('calendar', 'Ngày lành tháng tốt', html`${cal}${lunarLine(ctx, 'Tức ngày')}`) : ''}
${section('invitation', 'Trân trọng kính mời', families(ctx), {
  lead: 'Tới dự bữa cơm thân mật mừng lễ thành hôn của hai con chúng tôi. Sự hiện diện của quý khách là niềm vinh hạnh cho gia đình.',
})}
${schedule(ctx, 'Hôn lễ được cử hành')}
${adSlot(plan, 'after-schedule')}
${media.value ? section('album', 'Album cưới', media) : ''}
${adSlot(plan, 'after-gallery')}
${hasGift(ctx) ? section('gift', 'Gửi quà mừng', giftCards(ctx, { groomLabel: 'Chú rể', brideLabel: 'Cô dâu' })) : ''}
${thanks(ctx, { title: 'Lời cảm ơn', before: HY })}
</div>`;
  },
};
