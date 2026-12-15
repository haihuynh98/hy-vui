import { useEffect, useState } from 'react';
import { checkCustomSubdomain } from '@wedding/shared';
import type { ApiClient, DraftAuth, SubdomainCheckResponse } from '../lib/api';
import { SITE_DOMAIN } from '../lib/env';

/**
 * Ô đặt tên miền thiệp theo tên cô dâu chú rể (gói trả phí): gõ → chuẩn hoá ngay ở client,
 * hỏi API (debounce) xem còn trống không, kèm gợi ý từ tên trong bản nháp.
 * `onChange(slug)` khi tên hợp lệ và còn trống, `onChange(null)` khi chưa dùng được.
 */
export function SubdomainPicker({
  api,
  auth,
  initial,
  onChange,
}: {
  api: ApiClient;
  auth: DraftAuth | null;
  initial?: string;
  onChange(slug: string | null): void;
}) {
  const [name, setName] = useState(initial ?? '');
  const [res, setRes] = useState<SubdomainCheckResponse | null>(null);
  const [checking, setChecking] = useState(false);
  const local = name.trim() ? checkCustomSubdomain(name) : null;

  useEffect(() => {
    if (!auth) return;
    let alive = true;
    const t = setTimeout(
      () => {
        setChecking(true);
        api
          .checkSubdomain(auth, local?.ok ? local.slug : undefined)
          .then((r) => {
            if (!alive) return;
            setRes(r);
            if (!name.trim() && !initial && r.suggestions[0]) setName(r.suggestions[0]);
          })
          .catch(() => alive && setRes(null))
          .finally(() => alive && setChecking(false));
      },
      local ? 400 : 0,
    );
    return () => {
      alive = false;
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [api, auth?.code, local?.ok ? local.slug : '']);

  const available = !!local?.ok && res?.slug === local.slug && res.available === true;
  useEffect(() => onChange(available && local?.ok ? local.slug : null), [available, local?.ok ? local.slug : '']); // eslint-disable-line react-hooks/exhaustive-deps

  let status: { kind: 'ok' | 'err' | 'muted'; text: string } | null = null;
  if (local && !local.ok) status = { kind: 'err', text: local.message };
  else if (local?.ok && (checking || res?.slug !== local.slug)) status = { kind: 'muted', text: 'Đang kiểm tra…' };
  else if (local?.ok && res?.available === false) status = { kind: 'err', text: res.message ?? 'Tên miền chưa dùng được.' };
  else if (available) status = { kind: 'ok', text: 'Tên miền còn trống.' };

  const suggestions = (res?.suggestions ?? []).filter((s) => !local?.ok || s !== local.slug);

  return (
    <div className="subdomain-picker">
      <label className="field-label" htmlFor="subdomain">
        Tên miền thiệp
      </label>
      <div className="subdomain-input">
        <span className="muted">https://</span>
        <input
          id="subdomain"
          className="input"
          value={name}
          maxLength={60}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="minh-lan"
          aria-invalid={status?.kind === 'err' ? true : undefined}
          onChange={(e) => setName(e.target.value)}
        />
        <span className="muted">.{SITE_DOMAIN}</span>
      </div>
      {local?.ok && local.slug !== name.trim() ? (
        <p className="subdomain-hint">
          Sẽ dùng: <b>{local.slug}</b>.{SITE_DOMAIN}
        </p>
      ) : null}
      {status ? <p className={`subdomain-status is-${status.kind}`}>{status.text}</p> : null}
      {suggestions.length ? (
        <p className="subdomain-hint subdomain-sugs">
          <span>Gợi ý:</span>
          {suggestions.map((s) => (
            <button key={s} type="button" className="link-btn small subdomain-sug" onClick={() => setName(s)}>
              {s}
            </button>
          ))}
        </p>
      ) : null}
    </div>
  );
}
