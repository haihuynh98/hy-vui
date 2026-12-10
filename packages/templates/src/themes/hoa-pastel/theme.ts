import { monthCalendar } from '../../components/calendar';
import { cover as coverBlock } from '../../components/cover';
import { families } from '../../components/families';
import { giftCards, hasGift } from '../../components/gift';
import { header } from '../../components/header';
import { countdown, dateLine, heroImage, lunarLine, names } from '../../components/hero';
import { galleryGrid, sessionCards } from '../../components/photos';
import { schedule } from '../../components/schedule-section';
import { adSlot, section } from '../../components/section';
import { thanks } from '../../components/thanks';
import { html, raw } from '../../lib/html';
import type { Theme, ThemeManifest } from '../../types';
import manifestJson from './manifest.json';

const SCRIPT = "'Dancing Script',cursive";

/** Nhành lá vẽ tay (SVG tự vẽ, không bản quyền). */
const LEAF = raw(
  '<svg class="sh-leaf" width="120" height="28" viewBox="0 0 120 28" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 14h44M72 14h44"/><path d="M60 4c-6 6-6 14 0 20 6-6 6-14 0-20z"/><path d="M48 14c4-6 10-6 12 0M72 14c-4-6-10-6-12 0"/></svg>',
);

const css = String.raw`
:root{--fx-color:var(--petal);--tool-ink:var(--accent);--tool-line:transparent}
body{font-family:'Nunito',system-ui,sans-serif}
.sh-page{--wrap:1080px}
.sh-brand{font-family:${SCRIPT};font-size:26px;color:var(--accent)}
.sh-music{border:none;background:var(--card);box-shadow:0 2px 8px rgba(78,106,82,.15);color:var(--accent)}
.sh-hero{text-align:center;padding:clamp(24px,5vw,56px) 0 0}
.sh-hero-media{width:min(100%,440px);aspect-ratio:3/4;margin:0 auto;border-radius:999px 999px 24px 24px;border:8px solid var(--card)}
img.sh-hero-media{object-fit:cover;height:auto}
.sh-leaf{display:block;margin:32px auto 0;color:var(--accent)}
.sh-names{margin:16px 0 0;font-family:${SCRIPT};font-weight:700;font-size:clamp(56px,10vw,104px);line-height:1.1;color:var(--accent)}
.sh-date{margin:16px 0 0;font-size:clamp(17px,2.4vw,22px);font-weight:600}
.sh-lunar{margin:6px 0 0;font-size:15px;color:var(--muted)}
.sh-cd{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;max-width:480px;margin:32px auto 0;text-align:center}
.sh-cd-cell{padding:14px 0;background:var(--card);border-radius:16px}
.sh-cd-num{font-size:30px;font-weight:700;color:var(--accent);line-height:1.3}
.sh-cd-lbl{font-size:12px;color:var(--muted)}
.sh-sec{padding:clamp(56px,9vw,104px) 0 0}
.sh-h2{margin:0 0 32px;text-align:center;font-family:${SCRIPT};font-weight:700;font-size:clamp(40px,6vw,56px);line-height:1.15;color:var(--accent)}
.sh-sec--invitation{margin-top:clamp(56px,9vw,104px);padding:clamp(32px,6vw,56px);background:var(--card);border-radius:32px;text-align:center}
.sh-sec--invitation .sh-h2{margin-bottom:12px}
.sh-lead{margin:0 auto 32px;max-width:540px;font-size:16px;line-height:1.8}
.sh-fams{display:flex;flex-wrap:wrap;gap:20px;justify-content:center}
.sh-fam{flex:1 1 260px;max-width:380px;padding:24px;background:var(--bg);border-radius:20px}
.sh-fam-lbl{margin:0 0 8px;font-weight:700;color:var(--accent)}
.sh-fam-body{margin:0;font-size:15px;line-height:1.8}
.sh-fam-child{margin:12px 0 0;font-size:14px;color:var(--muted)}
.sh-fam-child strong{display:block;font-family:${SCRIPT};font-size:28px;font-weight:700;color:var(--accent);line-height:1.3}
.sh-events{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:20px}
.sh-ev{padding:28px;background:var(--card);border-radius:24px;text-align:center}
.sh-ev-lbl{margin:0;font-weight:700;color:var(--accent)}
.sh-ev-time{margin:8px 0 4px;font-size:30px;font-weight:700}
.sh-ev-date{margin:0 0 6px;font-size:14px;color:var(--muted)}
.sh-ev-place{margin:0 0 20px;font-size:15px;line-height:1.6;color:var(--muted)}
.sh-ev-actions{justify-content:center}
.sh-btn{padding:0 22px;border-radius:999px;font-weight:600}
.sh-btn--solid{background:var(--accent);color:#fff;border:2px solid var(--accent)}
.sh-btn--outline{background:transparent;color:var(--accent);border:2px solid var(--accent)}
.sh-sessions{display:flex;flex-wrap:wrap;gap:24px}
.sh-session{flex:1 1 300px;min-width:0;padding:16px;background:var(--card);border-radius:24px}
.sh-session-media{aspect-ratio:4/3;border-radius:16px;background:var(--ph)}
.sh-session:nth-child(2n) .sh-session-media{background:var(--ph2)}
.sh-session-text{padding:0 4px 4px}
.sh-session-title{margin:14px 0 0;font-weight:700}
.sh-session-desc{margin:4px 0 0;font-size:14px;line-height:1.6;color:var(--muted)}
.sh-thumb{border-radius:10px}
.sh-gallery{grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}
.sh-sessions+.sh-gallery{margin-top:24px}
.sh-gi{border-radius:16px}
.sh-gi--alt{background:var(--ph2)}
.sh-hint{margin:16px 0 0;text-align:center;font-size:13px;color:var(--muted)}
.sh-gifts{display:flex;flex-wrap:wrap;gap:20px;justify-content:center}
.sh-gift{flex:1 1 280px;max-width:400px;padding:28px;background:var(--card);border-radius:24px;text-align:center}
.sh-gift-lbl{margin:0 0 16px;font-weight:700;color:var(--accent)}
.sh-qr{border-radius:16px;border:2px dashed var(--qrline);padding:8px}
.sh-gift-info{margin:16px 0 0;font-size:15px;line-height:1.7}
.sh-acc{font-weight:700}
.sh-copy{margin-top:16px;padding:0 20px;border:2px solid var(--accent);background:transparent;color:var(--accent);font-weight:700}
.sh-sec--thanks{text-align:center}
.sh-sec--thanks .sh-h2{margin-bottom:16px;font-size:clamp(44px,7vw,64px)}
.sh-thanks-text{margin:0 auto;max-width:540px;font-size:16px;line-height:1.9}
.sh-sign{margin:24px 0 0;font-family:${SCRIPT};font-size:30px;color:var(--accent)}
.sh-footer{padding-top:clamp(56px,9vw,104px)}
.sh-share{color:var(--accent)}
.sh-cover{background:var(--bg);color:var(--ink)}
.sh-cover--classic .sh-cover-inner{background:var(--card);border-radius:999px 999px 32px 32px;padding:72px 28px 44px;max-width:440px;box-shadow:0 8px 32px rgba(78,106,82,.12)}
.sh-cover{--cv-paper2:var(--ph);--cv-env:var(--card);--cv-seal:var(--accent)}
.sh-cv-letter .sh-leaf{margin:0 auto}
.sh-cv-mono{font-family:${SCRIPT};font-weight:700}
.sh-sec--calendar .sh-h2{margin-bottom:24px}
.sh-cal{padding:24px 16px;background:var(--card);border-radius:24px}
.sh-cal-head{font-weight:700;color:var(--accent)}
.sh-cal-d.is-wed::before{border-radius:50% 50% 50% 0;transform:rotate(-45deg) scale(.9)}
.sh-gift-box{border:2px dashed var(--qrline);border-radius:20px;color:var(--accent);font-weight:700}
.sh-cover .sh-leaf{margin:0 auto}
.sh-cover-kicker{margin:20px 0 8px;font-size:15px;color:var(--muted)}
.sh-cover-names{margin:0;font-family:${SCRIPT};font-weight:700;font-size:clamp(48px,13vw,72px);line-height:1.15;color:var(--accent)}
.sh-cover-date{margin:16px 0 0;font-size:17px;font-weight:600}
.sh-open{background:var(--accent);color:#fff;border:none;border-radius:999px;font-weight:700;margin-top:28px}
`;

function initial(s: string): string {
  return (Array.from(s.trim())[0] ?? '').toUpperCase();
}

export const hoaPastel: Theme = {
  manifest: manifestJson as ThemeManifest,
  fontsHref: 'https://fonts.googleapis.com/css2?family=Dancing+Script:wght@500;700&family=Nunito:wght@400;600;700&display=swap',
  css,
  cover: (ctx) => coverBlock(ctx, { kicker: 'Thân mời bạn đến dự đám cưới của', ornament: LEAF, stacked: true }),
  body(ctx) {
    const n = names(ctx);
    const plan = ctx.data.plan;
    const media = html`${sessionCards(ctx)}${galleryGrid(ctx, '')}`;
    return html`<div class="sh-wrap">${header(ctx, html`${initial(n.groom)} &amp; ${initial(n.bride)}`)}
<section class="sh-hero">${heroImage(ctx)}${LEAF}<h1 class="sh-names">${n.groom} &amp; ${n.bride}</h1>${
      ctx.date ? html`<p class="sh-date">${dateLine(ctx)}</p>` : ''
    }${lunarLine(ctx)}${countdown(ctx)}</section>
${(() => {
  const cal = monthCalendar(ctx);
  return cal.value ? section('calendar', 'Đánh dấu ngày này nhé', cal) : '';
})()}
${section('invitation', 'Thân mời', families(ctx), {
  lead: 'Chúng mình rất mong được gặp bạn trong ngày vui, cùng chia sẻ khoảnh khắc hạnh phúc nhất của hai đứa.',
})}
${schedule(ctx, 'Ngày vui của chúng mình')}
${adSlot(plan, 'after-schedule')}
${media.value ? section('album', 'Chuyện của chúng mình', media) : ''}
${adSlot(plan, 'after-gallery')}
${hasGift(ctx) ? section('gift', 'Hộp mừng cưới', giftCards(ctx, { groomLabel: 'Gửi chú rể', brideLabel: 'Gửi cô dâu' })) : ''}
${thanks(ctx, { title: 'Cảm ơn bạn', signature: true })}
</div>`;
  },
};
