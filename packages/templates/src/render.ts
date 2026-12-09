import type { InvitationData } from '@wedding/shared';
import { BASE_CSS } from './client/base-css';
import { RUNTIME_JS } from './client/runtime';
import { footer, toast } from './components/footer';
import { audio } from './components/header';
import { dateLine, names } from './components/hero';
import { lightbox } from './components/photos';
import { eventTitle } from './components/schedule';
import { buildContext } from './context';
import { parseVnDate } from './lib/datetime';
import { html, jsonForScript, raw, type SafeHtml } from './lib/html';
import { absoluteUrl } from './lib/url';
import { getTheme } from './themes';
import type { RenderContext, RenderOptions, ThemePalette } from './types';

export class UnknownTemplateError extends Error {
  constructor(readonly templateId: string) {
    super(`Không có mẫu "${templateId}"`);
    this.name = 'UnknownTemplateError';
  }
}

const GA4_RE = /^G-[A-Z0-9]{4,20}$/;
const COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;
const VAR_RE = /^[a-z][a-z0-9-]{0,30}$/;

function paletteCss(p: ThemePalette | undefined): string {
  if (!p) return '';
  const decl = Object.entries(p.colors)
    .filter(([k, v]) => VAR_RE.test(k) && COLOR_RE.test(v))
    .map(([k, v]) => `--${k}:${v}`)
    .join(';');
  return `:root{${decl}}`;
}

/** Dữ liệu cho JS phía client (nhúng dạng JSON an toàn). */
function clientData(ctx: RenderContext) {
  const n = names(ctx);
  return {
    code: ctx.data.invitationCode,
    template: ctx.manifest.id,
    preview: ctx.opts.preview,
    target: ctx.countdownTarget,
    couple: `${n.groom} & ${n.bride}`,
    events: ctx.events.flatMap((e) => {
      const start = parseVnDate(e.startsAt);
      if (start === null) return [];
      const end = parseVnDate(e.endsAt) ?? start + 2 * 3600 * 1000;
      return [{ id: e.id, title: eventTitle(e), start, end, venue: e.venueName, address: e.address }];
    }),
  };
}

function head(ctx: RenderContext, fontsHref: string, css: string, palette: ThemePalette | undefined): SafeHtml {
  const n = names(ctx);
  const title = `${n.groom} & ${n.bride}`;
  const when = dateLine(ctx);
  const description = `Trân trọng kính mời bạn tới dự lễ cưới của ${n.groom} & ${n.bride}${when ? ` – ${when}` : ''}.`;
  const base = ctx.opts.baseUrl;
  const ogImage = absoluteUrl(ctx.mediaUrl(ctx.data.media?.hero?.url), base);
  const hero = ctx.data.media?.hero;
  const ga = !ctx.opts.preview && ctx.data.ga4MeasurementId && GA4_RE.test(ctx.data.ga4MeasurementId) ? ctx.data.ga4MeasurementId : null;
  const themeColor = palette?.colors.bg && COLOR_RE.test(palette.colors.bg) ? palette.colors.bg : null;

  return html`<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<title>${title} – Thiệp cưới</title>
<meta name="description" content="${description}">
${themeColor ? html`<meta name="theme-color" content="${themeColor}">` : ''}
<meta property="og:type" content="website">
<meta property="og:locale" content="vi_VN">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
${base ? html`<meta property="og:url" content="${base}/">` : ''}
${ogImage ? html`<meta property="og:image" content="${ogImage}">${hero?.width && hero.height ? html`
<meta property="og:image:width" content="${hero.width}">
<meta property="og:image:height" content="${hero.height}">` : ''}
<meta name="twitter:card" content="summary_large_image">` : html`<meta name="twitter:card" content="summary">`}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${fontsHref}">
<style>${raw(BASE_CSS)}${raw(css)}${raw(paletteCss(palette))}</style>
<noscript><style>.sh-cover{display:none!important}html.sh-locked,html.sh-locked body{overflow:auto;height:auto}</style></noscript>
${ga ? html`<script async src="https://www.googletagmanager.com/gtag/js?id=${ga}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config',${raw(jsonForScript(ga))},{invitation_id:${raw(jsonForScript(ctx.data.invitationCode))}});</script>` : ''}
<!-- ADSENSE_HEAD: giai đoạn 3 chèn script AdSense tại đây (chỉ gói free, không che màn mở thiệp/hộp mừng cưới) -->`;
}

/**
 * Sinh trang thiệp hoàn chỉnh: MỘT file HTML (CSS + JS inline, chỉ font tải từ Google Fonts).
 *
 * Hàm thuần: không đọc file, không gọi mạng, không dùng eval – chạy được trong Cloudflare
 * Worker (Queue consumer) và trên trình duyệt (wizard xem trước). Kết quả xác định
 * (cùng input → cùng output).
 *
 * `data` nên đã qua `validateInvitationData`; dù vậy mọi chuỗi vẫn được escape và mọi URL
 * vẫn qua sanitize, nên dữ liệu bẩn không thể chèn script.
 *
 * @throws UnknownTemplateError nếu `data.template` không có trong `listTemplates()`.
 */
export function render(data: InvitationData, opts: RenderOptions = {}): string {
  const theme = getTheme(data.template);
  if (!theme) throw new UnknownTemplateError(String(data.template));
  const ctx = buildContext(data, theme.manifest, opts);
  const palette = theme.manifest.palettes.find((p) => p.id === data.palette) ?? theme.manifest.palettes[0];
  const coverHtml = theme.cover(ctx);
  const locked = coverHtml.value ? ' class="sh-locked"' : '';

  const doc = html`<!doctype html>
<html lang="vi"${raw(locked)}>
<head>
${head(ctx, theme.fontsHref, theme.css, palette)}
</head>
<body>
${coverHtml}
<div class="sh-page" data-template="${theme.manifest.id}">
${theme.body(ctx)}
<div class="sh-wrap">${footer(ctx)}</div>
</div>
${lightbox()}${toast()}${audio(ctx)}
<script type="application/json" id="sh-data">${raw(jsonForScript(clientData(ctx)))}</script>
<script>${raw(RUNTIME_JS)}</script>
</body>
</html>
`;
  return doc.value;
}
