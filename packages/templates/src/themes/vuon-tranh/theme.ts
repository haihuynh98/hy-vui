import { monthCalendar } from '../../components/calendar';
import { cover as coverBlock, monogram } from '../../components/cover';
import { families } from '../../components/families';
import { giftCards, hasGift } from '../../components/gift';
import { header } from '../../components/header';
import { countdown, dateLine, heroImage, lunarLine, names } from '../../components/hero';
import { galleryGrid, sessionCards } from '../../components/photos';
import { scheduleCards } from '../../components/schedule';
import { adSlot, section } from '../../components/section';
import { thanks } from '../../components/thanks';
import { html, raw } from '../../lib/html';
import type { Theme, ThemeManifest } from '../../types';
import manifestJson from './manifest.json';

const SERIF = "'Fraunces',Georgia,serif";

/**
 * Phong cảnh vườn vẽ nét (tự vẽ, kiểu tranh khắc): đồi gạch chéo, cây tán tròn, bách, cổng vòm
 * hoa ở giữa, lối đi, mặt trời, chim. Một bản duy nhất (id `vt-land`) – phần kết dùng lại bằng `<use>`.
 */
const TREE =
  'M-22 8a12 12 0 0 1 2-20a14 14 0 0 1 20-10a14 14 0 0 1 20 10a12 12 0 0 1 2 20a10 10 0 0 1-14 6h-16a10 10 0 0 1-14-6z';
const tree = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="${TREE}" fill="url(#vt-h)"/><path d="M0 14v26M-7 40h14M0 26l-7-7M0 22l6-6"/></g>`;
const cypress = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-46C9-24 9 10 0 30C-9 10-9-24 0-46z" fill="url(#vt-h)"/><path d="M0-38V40"/></g>`;
const flower = (x: number) => `<path d="M${x} 240v-14"/><circle cx="${x}" cy="222" r="3.5"/>`;
const LAND = raw(
  `<svg class="vt-land" viewBox="0 0 640 240" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" aria-hidden="true"><defs><pattern id="vt-h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><path d="M0 0V5" stroke-width=".9" opacity=".7"/></pattern><g id="vt-sp"><path d="M12 13C40 11 80 11 108 13M30 12c3-6 9-8 14-7-2 5-8 7-14 7zM46 12c4 6 10 7 15 5-3-4-9-6-15-5zM64 12c3-6 9-8 14-7-2 5-8 7-14 7zM80 12c4 6 10 7 15 5-3-4-9-6-15-5z"/><circle cx="108" cy="13" r="2.2"/></g></defs><g id="vt-land"><path d="M0 172C70 142 140 152 210 138S350 112 420 134 560 152 640 128V240H0z" fill="url(#vt-h)" stroke-width="1" opacity=".55"/><path d="M0 204C110 182 220 198 320 190S520 172 640 196"/><circle cx="506" cy="58" r="16"/><path d="M506 32v-8M532 58h8M480 58h-8M524 40l6-6M488 40l-6-6M524 76l6 6M488 76l-6 6M200 72q6-6 12 0q6-6 12 0M238 56q4-4 8 0q4-4 8 0M420 86q5-5 10 0q5-5 10 0"/>${cypress(84, 156, 1.1)}${tree(132, 146, 1.25)}${tree(204, 162, 0.85)}${cypress(258, 170, 0.6)}${cypress(382, 170, 0.6)}${tree(448, 158, 0.9)}${tree(516, 146, 1.2)}${cypress(574, 152, 1.2)}<path d="M292 202V136a28 28 0 0 1 56 0V202M300 202V137a20 20 0 0 1 40 0V202M292 160h8M340 160h8M292 182h8M340 182h8" stroke-width="1.3"/><path d="M294 124q-8-1-10 6M304 110q-6-5-11-1M320 104q0-7 5-10M336 110q6-5 11-1M346 124q8-1 10 6M288 150q-7 2-6 9M352 150q7 2 6 9"/><circle cx="300" cy="117" r="3"/><circle cx="340" cy="117" r="3"/><circle cx="320" cy="108" r="2.4"/><path d="M304 240C312 224 314 212 316 202M336 240C328 224 326 212 324 202"/><path d="M0 232q16-10 32 0M40 236q12-8 24 0M576 232q16-10 32 0M612 236q12-8 24 0M220 230q10-7 20 0M400 230q10-7 20 0"/>${[
    150, 176, 236, 270, 372, 404, 466, 492,
  ]
    .map(flower)
    .join('')}</g></svg>`,
);
/** Nhành lá ngăn mục: khai báo một lần trong `<defs>` của phong cảnh, các chỗ khác dùng `<use>`. */
const SPRIG = raw(
  '<svg class="vt-sprig" viewBox="0 0 120 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" aria-hidden="true"><use href="#vt-sp"/></svg>',
);
/** Cảnh cổng vòm cắt từ phong cảnh (dùng lại `#vt-land`). */
const VIGNETTE = raw(
  '<svg class="vt-vig" viewBox="230 92 180 150" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><use href="#vt-land"/></svg>',
);

const css = String.raw`
:root{--fx-color:var(--line);--cal-accent:var(--line);--cal-on-accent:var(--on);--cal-muted:var(--muted);--cal-sun:var(--line);--tool-bg:var(--card);--tool-ink:var(--line);--tool-line:var(--line);--gift-box-bg:var(--card);--gift-box-ink:var(--line);--gift-radius:4px}
body{font-family:'Literata',Georgia,serif}
.sh-page{--wrap:1040px}
.sh-brand{font-family:${SERIF};font-style:italic;font-size:22px;color:var(--line)}
.sh-music{border:1px solid var(--line);background:var(--card);color:var(--line)}
.sh-ph{background:repeating-linear-gradient(-45deg,transparent 0 7px,rgba(0,0,0,.05) 7px 8px),var(--ph)}
.vt-sprig{display:block;width:120px;margin:0 auto 18px;color:var(--line)}
.sh-hero{padding:clamp(16px,4vw,40px) 0 0;text-align:center}
.sh-kicker{margin:0 0 18px;font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:var(--muted)}
.sh-names{margin:0;font-family:${SERIF};font-weight:300;font-size:clamp(52px,10vw,108px);line-height:1.02;letter-spacing:-.01em}
.sh-amp{font-style:italic;font-weight:300;color:var(--accent);padding:0 .12em}
.sh-date{margin:24px 0 0;font-size:16px;letter-spacing:.14em;color:var(--line)}
.sh-lunar{margin:8px 0 0;font-style:italic;font-size:15px;color:var(--muted)}
.vt-land{display:block;width:max(calc(100% + 40px),600px);max-width:900px;height:auto;margin:clamp(24px,5vw,48px) auto 0;margin-left:50%;transform:translateX(-50%);color:var(--line)}
.vt-scene{position:relative;isolation:isolate}
.vt-sky{position:absolute;left:50%;top:4%;z-index:-1;width:min(64%,460px);aspect-ratio:2/1;transform:translateX(-50%);border-radius:999px 999px 0 0;background:radial-gradient(ellipse at 50% 100%,var(--ph2),var(--bg) 72%)}
.vt-frame{position:relative;width:min(80%,360px);margin:72px auto 0;padding:12px;background:var(--card);border:1px solid var(--line);box-shadow:0 0 0 5px var(--card),0 0 0 6px var(--line),0 18px 40px -18px rgba(0,0,0,.35)}
.vt-frame::before{content:"";position:absolute;left:50%;top:-40px;width:44px;height:44px;border-left:1px solid var(--line);border-top:1px solid var(--line);transform:translateX(-50%) rotate(45deg)}
.vt-frame::after{content:"";position:absolute;left:50%;top:-47px;width:8px;height:8px;margin-left:-4px;border-radius:50%;background:var(--accent)}
.vt-frame .sh-hero-media{width:100%;aspect-ratio:4/5;height:auto;object-fit:cover}
.sh-cd{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;max-width:420px;margin:48px auto 0;text-align:center}
.sh-cd-cell{display:flex;flex-direction:column;justify-content:center;aspect-ratio:1;border:1px solid var(--line);border-radius:50%}
.sh-cd-num{font-family:${SERIF};font-size:28px;font-weight:300;line-height:1.1;color:var(--line)}
.sh-cd-lbl{font-size:11px;letter-spacing:.12em;color:var(--muted)}
.sh-sec{padding:clamp(72px,11vw,120px) 0 0}
.sh-h2{margin:0 0 32px;text-align:center;font-family:${SERIF};font-weight:300;font-size:clamp(36px,5.6vw,54px);line-height:1.12}
.sh-lead{margin:-12px auto 36px;max-width:540px;text-align:center;font-size:16px;line-height:1.85;color:var(--muted)}
.sh-cal{padding:24px 14px;background:var(--card);border:1px solid var(--line);outline:1px solid var(--line);outline-offset:-6px}
.sh-cal-head{color:var(--line)}
.sh-cal-d.is-wed::before{box-shadow:0 0 0 3px var(--card),0 0 0 4px var(--line)}
.sh-sec--invitation .sh-fams{position:relative;padding:clamp(40px,7vw,64px) clamp(20px,5vw,56px);background:var(--card);border:1px solid var(--line);outline:1px solid var(--line);outline-offset:-8px;display:grid;gap:32px;text-align:center}
.sh-fam-lbl{margin:0 0 10px;font-family:${SERIF};font-style:italic;font-size:22px;color:var(--line)}
.sh-fam-body{margin:0;font-size:16px;line-height:1.8}
.sh-fam-addr{font-size:14px;color:var(--muted)}
.sh-fam-child{margin:16px 0 0;font-size:14px;color:var(--muted)}
.sh-fam-child strong{display:block;font-family:${SERIF};font-size:28px;font-weight:400;color:var(--ink)}
@media (min-width:760px){.sh-sec--invitation .sh-fams{grid-template-columns:1fr 1fr}}
.sh-events{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:22px}
.sh-ev{padding:72px 22px 28px;background:var(--card);border:1px solid var(--line);border-radius:999px 999px 4px 4px;text-align:center}
.sh-ev-lbl{margin:0;font-family:${SERIF};font-style:italic;font-size:21px;color:var(--line)}
.sh-ev-time{margin:8px 0 4px;font-family:${SERIF};font-weight:300;font-size:44px;line-height:1}
.sh-ev-date{margin:0 0 4px;font-size:14px;color:var(--muted)}
.sh-ev-lunar{color:var(--muted)}
.sh-ev-place{margin:0 0 20px;font-size:15px;line-height:1.65}
.sh-ev-actions{justify-content:center}
.sh-btn{padding:0 20px;border-radius:2px;letter-spacing:.04em}
.sh-btn--solid{background:var(--line);color:var(--on);border:1px solid var(--line)}
.sh-btn--outline{background:transparent;color:var(--line);border:1px solid var(--line)}
.sh-sessions{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,290px),1fr));gap:40px 28px}
.sh-session-media{aspect-ratio:4/5;padding:10px;background:var(--card);border:1px solid var(--line)}
.sh-session-media .sh-img{height:100%}
.sh-session-title{margin:18px 0 0;font-family:${SERIF};font-style:italic;font-size:24px;text-align:center}
.sh-session-desc{margin:6px 0 0;font-size:15px;line-height:1.7;color:var(--muted);text-align:center}
.sh-sessions+.sh-gallery{margin-top:40px}
.sh-gallery{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
@media (min-width:700px){.sh-gallery{grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}}
.sh-gi{padding:6px;background:var(--card);border:1px solid var(--line)}
.sh-gi:nth-child(3n+2){aspect-ratio:4/5}
.sh-hint{margin:18px 0 0;text-align:center;font-style:italic;font-size:14px;color:var(--muted)}
.sh-gifts{display:flex;flex-wrap:wrap;gap:24px;justify-content:center}
.sh-gift{flex:1 1 280px;max-width:400px;padding:28px 22px;background:var(--card);border:1px solid var(--line);text-align:center}
.sh-gift-lbl{margin:0 0 18px;font-family:${SERIF};font-style:italic;font-size:22px;color:var(--line)}
.sh-gift-box{border:1px dashed var(--line)}
.sh-qr{width:220px;padding:10px;border:1px solid var(--line)}
.sh-gift-info{margin:16px 0 0;font-size:15px;line-height:1.7}
.sh-acc{font-size:18px}
.sh-copy{margin-top:16px;border:1px solid var(--line);background:transparent;color:var(--line);border-radius:2px}
.sh-sec--thanks{text-align:center}
.vt-vig{display:block;width:min(60%,220px);margin:0 auto 8px;border-radius:50% 50% 0 0/42% 42% 0 0;color:var(--line)}
.sh-thanks-text{margin:0 auto;max-width:540px;font-size:16px;line-height:1.9}
.sh-sign{margin:22px 0 0;font-family:${SERIF};font-style:italic;font-weight:300;font-size:clamp(36px,6vw,48px);color:var(--line)}
.sh-footer{padding-top:clamp(72px,11vw,120px)}
.sh-share{color:var(--line)}
.sh-cover{--cv-door:var(--bg);--cv-line:var(--line);--cv-accent:var(--accent);color:var(--ink);background:var(--bg)}
.sh-cv-door{background:linear-gradient(transparent 62%,var(--rail) 62% calc(62% + 3px),transparent 0),repeating-linear-gradient(90deg,transparent 0 24px,var(--rail) 24px 27px),var(--bg)}
.sh-cv-door::before{inset:22px 18px;border:3px double var(--line);opacity:.9}
.sh-cv-door--l::before{border-radius:0 100% 0 0/0 34% 0 0;border-right:0}
.sh-cv-door--r::before{border-radius:100% 0 0 0/34% 0 0 0;border-left:0}
.sh-cover--doors .sh-cover-inner{width:min(100%,380px);padding:36px 22px 30px;background:var(--card);border:1px solid var(--line);outline:1px solid var(--line);outline-offset:-7px;box-shadow:0 18px 50px -20px rgba(0,0,0,.4)}
.sh-cover--doors::before,.sh-cover--doors::after{content:"";position:absolute;bottom:-30px;width:46vw;max-width:340px;height:170px;background:radial-gradient(circle at 30% 62%,var(--ph2) 0 28%,var(--line) 28.6% 29.4%,transparent 30%),radial-gradient(circle at 60% 44%,var(--ph2) 0 32%,var(--line) 32.6% 33.4%,transparent 34%),radial-gradient(circle at 86% 70%,var(--ph2) 0 25%,var(--line) 25.6% 26.4%,transparent 27%),radial-gradient(circle at 8% 80%,var(--ph2) 0 22%,var(--line) 22.6% 23.4%,transparent 24%);transition:transform 1s ease,opacity .8s}
.sh-cover--doors::before{left:-60px}
.sh-cover--doors::after{right:-60px;transform:scaleX(-1)}
.sh-cover--doors.is-opening::before{transform:translateX(-70%)}
.sh-cover--doors.is-opening::after{transform:translateX(70%) scaleX(-1)}
.sh-cover-kicker{margin:16px 0 12px;font-size:12px;letter-spacing:.24em;text-transform:uppercase;color:var(--muted)}
.sh-cover-names{margin:0;font-family:${SERIF};font-weight:300;font-size:clamp(42px,12vw,58px);line-height:1.05}
.sh-cover-date{margin:18px 0 0;font-size:15px;letter-spacing:.12em;color:var(--line)}
.sh-cover-guest{color:var(--line)}
.sh-open{margin-top:26px;background:var(--line);color:var(--on);border:0;border-radius:2px;letter-spacing:.12em}
.sh-cv-mono{font-family:${SERIF};font-style:italic;color:var(--line)}
.sh-cover .vt-sprig{margin-bottom:6px}
`;

export const vuonTranh: Theme = {
  manifest: manifestJson as ThemeManifest,
  fontsHref:
    'https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300;0,9..144,400;1,9..144,300;1,9..144,400&family=Literata:ital,wght@0,400;1,400&display=swap',
  css,
  cover: (ctx) => coverBlock(ctx, { kicker: 'Mời bạn ghé vườn nhà', ornament: SPRIG, stacked: true, openLabel: 'Mở cổng vườn' }),
  body(ctx) {
    const n = names(ctx);
    const plan = ctx.data.plan;
    const cal = monthCalendar(ctx);
    const hasHero = !!ctx.data.media.hero && !!ctx.mediaUrl(ctx.data.media.hero.url);
    const sec = (id: string, title: string, inner: Parameters<typeof section>[2], lead?: string) =>
      section(id, title, inner, { before: SPRIG, lead });
    const g = galleryGrid(ctx, 'Chạm vào tranh để xem lớn');
    return html`<div class="sh-wrap">${header(ctx, html`${monogram(ctx).replace('&', ' & ')}`)}
<section class="sh-hero"><p class="sh-kicker">Trân trọng báo tin lễ thành hôn</p><h1 class="sh-names">${n.groom} <span class="sh-amp">&amp;</span> ${n.bride}</h1>${
      ctx.date ? html`<p class="sh-date">${dateLine(ctx)}</p>` : ''
    }${lunarLine(ctx)}${hasHero ? html`${LAND}<div class="vt-frame">${heroImage(ctx)}</div>` : html`<div class="vt-scene">${heroImage(ctx, 'vt-sky sh-hero-media')}${LAND}</div>`}${countdown(ctx)}</section>
${cal.value ? sec('calendar', 'Ngày vườn nở hoa', html`${cal}${lunarLine(ctx)}`) : ''}
${sec('invitation', 'Thư mời', families(ctx), 'Khu vườn nhỏ của chúng tôi sắp đón một mùa mới. Trân trọng kính mời bạn đến chung vui, cùng gia đình hai họ chúc phúc cho đôi trẻ.')}
${ctx.events.length ? sec('schedule', 'Lịch trình ngày cưới', scheduleCards(ctx)) : ''}
${adSlot(plan, 'after-schedule')}
${ctx.sessions.length ? sec('sessions', 'Những bức tranh của chúng mình', sessionCards(ctx)) : ''}
${g.value ? sec('gallery', 'Phòng tranh', g) : ''}
${adSlot(plan, 'after-gallery')}
${hasGift(ctx) ? sec('gift', 'Hộp mừng cưới', giftCards(ctx, { groomLabel: 'Gửi chú rể', brideLabel: 'Gửi cô dâu' }), 'Gửi lời chúc và quà mừng qua mã QR') : ''}
${thanks(ctx, { title: 'Cảm ơn bạn', before: VIGNETTE, signature: true })}
</div>`;
  },
};
