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
import { html, raw, type SafeHtml } from '../../lib/html';
import type { Theme, ThemeManifest } from '../../types';
import { EVENT_ICONS, HEART, LETTER, SCOOTER, UNDERLINE } from './art';
import manifestJson from './manifest.json';

const PEN = "'Playwrite VN','Segoe Script',cursive";

/** Giấy ô ly: ô lớn 40px kẻ đậm, chia 4 dòng/cột nhạt, như vở tập viết. */
const GRID =
  'linear-gradient(var(--grid) 1px,transparent 1px) 0 0/40px 40px,linear-gradient(90deg,var(--grid) 1px,transparent 1px) 0 0/40px 40px,linear-gradient(var(--fine) 1px,transparent 1px) 0 0/10px 10px,linear-gradient(90deg,var(--fine) 1px,transparent 1px) 0 0/10px 10px';

const css = String.raw`
:root{--fine:rgba(140,130,200,.13);--cal-accent:transparent;--cal-on-accent:var(--accent);--cal-sun:var(--accent);--tool-bg:var(--card);--tool-ink:var(--ink);--tool-line:var(--ink);--gift-box-ink:var(--ink)}
body{font-family:'Mali','Comic Sans MS',cursive;font-weight:500}
.sh-page{--wrap:860px;position:relative;background:${GRID},var(--bg)}
/* Lề đỏ của trang vở */
.sh-page::before{content:"";position:absolute;top:0;bottom:0;left:max(10px,calc(50% - 440px));border-left:2px solid var(--accent);opacity:.45}
.sh-header{min-height:76px;padding:16px 0}
.sh-brand{font-size:15px;color:var(--muted)}
.sh-music{border:2px solid var(--ink);background:var(--card);color:var(--ink)}
.sh-hero{text-align:center}
.sh-kicker{margin:0;font-size:15px;color:var(--muted)}
.sh-names{margin:6px 0 0;font-family:${PEN};font-weight:400;font-size:clamp(34px,9.5vw,58px);line-height:1.75}
.sh-amp{color:var(--accent)}
.ol-ride{display:block;width:min(100%,520px);height:auto;margin:0 auto}
.ol-art{background:none;color:inherit}
.ol-bounce{animation:ol-bounce .9s ease-in-out infinite alternate}
@keyframes ol-bounce{to{transform:translateY(-3px)}}
.ol-wheel{transform-box:fill-box;transform-origin:center;animation:sh-spin 2.4s linear infinite}
/* Nét tự vẽ khi vừa mở thiệp: chỉ có mốc "from", không hoạt cảnh thì hình hiện đủ ngay */
html:not(.sh-locked) .ol-d>*{animation:ol-draw 1.8s ease-out .2s backwards}
html:not(.sh-locked) .ol-face{animation:ol-face 2s backwards}
@keyframes ol-face{from,70%{opacity:0}}
@keyframes ol-draw{from{stroke-dasharray:1;stroke-dashoffset:1;fill-opacity:0}60%{fill-opacity:0}to{stroke-dasharray:1;stroke-dashoffset:0}}
.sh-date{display:inline-block;margin:14px 0 0;padding:8px 20px;border:2.5px solid var(--accent);border-radius:6px;font-size:19px;font-weight:600;color:var(--accent);background:var(--card);transform:rotate(-1.5deg)}
.sh-lunar{margin:12px 0 0;font-size:15px;color:var(--muted)}
/* Ảnh dán vở bằng băng dính giấy */
.ol-photo,.sh-session,.sh-gi{position:relative;background:var(--card);border:2px solid var(--ink);overflow:visible}
.ol-photo{width:min(86%,440px);margin:44px auto 0;padding:10px 10px 0;transform:rotate(1.5deg)}
.ol-photo::before,.sh-session::before{content:"";position:absolute;left:50%;top:-15px;z-index:1;width:104px;height:28px;margin-left:-52px;background:repeating-linear-gradient(90deg,transparent 0 6px,#fff5 6px 12px),var(--sun);opacity:.85;transform:rotate(-3deg)}
.ol-photo .sh-hero-media{width:100%;aspect-ratio:4/5;height:auto;object-fit:cover}
.ol-photo p{margin:0;padding:8px 0 12px;font-family:${PEN};font-size:17px;line-height:2}
.sh-cd{display:grid;grid-template-columns:repeat(4,1fr);max-width:420px;margin:44px auto 0;border:2px solid var(--ink);background:var(--card);text-align:center}
.sh-cd-cell{padding:10px 0}.sh-cd-cell+.sh-cd-cell{border-left:1.5px solid var(--ink)}
.sh-cd-num{font-size:29px;font-weight:600;line-height:1.2}
.sh-cd-lbl{font-size:14px;color:var(--muted)}
.sh-sec{padding:clamp(64px,10vw,96px) 0 0}
.sh-h2{margin:0;text-align:center;font-family:${PEN};font-weight:400;font-size:clamp(25px,6.8vw,36px);line-height:1.8}
.ol-line{display:block;width:170px;height:15px;margin:-4px auto 26px;color:var(--accent)}
.sh-lead{margin:0 auto 26px;max-width:520px;text-align:center;font-size:16px;line-height:1.7}
.sh-cal{max-width:420px;padding:20px 12px;background:var(--card);border:2px solid var(--ink)}
.sh-cal-head{font-size:18px;font-weight:600;letter-spacing:0;text-transform:none;color:var(--ink)}
.sh-cal-d b{font-weight:500}.sh-cal-d i{font-size:11px;opacity:.75}
.sh-cal-d.is-wed::before{width:52px;height:46px;margin:-23px 0 0 -26px;border:3px solid var(--accent);border-radius:48% 52% 45% 55%/55% 46% 54% 45%;transform:rotate(-8deg)}
.sh-fams{display:grid;gap:18px;text-align:center}
.sh-fam{padding:18px 18px 22px;background:var(--card);border:2px solid var(--ink)}
.sh-fam-lbl{display:inline-block;margin:0 0 12px;padding:3px 18px;background:var(--ink);color:var(--card);font-size:16px;font-weight:600}
.sh-fam-body{margin:0;font-size:17px;line-height:1.7}
.sh-fam-addr{font-size:15px;color:var(--muted)}
.sh-fam-child{margin:12px 0 0;padding-top:12px;border-top:2px dotted var(--grid);font-size:15px;color:var(--muted)}
.sh-fam-child strong{display:block;font-size:21px;line-height:1.6;color:var(--ink)}
@media (min-width:700px){.sh-fams{grid-template-columns:1fr 1fr}}
/* Thời khoá biểu: mỗi lễ một "tiết", đánh số tự động */
.sh-events{counter-reset:tiet;border:2px solid var(--ink);background:var(--card)}
.sh-ev{position:relative;counter-increment:tiet;padding:44px 16px 24px;text-align:center}
.sh-ev+.sh-ev{border-top:2px solid var(--ink)}
.sh-ev::before{content:"Tiết " counter(tiet);position:absolute;left:0;top:0;padding:4px 16px;border-right:2px solid var(--ink);border-bottom:2px solid var(--ink);background:var(--sun);color:#33280e;font-size:15px;font-weight:600}
.ol-ic{display:block;width:92px;height:auto;margin:0 auto 4px}
.sh-ev-lbl{margin:0;font-family:${PEN};font-size:21px;line-height:2}
.sh-ev-time{margin:0;font-size:38px;font-weight:600;line-height:1.2;color:var(--accent)}
.sh-ev-date{margin:4px 0 0;font-size:16px}
.sh-ev-lunar{margin:0;font-size:14px}
.sh-ev-place{margin:10px auto 16px;max-width:300px;font-size:16px;line-height:1.6}
.sh-ev-actions{justify-content:center}
@media (min-width:700px){.sh-events{display:grid;grid-auto-flow:column;grid-auto-columns:1fr}.sh-ev+.sh-ev{border-top:0;border-left:2px solid var(--ink)}}
.sh-btn{border:2px solid var(--ink);border-radius:8px;font-size:15px;font-weight:600}
.sh-btn--solid{background:var(--ink);color:var(--card)}
.sh-btn--outline{background:transparent;color:var(--ink)}
.sh-sessions{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:44px 32px;padding-top:12px}
.sh-session{padding:10px 10px 16px;text-align:center}
.sh-session:nth-child(odd){transform:rotate(-1.3deg)}.sh-session:nth-child(even){transform:rotate(1.1deg)}
.sh-session-media{aspect-ratio:1}
.sh-session-title{margin:8px 0 0;font-family:${PEN};font-size:19px;line-height:2}
.sh-session-desc{margin:0;font-size:15px;line-height:1.6;color:var(--muted)}
.sh-gallery{grid-template-columns:repeat(2,1fr);gap:16px}
@media (min-width:700px){.sh-gallery{grid-template-columns:repeat(4,1fr)}}
.sh-gi{padding:6px 6px 20px;aspect-ratio:5/6}
.sh-gi:nth-child(4n+1),.sh-gi:nth-child(4n){transform:rotate(-1.6deg)}.sh-gi:nth-child(4n+2){transform:rotate(1.6deg)}
.sh-hint{margin:20px 0 0;text-align:center;font-size:15px;color:var(--muted)}
.sh-gifts{display:flex;flex-wrap:wrap;gap:20px;justify-content:center}
.sh-gift{flex:1 1 260px;max-width:380px;padding:18px 18px 24px;background:var(--card);border:2px dashed var(--ink);text-align:center}
.sh-gift-lbl{margin:0 0 6px;font-family:${PEN};font-size:19px;line-height:2}
.sh-gift-box{min-height:130px;padding:0;border:0}
.sh-gift-box svg{width:130px;height:auto}
.sh-gift-box-txt{font-size:15px;font-weight:600;letter-spacing:0;color:var(--accent)}
.sh-qr{border:2px solid var(--ink)}
.sh-gift-info{margin:14px 0 0;font-size:16px;line-height:1.7}
.sh-acc{font-size:19px}
.sh-copy{margin-top:12px;background:transparent}
/* Lời cảm ơn viết bút đỏ trong khung như ô lời phê */
.sh-sec--thanks{text-align:center}
.sh-thanks-text{margin:14px auto 0;max-width:540px;padding:18px;background:var(--card);border:2px solid var(--accent);transform:rotate(-.8deg);font-size:17px;line-height:1.9;color:var(--accent)}
.sh-sign{margin:10px 0 0;font-family:${PEN};font-size:26px;line-height:2.1}
.ol-heart{display:block;width:46px;height:auto;margin:0 auto 4px}
.sh-footer{padding-top:64px}
.sh-credit{font-size:13px;opacity:.8}
/* Màn mở: quyển vở bìa màu có nhãn vở, lật sang trái quanh gáy */
.sh-cover{background:radial-gradient(circle at 50% 45%,var(--ph),var(--ph2));color:var(--ink)}
.sh-cv-fold{width:min(82vw,370px)}
.sh-cv-fold-flap{transform-origin:0 50%}
.sh-cover--fold.is-opening .sh-cv-fold-flap{transform:rotateY(-165deg)}
.sh-cv-fold-back{transform:rotateY(180deg)}
.sh-cv-fold-in,.sh-cv-fold-back{background:${GRID},var(--bg);border-radius:4px 14px 14px 4px;box-shadow:5px 6px 0 -1px var(--card),6px 7px 0 0 var(--ink)}
.sh-cv-fold-front{display:flex;align-items:center;min-height:min(118vw,520px);padding:26px 22px 26px 44px;background:linear-gradient(90deg,#0003 0 22px,#0005 22px 24px,transparent 24px),radial-gradient(circle,#ffffff1f 2px,transparent 2.5px) 0 0/18px 18px,var(--cover);border:2.5px solid var(--ink);border-radius:4px 14px 14px 4px;box-shadow:0 20px 34px #0003}
.sh-cover--fold .sh-cover-inner{padding:16px 12px 22px;background:var(--bg);outline:2px solid var(--accent);outline-offset:-8px;border-radius:8px}
.ol-label{margin:6px 0 10px;font-size:19px;font-weight:700;letter-spacing:.14em;color:var(--accent)}
.sh-cover-kicker{margin:0;font-size:14px;line-height:1.6;color:var(--muted)}
.sh-cover-names{margin:4px 0 0;font-family:${PEN};font-size:clamp(25px,7.4vw,31px);line-height:1.75}
.sh-cover-date{margin:6px 14px 0;padding-top:8px;border-top:2px dotted var(--grid);font-size:15px}
.sh-cover-guest{font-style:normal;font-size:16px}
.sh-open{margin-top:16px;border:0;border-radius:8px;background:var(--accent);color:var(--bg);font-size:16px;font-weight:600}
.sh-cv-mono{font-family:${PEN};line-height:2;color:var(--accent)}
`;

export const voOLy: Theme = {
  manifest: manifestJson as ThemeManifest,
  fontsHref: 'https://fonts.googleapis.com/css2?family=Playwrite+VN&family=Mali:wght@500;600;700&display=swap',
  css,
  cover: (ctx) =>
    coverBlock(ctx, {
      kicker: 'Bài 1: Về chung một nhà',
      ornament: html`<p class="ol-label">NHÃN VỞ</p>`,
      letter: html`${raw(HEART)}<p class="sh-cv-mono">${monogram(ctx).replace('&', ' & ')}</p>`,
      stacked: true,
      openLabel: 'Mở vở',
    }),
  body(ctx) {
    const n = names(ctx);
    const plan = ctx.data.plan;
    const cal = monthCalendar(ctx);
    const gallery = galleryGrid(ctx, 'Chạm vào ảnh để xem lớn');
    const hero = ctx.data.media.hero;
    // Chưa có ảnh cưới thì tranh vẽ đứng vào chỗ ảnh chính.
    const hasHero = !!hero && !!ctx.mediaUrl(hero.url);
    /** Tiêu đề có gạch chân bút đỏ, rồi mới tới lời dẫn. */
    const sec = (id: string, title: string, inner: SafeHtml, lead?: string) =>
      section(id, undefined, html`<h2 class="sh-h2">${title}</h2>${raw(UNDERLINE)}${lead ? html`<p class="sh-lead">${lead}</p>` : ''}${inner}`);

    return html`<div class="sh-wrap">${header(ctx, ctx.date ? html`${dateLine(ctx)}` : html`Vở ô ly`)}
<section class="sh-hero"><p class="sh-kicker">Bài 1: Về chung một nhà</p><h1 class="sh-names">${n.groom} <span class="sh-amp">&amp;</span> ${n.bride}</h1>${hasHero ? raw(SCOOTER) : html`<div class="sh-hero-media sh-ph ol-art">${raw(SCOOTER)}</div>`}${
      ctx.date ? html`<p class="sh-date">${dateLine(ctx)}</p>` : ''
    }${lunarLine(ctx)}${
      hasHero || ctx.opts.preview ? html`<div class="ol-photo">${heroImage(ctx)}<p>Hai đứa mình đây!</p></div>` : ''
    }${countdown(ctx)}</section>
${sec('invitation', 'Thư mời', families(ctx), 'Sau nhiều năm học cách yêu thương, hai đứa mình xin phép tốt nghiệp. Trân trọng kính mời bạn đến dự lễ!')}
${cal.value ? sec('calendar', 'Lịch cưới', html`${cal}${lunarLine(ctx)}`) : ''}
${ctx.events.length ? sec('schedule', 'Thời khoá biểu', scheduleCards(ctx, { icon: (k) => raw(EVENT_ICONS[k] ?? EVENT_ICONS.khac) })) : ''}
${adSlot(plan, 'after-schedule')}
${ctx.sessions.length ? sec('sessions', 'Bài tập làm văn', sessionCards(ctx), 'Đề bài: Em hãy kể lại những ngày đáng nhớ.') : ''}
${gallery.value ? sec('gallery', 'Ảnh dán vở', gallery) : ''}
${adSlot(plan, 'after-gallery')}
${hasGift(ctx) ? sec('gift', 'Phong bì kẹp vở', giftCards(ctx, { groomLabel: 'Gửi chú rể', brideLabel: 'Gửi cô dâu', boxIcon: raw(LETTER) }), 'Bạn ở xa có thể gửi lời chúc qua mã QR.') : ''}
${thanks(ctx, { title: 'Lời cảm ơn', before: raw(HEART), signature: true })}
</div>`;
  },
};
