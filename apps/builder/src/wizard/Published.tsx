/**
 * Màn sau khi bấm "Tạo thiệp online": poll `GET /drafts/:code/status` mỗi 2 giây khi `building`,
 * rồi hiện link thiệp, sao chép, chia sẻ, mã QR và ngày hết hạn.
 */
import { useEffect, useRef, useState } from 'react';
import { formatVnd } from '@wedding/shared';
import { ApiError, type DraftAuth, type OrderView, type PlansResponse, type StatusResponse } from '../lib/api';
import { api } from '../lib/api-instance';
import { invitationUrl } from '../lib/env';
import { navigate } from '../lib/router';
import { clearDraftAuth, loadDraftAuth } from '../lib/storage';
import { formatVnDateTime } from '../lib/text';
import { QrCode, downloadQrPng } from '../components/QrCode';
import { SiteFooter, SiteHeader } from '../components/SiteHeader';
import { Alert, CopyButton, copyText } from '../components/ui';
import { AdBanner } from '../components/AdBanner';
import { ADS, READY_BANNER_SLOT } from '../lib/ads';
import { InvitationStats } from './InvitationStats';
import { PaymentPanel } from './PaymentPanel';
import { ShareCards } from './ShareCards';

const POLL_MS = 2000;
const POLL_TIMEOUT_MS = 3 * 60_000;

export function PublishedView({ auth, initial }: { auth: DraftAuth; initial: StatusResponse }) {
  const [st, setSt] = useState<StatusResponse>(initial);
  const [pollError, setPollError] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [shareMsg, setShareMsg] = useState('');
  const qrRef = useRef<HTMLDivElement>(null);
  const [order, setOrder] = useState<OrderView | null>(initial.order ?? null);
  const [orderErr, setOrderErr] = useState('');

  // Thiệp gói trả phí đang chờ thanh toán: lấy đơn (nếu chưa có từ lần publish).
  useEffect(() => {
    if (st.status !== 'pending_payment' || order) return;
    api.draftOrder(auth).then(setOrder, (e: unknown) => setOrderErr(e instanceof Error ? e.message : 'Không tải được đơn.'));
  }, [st.status, order, auth]);

  const onPaid = (o: OrderView) => {
    const inv = o.invitation;
    if (inv && inv.status !== 'pending_payment') {
      setSt({ status: inv.status, plan: 'paid', publishedUrl: inv.publishedUrl, expiresAt: inv.expiresAt });
    } else {
      api.status(auth).then(setSt, () => {});
    }
  };

  useEffect(() => {
    if (st.status !== 'building') return;
    const started = Date.now();
    let stop = false;
    let t: ReturnType<typeof setTimeout>;
    const tick = async () => {
      try {
        const next = await api.status(auth);
        if (stop) return;
        setPollError(null);
        if (next.status !== 'building') {
          setSt(next);
          return;
        }
      } catch (e) {
        if (stop) return;
        setPollError(e instanceof Error ? e.message : 'Lỗi mạng');
      }
      if (Date.now() - started > POLL_TIMEOUT_MS) return setTimedOut(true);
      t = setTimeout(tick, POLL_MS);
    };
    t = setTimeout(tick, POLL_MS);
    return () => {
      stop = true;
      clearTimeout(t);
    };
  }, [st.status, auth]);

  useEffect(() => {
    // Thiệp đã xuất bản: lần sau vào /tao bắt đầu thiệp mới.
    if (st.status === 'active' && loadDraftAuth()?.code === auth.code) clearDraftAuth();
  }, [st.status, auth.code]);

  const url = st.publishedUrl || invitationUrl(auth.code);

  const share = async () => {
    const data = { title: 'Thiệp cưới', text: 'Trân trọng mời bạn tới dự lễ cưới của chúng mình 💌', url };
    if (navigator.share) {
      try {
        await navigator.share(data);
        return;
      } catch (e) {
        if ((e as Error).name === 'AbortError') return;
      }
    }
    setShareMsg((await copyText(url)) ? 'Đã sao chép link – dán vào Zalo, Messenger để gửi.' : 'Hãy sao chép link ở trên để gửi.');
  };

  const reopenDraft = () => {
    const target = `/edit/${auth.code}#${auth.editToken}`;
    if (window.location.pathname === `/edit/${auth.code}`) window.location.reload();
    else navigate(target);
  };

  let content;
  if (st.status === 'pending_payment') {
    content = (
      <div className="success">
        <h1 className="display">Thanh toán để hiển thị thiệp</h1>
        <p className="muted">Thiệp đã lưu. Chuyển khoản theo mã dưới đây, thiệp sẽ tự hiển thị ngay khi nhận được tiền.</p>
        {order ? (
          <PaymentPanel auth={auth} initial={order} onPaid={onPaid} onCancelled={reopenDraft} />
        ) : orderErr ? (
          <Alert kind="error">{orderErr}</Alert>
        ) : (
          <p className="muted">
            <span className="spinner" /> Đang tải thông tin thanh toán…
          </p>
        )}
        <p className="small muted">
          Lưu lại link sửa thiệp để quay lại trang này bất cứ lúc nào.{' '}
          <CopyButton text={`${window.location.origin}/edit/${auth.code}#${auth.editToken}`} label="Chép link sửa thiệp" className="link-btn small" />
        </p>
      </div>
    );
  } else if (st.status === 'building') {
    content = (
      <div className="publish-wait">
        <div className="big-spinner" aria-hidden="true" />
        <h1 className="display">Đang dựng thiệp của bạn…</h1>
        <p className="muted">Thường mất vài giây. Đừng đóng trang này.</p>
        {pollError && <p className="small text-error">Mất kết nối, đang thử lại… ({pollError})</p>}
        {timedOut && (
          <Alert kind="warn">
            <p>
              Lâu hơn bình thường. Bạn có thể mở lại link sửa thiệp sau ít phút để xem trạng thái.{' '}
              <button type="button" className="link-btn" onClick={() => window.location.reload()}>
                Tải lại
              </button>
            </p>
          </Alert>
        )}
      </div>
    );
  } else if (st.status === 'active') {
    content = (
      <div className="success">
        <p className="eyebrow">Chúc mừng hai bạn!</p>
        <h1 className="display">Thiệp đã sẵn sàng</h1>
        <p className="muted">Gửi link dưới đây cho bạn bè, người thân qua Zalo, Messenger hoặc tin nhắn.</p>
        <div className="link-box">
          <a href={url} target="_blank" rel="noopener" className="link-url">
            {url.replace(/^https:\/\//, '')}
          </a>
          <div className="link-actions">
            <CopyButton text={url} label="Sao chép link" className="btn btn-ghost" />
            <button type="button" className="btn btn-primary" onClick={share}>
              Chia sẻ
            </button>
          </div>
          {shareMsg && <p className="small muted">{shareMsg}</p>}
        </div>
        <div className="qr-box" ref={qrRef}>
          <QrCode text={url} size={196} label={`Mã QR mở thiệp ${url}`} />
          <div>
            <p className="small">Mã QR mở thiệp – in lên thiệp giấy hoặc gửi kèm.</p>
            <button
              type="button"
              className="link-btn small"
              onClick={() => {
                const svg = qrRef.current?.querySelector('svg');
                if (svg) downloadQrPng(svg, `thiep-${auth.code}-qr.png`);
              }}
            >
              Tải ảnh QR
            </button>
          </div>
        </div>
        {st.expiresAt && (
          <p className="expiry">
            {st.plan === 'paid' ? 'Gói trả phí' : 'Gói miễn phí'} · hiển thị đến <b>{formatVnDateTime(st.expiresAt)}</b>
          </p>
        )}
        <RenewBox auth={auth} plan={st.plan} onPaid={onPaid} />
        <ShareCards auth={auth} url={url} expiresAt={st.expiresAt} />
        {ADS.readyBanner && <AdBanner slot={READY_BANNER_SLOT} />}
        <InvitationStats auth={auth} />
        <div className="success-actions">
          <a href={url} target="_blank" rel="noopener" className="btn btn-ghost">
            Mở thiệp
          </a>
          <button type="button" className="btn btn-ghost" onClick={() => navigate('/tao')}>
            Tạo thiệp khác
          </button>
        </div>
      </div>
    );
  } else if (st.status === 'expired') {
    content = (
      <div className="success">
        <h1 className="display">Thiệp đã hết hạn</h1>
        <p className="muted">Thiệp {url.replace(/^https:\/\//, '')} đã hết thời gian hiển thị. Gia hạn để mở lại, link giữ nguyên.</p>
        <RenewBox auth={auth} plan={st.plan} onPaid={onPaid} expired />
        <InvitationStats auth={auth} />
      </div>
    );
  } else {
    content = (
      <div className="success">
        <h1 className="display">Chưa tạo được thiệp</h1>
        <p className="muted">Có lỗi khi dựng thiệp. Dữ liệu của bạn vẫn còn – hãy mở lại bản nháp và thử lại.</p>
        <button type="button" className="btn btn-primary" onClick={reopenDraft}>
          Mở lại bản nháp
        </button>
      </div>
    );
  }

  return (
    <>
      <SiteHeader />
      <main className="narrow center-page">{content}</main>
      <SiteFooter />
    </>
  );
}

/**
 * Gia hạn / nâng cấp (bỏ quảng cáo) thiệp đã publish: chọn số ngày → đơn → QR. Link thiệp giữ nguyên,
 * số ngày cộng vào hạn hiện tại (hoặc từ hôm nay nếu đã hết hạn). Chỉ hiện khi gói trả phí đã mở bán.
 */
function RenewBox({
  auth,
  plan,
  expired,
  onPaid,
}: {
  auth: DraftAuth;
  plan?: string;
  expired?: boolean;
  onPaid(o: OrderView): void;
}) {
  const [plans, setPlans] = useState<PlansResponse | null>(null);
  const [days, setDays] = useState(30);
  const [order, setOrder] = useState<OrderView | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [open, setOpen] = useState(!!expired);

  useEffect(() => {
    api.plans().then(setPlans, () => {});
    // Đơn gia hạn đang chờ (mở lại trang giữa chừng).
    api.draftOrder(auth).then(
      (o) => {
        if (o.kind === 'renew' && o.status === 'pending') {
          setOrder(o);
          setOpen(true);
        }
      },
      () => {},
    );
  }, [auth]);

  if (!plans?.paidOpen) return null;

  const create = async () => {
    setBusy(true);
    setErr('');
    try {
      setOrder(await api.renew(auth, days));
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : 'Không tạo được đơn, vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <p>
        <button type="button" className="btn btn-ghost" onClick={() => setOpen(true)}>
          {plan === 'paid' ? 'Gia hạn thiệp' : 'Nâng cấp: bỏ quảng cáo & thêm ngày'}
        </button>
      </p>
    );
  }

  return (
    <section className="card renew-box">
      <h2 className="card-title">{plan === 'paid' ? 'Gia hạn thiệp' : 'Nâng cấp gói trả phí'}</h2>
      {order ? (
        <PaymentPanel
          auth={auth}
          initial={order}
          onPaid={(o) => {
            onPaid(o);
            setTimeout(() => {
              setOrder(null);
              setOpen(false);
            }, 4000);
          }}
        />
      ) : (
        <>
          <p className="field-hint">Không quảng cáo, giữ nguyên link. Số ngày được cộng vào hạn hiện tại.</p>
          <div className="days-pick" role="radiogroup" aria-label="Số ngày">
            {plans.packages.map((p) => (
              <label key={p.days} className={`chip-radio${days === p.days ? ' is-active' : ''}`}>
                <input type="radio" name="renew-days" checked={days === p.days} onChange={() => setDays(p.days)} />
                <span>
                  <b>{p.days} ngày</b>
                  <span className="small muted block">{formatVnd(p.price)}</span>
                </span>
              </label>
            ))}
          </div>
          {err && <Alert kind="error">{err}</Alert>}
          <button type="button" className="btn btn-primary btn-block" disabled={busy} onClick={create}>
            {busy ? 'Đang tạo đơn…' : `Thanh toán ${formatVnd(plans.packages.find((p) => p.days === days)?.price ?? 0)}`}
          </button>
        </>
      )}
    </section>
  );
}
