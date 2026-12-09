/**
 * CSS nền dùng chung cho mọi mẫu: reset, cơ chế màn mở thiệp, ảnh, lightbox, toast,
 * nút nhạc nổi. Màu lấy từ biến CSS của palette (mỗi theme khai báo đủ các biến).
 *
 * Không dùng container query (cqi) vì WebView cũ của Zalo/Messenger trên Android chưa hỗ trợ –
 * trang luôn rộng 100% viewport nên `vw` cho kết quả tương đương.
 */
export const BASE_CSS = String.raw`
*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;text-size-adjust:100%;scroll-behavior:smooth}
html.sh-locked,html.sh-locked body{overflow:hidden;height:100%}
html.sh-noscroll,html.sh-noscroll body{overflow:hidden}
body{margin:0;background:var(--bg);color:var(--ink);-webkit-font-smoothing:antialiased}
img{max-width:100%;display:block}
button{font:inherit;color:inherit;-webkit-tap-highlight-color:transparent}
a{-webkit-tap-highlight-color:transparent}
.sh-page{width:100%;overflow-x:hidden;background:var(--bg);color:var(--ink)}
.sh-wrap{max-width:var(--wrap,1120px);margin:0 auto;padding:0 clamp(20px,5vw,64px)}
.sh-header{display:flex;justify-content:space-between;align-items:center;padding:24px 0;min-height:92px}
.sh-music{width:44px;height:44px;border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;position:relative}
.sh-music.is-on svg{animation:sh-spin 4s linear infinite}
.sh-music:not(.is-on)::after{content:"";position:absolute;width:22px;height:1.5px;background:currentColor;transform:rotate(-45deg);opacity:.8}
@keyframes sh-spin{to{transform:rotate(360deg)}}
.sh-music--float{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:40;box-shadow:0 4px 16px rgba(0,0,0,.18)}
.sh-music--float[hidden]{display:none}
.sh-ph{display:flex;align-items:center;justify-content:center;font-size:14px;background:var(--ph);color:var(--muted)}
.sh-ph--alt{background:var(--ph2,var(--ph))}
.sh-img{width:100%;height:100%;object-fit:cover}
.sh-lb-item{display:block;width:100%;padding:0;border:0;background:none;cursor:zoom-in;overflow:hidden}
.sh-btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 18px;text-decoration:none;font-size:14px;cursor:pointer;font-family:inherit;line-height:1.2}
.sh-ev-actions{display:flex;flex-wrap:wrap;gap:8px}
.sh-gallery{display:grid;gap:8px}
.sh-gi{aspect-ratio:1;background:var(--ph)}
.sh-gi--alt{background:var(--ph2,var(--ph))}
.sh-session-media{display:block;width:100%;overflow:hidden}
.sh-session-thumbs{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:6px;margin-top:10px}
.sh-thumb{aspect-ratio:1}
.sh-qr{width:200px;margin:0 auto;overflow:hidden;background:#fff;line-height:0}
.sh-qr img{width:100%;height:auto;aspect-ratio:540/640}
.sh-acc{letter-spacing:.04em}
.sh-thanks-text,.sh-lead{overflow-wrap:anywhere}
.sh-session-count{display:none}
.sh-names,.sh-cover-names,.sh-fam-body,.sh-ev-place,.sh-session-title{overflow-wrap:anywhere}
.sh-footer{text-align:center;padding:8px 0 calc(40px + env(safe-area-inset-bottom,0px))}
.sh-share{min-height:44px;padding:0 22px;border:1px solid currentColor;background:transparent;cursor:pointer;border-radius:999px;font-size:14px;opacity:.85}
.sh-credit{margin:16px 0 0;font-size:12px;opacity:.6;letter-spacing:.05em}
/* Màn mở thiệp */
.sh-cover{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:32px 24px;overflow:auto;text-align:center;transition:opacity .6s ease,transform .6s ease}
.sh-cover.is-leaving{opacity:0;transform:scale(1.04);pointer-events:none}
.sh-cover[hidden]{display:none}
.sh-cover-inner{max-width:560px;width:100%}
.sh-open{min-height:48px;padding:0 32px;cursor:pointer;font-size:15px;margin-top:36px}
/* Lightbox */
.sh-lb{position:fixed;inset:0;z-index:80;background:rgba(12,10,9,.94);display:flex;align-items:center;justify-content:center;touch-action:pan-y;color:#fff}
.sh-lb[hidden]{display:none}
.sh-lb-img{max-width:100vw;max-height:86vh;max-height:86dvh;object-fit:contain;user-select:none;-webkit-user-select:none}
.sh-lb-close,.sh-lb-nav{position:absolute;border:0;background:rgba(255,255,255,.12);color:#fff;width:48px;height:48px;border-radius:50%;font-size:30px;line-height:1;cursor:pointer;display:flex;align-items:center;justify-content:center}
.sh-lb-close{top:calc(12px + env(safe-area-inset-top,0px));right:12px}
.sh-lb-prev{left:12px;top:50%;transform:translateY(-50%)}
.sh-lb-next{right:12px;top:50%;transform:translateY(-50%)}
.sh-lb-count{position:absolute;bottom:calc(16px + env(safe-area-inset-bottom,0px));left:0;right:0;text-align:center;margin:0;font-size:13px;opacity:.75}
@media (hover:none){.sh-lb-nav{background:rgba(255,255,255,.08)}}
/* Toast */
.sh-toast{position:fixed;left:50%;bottom:calc(80px + env(safe-area-inset-bottom,0px));transform:translate(-50%,20px);background:rgba(20,18,16,.9);color:#fff;padding:10px 18px;border-radius:999px;font-size:14px;opacity:0;pointer-events:none;transition:opacity .25s,transform .25s;z-index:90;max-width:90vw;text-align:center}
.sh-toast.is-on{opacity:1;transform:translate(-50%,0)}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}html{scroll-behavior:auto}}
`;
