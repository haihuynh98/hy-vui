/**
 * CSS theo tính năng – chỉ nhúng phần mẫu thực sự dùng (giữ HTML mỗi thiệp nhỏ):
 * - `COVER_CSS[variant]`: hoạt cảnh của kiểu màn mở đang dùng;
 * - `SPLIT_CSS`: khung bố cục chia đôi khi `layout: "split"`.
 *
 * Mọi màu đều qua biến CSS có giá trị dự phòng, nên theme đặt biến ở `:root`, palette hay `.sh-cover`
 * đều được. Hoạt cảnh chỉ dùng transform/opacity (nhẹ cho máy yếu). `prefers-reduced-motion`: runtime
 * mở ngay, không chạy hoạt cảnh.
 */
import type { CoverVariant } from '../types';

/** Phần chung cho mọi kiểu (trừ classic đã có trong BASE_CSS). */
const PAPER = 'var(--cv-paper,var(--card,#fff))';
const PAPER2 = 'var(--cv-paper2,var(--ph,#ece6dc))';
const EASE = 'cubic-bezier(.6,.05,.25,1)';

export const COVER_CSS: Record<CoverVariant, string> = {
  classic: '',

  envelope: String.raw`
.sh-cv-scene{width:100%;max-width:440px;display:flex;flex-direction:column;align-items:center}
.sh-cv-env{position:relative;width:min(84vw,400px);height:calc(min(84vw,400px)/1.5);perspective:900px;margin:0 auto 28px}
.sh-cv-env-back{position:absolute;inset:0;background:${PAPER2};border-radius:6px}
.sh-cv-letter{position:absolute;left:6%;right:6%;top:6%;bottom:4%;z-index:1;background:${PAPER};color:var(--cv-ink,var(--ink));border-radius:4px;box-shadow:0 2px 10px rgba(0,0,0,.12);display:flex;justify-content:center;text-align:center;padding-top:7%;transition:transform .85s ${EASE} .45s}
.sh-cv-env-pocket{position:absolute;inset:0;z-index:2;background:linear-gradient(160deg,rgba(0,0,0,.02),rgba(0,0,0,.07)),var(--cv-env,${PAPER});border-radius:6px;-webkit-clip-path:polygon(0 0,50% 54%,100% 0,100% 100%,0 100%);clip-path:polygon(0 0,50% 54%,100% 0,100% 100%,0 100%)}
.sh-cv-env-flap{position:absolute;left:0;right:0;top:0;height:60%;z-index:3;background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.09)),var(--cv-flap,var(--cv-env,${PAPER}));-webkit-clip-path:polygon(0 0,100% 0,50% 100%);clip-path:polygon(0 0,100% 0,50% 100%);transform-origin:50% 0;transition:transform .5s ease-in,z-index 0s .25s}
.sh-cv-env::before{content:"";position:absolute;inset:0;border-radius:6px;box-shadow:0 12px 32px rgba(0,0,0,.16);pointer-events:none}
.sh-cv-env::after{content:"";position:absolute;left:50%;top:60%;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;z-index:4;background:var(--cv-seal,var(--cv-accent,var(--accent,#8a2b35)));box-shadow:inset 0 0 0 4px rgba(0,0,0,.12);transition:opacity .25s}
.sh-cv-mono{margin:6px 0 0;font-size:30px;line-height:1.1;color:var(--cv-accent,var(--accent,var(--ink)))}
.sh-cv-ldate{margin:6px 0 0;font-size:12px;letter-spacing:.2em}
.sh-cover--envelope .sh-cover-inner{transition:opacity .4s}
.sh-cover--envelope.is-opening .sh-cover-inner,.sh-cover--envelope.is-opening .sh-cv-env::after{opacity:0}
.sh-cover--envelope.is-opening .sh-cv-env-flap{transform:rotateX(180deg);z-index:0}
.sh-cover--envelope.is-opening .sh-cv-letter{transform:translateY(-58%)}
`,

  doors: String.raw`
.sh-cover.sh-cover--doors{background:transparent;perspective:1400px;overflow:hidden}
.sh-cover--doors.is-leaving{transform:none}
.sh-cv-door{position:absolute;top:0;bottom:0;width:50.5%;background:var(--cv-door,var(--cv-bg,var(--bg)));transition:transform 1s ${EASE} .15s,opacity 1s ease .15s;-webkit-backface-visibility:hidden;backface-visibility:hidden}
.sh-cv-door--l{left:0;transform-origin:0 50%}
.sh-cv-door--r{right:0;transform-origin:100% 50%}
.sh-cv-door::before{content:"";position:absolute;inset:14px 10px;border:1px solid var(--cv-line,currentColor);opacity:.35}
.sh-cv-door::after{content:"";position:absolute;bottom:24%;width:10px;height:10px;border-radius:50%;background:var(--cv-accent,var(--accent,currentColor));opacity:.8}
.sh-cv-door--l::after{right:18px}
.sh-cv-door--r::after{left:18px}
.sh-cover--doors .sh-cover-inner{position:relative;z-index:1;transition:opacity .35s}
.sh-cover--doors::before,.sh-cover--doors::after{z-index:1;transition:opacity .3s}
.sh-cover--doors.is-opening .sh-cover-inner,.sh-cover--doors.is-opening::before,.sh-cover--doors.is-opening::after{opacity:0}
.sh-cover--doors.is-opening .sh-cv-door--l{transform:rotateY(100deg);opacity:.2}
.sh-cover--doors.is-opening .sh-cv-door--r{transform:rotateY(-100deg);opacity:.2}
`,

  fold: String.raw`
.sh-cv-fold{position:relative;width:min(88vw,440px);perspective:1600px}
.sh-cv-fold-in{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:${PAPER2};color:var(--cv-ink,var(--ink));border-radius:4px;text-align:center}
.sh-cv-fold-flap{position:relative;transform-origin:50% 0;-webkit-transform-style:preserve-3d;transform-style:preserve-3d;transition:transform 1s ${EASE}}
.sh-cv-fold-front{position:relative;background:${PAPER};color:var(--cv-ink,var(--ink));padding:clamp(36px,8vw,56px) 24px;border-radius:4px;box-shadow:0 10px 30px rgba(0,0,0,.12);-webkit-backface-visibility:hidden;backface-visibility:hidden}
.sh-cv-fold-back{position:absolute;inset:0;background:${PAPER2};border-radius:4px;transform:rotateX(180deg);-webkit-backface-visibility:hidden;backface-visibility:hidden}
.sh-cv-mono{margin:8px 0 0;font-size:34px;line-height:1.1;color:var(--cv-accent,var(--accent,var(--ink)))}
.sh-cv-ldate{margin:8px 0 0;font-size:13px;letter-spacing:.2em}
.sh-cover--fold.is-opening .sh-cv-fold-flap{transform:rotateX(-178deg)}
`,

  film: String.raw`
.sh-cover.sh-cover--film{background:var(--cv-film,#0d0c0b);color:var(--cv-film-ink,#f3efe6)}
.sh-cover--film .sh-cover-inner,.sh-cover--film .sh-cover-inner *{color:inherit}
.sh-cover--film .sh-open{background:transparent;border:1px solid currentColor;border-radius:999px;color:inherit}
.sh-cover--film::before,.sh-cover--film::after{display:none}
.sh-cv-bar{position:absolute;left:0;right:0;height:10vh;background:#000;z-index:2;transition:transform .7s ${EASE}}
.sh-cv-bar--t{top:0}
.sh-cv-bar--b{bottom:0}
.sh-cover--film.is-leaving .sh-cv-bar--t{transform:translateY(-100%)}
.sh-cover--film.is-leaving .sh-cv-bar--b{transform:translateY(100%)}
.sh-cv-count{position:absolute;left:50%;top:50%;width:170px;height:170px;margin:-85px 0 0 -85px;opacity:0;pointer-events:none}
.sh-cv-count::before,.sh-cv-count::after{content:"";position:absolute;background:currentColor;opacity:.3}
.sh-cv-count::before{left:50%;top:-30px;bottom:-30px;width:1px}
.sh-cv-count::after{top:50%;left:-30px;right:-30px;height:1px}
.sh-cv-ring{position:absolute;inset:0;border-radius:50%;border:2px solid currentColor;opacity:.55}
.sh-cv-sweep{position:absolute;left:50%;top:0;width:2px;height:50%;margin-left:-1px;background:currentColor;opacity:.7;transform-origin:50% 100%}
.sh-cv-count b{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:700 84px/1 var(--cv-film-font,ui-monospace,Menlo,monospace);opacity:0}
.sh-cover--film .sh-cover-inner{transition:opacity .3s}
.sh-cover--film.is-opening .sh-cover-inner{opacity:0}
.sh-cover--film.is-opening .sh-cv-count{opacity:1;transition:opacity .2s .15s}
.sh-cover--film.is-leaving .sh-cv-count{opacity:0}
.sh-cover--film.is-opening .sh-cv-sweep{animation:sh-sweep .7s linear .3s 3}
.sh-cover--film.is-opening .sh-cv-count b{animation:sh-blink .7s linear both}
.sh-cover--film.is-opening .sh-cv-count b:nth-of-type(1){animation-delay:.3s}
.sh-cover--film.is-opening .sh-cv-count b:nth-of-type(2){animation-delay:1s}
.sh-cover--film.is-opening .sh-cv-count b:nth-of-type(3){animation-delay:1.7s}
@keyframes sh-sweep{to{transform:rotate(360deg)}}
@keyframes sh-blink{0%{opacity:0}1%,96%{opacity:1}100%{opacity:0}}
.sh-cv-skip{position:absolute;top:calc(12px + 10vh);right:14px;z-index:3;min-height:36px;padding:0 16px;border:1px solid rgba(255,255,255,.4);border-radius:999px;background:rgba(255,255,255,.08);color:inherit;font-size:13px;cursor:pointer}
.sh-cv-skip[hidden]{display:none}
.sh-cv-hint{margin:14px 0 0;font-size:13px;opacity:.7}
`,

  seal: String.raw`
.sh-cv-seal{position:relative;display:block;width:96px;height:96px;margin:32px auto 0;padding:0;border:0;border-radius:50%;background:none;cursor:pointer;animation:sh-pulse 2.6s ease-in-out infinite}
.sh-cv-seal:focus-visible{outline:2px solid currentColor;outline-offset:6px}
.sh-cv-half{position:absolute;top:0;bottom:0;width:50.5%;overflow:hidden;transition:transform .6s ${EASE},opacity .6s ease}
.sh-cv-half--l{left:0}
.sh-cv-half--r{right:0}
.sh-cv-disc{position:absolute;top:0;width:96px;height:96px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 34% 28%,rgba(255,255,255,.28),rgba(255,255,255,0) 46%),var(--cv-seal,var(--cv-accent,var(--accent,#7a1f2b)));color:var(--cv-seal-ink,rgba(255,255,255,.9));font:600 22px/1 var(--cv-seal-font,Georgia,serif);box-shadow:inset 0 0 0 6px rgba(0,0,0,.14),inset 0 0 0 8px rgba(255,255,255,.14)}
.sh-cv-half--l .sh-cv-disc{left:0}
.sh-cv-half--r .sh-cv-disc{right:0}
.sh-cv-hint{margin:14px 0 0;font-size:13px;opacity:.75}
.sh-cover--seal.is-opening .sh-cv-seal{animation:none}
.sh-cover--seal.is-opening .sh-cv-half--l{transform:translate(-28px,10px) rotate(-20deg);opacity:0}
.sh-cover--seal.is-opening .sh-cv-half--r{transform:translate(28px,10px) rotate(20deg);opacity:0}
.sh-cover--seal.is-opening .sh-cv-hint{opacity:0;transition:opacity .3s}
@keyframes sh-pulse{50%{transform:scale(1.05)}}
`,
};

/** Bố cục chia đôi (chỉ nhúng khi `layout: "split"`). */
export const SPLIT_CSS = String.raw`
.sh-page.sh-layout-split{overflow:visible}
@supports (overflow:clip){.sh-page.sh-layout-split{overflow-x:clip}}
.sh-split-aside{position:relative;height:70vh;height:70svh;overflow:hidden;background:var(--ph)}
.sh-split-media,.sh-split-img{position:absolute;inset:0}
.sh-split-img{opacity:0;transition:opacity .8s ease}
.sh-split-img.is-on{opacity:1}
.sh-split-img>.sh-img,.sh-split-img>.sh-ph{width:100%;height:100%;object-fit:cover}
.sh-split-over{position:absolute;left:0;right:0;bottom:0;z-index:1;padding:24px}
.sh-layout-split~.sh-tools{left:auto;right:16px;bottom:calc(72px + env(safe-area-inset-bottom,0px))}
@media (min-width:1024px){
.sh-split{display:grid;grid-template-columns:var(--split-aside,50%) minmax(0,1fr);align-items:start}
.sh-split-aside{position:-webkit-sticky;position:sticky;top:0;height:100vh;height:100dvh}
}
`;

/** Banner quảng cáo cuối thiệp (gói free) – chỉ nhúng khi trang có banner/khung giữ chỗ. */
export const AD_CSS =
  '.sh-ad{margin:48px auto 8px;max-width:728px;text-align:center}' +
  '.sh-ad-label{margin:0 0 6px;font-size:11px;letter-spacing:.12em;text-transform:uppercase;opacity:.5}' +
  '.sh-ad-unit{min-height:100px}' +
  // Google không có quảng cáo để trả (unfilled) → ẩn cả khối, không để lại ô trống.
  '.sh-ad:has(ins[data-ad-status="unfilled"]){display:none}' +
  '.sh-ad-box{padding:40px 12px;border:1px dashed;border-radius:8px;font-size:13px;opacity:.45}';
