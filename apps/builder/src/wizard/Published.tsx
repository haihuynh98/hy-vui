/**
 * Màn sau khi bấm "Tạo thiệp online": poll `GET /drafts/:code/status` mỗi 2 giây khi `building`,
 * rồi hiện link thiệp, sao chép, chia sẻ, mã QR và ngày hết hạn.
 */
import { useEffect, useRef, useState } from 'react';
import type { DraftAuth, StatusResponse } from '../lib/api';
import { api } from '../lib/api-instance';
import { invitationUrl } from '../lib/env';
import { navigate } from '../lib/router';
import { clearDraftAuth, loadDraftAuth } from '../lib/storage';
import { formatVnDateTime } from '../lib/text';
import { QrCode, downloadQrPng } from '../components/QrCode';
import { SiteFooter, SiteHeader } from '../components/SiteHeader';
import { Alert, CopyButton, copyText } from '../components/ui';
import { InvitationStats } from './InvitationStats';
import { ShareCards } from './ShareCards';

const POLL_MS = 2000;
const POLL_TIMEOUT_MS = 3 * 60_000;

export function PublishedView({ auth, initial }: { auth: DraftAuth; initial: StatusResponse }) {
  const [st, setSt] = useState<StatusResponse>(initial);
  const [pollError, setPollError] = useState<string | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [shareMsg, setShareMsg] = useState('');
  const qrRef = useRef<HTMLDivElement>(null);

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

  let content;
  if (st.status === 'building') {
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
            Gói miễn phí · hiển thị đến <b>{formatVnDateTime(st.expiresAt)}</b>
          </p>
        )}
        <ShareCards auth={auth} url={url} expiresAt={st.expiresAt} />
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
        <p className="muted">Thiệp {url.replace(/^https:\/\//, '')} đã hết thời gian hiển thị. Tính năng gia hạn sẽ có ở bản sau.</p>
        <InvitationStats auth={auth} />
      </div>
    );
  } else {
    content = (
      <div className="success">
        <h1 className="display">Chưa tạo được thiệp</h1>
        <p className="muted">Có lỗi khi dựng thiệp. Dữ liệu của bạn vẫn còn – hãy mở lại bản nháp và thử lại.</p>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            const target = `/edit/${auth.code}#${auth.editToken}`;
            if (window.location.pathname === `/edit/${auth.code}`) window.location.reload();
            else navigate(target);
          }}
        >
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
