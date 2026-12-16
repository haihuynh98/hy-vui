/**
 * Bảng giá gói trả phí (dùng chung builder + API, API là nguồn sự thật khi tạo đơn).
 * Giá gốc 1.000 đ/ngày; gói dài có thể giảm giá. Tiền luôn là số nguyên VND.
 */

/** Giá mỗi ngày (VND) – dùng để quy tiền chuyển dư ra ngày. */
export const PRICE_PER_DAY = 1000;

export interface PaidPackage {
  days: number;
  /** Giá (VND). */
  price: number;
}

/** Các gói bán. Đổi giá ở đây (builder + API cùng đọc). */
export const PAID_PACKAGES: readonly PaidPackage[] = [
  { days: 30, price: 30_000 },
  { days: 60, price: 60_000 },
  { days: 90, price: 90_000 },
  { days: 180, price: 180_000 },
  { days: 365, price: 250_000 },
];

export function findPackage(days: unknown): PaidPackage | undefined {
  return PAID_PACKAGES.find((p) => p.days === days);
}

/**
 * Mã thanh toán = tiền tố + 8 ký tự [A-Z0-9] (bỏ ký tự dễ nhầm 0/O, 1/I/L).
 * Phải khớp cấu trúc mã thanh toán khai báo trong my.sepay.vn: tiền tố `HV`, kiểu "Số và chữ", độ dài 8–8.
 */
export const ORDER_CODE_PREFIX = 'HV';
export const ORDER_CODE_SUFFIX_LENGTH = 8;
export const ORDER_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const ORDER_CODE_RE = /^HV[A-Z0-9]{8}$/;

/** Định dạng tiền: 30000 → "30.000 đ". */
export function formatVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString('vi-VN').replace(/,/g, '.')} đ`;
}
