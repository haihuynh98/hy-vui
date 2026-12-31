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
import { BAND, COUPLE, FLOWER, HEM, PHOENIX, SILK, THREADS } from './art';
import manifestJson from './manifest.json';

const PEN = "'Charm','Snell Roundhand',cursive";
/** Vạch ngũ sắc (5 × 5px) xếp chồng. */
const STRIPES = `linear-gradient(${THREADS.map((c, i) => `${c} ${i * 5}px ${i * 5 + 5}px`).join(',')})`;
/** Gấu áo: vạch ngũ sắc trên, sóng nước dưới, rồi vân lụa phủ phần còn lại. */
const ROBE = 'var(--hem) 50% 100%/44px 46px repeat-x,var(--stripes) 0 calc(100% - 46px)/100% 25px no-repeat,var(--silk-art) 50% 0/56px,var(--silk)';

const css = String.raw`
:root{--phx:url("${PHOENIX}");--nep:url("${BAND}");--hem:url("${HEM}");--silk-art:url("${SILK}");--stripes:${STRIPES};--cal-accent:var(--accent);--cal-on-accent:var(--card);--cal-sun:var(--accent);--fx-color:#EBC76E;--tool-bg:var(--card);--tool-ink:var(--accent);--tool-line:var(--gold);--gift-box-bg:transparent;--gift-box-ink:var(--gold);--gift-radius:0}
body{font-family:'Faustina',Georgia,serif;font-size:calc(17px*var(--fs,1))}
.sh-page{--wrap:920px}
/* Thân áo: lụa vân chìm, gấu áo ở đáy */
.nb-robe{position:relative;overflow:hidden;padding-bottom:112px;color:var(--gold);background:${ROBE}}
.sh-header{min-height:72px;padding:14px 0}
.sh-brand{font-family:${PEN};font-size:24px}
.sh-music{border:1px solid var(--gold);background:var(--deep);color:var(--gold)}
.sh-hero{position:relative;text-align:center}
/* Nẹp cổ hình chữ nhật: viền thêu ôm ảnh cưới, hai ổ phượng ở hai vạt */
.nb-chest{position:relative;width:min(76vw,340px);margin:0 auto}
.nb-chest::before,.nb-chest::after{content:"";position:absolute;bottom:-46px;width:176px;height:176px;background:var(--phx) 0 0/100%}
.nb-chest::before{right:calc(100% - 62px)}
.nb-chest::after{left:calc(100% - 62px);transform:scaleX(-1)}
.nb-collar{position:relative;z-index:1;border:28px solid transparent;background:linear-gradient(var(--deep),var(--deep)) padding-box,var(--nep) 0 0/28px 56px border-box,linear-gradient(var(--band),var(--band)) border-box;box-shadow:0 0 0 3px var(--gold),0 14px 30px #0006}
.nb-collar::after{content:"";position:absolute;inset:0;box-shadow:inset 0 0 0 3px var(--gold);pointer-events:none}
.nb-collar .sh-hero-media{display:flex;width:100%;height:auto;aspect-ratio:4/5;object-fit:cover;object-position:50% 25%}
.nb-collar .nb-mono{background:var(--deep);color:var(--gold);font-family:${PEN};font-size:72px}
.sh-kicker{margin:62px 0 4px;font-size:16px;color:var(--card)}
.sh-names{margin:0;font-family:${PEN};font-weight:700;font-size:clamp(46px,13vw,76px);line-height:1.2}
.sh-amp{font-weight:400;font-size:.7em;color:var(--card)}
.sh-date{margin:8px 0 0;font-size:19px;color:var(--card)}
.sh-lunar{margin:2px 0 0;font-size:16px;font-style:italic;opacity:.92}
@media (min-width:700px){
.nb-chest::before,.nb-chest::after{width:250px;height:250px;bottom:70px}
.nb-chest::before{right:calc(100% + 26px)}.nb-chest::after{left:calc(100% + 26px)}
.sh-kicker{margin-top:36px}
}
/* Đếm ngược: bốn ô ngăn bằng chỉ vàng, nằm trên gấu áo */
.sh-cd{display:flex;justify-content:center;margin:30px auto 0}
.sh-cd-cell{width:76px;padding:2px 0}
.sh-cd-cell+.sh-cd-cell{border-left:1px solid var(--gold)}
.sh-cd-num{font-size:32px;font-weight:500;line-height:1.1;font-variant-numeric:tabular-nums}
.sh-cd-lbl{font-size:14px;color:var(--card)}
.sh-sec{padding:clamp(56px,9vw,92px) 0 0}
.nb-couple{display:block;width:min(82vw,340px);margin:0 auto 22px}
.nb-flower{display:block;width:132px;margin:0 auto 8px}
.sh-h2{margin:0 0 22px;text-align:center;font-family:${PEN};font-weight:700;font-size:clamp(36px,7vw,50px);line-height:1.25;color:var(--accent)}
.sh-lead{margin:-10px auto 26px;max-width:520px;text-align:center;font-size:18px;line-height:1.55}
/* Hai vạt áo: thư mời nằm giữa hai nẹp thêu */
.nb-flaps{padding:34px 44px;text-align:center;background:var(--nep) 0 0/28px 56px repeat-y,var(--nep) 100% 0/28px 56px repeat-y,linear-gradient(90deg,var(--band) 28px,var(--gold) 28px 31px,var(--card) 31px calc(100% - 31px),var(--gold) calc(100% - 31px) calc(100% - 28px),var(--band) calc(100% - 28px))}
.sh-fams{display:grid;gap:26px}
.sh-fam+.sh-fam{padding-top:26px;border-top:1px solid var(--ph2)}
.sh-fam-lbl{margin:0 0 6px;font-family:${PEN};font-weight:700;font-size:26px;line-height:1.3;color:var(--accent)}
.sh-fam-body{margin:0;font-size:19px;line-height:1.5}
.sh-fam-addr{font-size:16px;color:var(--muted)}
.sh-fam-child{margin:12px 0 0;font-size:16px;color:var(--muted)}
.sh-fam-child strong{display:block;font-size:24px;font-weight:700;line-height:1.25;color:var(--ink)}
@media (min-width:700px){.nb-flaps{padding:48px 60px}.sh-fams{grid-template-columns:1fr 1fr;gap:0}.sh-fam{padding:0 20px}.sh-fam+.sh-fam{padding-top:0;border-top:0;border-left:1px solid var(--ph2)}}
.sh-cal-head{font-size:18px;letter-spacing:.04em;text-transform:none;color:var(--accent)}
.sh-cal-d b{font-size:18px}.sh-cal-d i{font-size:12px;opacity:.8}
.sh-sec--calendar{text-align:center}.sh-sec--calendar .sh-lunar{margin-top:16px;color:var(--muted);opacity:1}
/* Lịch lễ: thẻ giấy, viền trên là vạch ngũ sắc */
.sh-events{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:22px}
.sh-ev{padding:44px 20px 26px;text-align:center;background:var(--stripes) 0 0/100% 25px no-repeat,var(--card);box-shadow:0 0 0 1px var(--ph2)}
.sh-ev-lbl,.sh-session-title,.sh-gift-lbl{margin:0;font-family:${PEN};font-weight:700;font-size:26px;line-height:1.3;color:var(--accent)}
.sh-ev-time{margin:4px 0 0;font-size:46px;font-weight:500;line-height:1.1}
.sh-ev-date{margin:0;font-size:18px}
.sh-ev-lunar{margin:0 0 12px;font-size:16px;font-style:italic;color:var(--muted)}
.sh-ev-place{margin:0 0 18px;padding-top:12px;border-top:1px solid var(--ph2);font-size:18px;line-height:1.45}
.sh-ev-actions{justify-content:center}
.sh-btn{font-size:16px;border-radius:0}
.sh-btn--solid{background:var(--accent);color:var(--card);border:1px solid var(--accent)}
.sh-btn--outline{background:transparent;color:var(--accent);border:1px solid var(--accent)}
.sh-sessions{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:34px 28px}
.sh-session{text-align:center}
.sh-session-media{aspect-ratio:4/5;border-bottom:3px solid var(--gold)}
.sh-session-text{padding-top:25px;background:var(--stripes) 0 0/100% 25px no-repeat}
.sh-session-title{margin-top:12px}
.sh-session-desc{margin:4px 0 0;font-size:17px;line-height:1.5;color:var(--muted)}
.sh-gallery{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.sh-gi:first-child{grid-column:span 2;aspect-ratio:4/3}
@media (max-width:699px){.sh-gi:last-child:nth-child(even){grid-column:span 2;aspect-ratio:4/3}}
@media (min-width:700px){.sh-gallery{grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.sh-gi:first-child{grid-row:span 2;aspect-ratio:auto}}
.sh-hint{margin:18px 0 0;text-align:center;font-style:italic;font-size:16px;color:var(--muted)}
/* Mừng cưới: hai vuông lụa thêu ổ phượng */
.sh-gifts{display:flex;flex-wrap:wrap;gap:22px;justify-content:center}
.sh-gift{flex:1 1 270px;max-width:380px;padding:28px 20px 30px;text-align:center;color:var(--card);background:var(--silk-art) 50% 0/56px,var(--silk);box-shadow:inset 0 0 0 8px var(--silk),inset 0 0 0 10px var(--gold)}
.sh-gift-lbl{color:var(--gold)}
.sh-gift-box{border:0;padding:8px 0 0}
.sh-gift-box-ic,.nb-phx{display:block;width:150px;height:150px;margin:0 auto}
.nb-phx{background:var(--phx) 0 0/100%}
.sh-gift-box-txt{font-size:17px;text-decoration:underline;text-underline-offset:4px}
.sh-qr{margin-top:14px}
.sh-gift-info{margin:14px 0 0;font-size:18px;line-height:1.5}
.sh-acc{font-size:21px}
.sh-copy{margin-top:14px;border:1px solid var(--gold);background:var(--gold);color:var(--deep)}
/* Lời cảm ơn khép lại bằng thân áo và gấu sóng */
.nb-end{margin-top:clamp(64px,10vw,104px);text-align:center}
.nb-end .sh-sec{padding:52px 0 26px}
.nb-end .sh-h2{color:var(--gold)}
.nb-end .nb-phx{margin-bottom:12px}
.sh-thanks-text{margin:0 auto;max-width:540px;font-size:19px;line-height:1.6;color:var(--card)}
.sh-sign{margin:16px 0 0;font-family:${PEN};font-weight:700;font-size:clamp(32px,7vw,42px);line-height:1.3}
.sh-footer{padding-top:32px}
.sh-share,.sh-credit{color:var(--ink)}
.sh-share{font-size:16px;border-radius:0}.sh-credit{font-size:14px;opacity:.8}
/* Màn mở: hai vạt áo khép, nẹp cổ chữ nhật ôm tên hai người; mở thiệp là hai vạt tách ra */
.sh-cover{background:${ROBE};color:var(--gold);--fw:min(43vw,190px);--fh:max(440px,min(calc(100vh - 190px),560px));--up:46px}
.sh-cv-door{background:var(--hem) 0 100%/44px 46px repeat-x,var(--stripes) 0 calc(100% - 46px)/100% 25px no-repeat,var(--silk-art) 0 0/56px,var(--silk)}
.sh-cv-door--l{background-position:100% 100%,0 calc(100% - 46px),100% 0,0 0}
.sh-cv-door::before{inset:auto;top:calc(50% - var(--up) - var(--fh)/2);width:var(--fw);height:var(--fh);border:28px solid transparent;opacity:1;background:linear-gradient(var(--deep),var(--deep)) padding-box,var(--nep) 0 0/28px 56px border-box,linear-gradient(var(--band),var(--band)) border-box}
.sh-cv-door--l::before{right:0;border-right:0;box-shadow:inset 3px 3px var(--gold),inset 0 -3px var(--gold),0 0 0 3px var(--gold);-webkit-clip-path:inset(-3px 0 -3px -3px);clip-path:inset(-3px 0 -3px -3px)}
.sh-cv-door--r::before{left:-2px;border-left:0;box-shadow:inset -3px 3px var(--gold),inset 0 -3px var(--gold),0 0 0 3px var(--gold);-webkit-clip-path:inset(-3px -3px -3px 1px);clip-path:inset(-3px -3px -3px 1px)}
.sh-cv-door::after{bottom:52px;width:190px;height:190px;border-radius:0;opacity:1;background:var(--phx) 0 0/100%}
.sh-cv-door--l::after{right:auto;left:calc(50% - 235px)}
.sh-cv-door--r::after{left:auto;right:calc(50% - 235px);transform:scaleX(-1)}
@media (min-width:700px){.sh-cv-door::after{width:270px;height:270px;bottom:calc(50% - 89px)}.sh-cv-door--l::after{left:auto;right:240px}.sh-cv-door--r::after{right:auto;left:240px}}
.sh-cover-inner{max-width:calc(var(--fw)*2 - 76px);margin-bottom:calc(var(--up)*2)}
.sh-cover-kicker{margin:0 0 14px;font-size:18px;color:var(--card)}
.sh-cover-names{margin:0;font-family:${PEN};font-weight:700;font-size:clamp(42px,12.5vw,56px);line-height:1.2}
.nb-long~.sh-cover-kicker{margin-bottom:6px}.nb-long~.sh-cover-names{font-size:min(8vw,32px)}
.sh-cover-date{margin:16px 0 0;font-size:18px;color:var(--card)}
.sh-cover-guest{color:var(--card)}
.sh-open{margin-top:26px;border:0;background:var(--gold);color:var(--deep);font-size:18px;font-weight:500}
.sh-cv-mono{font-family:${PEN}}
`;

const FLOWER_ART = raw(FLOWER);
const COUPLE_ART = raw(COUPLE);
const PHX = raw('<span class="nb-phx" aria-hidden="true"></span>');

export const nhatBinh: Theme = {
  manifest: manifestJson as ThemeManifest,
  fontsHref: 'https://fonts.googleapis.com/css2?family=Charm:wght@400;700&family=Faustina:ital,wght@0,400;0,500;0,700;1,400&display=swap',
  css,
  cover(ctx) {
    const n = names(ctx);
    // Tên dài: thu chữ để cả khối (kèm nút mở) nằm gọn trong nẹp cổ.
    const long = Math.max(Array.from(n.groom).length, Array.from(n.bride).length) > 10;
    return coverBlock(ctx, { kicker: 'Trân trọng kính mời', stacked: true, ornament: long ? raw('<i class="nb-long"></i>') : undefined });
  },
  body(ctx) {
    const n = names(ctx);
    const plan = ctx.data.plan;
    const cal = monthCalendar(ctx);
    const gallery = galleryGrid(ctx);
    const hero = ctx.data.media.hero;
    const hasHero = !!hero && !!ctx.mediaUrl(hero.url);
    const sec = (id: string, title: string, inner: SafeHtml, lead?: string) => section(id, title, inner, { before: FLOWER_ART, lead });
    const end = thanks(ctx, { title: 'Lời cảm ơn', before: PHX, signature: true });

    return html`<div class="nb-robe"><div class="sh-wrap">${header(ctx, html`Thiệp cưới`)}
<section class="sh-hero"><div class="nb-chest"><div class="nb-collar">${
      hasHero || ctx.opts.preview ? heroImage(ctx) : html`<div class="sh-hero-media sh-ph nb-mono" aria-hidden="true">${monogram(ctx)}</div>`
    }</div></div><p class="sh-kicker">Trân trọng báo tin lễ thành hôn</p><h1 class="sh-names">${n.groom} <span class="sh-amp">&amp;</span> ${n.bride}</h1>${
      ctx.date ? html`<p class="sh-date">${dateLine(ctx)}</p>` : ''
    }${lunarLine(ctx)}${countdown(ctx)}</section></div></div>
<div class="sh-wrap">
${section('invitation', 'Thư mời', html`<div class="nb-flaps">${families(ctx)}</div>`, {
  before: COUPLE_ART,
  lead: 'Hai gia đình chúng tôi trân trọng kính mời bạn đến dự lễ thành hôn và chung vui cùng hai con.',
})}
${cal.value ? sec('calendar', 'Ngày lành', html`${cal}${lunarLine(ctx)}`) : ''}
${ctx.events.length ? sec('schedule', 'Lịch lễ cưới', scheduleCards(ctx)) : ''}
${adSlot(plan, 'after-schedule')}
${ctx.sessions.length ? sec('sessions', 'Chuyện hai chúng mình', sessionCards(ctx)) : ''}
${gallery.value ? sec('gallery', 'Album ảnh cưới', gallery) : ''}
${adSlot(plan, 'after-gallery')}
${hasGift(ctx) ? sec('gift', 'Mừng cưới', giftCards(ctx, { groomLabel: 'Mừng chú rể', brideLabel: 'Mừng cô dâu', boxIcon: PHX }), 'Ở xa chưa về kịp, bạn có thể gửi lời chúc qua mã QR.') : ''}
</div>${end.value ? html`<div class="nb-robe nb-end"><div class="sh-wrap">${end}</div></div>` : ''}`;
  },
};
