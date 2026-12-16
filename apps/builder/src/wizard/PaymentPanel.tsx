/**
 * Màn thanh toán gói trả phí: QR VietQR (nội dung CK = mã đơn) + thông tin chuyển khoản dạng chữ.
 * Hỏi trạng thái đơn ở backend của mình (`GET /orders/:code`) mỗi 3 giây khi tab đang hiện,
 * dừng khi đơn đã thanh toán / huỷ / quá hạn. Trạng thái "đã trả" chỉ đến từ webhook SePay phía server.
 */
import { useEffect, useState } from 'react';
import { formatVnd } from '@wedding/shared';
import { ApiError, type DraftAuth, type OrderView } from '../lib/api';
import { api } from '../lib/api-instance';
import { formatVnDateTime } from '../lib/text';
import { Alert, CopyButton } from '../components/ui';
import { trackBuilder } from '../lib/analytics';

const POLL_MS = 3000;

export function PaymentPanel({
  auth,
  initial,
  onPaid,
  onCancelled,
}: {
  auth: DraftAuth;
  initial: OrderView;
  /** Đơn đã đủ tiền (thiệp đang build hoặc đã chạy). */
  onPaid(order: OrderView): void;
  /** Đã huỷ đơn (thiệp mới quay lại bản nháp) – không truyền thì ẩn nút huỷ. */
  onCancelled?: () => void;
}) {
  const [order, setOrder] = useState<OrderView>(initial);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => setOrder(initial), [initial]);

  useEffect(() => {
    if (order.status !== 'pending') return;
    let stop = false;
    let t: ReturnType<typeof setTimeout>;
    const tick = async () => {
      if (document.visibilityState === 'visible') {
        try {
          const next = await api.orderStatus(order.code);
          if (stop) return;
          setOrder(next);
          if (next.status === 'paid') {
            trackBuilder('payment_success', { days: next.days, value: next.paidAmount });
            onPaid(next);
            return;
          }
          if (next.status !== 'pending') return;
        } catch {
          /* mạng chập chờn – thử lại lượt sau */
        }
      }
      if (!stop) t = setTimeout(tick, POLL_MS);
    };
    t = setTimeout(tick, POLL_MS);
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        clearTimeout(t);
        void tick();
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      stop = true;
      clearTimeout(t);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [order.code, order.status]); // eslint-disable-line react-hooks/exhaustive-deps

  const cancel = async () => {
    setBusy(true);
    setErr('');
    try {
      await api.cancelOrder(auth);
      onCancelled?.();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Không huỷ được, vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  };

  const p = order.payment;
  const total = order.days + order.bonusDays;

  if (order.status === 'paid') {
    return (
      <div className="pay-box">
        <Alert kind="success">
          Đã nhận {formatVnd(order.paidAmount)} – gói {total} ngày{order.bonusDays ? ` (tặng thêm ${order.bonusDays} ngày do chuyển dư)` : ''}. Cảm ơn bạn!
        </Alert>
      </div>
    );
  }

  if (order.status !== 'pending' || !p) {
    return (
      <div className="pay-box">
        <Alert kind="warn">
          <p>
            {order.status === 'cancelled'
              ? 'Đơn thanh toán này đã huỷ.'
              : order.status === 'expired'
                ? 'Đơn thanh toán đã quá hạn chuyển khoản.'
                : 'Chưa nhận được thông tin chuyển khoản.'}{' '}
            Nếu bạn đã chuyển tiền, hãy liên hệ Hỷ Vui kèm mã đơn <b>{order.code}</b> để được kích hoạt.
          </p>
        </Alert>
        {onCancelled && (
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={cancel}>
            Quay lại sửa thiệp và tạo đơn mới
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="pay-box">
      <div className="pay-head">
        <p className="eyebrow">Thanh toán gói {order.days} ngày</p>
        <p className="pay-amount">{formatVnd(p.amount)}</p>
        {order.paidAmount > 0 && (
          <p className="small">
            Đã nhận {formatVnd(order.paidAmount)} / {formatVnd(order.amount)} – còn thiếu <b>{formatVnd(order.remaining)}</b>. Quét mã dưới đây để chuyển nốt.
          </p>
        )}
      </div>
      <img className="pay-qr" src={p.qrUrl} alt={`Mã VietQR chuyển ${formatVnd(p.amount)}, nội dung ${p.memo}`} width={280} height={280} />
      <p className="small muted center">Mở app ngân hàng → Quét mã QR. Số tiền và nội dung đã điền sẵn.</p>

      <dl className="pay-info">
        <div>
          <dt>Ngân hàng</dt>
          <dd>{p.bank}</dd>
        </div>
        <div>
          <dt>Số tài khoản</dt>
          <dd>
            <b>{p.accountNumber}</b> <CopyButton text={p.accountNumber} label="Chép" />
          </dd>
        </div>
        {p.accountName && (
          <div>
            <dt>Chủ tài khoản</dt>
            <dd>{p.accountName}</dd>
          </div>
        )}
        <div>
          <dt>Số tiền</dt>
          <dd>
            <b>{formatVnd(p.amount)}</b> <CopyButton text={String(p.amount)} label="Chép" />
          </dd>
        </div>
        <div>
          <dt>Nội dung</dt>
          <dd>
            <b className="pay-memo">{p.memo}</b> <CopyButton text={p.memo} label="Chép" />
          </dd>
        </div>
      </dl>
      <Alert kind="warn">Giữ nguyên nội dung chuyển khoản <b>{p.memo}</b> để hệ thống tự nhận tiền và kích hoạt thiệp.</Alert>

      <div className="pay-wait" role="status">
        <span className="spinner" /> Đang chờ xác nhận chuyển khoản… Trang tự cập nhật sau khi tiền vào (thường dưới 1 phút).
      </div>
      <p className="small muted center">Hạn chuyển khoản: {formatVnDateTime(order.expiresAt)}</p>
      {err && <Alert kind="error">{err}</Alert>}
      {onCancelled && order.paidAmount === 0 && (
        <p className="center">
          <button type="button" className="link-btn small" disabled={busy} onClick={cancel}>
            Huỷ đơn, quay lại sửa thiệp
          </button>
        </p>
      )}
    </div>
  );
}
