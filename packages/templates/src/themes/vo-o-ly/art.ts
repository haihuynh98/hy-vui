/**
 * Hình vẽ tay của mẫu "Vở ô ly" – tất cả tự vẽ, nét dùng `currentColor`, mảng màu dùng biến palette
 * (đổi sang bảng "Phấn trắng bảng xanh" thì cả hình cũng thành nét phấn).
 */
const OPEN = 'fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';

/** Nhóm nét "tự vẽ": `pathLength="1"` cho mọi nét để hoạt cảnh chạy đều, bất kể nét dài ngắn. */
const drawable = (s: string) => `<g class="ol-d">${s.replace(/<(path|circle|ellipse)/g, '<$1 pathLength="1"')}</g>`;

const wheel = (x: number) =>
  `<g class="ol-wheel"><circle cx="${x}" cy="250" r="29" fill="var(--card)" stroke-width="5"/><circle cx="${x}" cy="250" r="19"/><path d="M${x} 231v38M${x - 16} 240l32 20M${x - 16} 260l32-20" stroke-width="1.5"/></g>`;
const heart = (x: number, y: number, s: number) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0 6C-3-4-17-3-14 8-12 15-4 19 0 24 4 19 12 15 14 8 17-3 3-4 0 6z" fill="var(--accent)" stroke-width="2"/>`;

/**
 * Chú rể áo dài khăn đóng chở cô dâu áo dài khăn vành trên chiếc xe máy, bóng bay tim và chùm lon buộc sau xe.
 * Xe nhún nhẹ, bánh quay (CSS); khi vừa mở thiệp các nét tự vẽ ra.
 */
export const SCOOTER = `<svg class="ol-ride" viewBox="0 0 400 300" ${OPEN} stroke-width="2.6"><circle cx="205" cy="128" r="112" fill="var(--sun)" stroke="none" opacity=".45"/>${drawable(
  // đường, cỏ, mây
  `<path d="M8 281Q100 276 200 281T392 279"/><path d="M34 280l-4-10M40 280l1-12M46 280l5-9M356 279l-4-9M362 279l2-11M368 279l5-8" stroke-width="2"/><path d="M318 62q2-14 16-12 8-13 21-4 14-2 13 11 10 4 3 11H322q-9-1-4-6z" fill="var(--card)" stroke-width="2"/><path d="M2 214h26M10 232h18M0 196h16" stroke-width="2"/>`,
)}<g class="ol-bounce">${drawable(
  // bóng bay tim
  `<path d="M74 196Q58 150 48 104M74 196Q78 140 84 86M74 196Q40 160 20 132" stroke-width="1.5"/>${heart(48, 72, 1.35)}${heart(86, 50, 1.55)}${heart(18, 104, 1.1)}` +
    // yên, thân xe
    `<path d="M80 188Q78 176 94 176H198Q208 178 204 190L92 194Q82 194 80 188z" fill="var(--ink)"/><path d="M78 194Q60 204 62 228 78 208 104 214 124 222 130 248H238Q262 230 270 158L254 152Q250 206 236 226H206Q200 208 196 192z" fill="var(--accent)"/><path d="M262 156L302 250M254 152L250 132 236 126M250 132L268 138" stroke-width="5"/><path d="M262 124q18-4 20 12-6 10-20 6z" fill="var(--sun)"/><path d="M268 214Q286 206 316 222" stroke-width="5"/>` +
    // giỏ hoa trước xe
    `<path d="M272 158H314L308 188H280z" fill="var(--card)"/><path d="M276 168H312M286 158L288 188M300 158L298 188" stroke-width="1.5"/><g stroke-width="2"><path d="M276 156Q270 142 280 140 282 128 293 134 303 126 307 137 320 138 312 156z" fill="var(--leaf)"/><circle cx="284" cy="146" r="6" fill="var(--blush)"/><circle cx="297" cy="142" r="6.5" fill="var(--accent)"/><circle cx="307" cy="150" r="5" fill="var(--card)"/></g>`,
)}${wheel(98)}${wheel(302)}${drawable(
  // cô dâu ngồi sau: tà áo bay, thân, tay ôm chú rể
  `<path d="M112 176Q86 178 62 206 46 220 34 212 50 238 82 222 108 212 128 214L150 232 164 226 156 178z" fill="var(--card)"/><path d="M150 232l4 14 12-2-2-18" fill="var(--card)"/><path d="M152 246q8 4 18-1l-1 7H153z" fill="var(--accent)"/><path d="M116 124Q106 150 110 180H160Q156 148 146 124z" fill="var(--card)"/><path d="M124 122h15v7h-15z" fill="var(--card)" stroke-width="2"/>` +
    // chú rể: áo dài sẫm
    `<path d="M178 122Q164 148 164 182L176 190Q206 188 218 204L222 236H238L240 200Q236 178 212 172 216 142 206 122z" fill="var(--ink)"/><path d="M222 236h16l8 8q2 6-6 6H222z" fill="var(--card)"/><path d="M184 118h16v8h-16z" fill="var(--card)" stroke-width="2"/><path d="M203 130Q222 140 246 134" stroke="var(--bg)" stroke-width="15"/><path d="M203 130Q222 140 246 134" stroke-width="11"/><circle cx="249" cy="133" r="6" fill="var(--card)"/>` +
    `<path d="M134 136Q150 158 186 156" stroke-width="15"/><path d="M134 136Q150 158 186 156" stroke="var(--card)" stroke-width="10"/><circle cx="190" cy="155" r="6" fill="var(--card)"/>` +
    // đầu cô dâu + khăn vành
    `<path d="M108 88Q98 116 110 124 118 120 118 108z" fill="var(--ink)"/><circle cx="132" cy="94" r="27" fill="var(--card)"/><path d="M106 90Q112 74 134 72 152 72 158 88 160 62 133 62 106 62 106 90z" fill="var(--ink)"/><path d="M100 88Q94 50 130 46 166 46 164 82 152 62 130 64 110 66 100 88z" fill="var(--accent)"/><path d="M99 76Q106 56 130 54 154 54 163 70" stroke="var(--sun)" stroke-width="2"/>` +
    // đầu chú rể + khăn đóng
    `<circle cx="196" cy="90" r="28" fill="var(--card)"/><path d="M168 86Q164 54 196 52 228 52 224 82 210 72 196 72 180 74 168 86z" fill="var(--ink)"/><path d="M170 74Q184 60 222 70M174 64Q190 54 216 60" stroke="var(--grid)" stroke-width="2"/><path d="M168 88q-7 2-4 10 3 5 7 2" fill="var(--card)" stroke-width="2"/>`,
)}<g class="ol-face"><g stroke="none"><g fill="var(--blush)"><ellipse cx="126" cy="104" rx="6" ry="4"/><ellipse cx="150" cy="103" rx="5" ry="4"/><ellipse cx="192" cy="101" rx="6" ry="4"/><ellipse cx="216" cy="100" rx="5" ry="4"/></g><g fill="currentColor"><circle cx="203" cy="90" r="2.8"/><circle cx="217" cy="90" r="2.8"/></g></g><path d="M130 95q4-5 8 0M145 95q4-5 8 0M136 105q5 5 10 0M204 100q5 5 10-1" stroke-width="2.2"/></g><path d="M62 226Q50 240 40 246M62 226Q52 252 58 262" stroke-width="1.5"/><path d="M30 242l12-3 4 13-12 3zM52 260h13v13H52z" fill="var(--card)" stroke-width="2"/></g></svg>`;

const icon = (inner: string) => `<svg class="ol-ic" viewBox="0 0 80 64" ${OPEN} stroke-width="2.4">${inner}</svg>`;

/** Biểu tượng đầu mỗi "tiết học" theo loại sự kiện. */
export const EVENT_ICONS = {
  // ấm trà và chén
  gia_tien: icon(
    '<path d="M18 30Q14 54 34 56 54 54 50 30zM50 34q12-4 12 4-2 9-13 8M18 36Q8 34 6 24M20 30q14-9 28 0" fill="var(--sun)"/><circle cx="34" cy="21" r="3.5" fill="var(--accent)"/><path d="M60 48h16q0 10-8 10t-8-10z" fill="var(--card)"/><path d="M66 42q-3-4 0-7M71 42q-3-4 0-7" stroke-width="1.8"/>',
  ),
  // đôi nhẫn
  thanh_hon: icon(
    '<circle cx="31" cy="40" r="16"/><circle cx="50" cy="40" r="16"/><path d="M24 20l5-7h7l5 7-8 7z" fill="var(--sun)"/><path d="M20 12l-4-4M46 11l3-5M33 7V2" stroke="var(--accent)"/>',
  ),
  // bánh cưới
  tiec_cuoi: icon(
    '<path d="M14 40h52v18H14z" fill="var(--blush)"/><path d="M24 24h32v16H24z" fill="var(--card)"/><path d="M14 46q6.5 8 13 0 6.5 8 13 0 6.5 8 13 0 6.5 8 13 0M24 30q5 5 10.7 0 5 5 10.7 0 5 5 10.6 0M8 58h64"/><path d="M40 12C38 5 30 6 32 12 33 16 38 18 40 21 42 18 47 16 48 12 50 6 42 5 40 12z" fill="var(--accent)"/>',
  ),
  // bông hoa
  khac: icon(
    '<path d="M40 34q-14-4-12-14 9-6 12 4 3-10 12-4 2 10-12 14zM40 34V60M40 52q-12 0-14-10 12 0 14 10zM40 56q12 0 14-10-12 0-14 10z" fill="var(--leaf)"/>',
  ),
} as const;

/** Gạch chân bút đỏ dưới tiêu đề. */
export const UNDERLINE = `<svg class="ol-line" viewBox="0 0 160 14" ${OPEN} stroke-width="2.6"><path d="M4 7Q50 2 156 5 90 6 40 11 80 9 120 10"/></svg>`;

/** Trái tim nhỏ vẽ tay. */
export const HEART = `<svg class="ol-heart" viewBox="-20 -6 40 34" ${OPEN}>${heart(0, 0, 1)}</svg>`;

/** Phong bì kẹp vở – hộp mừng cưới. */
export const LETTER = `<svg viewBox="0 0 120 84" ${OPEN} stroke-width="2.6"><path d="M8 12Q60 8 112 11 114 44 111 76 60 80 9 77 6 44 8 12z" fill="var(--card)"/><path d="M9 13Q40 44 60 48 82 42 111 12M10 76L46 42M110 75L76 42"/>${heart(60, 38, 1)}</svg>`;
