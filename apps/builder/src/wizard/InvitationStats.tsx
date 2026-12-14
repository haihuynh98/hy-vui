/**
 * Lượt xem thiệp cho chủ thiệp (bộ đếm nội bộ `GET /drafts/:code/stats`).
 * Hiện ở màn thiệp đã xuất bản / hết hạn (mở lại bằng link sửa thiệp).
 */
import { useCallback, useEffect, useState } from 'react';
import type { DraftAuth, StatsResponse } from '../lib/api';
import { api } from '../lib/api-instance';

const EVENT_LABELS: [string, string][] = [
  ['map_click', 'Mở chỉ đường'],
  ['calendar_add', 'Thêm vào lịch'],
  ['gift_qr_view', 'Xem QR mừng cưới'],
  ['account_copy', 'Sao chép số tài khoản'],
  ['gallery_open', 'Xem album ảnh'],
  ['music_play', 'Bật nhạc'],
  ['share_click', 'Chia sẻ thiệp'],
];

const nf = new Intl.NumberFormat('vi-VN');

function shortDay(day: string): string {
  const [, m, d] = day.split('-');
  return `${Number(d)}/${Number(m)}`;
}

export function InvitationStats({ auth }: { auth: DraftAuth }) {
  const [st, setSt] = useState<StatsResponse | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setSt(await api.stats(auth));
      setErr(null);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Lỗi mạng');
    } finally {
      setLoading(false);
    }
  }, [auth]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!st) {
    return (
      <section className="stats-box" aria-busy={loading}>
        <h2 className="stats-title">Lượt xem thiệp</h2>
        <p className="small muted">{err ? `Chưa tải được số liệu (${err}).` : 'Đang tải…'}</p>
      </section>
    );
  }

  const last14 = st.daily.slice(-14);
  const max = Math.max(1, ...last14.map((d) => d.views));
  const actions = EVENT_LABELS.map(([k, label]) => [label, st.events[k]?.count ?? 0] as const).filter(([, n]) => n > 0);

  return (
    <section className="stats-box">
      <div className="stats-head">
        <h2 className="stats-title">Lượt xem thiệp</h2>
        <button type="button" className="link-btn small" onClick={() => void load()} disabled={loading}>
          {loading ? 'Đang cập nhật…' : 'Cập nhật'}
        </button>
      </div>
      <div className="stats-kpis">
        <div>
          <b>{nf.format(st.views)}</b>
          <span>lượt xem</span>
        </div>
        <div>
          <b>{nf.format(st.visitors)}</b>
          <span>khách</span>
        </div>
        <div>
          <b>{nf.format(st.opens)}</b>
          <span>lượt mở thiệp</span>
        </div>
      </div>

      {last14.length > 0 ? (
        <div className="stats-chart" role="img" aria-label={`Lượt xem ${last14.length} ngày gần nhất`}>
          {last14.map((d) => (
            <div key={d.day} className="stats-bar" title={`${shortDay(d.day)}: ${d.views} lượt xem, ${d.visitors} khách`}>
              <span style={{ height: `${Math.max(4, (d.views / max) * 100)}%` }} />
              <small>{shortDay(d.day)}</small>
            </div>
          ))}
        </div>
      ) : (
        <p className="small muted">Chưa có ai xem. Gửi link cho bạn bè để bắt đầu nhé!</p>
      )}

      {actions.length > 0 && (
        <ul className="stats-actions">
          {actions.map(([label, n]) => (
            <li key={label}>
              <span>{label}</span>
              <b>{nf.format(n)}</b>
            </li>
          ))}
        </ul>
      )}
      <p className="stats-note">
        Số liệu tự đếm, đã lọc bot; “khách” cộng theo từng ngày. Mỗi khách tính tối đa 20 lượt/ngày.
      </p>
    </section>
  );
}
