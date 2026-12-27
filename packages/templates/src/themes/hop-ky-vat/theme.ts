import { monthCalendar } from '../../components/calendar';
import { cover as coverBlock, monogram } from '../../components/cover';
import { families } from '../../components/families';
import { giftCards, hasGift } from '../../components/gift';
import { hasMusic, header } from '../../components/header';
import { countdown, dateLine, heroImage, lunarLine, names } from '../../components/hero';
import { galleryGrid, sessionCards } from '../../components/photos';
import { scheduleCards } from '../../components/schedule';
import { adSlot, section } from '../../components/section';
import { thanks } from '../../components/thanks';
import { parseVnDate, vnParts } from '../../lib/datetime';
import { html, raw, type SafeHtml } from '../../lib/html';
import type { RenderContext, Theme, ThemeManifest } from '../../types';
import { BETEL, BOW, CAMERA, CASSETTE, ENVELOPES, ENVELOPES_USE, HOOP, LACE, SPRIG, VELVET, watch } from './art';
import manifestJson from './manifest.json';

const SCRIPT = "'Italianno','Snell Roundhand',cursive";

const css = String.raw`
:root{--cal-accent:var(--accent);--cal-on-accent:var(--card);--cal-sun:var(--accent);--tool-bg:var(--card);--tool-ink:var(--accent);--tool-line:var(--gold);--gift-box-bg:transparent;--gift-box-ink:var(--accent);--gift-radius:2px;--lace:url("${LACE}");--velvet:url("${VELVET}")}
body{font-family:'EB Garamond',Georgia,serif;font-size:calc(17px*var(--fs,1));background:var(--deep)}
.sh-page{--wrap:920px;color:var(--on);background:var(--velvet) 50% 0/640px auto var(--bg);background-blend-mode:soft-light}
.sh-header{min-height:76px;padding:16px 0}
.sh-brand{font-family:${SCRIPT};font-size:30px;color:var(--gold)}
.sh-music{border:1px solid var(--gold);background:var(--card);color:var(--accent)}
.kv-sprig{display:block;width:120px;margin:0 auto 6px}
/* Giấy viền ren: dải ren trên/dưới là mask nên ăn theo màu --card của bảng màu */
.kv-paper{position:relative;margin:48px 0 24px;padding:clamp(26px,5vw,48px) clamp(20px,5vw,52px);background:var(--card);color:var(--ink);text-align:center}
.kv-paper::before,.kv-paper::after{content:"";position:absolute;left:0;right:0;height:24px;background:var(--card);-webkit-mask:var(--lace) 0 0/36px 24px round;mask:var(--lace) 0 0/36px 24px round}
.kv-paper::after{top:calc(100% - 1px)}
.kv-paper::before{bottom:calc(100% - 1px);transform:scaleY(-1)}
/* Mặt bàn: thiệp tên + khung thêu + các kỷ vật */
.sh-hero{max-width:720px;margin:0 auto;padding:0 0 12px}
.kv-top{position:relative}
.kv-name{width:min(88%,430px);margin:22px 0 0;padding:14px 18px 12px;transform:rotate(-2.5deg);filter:drop-shadow(0 12px 14px #0006)}
.sh-kicker{margin:0 0 2px;font-size:13px;letter-spacing:.1em;color:var(--muted)}
.sh-names{margin:0;font-family:${SCRIPT};font-weight:400;font-size:clamp(56px,16vw,84px);line-height:.86;color:var(--accent)}
.sh-amp{display:block;font-size:.5em;line-height:.8;color:var(--gold)}.sh-cover-names br{display:none}
.sh-date{margin:10px 0 0;font-size:16px;letter-spacing:.06em}
.sh-lunar{margin:2px 0 0;font-size:14px;font-style:italic;color:var(--muted)}
.kv-hoop{position:relative;width:min(70%,330px);margin:14px 0 0 auto;transform:rotate(4deg);filter:drop-shadow(0 14px 14px #0006)}
.kv-hoop::before{content:"";display:block;padding-top:104.67%}
.kv-hoop .sh-hero-media{position:absolute;left:12%;top:15.9%;width:76%;height:72.6%;border-radius:50%;object-fit:cover;object-position:50% 25%}
.kv-mono{font-family:${SCRIPT};font-size:72px;color:var(--accent)}
.kv-hoop-art{position:absolute;inset:0;width:100%;height:100%}
.kv-items{display:flex;flex-wrap:wrap;justify-content:center;gap:20px 10px;margin:28px 0 0;padding:0;list-style:none}
.kv-items li{flex:0 0 calc(50% - 10px);max-width:210px}
.kv-item{display:block;width:100%;padding:0;border:0;background:none;color:var(--ink);text-align:center;text-decoration:none;cursor:pointer;transition:transform .25s}
.kv-item svg{display:block;width:100%;height:auto}
.kv-item:hover{transform:translateY(-5px)}
.kv-tag{position:relative;display:inline-flex;align-items:center;min-height:32px;margin-top:-6px;padding:3px 16px 4px 26px;background:var(--card);font-size:16px;font-style:italic;transform:rotate(-3deg);clip-path:polygon(12px 0,100% 0,100% 100%,12px 100%,0 50%)}
.kv-tag::before{content:"";position:absolute;left:13px;top:50%;width:6px;height:6px;margin-top:-3px;border-radius:50%;background:var(--accent)}
.kv-items li:nth-child(even) .kv-tag{transform:rotate(3deg)}
.kv-reel{transform-box:fill-box;transform-origin:center}
.kv-item.is-on .kv-reel{animation:sh-spin 3s linear infinite}
.kv-tip{margin:26px 0 0;text-align:center;font-style:italic;font-size:16px;color:var(--on);opacity:.9}
@media (min-width:700px){
.kv-top{display:flex;align-items:center;justify-content:center}
.kv-name{flex:0 0 400px;margin:24px -34px 24px 0;z-index:1;padding:26px 24px 22px}
.kv-hoop{flex:0 0 330px;margin:0}
.kv-items li{flex-basis:128px}.kv-items{gap:14px}
}
/* Đếm ngược: bốn khuy vải */
.sh-cd{display:flex;justify-content:center;gap:10px;margin:40px auto 0;text-align:center}
.sh-cd-cell{display:flex;flex-direction:column;justify-content:center;width:74px;height:74px;border-radius:50%;background:var(--card);color:var(--ink);box-shadow:0 0 0 3px var(--bg),0 0 0 4px var(--gold)}
.sh-cd-num{font-size:26px;font-weight:500;line-height:1;color:var(--accent)}
.sh-cd-lbl{font-size:13px;color:var(--muted)}
.sh-sec{padding:clamp(64px,10vw,104px) 0 0}
.sh-h2{margin:0 0 24px;text-align:center;font-family:${SCRIPT};font-weight:400;font-size:clamp(52px,9vw,72px);line-height:.95}
.sh-lead{margin:-8px auto 28px;max-width:520px;text-align:center;font-size:17px;line-height:1.6}
.sh-sec .kv-paper{max-width:620px;margin-left:auto;margin-right:auto}
.sh-sec--invitation .kv-paper{max-width:none}
.sh-cal-d b{font-size:17px}.sh-cal-d i{font-size:11px;opacity:.75}
.sh-cal-head{color:var(--accent)}
.sh-fams{display:grid;gap:26px}
.sh-fam+.sh-fam{padding-top:26px;border-top:1px dashed var(--gold)}
.sh-fam-lbl{margin:0 0 6px}
.sh-fam-body{margin:0;font-size:18px;line-height:1.6}
.sh-fam-addr{font-size:16px;color:var(--muted)}
.sh-fam-child{margin:12px 0 0;font-size:15px;color:var(--muted)}
.sh-fam-child strong{display:block;font-size:25px;font-weight:500;line-height:1.25;color:var(--ink)}
@media (min-width:700px){.sh-fams{grid-template-columns:1fr 1fr;gap:0}.sh-fam+.sh-fam{padding:0;border-top:0;border-left:1px dashed var(--gold)}}
/* Lịch lễ: thẻ giấy buộc dây như thẻ quà */
.sh-events{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:22px}
.sh-ev{position:relative;padding:46px 20px 26px;background:var(--card);color:var(--ink);text-align:center;clip-path:polygon(26px 0,calc(100% - 26px) 0,100% 30px,100% 100%,0 100%,0 30px)}
.sh-ev::before{content:"";position:absolute;left:50%;top:15px;width:16px;height:16px;margin-left:-8px;border-radius:50%;background:var(--deep);box-shadow:0 0 0 4px var(--gold)}
.sh-ev-lbl{margin:0}
.sh-fam-lbl,.sh-ev-lbl,.sh-session-title,.sh-gift-lbl{font-family:${SCRIPT};font-size:37px;line-height:1;color:var(--accent)}
.sh-ev-time{margin:8px 0 2px;font-size:42px;font-weight:500;line-height:1.05}
.sh-ev-date{margin:0;font-size:17px}
.sh-ev-lunar{margin:0 0 12px;font-size:15px;font-style:italic}
.sh-ev-place{margin:0 0 18px;padding-top:12px;border-top:1px dashed var(--gold);font-size:17px;line-height:1.5}
.sh-ev-actions{justify-content:center}
.sh-btn{font-size:16px;border-radius:2px;padding:0 18px}
.sh-btn--solid{background:var(--accent);color:var(--card);border:1px solid var(--accent)}
.sh-btn--outline{background:transparent;color:var(--accent);border:1px solid var(--accent)}
/* Ảnh: tấm ảnh cũ viền trắng đặt trên nhung */
.sh-sessions{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:36px 32px}
.sh-session{text-align:center;padding:12px 12px 20px;background:var(--card);color:var(--ink);box-shadow:0 12px 24px #0005}
.sh-session:nth-child(odd){transform:rotate(-1.2deg)}.sh-session:nth-child(even){transform:rotate(1.2deg)}
.sh-session-media{aspect-ratio:4/5}
.sh-session-title{margin:14px 0 0}
.sh-session-desc{margin:6px 0 0;font-size:16px;line-height:1.5;color:var(--muted)}
.sh-gallery{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
@media (min-width:700px){.sh-gallery{grid-template-columns:repeat(4,minmax(0,1fr));gap:18px}}
.sh-gi{padding:7px;background:var(--card);box-shadow:0 8px 16px #0004}
.sh-gi:nth-child(3n+1){transform:rotate(-1.5deg)}.sh-gi:nth-child(3n){transform:rotate(1.5deg)}
.sh-hint{margin:22px 0 0;text-align:center;font-style:italic;font-size:16px}
.sh-gifts{display:flex;flex-wrap:wrap;gap:22px;justify-content:center}
.sh-gift{flex:1 1 270px;max-width:380px;padding:24px 20px 28px;background:var(--card);color:var(--ink);text-align:center;outline:1px solid var(--gold);outline-offset:-8px}
.sh-gift-lbl{margin:0 0 12px}
.sh-gift-box{max-width:200px;border:0;padding:0}
.sh-gift-box svg{width:170px;height:auto}
.sh-gift-box-ic{width:170px}
.sh-gift-box-txt{font-size:16px;font-style:italic;text-decoration:underline;text-underline-offset:4px}
.sh-gift-info{margin:14px 0 0;font-size:17px;line-height:1.55}
.sh-acc{font-size:20px}
.sh-copy{margin-top:14px;border:1px solid var(--accent);background:transparent;color:var(--accent)}
.sh-sec--thanks{text-align:center}
.sh-thanks-text{margin:0 auto;max-width:540px;font-size:18px;line-height:1.7}
.sh-sign{margin:14px 0 0;font-family:${SCRIPT};font-size:clamp(44px,8vw,56px);line-height:1;color:var(--gold)}
.sh-footer{padding-top:72px}
.sh-share{color:var(--on);font-size:16px}
.sh-credit{font-size:14px;opacity:.8}
/* Màn mở: nắp hộp nhung buộc nơ, nhấc lên quanh mép trên */
.sh-cover{--cv-paper2:var(--deep);background:radial-gradient(circle at 50% 42%,var(--bg),var(--deep) 78%);color:var(--ink)}
.sh-cv-fold{width:min(86vw,390px)}
.sh-cv-fold-front{padding:104px 24px 30px;background:var(--velvet) 50% 0/420px auto var(--bg);background-blend-mode:soft-light;border-radius:10px;box-shadow:0 26px 50px #0008,inset 0 0 0 9px #0004,inset 0 0 0 10px var(--gold)}
.sh-cv-fold-front::before{content:"";position:absolute;left:50%;top:0;bottom:0;width:34px;margin-left:-17px;background:var(--accent);box-shadow:inset 0 0 8px #0006}
.kv-bow{position:absolute;left:50%;top:-84px;width:160px;margin-left:-80px}
.sh-cv-fold-in{color:var(--on);border-radius:10px;box-shadow:inset 0 0 40px #0009}
.sh-cv-fold-back{border-radius:10px}
.sh-cv-mono{font-family:${SCRIPT};font-size:84px;line-height:1;color:var(--gold)}
.sh-cover--fold .sh-cover-inner{position:relative;padding:26px 14px 24px;background:var(--card);outline:1px solid var(--gold);outline-offset:-7px;box-shadow:0 6px 14px #0004}
.sh-cover-kicker{margin:0 0 8px;font-size:15px;font-style:italic;color:var(--muted)}
.sh-cover-names{margin:0;font-family:${SCRIPT};font-size:clamp(54px,16vw,66px);line-height:.86;color:var(--accent)}
.sh-cover-date{margin:12px 0 0;font-size:16px}
.sh-cover-guest{color:var(--ink)}
.sh-open{margin-top:18px;border:0;border-radius:2px;background:var(--accent);color:var(--card);font-size:17px;letter-spacing:.03em}
`;

const SPRIG_ART = raw(SPRIG);

/** Giờ của sự kiện đầu tiên (để đồng hồ chỉ đúng giờ lễ); không có thì 10:10. */
function firstHour(ctx: RenderContext): { hour: number; minute: number } {
  const ms = ctx.events[0] ? parseVnDate(ctx.events[0].startsAt) : null;
  const p = ms === null ? null : vnParts(ms);
  return p ? { hour: p.hour, minute: p.minute } : { hour: 10, minute: 10 };
}

export const hopKyVat: Theme = {
  manifest: manifestJson as ThemeManifest,
  fontsHref:
    'https://fonts.googleapis.com/css2?family=Italianno&family=EB+Garamond:ital,wght@0,400;0,500;1,400&display=swap',
  css,
  cover: (ctx) =>
    coverBlock(ctx, {
      kicker: 'Gửi bạn một chiếc hộp nhỏ',
      ornament: raw(BOW),
      letter: html`<p class="sh-cv-mono">${monogram(ctx).replace('&', ' & ')}</p>`,
      stacked: true,
      openLabel: 'Mở hộp',
    }),
  body(ctx) {
    const n = names(ctx);
    const plan = ctx.data.plan;
    const cal = monthCalendar(ctx);
    const gallery = galleryGrid(ctx, 'Chạm vào ảnh để xem lớn');
    const hero = ctx.data.media.hero;
    const hasHero = !!hero && !!ctx.mediaUrl(hero.url);
    const t = firstHour(ctx);
    const sec = (id: string, title: string, inner: SafeHtml, lead?: string) => section(id, title, inner, { before: SPRIG_ART, lead });
    const paper = (inner: SafeHtml) => html`<div class="kv-paper">${inner}</div>`;
    /** Một kỷ vật = một liên kết neo tới mục tương ứng (không cần JS). */
    const item = (href: string, art: string, label: string) =>
      html`<li><a class="kv-item" href="${href}">${raw(art)}<span class="kv-tag">${label}</span></a></li>`;

    return html`<div class="sh-wrap">${header(ctx, html`Hộp kỷ vật`)}
<section class="sh-hero"><div class="kv-top"><div class="kv-paper kv-name"><p class="sh-kicker">Chúng mình sắp cưới</p><h1 class="sh-names">${n.groom} <span class="sh-amp">&amp;</span> ${n.bride}</h1>${
      ctx.date ? html`<p class="sh-date">${dateLine(ctx)}</p>` : ''
    }${lunarLine(ctx)}</div><div class="kv-hoop">${
      hasHero || ctx.opts.preview ? heroImage(ctx) : html`<div class="sh-hero-media sh-ph kv-mono" aria-hidden="true">${monogram(ctx)}</div>`
    }${raw(HOOP)}</div></div>
<ul class="kv-items">${item('#sh-invitation', BETEL, 'Thư mời')}${ctx.events.length ? item('#sh-schedule', watch(t.hour, t.minute), 'Giờ lành') : ''}${
      ctx.sessions.length || gallery.value ? item(ctx.sessions.length ? '#sh-sessions' : '#sh-gallery', CAMERA, 'Ảnh hai đứa') : ''
    }${hasGift(ctx) ? item('#sh-gift', ENVELOPES, 'Mừng cưới') : ''}${
      hasMusic(ctx)
        ? html`<li><button type="button" class="kv-item" data-sh-music aria-pressed="false" aria-label="Bật hoặc tắt nhạc">${raw(CASSETTE)}<span class="kv-tag">Bật bài hát</span></button></li>`
        : ''
    }</ul><p class="kv-tip">Chạm vào từng món, hoặc kéo xuống để xem hết hộp</p>${countdown(ctx)}</section>
${sec('invitation', 'Thư mời', paper(families(ctx)), 'Hai gia đình chúng tôi trân trọng kính mời bạn đến chung vui trong ngày cưới của hai con.')}
${cal.value ? sec('calendar', 'Ngày lành', paper(html`${cal}${lunarLine(ctx)}`)) : ''}
${ctx.events.length ? sec('schedule', 'Giờ lành', scheduleCards(ctx)) : ''}
${adSlot(plan, 'after-schedule')}
${ctx.sessions.length ? sec('sessions', 'Chuyện hai đứa', sessionCards(ctx)) : ''}
${gallery.value ? sec('gallery', 'Ảnh cất trong hộp', gallery) : ''}
${adSlot(plan, 'after-gallery')}
${hasGift(ctx) ? sec('gift', 'Phong bao mừng cưới', giftCards(ctx, { groomLabel: 'Mừng chú rể', brideLabel: 'Mừng cô dâu', boxIcon: raw(ENVELOPES_USE) }), 'Ở xa chưa về kịp, bạn có thể gửi lời chúc qua mã QR.') : ''}
${thanks(ctx, { title: 'Cảm ơn bạn', before: SPRIG_ART, signature: true })}
</div>`;
  },
};
