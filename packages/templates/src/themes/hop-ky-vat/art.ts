/**
 * Hoạ tiết của mẫu "Hộp kỷ vật" – tất cả tự vẽ (SVG tĩnh) hoặc tự sinh.
 * Màu lấy từ biến palette qua `var(--…)` nên đổi bảng màu là đổi theo.
 */

/**
 * Nếp nhung: ảnh xám 132×192 lặp liền mạch cả hai chiều, sinh bằng công thức (tổng sóng sin + đổ sáng),
 * trộn `soft-light` với `--bg`. Dùng ảnh nhỏ thay cho `feTurbulence` để máy yếu không phải tính lại khi cuộn.
 */
export const VELVET =
  'data:image/webp;base64,UklGRtQCAABXRUJQVlA4IMgCAAAQIwCdASqEAMAAPwlqp1K/tiwnu5y7u/AhCWk4AqvRIlgAZ2b4Z/09oT+zyk/Fc/ITfwXQ7IAJqItajwd28TSscskXOOXdf7EyFz1hTav9oyHQXktAhfB+PoILjr5fAuTsFi5hsGPfOn5XvpyoHN9DFaME4XBCtVz9QK8nK1/5rB5DpWhZV2dWmJKZOyZGtDqrloovfuufiqrJ2Rjrbn8zMcdMRo9AyaG6uGGyL3kyOWjIHKbDoB9C+w2JKeI09tUJmyfcju+URoyEf4BB7vjGY1w7RegBSfdKpS5USQVz0jE/avu8U7Nye/Co+PwyosQ21Em1uStdpW4YwwHGef6VBlU5A1We8Sih96AciJuI5KcPjbSZ7WGU0lvnHKfnpGagAP34CcFi5lsAoBPeAesrXNBxxWDH8xfB+IyLolF4S6uqPqSYXiwi2j97qzlUkI25bD2Vglkho6XfRf6i9qyiGJ4HbP9/hDG1zJ7qQ+UkgZGR/Gm4kzdWuVrZIy2dfUsH/B/Sz+FlfBLXmm26C56ZdboKetydSWCK/1ZfO3WsXBKuK3DSZdv9h5hdZdjPzsNceYzq7Em7sSLz2KqxquahceD4xsRxdI5mZirzvbfEAid7DpfXLlSFVd1czylrXKIGnFxefobZ3WnJyc0PowQtI2IJ49vZRRpbQMZtEtRxng7hYrP/UddyM8qo3eVF46f983ga8e2WMyXJxqnzhOxcvKOtUcltcXCBeI4lkfgO9Fd4JiHj1r5FZI3h0S4tpEILl2wS03LGH+5QMvHZRUHU6SHUIdZuUe3JIhYROnITLbxbKbEHXr/WNKy+G0L27k+LpuZUSw3yxkpCO9FgxXPTZKrqCOzpx1h6ZtIqQB2mt/TzZFCaP7Gsl1Cll6H8bLUwZOQbgIUTJwBVxPoKa/r5G8TevwF9sHyXMcllewe5rMxZ9tpqg0AA';

/** Viền ren (mask): dải vải + vòng cung thủng lỗ, lặp ngang. Chỉ dùng kênh alpha. */
export const LACE =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='36' height='24'%3E%3Cpath fill-rule='evenodd' d='M0 0H36V5A17.6 17.6 0 0 1 .4 5H0zM5 2.6a1.3 1.3 0 1 0 .1 0zM14 2.6a1.3 1.3 0 1 0 .1 0zM23 2.6a1.3 1.3 0 1 0 .1 0zM32 2.6a1.3 1.3 0 1 0 .1 0zM18 7Q14 11 18 15 22 11 18 7zM11 8Q9 12 13 15 15 11 11 8zM25 8Q27 12 23 15 21 11 25 8zM6 8a1.4 1.4 0 1 0 .1 0zM30 8a1.4 1.4 0 1 0 .1 0zM15 17a1.2 1.2 0 1 0 .1 0zM21 17a1.2 1.2 0 1 0 .1 0z'/%3E%3C/svg%3E";

const RING = 'fill="none" stroke-linecap="round"';
/** `n` chấm tròn cách đều trên đường tròn bán kính `r` (nét đứt dài 0, đầu tròn) – vừa làm cánh ren vừa làm lỗ ren. */
const dots = (r: number, n: number, w: number, color: string) =>
  `<circle cx="150" cy="150" r="${r}" ${RING} stroke="${color}" stroke-width="${w}" stroke-dasharray="0 ${((2 * Math.PI * r) / n).toFixed(3)}"/>`;

const bloom = (x: number, y: number, s: number) => `<use href="#kv-f" transform="translate(${x} ${y}) scale(${s})"/>`;
const leaf = (x: number, y: number, a: number) => `<use href="#kv-l" transform="translate(${x} ${y}) rotate(${a})"/>`;

/** Khung thêu tròn: vành gỗ, khoá đồng, ren và cành hoa bưởi thêu. Ảnh cưới nằm dưới, lộ ra ở giữa. Kèm `<defs>` dùng chung. */
export const HOOP = `<svg class="kv-hoop-art" viewBox="0 -14 300 314" aria-hidden="true"><defs><linearGradient id="kv-w" x2="1" y2="1"><stop stop-color="#E9C893"/><stop offset="1" stop-color="#7C5228"/></linearGradient><linearGradient id="kv-g" x2="1" y2="1"><stop stop-color="#F6E2AE"/><stop offset=".5" stop-color="#C99F55"/><stop offset="1" stop-color="#8A6428"/></linearGradient><path id="kv-p" d="M0-2C-8-7-7-17 0-18 7-17 8-7 0-2zM0-5V-13"/><g id="kv-f" fill="var(--card)" stroke="var(--accent)" stroke-width="1.5">${[0, 72, 144, 216, 288]
  .map((a) => `<use href="#kv-p" transform="rotate(${a})"/>`)
  .join('')}<circle r="3" fill="var(--gold)" stroke="none"/></g><path id="kv-l" d="M0 0C5-9 17-10 25-3 17 5 6 6 0 0z" fill="#7F9A73" stroke="#4C6A4A"/></defs><circle cx="150" cy="150" r="123" fill="none" stroke="var(--card)" stroke-width="34"/>${dots(106, 28, 23, 'var(--card)')}${dots(104, 28, 7, 'var(--deep)')}${dots(115, 28, 3.6, 'var(--deep)')}<circle cx="150" cy="150" r="124" fill="none" stroke="var(--gold)" stroke-width="1.2" stroke-dasharray="5 4"/><circle cx="150" cy="150" r="139" fill="none" stroke="#3a2410" stroke-width="15" opacity=".5"/><circle cx="150" cy="150" r="139" fill="none" stroke="url(#kv-w)" stroke-width="12"/><path d="M137-3h9v18h-9zM154-3h9v18h-9zM126 2h48v5h-48zM174-2h8v13h-8z" fill="url(#kv-g)"/>${leaf(66, 232, 200)}${leaf(58, 214, 235)}${leaf(104, 262, 20)}${leaf(120, 254, -14)}${bloom(82, 236, 1.25)}${bloom(54, 200, 0.8)}${bloom(116, 264, 0.75)}</svg>`;

const shadow = (cy: number, rx = 58) => `<ellipse cx="80" cy="${cy}" rx="${rx}" ry="8" fill="#000" opacity=".28"/>`;
const svg = (inner: string) => `<svg viewBox="0 0 160 140" aria-hidden="true">${inner}</svg>`;

/** Lá trầu / quả cau dùng lại bằng `<use>` (khai báo trong BETEL). */
const betel = (x: number, y: number, a: number) => `<use href="#kv-b" transform="translate(${x} ${y}) rotate(${a})"/>`;
const nut = (x: number, y: number, a: number) => `<use href="#kv-n" transform="translate(${x} ${y}) rotate(${a})"/>`;

/** Khay trầu cau – lối vào "Thư mời". */
export const BETEL = svg(
  `<defs><g id="kv-b"><path d="M0 0C-24-6-31-32-16-52-10-61-3-66 0-74 3-66 10-61 16-52 31-32 24-6 0 0z" fill="#4A7A41" stroke="#2F5630"/><path d="M0 8V-66M0-12C-9-18-15-28-17-38M0-12C9-18 15-28 17-38M0-28C-6-33-9-40-10-48M0-28C6-33 9-40 10-48" fill="none" stroke="#CFE0A8" opacity=".6"/></g><g id="kv-n"><ellipse rx="10.5" ry="14" fill="#7E9A3F"/><ellipse cx="-3.5" cy="-3" rx="3" ry="6" fill="#C4D584"/><path d="M-8-9C-5-17 5-17 8-9 3-6-3-6-8-9z" fill="#C9A866"/></g></defs>${shadow(124, 68)}<ellipse cx="80" cy="104" rx="70" ry="24" fill="url(#kv-g)"/><ellipse cx="80" cy="101" rx="59" ry="17" fill="var(--accent)"/>${betel(62, 98, -38)}${betel(98, 98, 38)}${betel(80, 96, 0)}<path d="M80 60C76 74 66 80 60 88M80 60C84 74 94 80 100 88M80 60V94" stroke="#A98C4C" stroke-width="2.5" fill="none"/>${nut(60, 94, 14)}${nut(100, 94, -14)}${nut(80, 100, 0)}<path d="M80 62C68 50 60 58 66 64 70 67 76 65 80 62 92 50 100 58 94 64 90 67 84 65 80 62zM80 62L72 78M80 62L88 78" fill="var(--accent)" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round"/>`,
);

/** Đồng hồ quả quýt chỉ đúng giờ lễ đầu tiên – lối vào "Giờ lành". */
export function watch(hour: number, minute: number): string {
  return svg(
    `${shadow(130, 44)}<path d="M80 24C96 4 128 2 138 18S130 52 146 62" fill="none" stroke="url(#kv-g)" stroke-width="4" stroke-dasharray="6 2.5" stroke-linecap="round"/><circle cx="80" cy="20" r="9" fill="none" stroke="url(#kv-g)" stroke-width="4"/><path d="M74 26h12v10H74z" fill="url(#kv-g)"/><g transform="translate(80 82)"><circle r="48" fill="url(#kv-g)"/><circle r="38" fill="var(--card)"/><circle r="31" fill="none" stroke="var(--ink)" stroke-width="5" stroke-dasharray="1.6 14.632" stroke-dashoffset=".8"/><g stroke="var(--ink)" stroke-linecap="round"><path transform="rotate(${((hour % 12) + minute / 60) * 30})" d="M0 4V-17" stroke-width="3.4"/><path transform="rotate(${minute * 6})" d="M0 6V-26" stroke-width="2.2"/></g><circle r="3.2" fill="var(--accent)"/><path d="M-28-24A37 37 0 0 1 4-36" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none" opacity=".7"/></g>`,
  );
}

/** Máy ảnh phim – lối vào album. */
export const CAMERA = svg(
  `${shadow(120, 66)}<path d="M56 36L64 22H96L104 36z" fill="#CFC6B4"/><rect x="66" y="26" width="28" height="9" rx="2" fill="#2B2724"/><rect x="24" y="28" width="20" height="9" rx="2" fill="url(#kv-g)"/><rect x="112" y="26" width="16" height="11" rx="2" fill="#B9AF9B"/><rect x="14" y="35" width="132" height="82" rx="9" fill="#DAD2C2"/><path d="M14 52H146V102H14z" fill="#3A2A22"/><circle cx="80" cy="77" r="35" fill="#BDB39F"/><circle cx="80" cy="77" r="30" fill="#24201D"/><circle cx="80" cy="77" r="22" fill="none" stroke="#6B635A" stroke-width="2"/><circle cx="80" cy="77" r="16" fill="#1D3A48"/><path d="M70 71A12 12 0 0 1 82 65" stroke="#CFE6EC" stroke-width="4" stroke-linecap="round" fill="none"/><circle cx="87" cy="84" r="3" fill="#7FA9B8"/><circle cx="130" cy="44" r="3.5" fill="var(--accent)"/><rect x="22" y="41" width="22" height="6" rx="1.5" fill="var(--gold)"/>`,
);

/** Hai phong bao đỏ, chữ Hỷ nhũ vàng – lối vào hộp mừng cưới. */
const ENV_BODY = `<g id="kv-e">${shadow(126, 56)}<g transform="rotate(-14 60 76)"><rect x="32" y="24" width="60" height="98" rx="3" fill="#7E1F1A"/><rect x="36" y="28" width="52" height="90" rx="2" fill="none" stroke="var(--gold)" stroke-opacity=".6"/></g><g transform="rotate(9 96 76)"><rect x="66" y="20" width="62" height="102" rx="3" fill="#B8322A"/><path d="M66 23a3 3 0 0 1 3-3h56a3 3 0 0 1 3 3V38L97 54 66 38z" fill="#CC4337"/><path d="M66 38L97 54 128 38" fill="none" stroke="var(--gold)" stroke-width="1.2"/><circle cx="97" cy="80" r="19" fill="none" stroke="var(--gold)" stroke-width="1.5"/><text x="97" y="89" text-anchor="middle" font-size="25" fill="var(--gold)" font-family="serif">囍</text><path d="M78 112H116" stroke="var(--gold)" stroke-dasharray="2 3"/></g></g>`;
export const ENVELOPES = svg(ENV_BODY);
/** Bản dùng lại trong hộp mừng cưới (bản gốc nằm ở mặt bàn, cùng điều kiện có tài khoản mừng cưới). */
export const ENVELOPES_USE = svg('<use href="#kv-e"/>');

const reel = (x: number) =>
  `<g class="kv-reel"><circle cx="${x}" cy="70" r="9" fill="var(--card)"/><path d="M${x} 62V78M${x - 8} 70h16M${x - 5} 65l10 10m0-10l-10 10" stroke="#2E2A2B" stroke-width="2"/></g>`;

/** Băng cassette – bật/tắt nhạc. */
export const CASSETTE = svg(
  `${shadow(116, 66)}<rect x="12" y="26" width="136" height="88" rx="8" fill="#2E2A2B"/><rect x="22" y="34" width="116" height="60" rx="4" fill="var(--card)"/><path d="M22 46H138" stroke="var(--accent)" stroke-width="5"/><path d="M30 40H92" stroke="var(--muted)" stroke-width="1.2"/><rect x="42" y="56" width="76" height="28" rx="14" fill="#2E2A2B"/><rect x="66" y="61" width="28" height="18" rx="2" fill="#6B5A4C"/>${reel(56)}${reel(104)}<path d="M40 114L46 98H114L120 114z" fill="#453F40"/>`,
);

/** Nơ lụa trên nắp hộp. */
export const BOW =
  '<svg class="kv-bow" viewBox="0 0 160 96" aria-hidden="true"><path d="M80 38Q58 60 36 92L52 88 60 96Q74 70 80 44 86 70 100 96L108 88 124 92Q102 60 80 38z" fill="var(--accent)" stroke="#0005"/><path d="M80 36C58 2 14 0 10 18S16 58 28 60 62 50 80 38zM80 36C102 2 146 0 150 18S144 58 132 60 98 50 80 38z" fill="var(--accent)"/><path d="M76 36C56 22 34 20 20 26 36 28 56 34 76 40zM84 36C104 22 126 20 140 26 124 28 104 34 84 40z" fill="#000" opacity=".22"/><rect x="69" y="26" width="22" height="24" rx="7" fill="var(--accent)"/></svg>';

/** Cành thêu nhỏ trên tiêu đề mục (dùng lại bông hoa của khung thêu). */
export const SPRIG =
  '<svg class="kv-sprig" viewBox="0 0 120 38" aria-hidden="true"><path d="M4 19H38M82 19H116" stroke="var(--gold)" stroke-dasharray="5 4"/><use href="#kv-f" x="60" y="20"/></svg>';
