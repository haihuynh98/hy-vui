import { useEffect, useMemo, useState } from 'react';
import { PAID_PACKAGES, formatVnd, suggestCustomSubdomains, validateInvitationData } from '@wedding/shared';
import { OG_HEIGHT, OG_WIDTH } from '@wedding/templates';
import { ApiError, mediaNameFromUrl, withRetry, type DraftAuth, type PlansResponse, type StatusResponse } from '../../lib/api';
import { ogFileName, renderOgJpeg } from '../../lib/og';
import { Link } from '../../lib/router';
import { isEmail } from '../../lib/text';
import { useTurnstile } from '../../lib/turnstile';
import { Alert, Field } from '../../components/ui';
import { useWizard } from '../context';
import { humanizeValidationError, STEPS, toDraftPayload, toPreviewData, type StepIndex } from '../state';
import { useUploads } from '../uploads';
import { trackBuilder } from '../../lib/analytics';
import { SITE_DOMAIN } from '../../lib/env';
import { SubdomainPicker } from '../SubdomainPicker';
import { ADS, loadAdSense } from '../../lib/ads';

/**
 * Gói trả phí mở bán khi API trả `GET /plans` → `paidOpen: true` (biến `PAID_PLAN_OPEN` + tài khoản nhận
 * tiền ở songhy-api). Khi mở: thẻ "Trả phí" chọn được, chọn số ngày, đặt tên miền theo tên cô dâu chú rể.
 */
function usePlans(api: ReturnType<typeof useWizard>['api']): PlansResponse | null {
  const [plans, setPlans] = useState<PlansResponse | null>(null);
  useEffect(() => {
    let cancelled = false;
    api.plans().then(
      (p) => !cancelled && setPlans(p),
      () => {},
    );
    return () => {
      cancelled = true;
    };
  }, [api]);
  return plans;
}

/** Kiểm tra trước ở client bằng chính validator của server (trường hệ thống điền tạm). */
function clientErrors(data: ReturnType<typeof toDraftPayload>, code: string) {
  const r = validateInvitationData({
    ...data,
    plan: 'free',
    expiresAt: new Date(Date.now() + 10 * 86400_000).toISOString(),
    invitationCode: code || 'xem-truoc',
  });
  return r.ok ? [] : r.errors.map(humanizeValidationError);
}

/** Lỗi API → danh sách lỗi theo bước (nếu server trả `details` là mảng lỗi validate). */
function apiErrorList(e: unknown): { step?: StepIndex; text: string }[] {
  if (e instanceof ApiError) {
    const details = e.details as unknown;
    const list = Array.isArray(details)
      ? details
      : details && typeof details === 'object' && Array.isArray((details as { errors?: unknown }).errors)
        ? ((details as { errors: unknown[] }).errors)
        : null;
    if (list && list.every((x) => typeof x === 'string')) {
      return [{ text: e.message }, ...(list as string[]).map(humanizeValidationError)];
    }
    return [{ text: e.message }];
  }
  return [{ text: e instanceof Error ? e.message : 'Lỗi không xác định' }];
}

export function StepFinish({
  initialEmail,
  initialVerified,
  onPublished,
}: {
  initialEmail?: string;
  initialVerified: boolean;
  onPublished(st: StatusResponse): void;
}) {
  const { state, dispatch, api, ensureDraft, flushSave, applyAndSave, auth } = useWizard();
  const getTurnstile = useTurnstile();
  const uploads = useUploads();
  const uploading = uploads.some((x) => x.status === 'queued' || x.status === 'compressing' || x.status === 'uploading');

  const subdomainExample = useMemo(
    () => suggestCustomSubdomains(state.data.couple)[0] ?? 'minh-lan',
    [state.data.couple],
  );
  const plans = usePlans(api);
  const PAID_PLAN_OPEN = plans?.paidOpen ?? false;
  const packages = plans?.packages ?? PAID_PACKAGES;
  const [plan, setPlan] = useState<'free' | 'paid'>('free');
  const [days, setDays] = useState(30);
  const [subdomain, setSubdomain] = useState<string | null>(null);

  const issues = useMemo(() => clientErrors(toDraftPayload(state.data), auth?.code ?? ''), [state.data, auth?.code]);

  const [email, setEmail] = useState(initialEmail ?? '');
  const [verifiedEmail, setVerifiedEmail] = useState(initialVerified && initialEmail ? initialEmail : '');
  const [otpSentTo, setOtpSentTo] = useState('');
  const [otp, setOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [busy, setBusy] = useState<'' | 'otp' | 'verify' | 'publish'>('');
  const [err, setErr] = useState<{ step?: StepIndex; text: string }[]>([]);
  const [info, setInfo] = useState('');
  const [consent, setConsent] = useState(false);
  /** Vị trí quảng cáo 1: thiệp free đã gửi tạo → chờ khách bấm link thật sang màn "Thiệp đã sẵn sàng". */
  const [handoff, setHandoff] = useState<DraftAuth | null>(null);

  // Nạp AdSense sớm ở bước cuối để Google kịp chuẩn bị quảng cáo toàn màn hình (vignette).
  useEffect(() => {
    if (ADS.vignetteAfterPublish) loadAdSense();
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const verified = !!verifiedEmail && verifiedEmail === email.trim().toLowerCase();

  const sendOtp = async () => {
    const e = email.trim().toLowerCase();
    if (!isEmail(e)) return setErr([{ text: 'Email chưa đúng định dạng.' }]);
    setBusy('otp');
    setErr([]);
    setInfo('');
    try {
      const a = await ensureDraft();
      const token = await getTurnstile();
      await api.sendOtp(a, e, token);
      trackBuilder('otp_send');
      setOtpSentTo(e);
      setOtp('');
      setCooldown(60);
      setInfo(`Đã gửi mã 6 số tới ${e}. Mã có hiệu lực 10 phút – kiểm tra cả hộp thư Spam/Quảng cáo.`);
    } catch (x) {
      setErr(apiErrorList(x));
    } finally {
      setBusy('');
    }
  };

  const verifyOtp = async (code = otp) => {
    if (!/^\d{6}$/.test(code)) return setErr([{ text: 'Mã xác minh gồm 6 chữ số.' }]);
    setBusy('verify');
    setErr([]);
    try {
      const a = await ensureDraft();
      await api.verifyOtp(a, otpSentTo, code);
      trackBuilder('otp_verified');
      setVerifiedEmail(otpSentTo);
      setEmail(otpSentTo);
      setInfo('');
    } catch (x) {
      setErr(apiErrorList(x));
    } finally {
      setBusy('');
    }
  };

  /**
   * Vẽ ảnh chia sẻ 1200×630 theo mẫu + bảng màu hiện tại, upload `og-<hash>.jpg`, gắn vào
   * `data.media.og` và lưu bản nháp. Lỗi ở đây KHÔNG chặn publish (thiệp dùng ảnh cưới chính).
   */
  const attachOgImage = async (a: DraftAuth) => {
    const d = state.data;
    const blob = await renderOgJpeg(toPreviewData(d, { code: a.code }));
    const name = await ogFileName(blob);
    const old = d.media.og?.url;
    if (old && mediaNameFromUrl(old) === name) return;
    const res = await withRetry(() => api.uploadMedia(a, name, blob, 'image/jpeg', () => {}));
    const groom = d.couple.groom.shortName.trim() || d.couple.groom.fullName.trim();
    const bride = d.couple.bride.shortName.trim() || d.couple.bride.fullName.trim();
    await applyAndSave({
      type: 'setOg',
      image: { key: res.key, url: res.url, width: OG_WIDTH, height: OG_HEIGHT, alt: `Thiệp cưới ${groom} & ${bride}` },
    });
    const oldName = old ? mediaNameFromUrl(old) : null;
    if (oldName && oldName !== name) api.deleteMedia(a, oldName).catch(() => {});
  };

  const publish = async () => {
    setBusy('publish');
    setErr([]);
    try {
      const a = await ensureDraft();
      await flushSave();
      try {
        await attachOgImage(a);
      } catch (e) {
        console.warn('Không tạo được ảnh chia sẻ, dùng ảnh cưới chính:', e);
      }
      const token = await getTurnstile();
      if (plan === 'paid' && PAID_PLAN_OPEN) {
        const st = await api.publishPaid(a, days, subdomain, token);
        trackBuilder('begin_checkout', { plan: 'paid', days, value: st.order?.amount ?? 0, currency: 'VND' });
        onPublished(st);
        return;
      }
      const st = await api.publish(a, 'free', token);
      trackBuilder('invitation_publish', { plan: 'free' });
      if (ADS.vignetteAfterPublish && import.meta.env.PROD) {
        // Link thật (tải lại trang) để Google có thể chèn quảng cáo toàn màn hình giữa hai trang.
        setHandoff(a);
        setBusy('');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      onPublished(st);
    } catch (x) {
      setErr(apiErrorList(x));
      setBusy('');
    }
  };

  const goto = (step: StepIndex) => {
    dispatch({ type: 'goto', step });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const canPublish = issues.length === 0 && verified && consent && !uploading && busy === '';

  if (handoff) {
    return (
      <div className="stack">
        <section className="card center">
          <h2 className="card-title">Đang tạo thiệp của bạn…</h2>
          <p className="muted">Thông tin đã được gửi. Thiệp sẽ sẵn sàng sau vài giây.</p>
          {/* <a> thường, KHÔNG dùng <Link>: cần tải lại trang. Không kèm #mã bí mật (đã lưu trên máy). */}
          <a href={`/edit/${handoff.code}`} className="btn btn-primary">
            Xem thiệp của bạn
          </a>
        </section>
      </div>
    );
  }

  return (
    <div className="stack">
      {issues.length > 0 ? (
        <Alert kind="warn">
          <p>
            <b>Còn {issues.length} mục cần bổ sung trước khi tạo thiệp:</b>
          </p>
          <ul className="issue-list">
            {issues.map((x, i) => (
              <li key={i}>
                {x.text}{' '}
                <button type="button" className="link-btn" onClick={() => goto(x.step)}>
                  Sửa ở bước “{STEPS[x.step]!.short}”
                </button>
              </li>
            ))}
          </ul>
        </Alert>
      ) : (
        <Alert kind="success">Thông tin thiệp đã đầy đủ. Xem lại bản xem trước rồi hoàn tất các bước dưới đây.</Alert>
      )}

      <section className="card">
        <h2 className="card-title">1. Chọn gói</h2>
        <div className="plan-pick" role="radiogroup" aria-label="Gói">
          <label className={`radio-card${plan === 'free' ? ' is-active' : ''}`}>
            <input type="radio" name="plan" checked={plan === 'free'} onChange={() => setPlan('free')} />
            <span>
              <span className="block">
                <b>Miễn phí</b> · 10 ngày
              </span>
              <span className="muted small">Đầy đủ tính năng, có hiển thị quảng cáo.</span>
            </span>
          </label>
          <label className={`radio-card${PAID_PLAN_OPEN ? (plan === 'paid' ? ' is-active' : '') : ' is-disabled'}`}>
            <input
              type="radio"
              name="plan"
              disabled={!PAID_PLAN_OPEN}
              checked={plan === 'paid'}
              onChange={() => setPlan('paid')}
            />
            <span>
              <span className="block">
                <b>Trả phí</b> · 1.000 đ/ngày {PAID_PLAN_OPEN ? null : <span className="badge">Sắp có</span>}
              </span>
              <span className="muted small">
                Không quảng cáo, chọn số ngày (gợi ý từ 30 ngày). Tên miền theo tên cô dâu chú rể:{' '}
                <b>{subdomainExample}</b>.{SITE_DOMAIN}
              </span>
            </span>
          </label>
        </div>
        {PAID_PLAN_OPEN && plan === 'paid' ? (
          <>
            <div className="days-pick" role="radiogroup" aria-label="Số ngày hiển thị">
              {packages.map((p) => (
                <label key={p.days} className={`chip-radio${days === p.days ? ' is-active' : ''}`}>
                  <input type="radio" name="days" checked={days === p.days} onChange={() => setDays(p.days)} />
                  <span>
                    <b>{p.days} ngày</b>
                    <span className="small muted block">{formatVnd(p.price)}</span>
                  </span>
                </label>
              ))}
            </div>
            <p className="field-hint">
              Thanh toán bằng chuyển khoản (quét mã VietQR) ở bước sau. Thiệp hiển thị ngay khi nhận được tiền. Chuyển dư được
              cộng thêm ngày (1.000 đ/ngày).
            </p>
            <SubdomainPicker api={api} auth={auth} onChange={setSubdomain} />
          </>
        ) : null}
      </section>

      <section className="card">
        <h2 className="card-title">2. Xác minh email</h2>
        <p className="field-hint">Dùng để xác minh người tạo thiệp và nhận link quản lý. Không hiển thị trên thiệp.</p>
        {verified ? (
          <p className="verified">
            ✓ Đã xác minh <b>{verifiedEmail}</b>{' '}
            <button
              type="button"
              className="link-btn small"
              onClick={() => {
                setVerifiedEmail('');
                setOtpSentTo('');
              }}
            >
              Đổi email
            </button>
          </p>
        ) : (
          <>
            <Field label="Email" required htmlFor="email">
              <div className="copy-row">
                <input
                  id="email"
                  className="input"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={email}
                  placeholder="ban@vidu.com"
                  onChange={(e) => setEmail(e.target.value)}
                />
                <button type="button" className="btn btn-ghost" disabled={busy !== '' || cooldown > 0 || !email} onClick={sendOtp}>
                  {busy === 'otp' ? 'Đang gửi…' : cooldown > 0 ? `Gửi lại (${cooldown}s)` : otpSentTo ? 'Gửi lại mã' : 'Gửi mã'}
                </button>
              </div>
            </Field>
            {otpSentTo && (
              <Field label="Mã xác minh 6 số" required htmlFor="otp">
                <div className="copy-row">
                  <input
                    id="otp"
                    className="input otp-input"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={otp}
                    placeholder="••••••"
                    onChange={(e) => {
                      const v = e.target.value.replace(/\D/g, '').slice(0, 6);
                      setOtp(v);
                      if (v.length === 6) void verifyOtp(v);
                    }}
                  />
                  <button type="button" className="btn btn-ghost" disabled={busy !== '' || otp.length !== 6} onClick={() => verifyOtp()}>
                    {busy === 'verify' ? 'Đang kiểm tra…' : 'Xác minh'}
                  </button>
                </div>
              </Field>
            )}
          </>
        )}
        {info && <p className="field-hint">{info}</p>}
      </section>

      <section className="card">
        <h2 className="card-title">3. Đồng ý & tạo thiệp</h2>
        <label className="check">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>
            Tôi đồng ý với{' '}
            <Link href="/chinh-sach" target="_blank" rel="noopener">
              chính sách quyền riêng tư
            </Link>{' '}
            và xác nhận có quyền đăng tải thông tin, hình ảnh trên thiệp. Dữ liệu sẽ tự xoá khoảng 30 ngày sau khi thiệp hết hạn.
          </span>
        </label>
        {err.length > 0 && (
          <Alert kind="error" onClose={() => setErr([])}>
            <ul className="issue-list">
              {err.map((x, i) => (
                <li key={i}>
                  {x.text}{' '}
                  {x.step !== undefined && x.step < 6 && (
                    <button type="button" className="link-btn" onClick={() => goto(x.step!)}>
                      Sửa ở bước “{STEPS[x.step]!.short}”
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </Alert>
        )}
        {uploading && <p className="field-hint">Đang tải ảnh/nhạc lên, đợi xong rồi tạo thiệp nhé.</p>}
        <button type="button" className="btn btn-primary btn-lg btn-block" disabled={!canPublish} onClick={publish}>
          {busy === 'publish'
            ? 'Đang gửi…'
            : plan === 'paid' && PAID_PLAN_OPEN
              ? `Tạo thiệp & thanh toán ${formatVnd(packages.find((p) => p.days === days)?.price ?? 0)}`
              : 'Tạo thiệp online'}
        </button>
        {!canPublish && busy === '' && (
          <p className="field-hint center">
            {issues.length ? 'Bổ sung các mục còn thiếu ở trên.' : !verified ? 'Xác minh email để tiếp tục.' : !consent ? 'Tick đồng ý để tiếp tục.' : ''}
          </p>
        )}
      </section>
    </div>
  );
}
