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
body{margin:0;background:var(--bg);color:var(--ink);-webkit-font-smoothing:antialiased;font-size:calc(16px*var(--fs,1))}
html.sh-big{--fs:1.2}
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
.sh-img{width:100%;height:100%;object-fit:cover;object-position:50% 0}
.sh-lb-item{display:block;width:100%;padding:0;border:0;background:none;cursor:zoom-in;overflow:hidden}
.sh-btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:0 18px;text-decoration:none;font-size:14px;cursor:pointer;font-family:inherit;line-height:1.2}
.sh-ev-actions{display:flex;flex-wrap:wrap;gap:8px}
.sh-gallery{display:grid;gap:8px}
.sh-gi{aspect-ratio:1;background:var(--ph)}
.sh-gi--alt{background:var(--ph2,var(--ph))}
.sh-session-media{display:block;width:100%;overflow:hidden}
.sh-session-thumbs{display:grid;grid-template-columns:repeat(auto-fill,minmax(64px,1fr));gap:6px;margin-top:10px}
.sh-thumb{aspect-ratio:1}
.sh-qr{position:relative;z-index:31;width:200px;margin:0 auto;overflow:hidden;background:#fff;line-height:0}
.sh-qr img{width:100%;height:auto;aspect-ratio:540/640}
.sh-acc{letter-spacing:.04em}
.sh-thanks-text,.sh-lead{overflow-wrap:anywhere}
.sh-session-count{display:none}
.sh-names,.sh-cover-names,.sh-fam-body,.sh-ev-place,.sh-session-title{overflow-wrap:anywhere}
.sh-footer{text-align:center;padding:8px 0 calc(40px + env(safe-area-inset-bottom,0px))}
.sh-share{min-height:44px;padding:0 22px;border:1px solid currentColor;background:transparent;cursor:pointer;border-radius:999px;font-size:14px;opacity:.85}
.sh-credit{margin:16px 0 0;font-size:12px;opacity:.6;letter-spacing:.05em}
.sh-credit a{color:inherit;text-decoration:none}.sh-credit a:hover,.sh-credit a:focus-visible{text-decoration:underline;text-underline-offset:3px}
/* Màn mở thiệp */
.sh-cover{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:32px 24px;overflow:auto;text-align:center;transition:opacity .6s ease,transform .6s ease}
.sh-cover.is-leaving{opacity:0;transform:scale(1.04);pointer-events:none}
.sh-cover[hidden]{display:none}
.sh-cover-inner{max-width:560px;width:100%}
.sh-open{min-height:48px;padding:0 32px;cursor:pointer;font-size:15px;margin-top:36px}
html.sh-locked .sh-tools{visibility:hidden}
.sh-cover-guest{margin:0 0 18px;font-size:17px;font-style:italic}
/* Lịch tháng */
.sh-cal{max-width:400px;margin:0 auto;text-align:center}
.sh-cal-head{margin:0 0 14px;font-size:14px;letter-spacing:.14em;text-transform:uppercase;color:var(--cal-muted,var(--muted))}
.sh-cal-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px 2px}
.sh-cal-wd{padding-bottom:6px;font-size:12px;font-weight:600;color:var(--cal-muted,var(--muted))}
.sh-cal-d{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:48px;line-height:1.1}
.sh-cal-d b{position:relative;z-index:1;font-size:16px;font-weight:500}
.sh-cal-d i{position:relative;z-index:1;margin-top:2px;font-size:10px;font-style:normal;opacity:.6}
.sh-cal-sun{color:var(--cal-sun,inherit)}
.sh-cal-d.is-wed{color:var(--cal-on-accent,var(--bg))}
.sh-cal-d.is-wed::before{content:"";position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border-radius:50%;background:var(--cal-accent,var(--accent,var(--ink)))}
.sh-cal-d.is-wed b{font-weight:700}
.sh-cal-d.is-wed i{opacity:.85}
.sh-cal+.sh-lunar{margin-top:20px;text-align:center}
.sh-ev-lunar{margin:0 0 8px;font-size:13px;opacity:.75}
/* Nút Chữ lớn / hiệu ứng, canvas hiệu ứng */
.sh-tools{position:fixed;left:12px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:40;display:flex;flex-direction:column;gap:8px}
.sh-tool{display:flex;align-items:center;justify-content:center;width:40px;height:40px;padding:0;border:1px solid var(--tool-line,rgba(0,0,0,.14));border-radius:50%;background:var(--tool-bg,var(--card,var(--bg)));color:var(--tool-ink,var(--ink));font-size:13px;font-weight:600;line-height:1;cursor:pointer;opacity:.9;box-shadow:0 2px 10px rgba(0,0,0,.12)}
.sh-tool[hidden]{display:none}
.sh-tool[data-sh-fx][aria-pressed="false"]{opacity:.5}
/* Nút tự động cuộn: phát ▶ / tạm dừng ⏸ */
.sh-tool--scroll{width:44px;height:44px;margin-left:-2px;opacity:1}
.sh-tool--scroll:not(.is-on) .sh-ic-pause,.sh-tool--scroll.is-on .sh-ic-play{display:none}
.sh-fs-down,html.sh-big .sh-fs-up{display:none}
html.sh-big .sh-fs-down{display:inline}
.sh-fx{position:fixed;inset:0;width:100%;height:100%;z-index:30;pointer-events:none}
/* Hiện dần khi cuộn (chỉ khi JS bật class sh-reveal) */
.sh-sec,.sh-rv{transition:opacity .8s ease,transform .8s ease}
html.sh-reveal .sh-sec:not(.is-in),html.sh-reveal .sh-rv:not(.is-in){opacity:0;transform:translateY(24px)}
/* Hộp mừng cưới */
.sh-gift-box{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;width:100%;max-width:240px;min-height:150px;margin:0 auto;padding:16px;border:1px dashed var(--qrline,var(--line,currentColor));border-radius:var(--gift-radius,12px);background:var(--gift-box-bg,transparent);color:var(--gift-box-ink,inherit);cursor:pointer}
.sh-gift-box[hidden],.sh-gift-body[hidden]{display:none}
.sh-gift-box-ic svg{display:block}
.sh-gift-box-txt{font-size:14px;letter-spacing:.06em}
.sh-gift-body.is-open{animation:sh-fadeup .5s ease both}
@keyframes sh-fadeup{from{opacity:0;transform:translateY(12px)}}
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
