/**
 * Các trang hệ thống của site-worker (hết hạn, đang tạo, 404, trang chủ khi domain dành riêng).
 * Trang thiệp thật là file `sites/<mã>/index.html` đọc từ R2.
 */

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Favicon Hỷ Vui (file nằm ở builder) – dùng chung cho trang thiệp và trang hệ thống. */
export function faviconLinks(platformOrigin: string): string {
  const o = escapeHtml(platformOrigin);
  return `
  <link rel="icon" type="image/svg+xml" href="${o}/favicon.svg">
  <link rel="icon" type="image/png" sizes="32x32" href="${o}/favicon-32.png">
  <link rel="apple-touch-icon" href="${o}/apple-touch-icon.png">`;
}

function layout(opts: { title: string; body: string; noindex: boolean; head?: string; platform?: string }): string {
  const robots = opts.noindex ? '\n  <meta name="robots" content="noindex">' : '';
  const icons = opts.platform ? faviconLinks(opts.platform) : '';
  return `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">${robots}${icons}${opts.head ?? ''}
  <title>${escapeHtml(opts.title)}</title>
  <style>
    body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#faf7f2;color:#3a2e2a;text-align:center;padding:24px;box-sizing:border-box}
    main{max-width:420px}
    h1{font-weight:500;margin:0 0 8px}
    p{margin:0 0 8px;color:#7a6a63;line-height:1.5}
    a{color:#a0522d}
  </style>
</head>
<body>
  <main>
${opts.body}
  </main>
</body>
</html>`;
}

/** Trang chủ (chỉ dùng khi domain dành riêng cho nền tảng, không passthrough). */
export function homePage(rootDomain: string, platform?: string): string {
  return layout({
    platform,
    title: 'Hỷ Vui – Thiệp cưới online',
    noindex: false,
    body: `    <h1>Hỷ Vui</h1>
    <p>Nền tảng thiệp cưới online – ${escapeHtml(rootDomain)}</p>`,
  });
}

/** Thiệp đã hết hạn. */
export function expiredPage(builderOrigin: string | undefined, platform?: string): string {
  const link = builderOrigin
    ? `\n    <p><a href="${escapeHtml(builderOrigin)}">Tạo thiệp cưới online với Hỷ Vui</a></p>`
    : '';
  return layout({
    platform,
    title: 'Thiệp đã hết hạn',
    noindex: true,
    body: `    <h1>Thiệp đã hết hạn</h1>
    <p>Tấm thiệp này đã hết thời gian hiển thị. Nếu bạn là chủ thiệp, hãy gia hạn để mở lại.</p>${link}`,
  });
}

/** Thiệp đang được tạo – tự tải lại sau vài giây. */
export function buildingPage(platform?: string): string {
  return layout({
    platform,
    title: 'Thiệp đang được tạo',
    noindex: true,
    head: '\n  <meta http-equiv="refresh" content="3">',
    body: `    <h1>Thiệp đang được tạo…</h1>
    <p>Vui lòng chờ trong giây lát, trang sẽ tự tải lại.</p>`,
  });
}

/** Thiệp gói trả phí chưa nhận đủ tiền – khách mời thấy trang chờ, tự tải lại mỗi 30 giây. */
export function pendingPaymentPage(platform?: string): string {
  return layout({
    platform,
    title: 'Thiệp sắp ra mắt',
    noindex: true,
    head: '\n  <meta http-equiv="refresh" content="30">',
    body: `    <h1>Thiệp sắp ra mắt</h1>
    <p>Tấm thiệp này đang được hoàn tất và sẽ hiển thị ngay khi chủ thiệp xác nhận. Bạn quay lại sau ít phút nhé.</p>`,
  });
}

/** Trang 404 – noindex để không lọt vào kết quả tìm kiếm. */
export function notFoundPage(platform?: string): string {
  return layout({
    platform,
    title: 'Không tìm thấy thiệp',
    noindex: true,
    body: `    <h1>Không tìm thấy thiệp</h1>
    <p>Đường dẫn không đúng hoặc thiệp không tồn tại.</p>`,
  });
}
