/**
 * Các trang HTML tạm thời của giai đoạn 0.
 * Giai đoạn 1 sẽ thay trang thiệp bằng file `sites/<mã>/index.html` đọc từ R2.
 */

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function layout(opts: { title: string; body: string; noindex: boolean }): string {
  const robots = opts.noindex ? '\n  <meta name="robots" content="noindex">' : '';
  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">${robots}
  <title>${escapeHtml(opts.title)}</title>
  <style>
    body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#faf7f2;color:#3a2e2a;text-align:center;padding:24px;box-sizing:border-box}
    h1{font-weight:500;margin:0 0 8px}
    p{margin:0;color:#7a6a63}
  </style>
</head>
<body>
  <main>
${opts.body}
  </main>
</body>
</html>`;
}

/** Trang chủ nền tảng Song Hỷ (PLATFORM_HOST, hoặc domain gốc khi không passthrough). */
export function homePage(rootDomain: string): string {
  return layout({
    title: 'Song Hỷ – Thiệp cưới online',
    noindex: false,
    body: `    <h1>Song Hỷ</h1>
    <p>Nền tảng thiệp cưới online – ${escapeHtml(rootDomain)}</p>`,
  });
}

/** Trang thiệp tạm (hello) – luôn noindex. */
export function invitationHelloPage(code: string): string {
  return layout({
    title: `Thiệp ${code}`,
    noindex: true,
    body: `    <h1>Hello từ thiệp ${escapeHtml(code)}</h1>
    <p>Trang thiệp thật sẽ được phục vụ từ R2 ở giai đoạn 1.</p>`,
  });
}

/** Trang 404 – noindex để không lọt vào kết quả tìm kiếm. */
export function notFoundPage(): string {
  return layout({
    title: 'Không tìm thấy thiệp',
    noindex: true,
    body: `    <h1>Không tìm thấy thiệp</h1>
    <p>Đường dẫn không đúng hoặc thiệp không tồn tại.</p>`,
  });
}
