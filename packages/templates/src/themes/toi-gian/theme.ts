import { cover as coverBlock } from '../../components/cover';
import { families } from '../../components/families';
import { giftCards, hasGift } from '../../components/gift';
import { header } from '../../components/header';
import { countdown, dateLine, heroImage, lunarLine, names } from '../../components/hero';
import { galleryGrid, sessionCards } from '../../components/photos';
import { schedule } from '../../components/schedule-section';
import { adSlot, section } from '../../components/section';
import { thanks } from '../../components/thanks';
import { html } from '../../lib/html';
import type { Theme, ThemeManifest } from '../../types';
import manifestJson from './manifest.json';

const SERIF = "'Cormorant Garamond',Georgia,serif";

const css = String.raw`
body{font-family:'Be Vietnam Pro',system-ui,sans-serif;font-weight:300}
.sh-brand{font-size:13px;letter-spacing:.2em;text-transform:uppercase;color:var(--muted)}
.sh-music{border:1px solid var(--line);background:transparent;color:var(--ink)}
.sh-music--float{background:var(--bg)}
.sh-hero{text-align:center;padding:clamp(32px,8vw,96px) 0 48px}
.sh-kicker{margin:0 0 24px;font-size:13px;letter-spacing:.25em;text-transform:uppercase;color:var(--muted)}
.sh-names{margin:0;font-family:${SERIF};font-weight:500;font-size:clamp(48px,11vw,120px);line-height:1.05}
.sh-amp{font-style:italic;font-size:.6em;color:var(--soft)}
.sh-date{margin:32px 0 0;font-size:clamp(16px,2.2vw,20px);letter-spacing:.1em}
.sh-lunar{margin:8px 0 0;font-size:14px;color:var(--muted)}
.sh-hero-media{width:100%;aspect-ratio:16/10;max-height:640px;border-radius:4px}
img.sh-hero-media{object-fit:cover;height:auto}
.sh-cd{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;max-width:520px;margin:40px auto 0;text-align:center}
.sh-cd-cell{padding:16px 0;border:1px solid var(--line2)}
.sh-cd-num{font-family:${SERIF};font-size:36px;font-weight:600;line-height:1.2}
.sh-cd-lbl{font-size:12px;color:var(--muted)}
.sh-sec{padding:clamp(64px,10vw,120px) 0 0}
.sh-h2{margin:0 0 40px;text-align:center;font-family:${SERIF};font-weight:500;font-size:clamp(32px,5vw,48px);line-height:1.2}
.sh-sec--invitation{text-align:center}
.sh-sec--invitation .sh-h2{margin-bottom:16px}
.sh-lead{margin:0 auto 48px;max-width:560px;font-size:16px;line-height:1.8;color:var(--text2);text-align:center}
.sh-fams{display:flex;flex-wrap:wrap;gap:24px;justify-content:center}
.sh-fam{flex:1 1 280px;max-width:420px;padding:32px 24px;border-top:1px solid var(--line)}
.sh-fam-lbl{margin:0 0 12px;font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:var(--soft)}
.sh-fam-body{margin:0;font-size:16px;line-height:1.8}
.sh-fam-addr{color:var(--muted)}
.sh-fam-child{margin:16px 0 0;font-family:${SERIF};font-size:24px;line-height:1.3}
.sh-fam-role{display:block;font-family:'Be Vietnam Pro',sans-serif;font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:var(--soft);margin-bottom:4px}
.sh-fam-child strong{font-weight:600}
.sh-events{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:20px}
.sh-ev{padding:32px 28px;background:var(--card);border:1px solid var(--cardline)}
.sh-ev-lbl{margin:0;font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:var(--soft)}
.sh-ev-time{margin:12px 0 4px;font-family:${SERIF};font-size:30px;font-weight:600;line-height:1.2}
.sh-ev-date{margin:0 0 8px;font-size:13px;color:var(--muted)}
.sh-ev-place{margin:0 0 20px;font-size:15px;line-height:1.6;color:var(--text2)}
.sh-btn--solid{background:var(--ink);color:var(--bg);border:1px solid var(--ink)}
.sh-btn--outline{border:1px solid var(--ink);color:var(--ink);background:transparent}
.sh-sessions{display:flex;flex-wrap:wrap;gap:32px}
.sh-session{flex:1 1 300px;min-width:0}
.sh-session-media{aspect-ratio:4/5;background:var(--ph)}
.sh-session-title{margin:16px 0 0;font-family:${SERIF};font-size:24px;font-style:italic}
.sh-session-desc{margin:4px 0 0;font-size:14px;line-height:1.6;color:var(--muted)}
.sh-gallery{grid-template-columns:repeat(auto-fill,minmax(160px,1fr))}
.sh-hint{margin:16px 0 0;text-align:center;font-size:13px;color:var(--muted)}
.sh-sec--gift .sh-h2{margin-bottom:12px}
.sh-sec--gift .sh-lead{margin-bottom:40px;font-size:15px;line-height:1.6}
.sh-gifts{display:flex;flex-wrap:wrap;gap:24px;justify-content:center}
.sh-gift{flex:1 1 280px;max-width:400px;padding:32px;background:var(--card);border:1px solid var(--cardline);text-align:center}
.sh-gift-lbl{margin:0 0 20px;font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:var(--soft)}
.sh-qr{border:1px dashed var(--qrline);padding:6px}
.sh-gift-info{margin:20px 0 0;font-size:15px;line-height:1.7}
.sh-acc{font-weight:600}
.sh-copy{margin-top:16px;padding:0 20px;border:1px solid var(--ink);background:transparent;color:var(--ink)}
.sh-sec--thanks{text-align:center}
.sh-sec--thanks .sh-h2{margin-bottom:20px;font-style:italic;font-size:clamp(36px,6vw,56px)}
.sh-thanks-text{margin:0 auto;max-width:560px;font-size:16px;line-height:1.9;color:var(--text2)}
.sh-sign{margin:40px 0 0;font-family:${SERIF};font-size:22px}
.sh-footer{padding-top:clamp(64px,10vw,120px)}
.sh-share{color:var(--ink);border-color:var(--line)}
.sh-cover{background:var(--bg);color:var(--ink)}
.sh-cover::before{content:"";position:absolute;inset:16px;border:1px solid var(--line);pointer-events:none}
.sh-cover-kicker{margin:0 0 28px;font-size:13px;letter-spacing:.25em;text-transform:uppercase;color:var(--muted)}
.sh-cover-names{margin:0;font-family:${SERIF};font-weight:500;font-size:clamp(48px,13vw,104px);line-height:1.05}
.sh-cover-date{margin:28px 0 0;font-size:16px;letter-spacing:.1em}
.sh-open{background:var(--ink);color:var(--bg);border:1px solid var(--ink);font-size:13px;letter-spacing:.2em;text-transform:uppercase}
`;

export const toiGian: Theme = {
  manifest: manifestJson as ThemeManifest,
  fontsHref:
    'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Be+Vietnam+Pro:wght@300;400;500;600&display=swap',
  css,
  cover: (ctx) => coverBlock(ctx, { kicker: 'Thiệp mời cưới', stacked: true }),
  body(ctx) {
    const n = names(ctx);
    const plan = ctx.data.plan;
    return html`<div class="sh-wrap">${header(ctx, html`Thiệp mời cưới`)}
<section class="sh-hero"><p class="sh-kicker">Trân trọng báo tin lễ thành hôn</p><h1 class="sh-names">${n.groom}<br><span class="sh-amp">&amp;</span><br>${n.bride}</h1>${
      ctx.date ? html`<p class="sh-date">${dateLine(ctx)}</p>` : ''
    }${lunarLine(ctx)}</section>
${heroImage(ctx)}
${countdown(ctx)}
${section('invitation', 'Lời mời', families(ctx), {
  lead: 'Sự hiện diện của bạn là niềm vinh hạnh cho gia đình chúng tôi. Trân trọng kính mời bạn đến chung vui trong ngày trọng đại.',
})}
${schedule(ctx, 'Lịch trình ngày cưới')}
${adSlot(plan, 'after-schedule')}
${ctx.sessions.length ? section('sessions', 'Những khoảnh khắc', sessionCards(ctx)) : ''}
${(() => {
  const g = galleryGrid(ctx);
  return g.value ? section('gallery', 'Album ảnh', g) : '';
})()}
${adSlot(plan, 'after-gallery')}
${hasGift(ctx) ? section('gift', 'Hộp mừng cưới', giftCards(ctx, { groomLabel: 'Mừng cưới chú rể', brideLabel: 'Mừng cưới cô dâu' }), { lead: 'Gửi lời chúc và quà mừng qua mã QR bên dưới' }) : ''}
${thanks(ctx, { title: 'Cảm ơn', signature: true })}
</div>`;
  },
};
