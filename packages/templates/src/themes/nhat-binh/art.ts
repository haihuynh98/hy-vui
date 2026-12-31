/**
 * Hoạ tiết của mẫu "Nhật Bình" – tất cả tự vẽ, lấy ý từ áo Nhật Bình: ổ phượng tròn, nẹp cổ thêu,
 * vạch ngũ sắc và gấu áo thuỷ ba. Mỗi hình là một ảnh nền CSS (data URI, khai báo MỘT lần trong `:root`)
 * nên dùng lại nhiều chỗ mà không làm nặng trang. Màu chỉ thêu cố định; nền vải lấy từ bảng màu.
 */

/** Chỉ thêu: vàng, lục, trắng ngà, cam san hô, lam. */
const G = '#EBC76E';
const T = '#2E8C80';
const W = '#FCF1DA';
const C = '#E8693F';
const B = '#3C6EA5';
export const THREADS = [W, C, G, T, B] as const;

const uri = (w: number, h: number, inner: string) =>
  `data:image/svg+xml,${`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' width='${w}' height='${h}'>${inner}</svg>`
    .replace(/"/g, "'")
    .replace(/[#<>]/g, encodeURIComponent)}`;

/** Lông đuôi: viền vàng, thân màu, khía tơ, sống giữa và "mắt" ở chót. */
const plume = (d: string, x: number, y: number, color: string, w: number) =>
  `<g stroke="${G}"><path d="${d}" stroke-width="${w + 2.4}"/><path d="${d}" stroke="${color}" stroke-width="${w}"/><path d="${d}" stroke="#0004" stroke-width="${w}" stroke-dasharray=".7 2.6"/><path d="${d}" stroke-width="1.6"/></g><g transform="translate(${x} ${y})"><circle r="8.5" fill="${G}"/><circle r="6" fill="${color}"/><circle r="2.6" fill="${W}"/></g>`;

/** Một lớp lông cánh: `n` lông xoè đều từ góc `from`, cách nhau `step` độ. */
const feathers = (n: number, from: number, step: number, len: (i: number) => number, colors: string[]) =>
  Array.from({ length: n }, (_, i) => {
    const l = len(i);
    const a = Math.round(l * 0.4);
    const b = Math.round(l * 0.85);
    return `<path transform="rotate(${from + i * step})" d="M0 0C-6-${a}-6-${b} 0-${l} 6-${b} 6-${a} 0 0z" fill="${colors[i % colors.length]}"/>`;
  }).join('');

/** Ổ phượng tròn 200×200. */
export const PHOENIX = uri(
  200,
  200,
  `<g fill="none"><circle cx="100" cy="100" r="96" fill="#0003" stroke="${G}" stroke-width="3"/><circle cx="100" cy="100" r="90" stroke="${W}" stroke-width="4" stroke-dasharray="0 7.07" stroke-linecap="round"/><circle cx="100" cy="100" r="84.5" stroke="${G}"/><g id="p">${plume(
    'M106 116C126 126 140 146 160 140 176 132 174 112 164 108',
    164,
    108,
    B,
    9,
  )}${plume('M104 118C116 134 118 156 134 162 148 164 152 154 146 148', 144, 146, C, 9)}</g><use href="#p" transform="matrix(-1 0 0 1 200 0)"/>${plume(
    'M100 116C108 134 92 148 100 168',
    100,
    168,
    T,
    10,
  )}<g id="w" transform="translate(110 96) rotate(30)" stroke="${G}" stroke-width="1.2">${feathers(8, -14, 14, (i) => 64 - Math.abs(i - 2) * 4, [B, T])}${feathers(
    7,
    -10,
    14,
    (i) => 42 - i * 2,
    [W, C],
  )}${feathers(5, -4, 18, () => 22, [G])}</g><use href="#w" transform="matrix(-1 0 0 1 202 2)"/><path d="M100 130C86 126 82 110 90 98 100 84 100 74 92 64 86 56 84 46 90 40 95 35 103 37 105 43 107 49 101 52 102 58 104 66 114 74 117 90 120 110 114 126 100 130z" fill="${C}" stroke="${G}" stroke-width="1.6"/><path d="M91 116Q96 121 102 116 108 121 113 116M90 107Q96 112 102 107 108 112 115 107M94 98Q99 103 105 98 110 103 115 98M99 89Q105 94 112 89M101 80Q105 84 109 80M99 72Q102 75 105 72" stroke="${G}" stroke-width="1.4"/><path d="M88 43C80 42 73 46 71 52 78 50 85 51 89 51zM99 38C97 28 102 23 110 21 105 27 108 29 115 27 110 32 112 35 118 34 113 41 107 43 104 42zM103 55C112 50 120 53 126 48 124 58 114 62 104 61z" fill="${G}"/><path d="M87 52C84 57 85 62 88 63 91 60 91 56 90 52z" fill="${W}"/><circle cx="94" cy="44.5" r="3" fill="${W}"/><circle cx="93.6" cy="44.5" r="1.6" fill="#5A1210"/></g>`,
);

const petals = (r: number, n: number, color: string) =>
  Array.from({ length: n }, (_, i) => `<circle r="${r}" cy="-${r * 1.35}" transform="rotate(${(i * 360) / n})" fill="${color}"/>`).join('');

/** Nẹp cổ thêu: hoa mai và hoa thị xen kẽ, ô 28×56 lặp cả hai chiều (nền trong suốt). */
export const BAND = uri(
  28,
  56,
  `<g transform="translate(14 14)">${petals(3.9, 5, W)}<circle r="3" fill="${C}"/></g><g transform="translate(14 42)"><path d="M0-10L5 0 0 10-5 0z" fill="${G}"/><path d="M-10 0L0-5 10 0 0 5z" fill="${C}"/><circle r="2.6" fill="${W}"/></g><path d="M3 28Q8.5 23 14 28T25 28" fill="none" stroke="${T}" stroke-width="2"/><path d="M3 0Q8.5-5 14 0T25 0M3 56Q8.5 51 14 56T25 56" fill="none" stroke="${B}" stroke-width="2"/>`,
);

/** Vân lụa chìm: hoa bốn cánh trong ô quả trám, 56×56. */
export const SILK = uri(
  56,
  56,
  `<g fill="none" stroke="${G}" stroke-opacity=".2"><path d="M28 0L56 28 28 56 0 28z"/><g id="a"><path d="M28 28C22 22 24 17 28 15 32 17 34 22 28 28 34 22 39 24 41 28 39 32 34 34 28 28 34 34 32 39 28 41 24 39 22 34 28 28 22 34 17 32 15 28 17 24 22 22 28 28z"/></g><use href="#a" x="28" y="28"/><use href="#a" x="-28" y="28"/><use href="#a" x="28" y="-28"/><use href="#a" x="-28" y="-28"/></g>`,
);

const wave = (x: number, y: number, c: string[]) =>
  [22, 16.5, 11, 5.5].map((r, i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c[i]}" stroke="${G}"/>`).join('');

/** Gấu áo thuỷ ba: sóng vảy ba hàng, ô 44×46 lặp ngang. */
export const HEM = uri(
  44,
  46,
  [0, 44].map((x) => wave(x, 24, [T, W, C, G])).join('') + wave(22, 35, [B, W, T, G]) + [0, 44].map((x) => wave(x, 46, [C, W, B, G])).join(''),
);

/** Hoa nhỏ trên tiêu đề, hai bên là vạch ngũ sắc. */
export const FLOWER = `<svg class="nb-flower" viewBox="0 0 132 26" aria-hidden="true"><g stroke-width="2">${THREADS.map(
  (c, i) => `<path d="M${i * 5} ${5 + i * 4}H46M86 ${5 + i * 4}H${132 - i * 5}" stroke="${c === W ? 'var(--ph2)' : c}"/>`,
).join('')}</g><g transform="translate(66 13)">${petals(5, 5, 'var(--accent)')}<circle r="4" fill="${G}"/></g></svg>`;

const SKIN = '#F7D9BF';
const HAIR = '#2A1A18';
/** Nửa phải soi gương nửa trái quanh trục x = 0. */
const mirror = (id: string, half: string) => `<g id="${id}">${half}</g><use href="#${id}" transform="scale(-1 1)"/>`;
const face = `<path d="M-7-6V12H7V-6z" fill="#EBC3A4"/><ellipse cy="-24" rx="21" ry="24" fill="${SKIN}"/><g fill="none" stroke="${HAIR}" stroke-width="1.8" stroke-linecap="round"><path d="M-13-23Q-9-19-5-23M5-23Q9-19 13-23"/><path d="M-13-31Q-9-34-5-32M5-32Q9-34 13-31" stroke-width="1.4"/></g><g fill="#E8693F" opacity=".35"><circle cx="-13" cy="-15" r="4"/><circle cx="13" cy="-15" r="4"/></g><path d="M-5-12Q0-7 5-12" fill="none" stroke="#C0392B" stroke-width="2" stroke-linecap="round"/>`;
/** Ổ hoa tròn thêu trên thân áo. */
const roundel = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><circle r="12" fill="#0003" stroke="${G}" stroke-width="1.6"/>${petals(3.4, 5, W)}<circle r="2.6" fill="${C}"/></g>`;
/** Tay áo rộng, hai tay chắp trước ngực; `cuff` là các vạch ở cửa tay. */
const sleeve = (fill: string, cuff: string) =>
  `<path d="M-20 14C-42 18-54 40-60 72-64 96-60 118-52 128-36 134-14 122 0 104V70z" fill="${fill}" stroke="${G}" stroke-width="1.4"/>${cuff}`;

/** Đôi uyên ương: chú rể áo tấc khăn đóng, cô dâu áo Nhật Bình khăn vành. Màu áo theo bảng màu. */
export const COUPLE = `<svg class="nb-couple" viewBox="0 0 340 372" aria-hidden="true"><circle cx="170" cy="164" r="150" fill="var(--ph)"/><circle cx="170" cy="164" r="140" fill="none" stroke="${G}" stroke-width="1.5"/><circle cx="170" cy="164" r="145" fill="none" stroke="var(--accent)" stroke-width="4" stroke-dasharray="0 11.391" stroke-linecap="round"/><g transform="translate(108 96)">${mirror(
  'nb-g',
  `<path d="M0 200H-32L-28 256H-4L0 222z" fill="${W}" stroke="var(--ph2)"/><path d="M-30 256H-3V264H-34Q-36 258-30 256z" fill="${HAIR}"/><path d="M0 8C-14 8-24 14-28 26L-46 226Q-24 236 0 236z" fill="var(--band)" stroke="${G}" stroke-width="1.4"/>`,
)}${roundel(-22, 196, 1)}${roundel(22, 196, 1)}${roundel(0, 162, 1)}${mirror(
  'nb-h',
  `${sleeve('var(--band)', `<path d="M0 72V102C-6 110-12 115-18 119L-13 77z" fill="${W}"/>`)}${roundel(-40, 86, 0.85)}`,
)}<path d="M-21 13Q0 6 21 13L3 72H-3z" fill="var(--band)"/><path d="M-9 0H9V16H-9z" fill="var(--band)" stroke="${G}" stroke-width="1.4"/><path d="M0 14V70" stroke="${G}" stroke-width="1.4"/><g fill="${G}"><circle cy="24" r="2.6"/><circle cy="42" r="2.6"/><circle cy="60" r="2.6"/></g>${face}<path d="M-22-30C-24-58 24-58 22-30 12-40-12-40-22-30z" fill="${HAIR}"/><path d="M-23-34C-27-64 27-64 23-34 13-46-13-46-23-34z" fill="#1F2A44"/><path d="M-23-42C-10-54 10-54 23-42M-18-51C-8-58 8-58 18-51" fill="none" stroke="#5F6E93" stroke-width="1.6"/></g><g transform="translate(232 104)">${mirror(
  'nb-b',
  `<path d="M0 200H-44L-50 250Q-24 256 0 256z" fill="${W}" stroke="var(--ph2)"/><path d="M-26 252H-6V260H-30Q-32 254-26 252z" fill="var(--accent)"/><path d="M0 8C-14 8-24 14-28 26L-54 218Q-26 230 0 230z" fill="var(--silk)" stroke="${G}" stroke-width="1.4"/><path d="M-51 194Q-26 206 0 206M-50 200Q-26 212 0 212M-51 206Q-26 218 0 218" fill="none" stroke-width="6" stroke="${W}"/><path d="M-50 200Q-26 212 0 212" fill="none" stroke-width="6" stroke="${T}"/><path d="M-51 206Q-26 218 0 218" fill="none" stroke-width="6" stroke="${G}"/><path d="M-52 212Q-26 224 0 224" fill="none" stroke-width="6" stroke="${B}"/>`,
)}${roundel(0, 164, 1.6)}${roundel(-32, 176, 0.8)}${roundel(32, 176, 0.8)}${mirror(
  'nb-c',
  `${sleeve(
    'var(--silk)',
    THREADS.map((c, i) => `<path d="M${-2 - i * 5} ${74 + i}L${-3 - i * 5} ${105 + i * 3}" stroke="${c}" stroke-width="5.4"/>`).join(''),
  )}${roundel(-44, 88, 0.95)}`,
)}<path d="M-19 8H19V62H-19z" fill="var(--band)" stroke="${G}" stroke-width="1.6"/><path d="M-8 6H8V52H-8z" fill="${W}" stroke="${G}" stroke-width="1.4"/><path d="M0 14V52" stroke="var(--ph2)"/><g fill="${W}"><circle cx="-13.5" cy="18" r="2.4"/><circle cx="13.5" cy="18" r="2.4"/><circle cx="-13.5" cy="32" r="2.4"/><circle cx="13.5" cy="32" r="2.4"/><circle cx="-13.5" cy="46" r="2.4"/><circle cx="13.5" cy="46" r="2.4"/><circle cy="57" r="2.4"/></g><ellipse cy="-38" rx="38" ry="31" fill="var(--band)"/><g fill="none" stroke="${G}" stroke-width="1.5"><ellipse cy="-38" rx="38" ry="31"/><ellipse cy="-36" rx="33" ry="26"/><ellipse cy="-34" rx="28" ry="22"/></g>${face}<path d="M-22-24C-24-52 24-52 22-24 17-36 6-42 0-44-6-42-17-36-22-24z" fill="${HAIR}"/><g fill="${G}"><circle cx="-21" cy="-14" r="2.6"/><circle cx="21" cy="-14" r="2.6"/></g></g></svg>`;
