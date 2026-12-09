/**
 * Trạng thái của một thiệp, lưu trong D1 (bảng `invitations`, cột `status`).
 * - `draft`: bản nháp đang soạn trong wizard (chưa publish).
 * - `building`: đã bấm publish, đang chờ Queue consumer sinh `sites/<mã>/index.html`.
 * - `active`: đang hiển thị, Worker trả `sites/<mã>/index.html` từ R2.
 * - `pending_payment`: gói trả phí chưa nhận đủ tiền → trang chờ thanh toán (giai đoạn 2).
 * - `expired`: hết hạn → trang mời gia hạn.
 * - `failed`: build lỗi (xem cột `build_error`); sửa dữ liệu rồi publish lại.
 */
export type InvitationStatus = 'draft' | 'building' | 'active' | 'pending_payment' | 'expired' | 'failed';

export const INVITATION_STATUSES: readonly InvitationStatus[] = [
  'draft',
  'building',
  'active',
  'pending_payment',
  'expired',
  'failed',
] as const;

export function isInvitationStatus(value: unknown): value is InvitationStatus {
  return typeof value === 'string' && (INVITATION_STATUSES as readonly string[]).includes(value);
}

/** Gói dịch vụ của thiệp. */
export type InvitationPlan = 'free' | 'paid';
