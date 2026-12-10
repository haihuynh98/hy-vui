import { monthCalendar } from '../../components/calendar';
import { composeBody } from '../../components/compose';
import { cover as coverBlock } from '../../components/cover';
import { families } from '../../components/families';
import { header } from '../../components/header';
import { countdown, dateLine, heroImage, lunarLine, names } from '../../components/hero';
import { section } from '../../components/section';
import { thanks } from '../../components/thanks';
import { fmtDate } from '../../lib/datetime';
import { html, raw } from '../../lib/html';
import type { Theme, ThemeManifest } from '../../types';
import manifestJson from './manifest.json';

/**
 * Cuộn phim – thiệp như một bộ phim ngắn của hai người.
 * Màn mở: màn đen, đếm 3-2-1 trong vòng tròn đầu phim rồi title card (kiểu `film`), có hạt nhiễu + viền tối.
 * Thân trang: ảnh hero như khung màn ảnh rộng có phụ đề; đếm ngược dạng timecode; lịch tháng in trên
 * "vé mời"; lời mời là dải phim tối (credits); lịch trình như suất chiếu có thanh clapperboard;
 * câu chuyện là các "cảnh" trong khung phim nhựa có lỗ răng cưa; gallery là cuộn phim vuốt ngang.
 */

const BG = "'Bricolage Grotesque',system-ui,sans-serif";
const MONO = "'Space Mono',ui-monospace,monospace";
const SCRIPT = "'Ephesis',cursive";

/** Hạt nhiễu phim tĩnh (SVG feTurbulence, data URI – CSP cho phép img data:). */
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

/** Lỗ răng cưa phim: dải ô vuông màu nền lặp ngang (dùng cho background). */
const HOLES = 'repeating-linear-gradient(90deg,var(--bg) 0 12px,#0000 12px 26px)';

/** Vé (tự vẽ) cho hộp mừng cưới. */
const TICKET = raw(
  '<svg width="56" height="36" viewBox="0 0 56 36" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2 2h52v10a6 6 0 0 0 0 12v10H2V24a6 6 0 0 0 0-12z"/><path d="M38 4v28" stroke-dasharray="3 3"/><path d="M12 13h18M12 19h14M12 25h10"/></svg>',
);

const css = String.raw`
:root{--cv-film:var(--film);--cv-film-ink:var(--filmink);--cv-film-font:${MONO};--cal-accent:var(--film);--cal-on-accent:var(--filmink);--cal-sun:var(--accent);--tool-bg:var(--film);--tool-ink:var(--filmink);--tool-line:#0000;--gift-radius:6px;--grain:${GRAIN}}
body{font-family:${BG}}
.sh-page{--wrap:1100px}
.sh-page::after{content:"";position:fixed;inset:0;z-index:29;pointer-events:none;background:var(--grain);opacity:.06}
.sh-brand,.cp-sub,.sh-kicker,.sh-date,.cp-bill dt,.sh-cd,.sh-h2::before,.sh-cal-head,.cp-stub,.sh-fam-lbl,.sh-fam-role,.sh-ev-lbl,.sh-ev-date,.sh-btn,.sh-session-title,.sh-hint,.sh-gift-lbl,.sh-acc,.sh-gift-box-txt,.sh-cover-kicker,.sh-cover-date,.sh-cv-hint,.sh-open,.sh-share{font-family:${MONO}}
.sh-brand,.sh-kicker,.sh-date,.cp-bill dt,.sh-cd-lbl,.sh-h2::before,.sh-cal-head,.cp-stub-k,.sh-fam-lbl,.sh-ev-lbl,.sh-btn,.sh-session-title,.sh-gift-lbl,.sh-gift-box-txt,.sh-cover-kicker,.sh-open{text-transform:uppercase;letter-spacing:.14em}
.sh-amp,.sh-sign,.cp-sign{font-family:${SCRIPT};font-weight:400;text-transform:none;letter-spacing:0}
.sh-brand{font-size:12px}
.sh-music{border:0;background:var(--film);color:var(--filmink)}
.sh-ph{background:linear-gradient(160deg,rgba(255,255,255,.18),#0000 60%),var(--ph)}
.sh-ph--alt{background-color:var(--ph2)}
.cp-screen .sh-ph{background:radial-gradient(circle at 50% 40%,#3d372f,var(--film) 75%)}
.cp-screen{position:relative;margin:0 calc(-1*clamp(20px,5vw,64px));padding:clamp(28px,5vw,44px) 0;background:var(--film)}
@media (min-width:1100px){.cp-screen{margin:0}}
.sh-hero-media{width:100%;aspect-ratio:4/5;height:auto;object-fit:cover}
@media (min-width:720px){.sh-hero-media{aspect-ratio:2.2/1}}
.cp-sub{position:absolute;left:0;right:0;bottom:clamp(40px,7vw,64px);margin:0 auto;padding:0 20px;max-width:640px;text-align:center;font-size:15px;line-height:1.5;color:#fff;text-shadow:0 1px 2px #000,0 0 10px rgba(0,0,0,.7)}
.cp-sub b{color:#F5D76E;font-weight:400}
.cp-hero{text-align:center}
.sh-kicker{margin:clamp(36px,6vw,56px) 0 10px;font-size:12px;color:var(--muted)}
.sh-names{margin:0;font-weight:800;font-size:clamp(58px,11vw,132px);line-height:1.02;letter-spacing:-.035em;text-transform:uppercase}
.sh-amp{display:inline-block;padding:0 .08em;font-size:.86em;color:var(--accent);vertical-align:-.06em}
.sh-date{margin:20px 0 0;font-size:14px}
.sh-lunar{margin:6px 0 0;font-size:14px;color:var(--muted)}
.cp-bill{display:flex;flex-wrap:wrap;justify-content:center;gap:14px 34px;margin:28px auto 0;padding:16px 0;max-width:820px;border:solid var(--ink);border-width:1px 0}
.cp-bill div{min-width:0}
.cp-bill dt{font-size:11px;color:var(--muted)}
.cp-bill dd{margin:2px 0 0;font-weight:700;font-size:17px;line-height:1.3}
.sh-cd{display:inline-flex;align-items:flex-start;gap:4px;margin:32px auto 0;padding:14px 22px 10px;background:var(--film);color:var(--filmink);border-radius:6px}
.sh-cd::before{content:"";width:10px;height:10px;margin:11px 10px 0 0;border-radius:50%;background:var(--rec);animation:cp-rec 1.6s steps(1) infinite}
@keyframes cp-rec{50%{opacity:.15}}
.sh-cd-cell{position:relative;min-width:52px;text-align:center}
.sh-cd-cell+.sh-cd-cell::before{content:":";position:absolute;left:-6px;top:0;font-size:30px;line-height:1.1;opacity:.6}
.sh-cd-num{font-size:30px;font-weight:700;line-height:1.1}
.sh-cd-lbl{font-size:10px;opacity:.6}
.sh-sec{padding:clamp(72px,11vw,128px) 0 0;counter-increment:sec}
.sh-page{counter-reset:sec}
.sh-h2{margin:0 0 36px;text-align:center;font-weight:800;font-size:clamp(36px,6vw,64px);line-height:1.1;letter-spacing:-.03em;text-transform:uppercase}
.sh-h2::before{content:"Phần " counter(sec,decimal-leading-zero);display:block;margin-bottom:12px;font-size:12px;font-weight:400;letter-spacing:.2em;color:var(--accent)}
.sh-lead{margin:-16px auto 36px;max-width:560px;text-align:center;font-size:16px;line-height:1.75;color:var(--muted)}
.cp-ticket{position:relative;display:grid;max-width:760px;margin:0 auto;background:var(--card);border-radius:10px;box-shadow:0 14px 40px rgba(0,0,0,.1)}
@media (min-width:700px){.cp-ticket{grid-template-columns:220px minmax(0,1fr)}}
.cp-stub{padding:26px 22px;background:var(--film);color:var(--filmink);border-radius:10px 10px 0 0;text-align:center}
@media (min-width:700px){.cp-stub{border-radius:10px 0 0 10px;display:flex;flex-direction:column;justify-content:center}}
.cp-stub p{margin:0;font-size:13px;line-height:1.7}
.cp-stub-k{color:var(--accent)}
.cp-stub .cp-stub-d{margin:6px 0;font-family:${BG};font-weight:800;font-size:64px;line-height:1;letter-spacing:-.04em}
.cp-tk-main{position:relative;padding:26px 18px 22px;border-top:2px dashed var(--muted)}
@media (min-width:700px){.cp-tk-main{border-top:0;border-left:2px dashed var(--muted);padding:28px 32px}.cp-tk-main::before,.cp-tk-main::after{content:"";position:absolute;left:-13px;width:24px;height:24px;border-radius:50%;background:var(--bg)}.cp-tk-main::before{top:-12px}.cp-tk-main::after{bottom:-12px}}
.sh-cal{max-width:none}
.sh-cal-head{font-size:13px;color:var(--ink)}
.sh-cal-d.is-wed::before{border-radius:6px}
.cp-tk-main .sh-lunar{margin-top:14px;text-align:center}
.cp-band{position:relative;margin:clamp(72px,11vw,128px) calc(50% - 50vw) 0;padding:clamp(72px,10vw,112px) clamp(20px,5vw,64px);background:var(--film);color:var(--filmink)}
.cp-band::before,.cp-band::after,.sh-session::before,.sh-session::after{content:"";position:absolute;left:0;right:0;height:10px;background:${HOLES}}
.cp-band::before{top:14px}
.cp-band::after{bottom:14px}
.cp-band>*{max-width:900px;margin-left:auto;margin-right:auto}
.cp-band .sh-lead{color:var(--filmink);opacity:.75}
.sh-fams{display:grid;gap:40px;text-align:center}
@media (min-width:720px){.sh-fams{grid-template-columns:1fr 1fr}}
.sh-fam-lbl{margin:0 0 14px;font-size:12px;color:var(--accent)}
.sh-fam-body{margin:0;font-size:16px;line-height:1.85;opacity:.9}
.sh-fam-addr{font-size:14px;opacity:.75}
.sh-fam-child{margin:22px 0 0}
.sh-fam-role{display:block;font-size:12px;letter-spacing:.14em;text-transform:uppercase;opacity:.7}
.sh-fam-child strong{display:block;margin-top:6px;font-weight:800;font-size:clamp(26px,3.6vw,36px);line-height:1.1;letter-spacing:-.02em;text-transform:uppercase}
.sh-events{display:grid;gap:22px;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));counter-reset:ev}
.sh-ev{position:relative;padding:44px 22px 24px;background:var(--card);border:2px solid var(--film);border-radius:6px;counter-increment:ev;overflow:hidden}
.sh-ev::before{content:"";position:absolute;left:0;right:0;top:0;height:22px;background:repeating-linear-gradient(-55deg,var(--film) 0 14px,var(--card) 14px 28px);border-bottom:2px solid var(--film)}
.sh-ev-lbl{margin:0;font-size:12px;color:var(--muted)}
.sh-ev-lbl::before{content:"Suất " counter(ev,decimal-leading-zero) " · "}
.sh-ev-time{margin:6px 0 4px;font-weight:800;font-size:52px;line-height:1;letter-spacing:-.04em}
.sh-ev-date{margin:0;font-size:13px}
.sh-ev-lunar{margin:2px 0 0;font-size:12px}
.sh-ev-place{margin:12px 0 18px;font-size:15px;line-height:1.6}
.sh-btn{padding:0 16px;border-radius:999px;font-size:12px;border:1.5px solid var(--film)}
.sh-btn--solid{background:var(--film);color:var(--filmink)}
.sh-btn--outline,.sh-copy{background:#0000;color:var(--ink)}
.sh-sessions{display:grid;gap:40px;counter-reset:sc}
@media (min-width:820px){.sh-sessions{grid-template-columns:1fr 1fr;gap:40px 48px}.sh-session:nth-child(2n){margin-top:96px}}
.sh-session{position:relative;padding:34px 18px 22px;background:var(--film);color:var(--filmink);counter-increment:sc}
.sh-session::before{top:10px}
.sh-session::after{bottom:10px}
.sh-session-media{aspect-ratio:3/2}
.sh-session-text{padding:14px 2px 6px}
.sh-session-title{margin:0;font-size:13px;color:var(--accent)}
.sh-session-title::before{content:"Cảnh " counter(sc,decimal-leading-zero) " — "}
.sh-session-desc{margin:8px 0 0;font-size:15px;line-height:1.7;opacity:.85}
.sh-session-thumbs{margin-bottom:14px;grid-template-columns:repeat(auto-fill,minmax(56px,1fr))}
.sh-gallery{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;margin:0 calc(50% - 50vw);padding:34px max(20px,calc(50vw - 520px));background:${HOLES} 0 12px/100% 10px no-repeat local,${HOLES} 0 calc(100% - 12px)/100% 10px no-repeat local,var(--film);scrollbar-width:thin}
.sh-gi{flex:0 0 clamp(200px,30vw,300px);aspect-ratio:4/5;scroll-snap-align:center}
.sh-sessions+.sh-gallery{margin-top:56px}
.sh-hint{margin:14px 0 0;text-align:center;font-size:12px;color:var(--muted)}
.sh-gifts{display:grid;gap:24px;justify-content:center;grid-template-columns:minmax(0,380px)}
@media (min-width:760px){.sh-gifts{grid-template-columns:repeat(auto-fit,minmax(0,380px))}}
.sh-gift{padding:28px 22px;background:var(--card);border-radius:10px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.08)}
.sh-gift-lbl{margin:0 0 16px;font-size:13px;color:var(--muted)}
.sh-gift-box{max-width:260px;min-height:140px;border:0;background:var(--film);color:var(--filmink);-webkit-mask:radial-gradient(12px at 0 50%,#0000 98%,#000) left/51% 100% no-repeat,radial-gradient(12px at 100% 50%,#0000 98%,#000) right/51% 100% no-repeat;mask:radial-gradient(12px at 0 50%,#0000 98%,#000) left/51% 100% no-repeat,radial-gradient(12px at 100% 50%,#0000 98%,#000) right/51% 100% no-repeat}
.sh-gift-box-ic{color:var(--accent)}
.sh-gift-box-txt{font-size:13px}
.sh-qr{padding:8px;border:2px solid var(--film);border-radius:6px}
.sh-gift-info{margin:16px 0 0;font-size:15px;line-height:1.7}
.sh-acc{font-size:18px}
.sh-copy{margin-top:14px}
.sh-sec--thanks{text-align:center}
.sh-sec--thanks .sh-h2::before{content:"Hết phim"}
.sh-thanks-text{margin:0 auto;max-width:560px;font-size:17px;line-height:1.85}
.sh-sign{margin:22px 0 0;font-size:clamp(48px,7vw,64px);line-height:1;color:var(--accent)}
.sh-footer{padding-top:clamp(64px,10vw,112px)}
.sh-share{font-size:12px;color:var(--ink)}
.sh-cover{background:var(--film);color:var(--filmink)}
.sh-cover.sh-cover--film::after,.sh-cover::after{content:"";display:block;position:absolute;inset:0;pointer-events:none;background:var(--grain);opacity:.09;animation:cp-flick .25s steps(2) infinite}
.sh-cover.sh-cover--film::before{content:"";display:block;position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,#0000 45%,rgba(0,0,0,.65))}
@keyframes cp-flick{50%{opacity:.14}}
.cp-cv-o{margin:0 0 22px;font-size:11px;letter-spacing:.3em;text-transform:uppercase;opacity:.6;font-family:${MONO}}
.sh-cover-kicker{margin:0 0 14px;font-size:12px;opacity:.8}
.sh-cover-names{margin:0;font-weight:800;font-size:clamp(46px,14vw,92px);line-height:.95;letter-spacing:-.035em;text-transform:uppercase}
.sh-cover-date{margin:20px 0 0;font-size:13px;letter-spacing:.2em}
.sh-open{margin-top:32px;background:#0000;color:inherit;border:1px solid currentColor;border-radius:999px;font-size:12px}
.sh-cover:not(.sh-cover--film) .sh-cover-inner{position:relative;z-index:1}
.sh-cv-fold-front,.sh-cv-letter,.sh-cover--classic .sh-cover-inner{color:var(--ink)}
`;

export const cuonPhim: Theme = {
  manifest: manifestJson as ThemeManifest,
  fontsHref:
    'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@400;700;800&family=Space+Mono:wght@400;700&family=Ephesis&display=swap',
  css,
  cover: (ctx) =>
    coverBlock(ctx, {
      kicker: 'Một bộ phim về tình yêu của',
      ornament: raw('<p class="cp-cv-o">Hai gia đình trân trọng giới thiệu</p>'),
      hint: 'Chạm vào bất cứ đâu để bắt đầu',
    }),
  body(ctx) {
    const n = names(ctx);
    const d = ctx.date;
    return html`<div class="sh-wrap">${header(ctx, html`${n.groom} &amp; ${n.bride} · Phim ngắn`)}
${composeBody(ctx, {
  labels: {
    calendar: 'Vé mời',
    invitation: 'Lời mời',
    invitationLead: 'Hai gia đình trân trọng kính mời bạn đến xem buổi công chiếu đặc biệt nhất của chúng mình.',
    schedule: 'Lịch chiếu',
    sessions: 'Những cảnh phim',
    gallery: 'Cuộn phim',
    galleryHint: 'Vuốt ngang để xem cuộn phim · chạm để phóng to',
    gift: 'Hộp mừng cưới',
    giftLead: 'Một tấm vé nhỏ cho những lời chúc từ xa.',
    giftGroom: 'Gửi chú rể',
    giftBride: 'Gửi cô dâu',
    thanks: 'Cảm ơn bạn đã xem',
  },
  gift: { boxIcon: TICKET, boxLabel: 'Xé vé để mở' },
  overrides: {
    hero: (c) =>
      html`<section class="sh-hero cp-hero"><div class="cp-screen">${heroImage(c)}<p class="cp-sub">${
        d ? html`<b>${fmtDate(d)}</b> – chúng mình về chung một nhà.` : 'Chúng mình về chung một nhà.'
      }</p></div><p class="sh-kicker">Một bộ phim về tình yêu của</p><h1 class="sh-names">${n.groom} <span class="sh-amp">&amp;</span> ${n.bride}</h1>${
        d ? html`<p class="sh-date">${dateLine(c)}</p>` : ''
      }${lunarLine(c)}<dl class="cp-bill"><div><dt>Chú rể</dt><dd>${c.groom.fullName}</dd></div><div><dt>Cô dâu</dt><dd>${c.bride.fullName}</dd></div>${
        d ? html`<div><dt>Khởi chiếu</dt><dd>${fmtDate(d)}</dd></div>` : ''
      }</dl>${countdown(c)}</section>`,
    countdown: () => html``,
    calendar: (c, l) => {
      const cal = monthCalendar(c);
      if (!cal.value || !d) return html``;
      return section(
        'calendar',
        l.calendar,
        html`<div class="cp-ticket"><div class="cp-stub"><p class="cp-stub-k">Vé mời · Khách quý</p><p class="cp-stub-d">${String(d.day).padStart(2, '0')}.${String(
          d.month,
        ).padStart(2, '0')}</p><p>${d.weekday} · ${d.year}</p><p>Ghế: Hàng đầu</p></div><div class="cp-tk-main">${cal}${lunarLine(c)}</div></div>`,
      );
    },
    invitation: (c, l) =>
      html`<section class="sh-sec sh-sec--invitation cp-band" id="sh-invitation"><h2 class="sh-h2">${l.invitation}</h2><p class="sh-lead">${l.invitationLead}</p>${families(c)}</section>`,
    thanks: (c, l) => thanks(c, { title: l.thanks, signature: true }),
  },
})}</div>`;
  },
};
