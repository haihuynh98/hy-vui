/**
 * Trạng thái của một thiệp, lưu trong D1 (bảng `invitations`).
 * - `active`: đang hiển thị, Worker trả `sites/<mã>/index.html` từ R2.
 * - `pending_payment`: gói trả phí chưa nhận đủ tiền → trang chờ thanh toán.
 * - `expired`: hết hạn → trang mời gia hạn.
 */
export type InvitationStatus = 'active' | 'pending_payment' | 'expired';

export const INVITATION_STATUSES: readonly InvitationStatus[] = [
  'active',
  'pending_payment',
  'expired',
] as const;

export function isInvitationStatus(value: unknown): value is InvitationStatus {
  return typeof value === 'string' && (INVITATION_STATUSES as readonly string[]).includes(value);
}

/** Gói dịch vụ của thiệp. */
export type InvitationPlan = 'free' | 'paid';
