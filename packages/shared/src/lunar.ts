/**
 * Đổi ngày dương lịch → âm lịch Việt Nam.
 *
 * Thuật toán của Hồ Ngọc Đức ("Âm lịch Việt Nam", https://www.informatik.uni-leipzig.de/~duc/amlich/),
 * tính điểm sóc (trăng mới) và trung khí theo công thức thiên văn rút gọn, múi giờ UTC+7
 * (lịch Việt Nam từ 1968). Kết quả khớp lịch chính thức trong khoảng 1900–2100.
 *
 * Hàm thuần, chỉ dùng Math – chạy giống nhau ở Worker, trình duyệt và Node.
 */

export interface LunarDate {
  day: number;
  month: number;
  /** Năm âm lịch (số), ví dụ 2026 cho năm Bính Ngọ. */
  year: number;
  /** Tháng nhuận? */
  leap: boolean;
}

/** Múi giờ Việt Nam. */
const TZ = 7;
const PI = Math.PI;
const INT = Math.floor;

/** Số ngày Julius của một ngày dương lịch (lịch Gregory). */
export function jdFromDate(dd: number, mm: number, yy: number): number {
  const a = INT((14 - mm) / 12);
  const y = yy + 4800 - a;
  const m = mm + 12 * a - 3;
  let jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045;
  if (jd < 2299161) jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083;
  return jd;
}

/** Ngày (số ngày Julius, theo giờ địa phương) của điểm sóc thứ k tính từ 1/1/1900. */
function newMoonDay(k: number, tz: number): number {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  const dr = PI / 180;
  let jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
  C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr);
  C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
  C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
  C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
  C1 = C1 + 0.001 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  const deltat =
    T < -11
      ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
      : -0.000278 + 0.000265 * T + 0.000262 * T2;
  return INT(jd1 + C1 - deltat + 0.5 + tz / 24);
}

/** Cung hoàng đạo của mặt trời (0..11, mỗi cung 30°) lúc 0h ngày jdn giờ địa phương. */
function sunLongitude(jdn: number, tz: number): number {
  const T = (jdn - 2451545.5 - tz / 24) / 36525;
  const T2 = T * T;
  const dr = PI / 180;
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL = DL + (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.00029 * Math.sin(dr * 3 * M);
  let L = (L0 + DL) * dr;
  L = L - PI * 2 * INT(L / (PI * 2));
  return INT((L / PI) * 6);
}

/** Ngày bắt đầu tháng 11 âm lịch (tháng chứa Đông chí) của năm yy. */
function lunarMonth11(yy: number, tz: number): number {
  const off = jdFromDate(31, 12, yy) - 2415021;
  const k = INT(off / 29.530588853);
  let nm = newMoonDay(k, tz);
  if (sunLongitude(nm, tz) >= 9) nm = newMoonDay(k - 1, tz);
  return nm;
}

/** Vị trí tháng nhuận (tính từ tháng 11 âm năm trước) trong năm có 13 tháng. */
function leapMonthOffset(a11: number, tz: number): number {
  const k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let last: number;
  let i = 1;
  let arc = sunLongitude(newMoonDay(k + i, tz), tz);
  do {
    last = arc;
    i++;
    arc = sunLongitude(newMoonDay(k + i, tz), tz);
  } while (arc !== last && i < 14);
  return i - 1;
}

/**
 * Dương lịch → âm lịch (giờ Việt Nam). `month` 1..12, `dd` 1..31.
 * Trả `null` nếu ngày không hợp lệ hoặc ngoài khoảng 1900–2199.
 */
export function solarToLunar(dd: number, mm: number, yy: number): LunarDate | null {
  if (![dd, mm, yy].every(Number.isInteger) || yy < 1900 || yy > 2199 || mm < 1 || mm > 12 || dd < 1) return null;
  if (dd > new Date(Date.UTC(yy, mm, 0)).getUTCDate()) return null;
  const dayNumber = jdFromDate(dd, mm, yy);
  const k = INT((dayNumber - 2415021.076998695) / 29.530588853);
  let monthStart = newMoonDay(k + 1, TZ);
  if (monthStart > dayNumber) monthStart = newMoonDay(k, TZ);
  let a11 = lunarMonth11(yy, TZ);
  let b11 = a11;
  let lunarYear: number;
  if (a11 >= monthStart) {
    lunarYear = yy;
    a11 = lunarMonth11(yy - 1, TZ);
  } else {
    lunarYear = yy + 1;
    b11 = lunarMonth11(yy + 1, TZ);
  }
  const day = dayNumber - monthStart + 1;
  const diff = INT((monthStart - a11) / 29);
  let leap = false;
  let month = diff + 11;
  if (b11 - a11 > 365) {
    const leapDiff = leapMonthOffset(a11, TZ);
    if (diff >= leapDiff) {
      month = diff + 10;
      if (diff === leapDiff) leap = true;
    }
  }
  if (month > 12) month -= 12;
  if (month >= 11 && diff < 4) lunarYear -= 1;
  return { day, month, year: lunarYear, leap };
}

export const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'] as const;
export const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'] as const;

/** Can chi của năm âm lịch, ví dụ 2026 → "Bính Ngọ". */
export function canChiYear(lunarYear: number): string {
  return `${CAN[(((lunarYear + 6) % 10) + 10) % 10]} ${CHI[(((lunarYear + 8) % 12) + 12) % 12]}`;
}

/** Tên tháng âm lịch theo cách gọi thông dụng. */
export const LUNAR_MONTH_NAMES = [
  'Giêng',
  'Hai',
  'Ba',
  'Tư',
  'Năm',
  'Sáu',
  'Bảy',
  'Tám',
  'Chín',
  'Mười',
  'Mười Một',
  'Chạp',
] as const;

/** "09 tháng Chạp năm Bính Ngọ", "01 tháng Sáu nhuận năm Ất Tỵ". */
export function formatLunarDate(l: LunarDate): string {
  const dd = String(l.day).padStart(2, '0');
  return `${dd} tháng ${LUNAR_MONTH_NAMES[l.month - 1]}${l.leap ? ' nhuận' : ''} năm ${canChiYear(l.year)}`;
}

/**
 * Gợi ý ngày âm cho chuỗi ngày ISO (`YYYY-MM-DD…`, chỉ lấy phần ngày – hiểu là ngày theo giờ VN).
 * Trả `''` nếu không đọc được ngày.
 */
export function lunarTextFromIsoDate(iso: string | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '');
  if (!m) return '';
  const l = solarToLunar(Number(m[3]), Number(m[2]), Number(m[1]));
  return l ? formatLunarDate(l) : '';
}
