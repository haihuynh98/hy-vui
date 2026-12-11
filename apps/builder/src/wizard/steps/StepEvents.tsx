import { EVENT_KINDS, EVENT_KIND_LABELS, INVITATION_LIMITS, isHttpsUrl, type EventKind, type WeddingEvent } from '@wedding/shared';
import { Field, TextField } from '../../components/ui';
import { isoToLocalInput, localInputToIso } from '../../lib/text';
import { useWizard } from '../context';

const L = INVITATION_LIMITS;

function EventCard({ ev, index, count }: { ev: WeddingEvent; index: number; count: number }) {
  const { dispatch } = useWizard();
  const patch = (p: Partial<Omit<WeddingEvent, 'id'>>) => dispatch({ type: 'updateEvent', id: ev.id, patch: p });
  const mapsError = ev.mapsUrl && !isHttpsUrl(ev.mapsUrl.trim()) ? 'Link phải bắt đầu bằng https://' : null;
  const endError =
    ev.endsAt && ev.startsAt && Date.parse(ev.endsAt) <= Date.parse(ev.startsAt) ? 'Giờ kết thúc phải sau giờ bắt đầu' : null;
  return (
    <fieldset className="card event-card">
      <div className="card-head">
        <legend className="card-title">
          <span className="pill">{index + 1}</span> {ev.title || EVENT_KIND_LABELS[ev.kind]}
        </legend>
        <div className="icon-actions">
          <button type="button" className="icon-btn" aria-label="Lên trên" disabled={index === 0} onClick={() => dispatch({ type: 'moveEvent', id: ev.id, dir: -1 })}>
            ↑
          </button>
          <button type="button" className="icon-btn" aria-label="Xuống dưới" disabled={index === count - 1} onClick={() => dispatch({ type: 'moveEvent', id: ev.id, dir: 1 })}>
            ↓
          </button>
          <button type="button" className="icon-btn danger" aria-label="Xoá sự kiện" onClick={() => dispatch({ type: 'removeEvent', id: ev.id })}>
            ✕
          </button>
        </div>
      </div>
      <div className="grid-2">
        <Field label="Loại">
          <select
            className="input"
            value={ev.kind}
            onChange={(e) => {
              const kind = e.target.value as EventKind;
              const wasDefault = !ev.title || ev.title === EVENT_KIND_LABELS[ev.kind];
              patch(wasDefault ? { kind, title: EVENT_KIND_LABELS[kind] } : { kind });
            }}
          >
            {EVENT_KINDS.map((k) => (
              <option key={k} value={k}>
                {EVENT_KIND_LABELS[k]}
              </option>
            ))}
          </select>
        </Field>
        <TextField label="Tên hiển thị" value={ev.title} onChange={(v) => patch({ title: v })} maxLength={L.eventTitle} placeholder={EVENT_KIND_LABELS[ev.kind]} />
        <TextField
          label="Bắt đầu"
          type="datetime-local"
          required
          value={isoToLocalInput(ev.startsAt)}
          onChange={(v) => patch({ startsAt: localInputToIso(v) })}
          hint="Giờ Việt Nam"
        />
        <TextField
          label="Kết thúc (tuỳ chọn)"
          type="datetime-local"
          value={isoToLocalInput(ev.endsAt ?? '')}
          onChange={(v) => patch({ endsAt: localInputToIso(v) })}
          error={endError}
        />
      </div>
      <TextField label="Địa điểm" required value={ev.venueName} onChange={(v) => patch({ venueName: v })} maxLength={L.venueName} placeholder="Tư gia nhà gái / Trung tâm tiệc cưới…" />
      <TextField label="Địa chỉ" required value={ev.address} onChange={(v) => patch({ address: v })} maxLength={L.address} placeholder="Số nhà, đường, quận/huyện, tỉnh/thành" />
      <TextField
        label="Link Google Maps (tuỳ chọn)"
        type="url"
        inputMode="url"
        value={ev.mapsUrl ?? ''}
        onChange={(v) => patch({ mapsUrl: v.trim() })}
        error={mapsError}
        placeholder="https://maps.app.goo.gl/…"
        hint="Mở Google Maps → Chia sẻ → Sao chép đường liên kết. Để trống thì nút chỉ đường dùng địa chỉ."
      />
      <label className="check">
        <input type="checkbox" checked={!!ev.hideActions} onChange={(e) => patch({ hideActions: e.target.checked || undefined })} />
        <span>Ẩn nút “Chỉ đường” và “Thêm vào lịch” cho lễ này (ví dụ lễ tại tư gia chỉ người nhà dự)</span>
      </label>
    </fieldset>
  );
}

export function StepEvents() {
  const { state, dispatch } = useWizard();
  const events = state.data.events;
  const full = events.length >= L.events;
  return (
    <div className="stack">
      <p className="muted">
        Thêm các lễ trong ngày cưới. Thiệp tự sắp theo giờ, mỗi lễ có nút chỉ đường và thêm vào lịch điện thoại.
      </p>
      {events.length === 0 && (
        <div className="empty">
          <p>Chưa có sự kiện nào.</p>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              dispatch({ type: 'addEvent', kind: 'gia_tien' });
              dispatch({ type: 'addEvent', kind: 'tiec_cuoi' });
            }}
          >
            Thêm nhanh Lễ gia tiên + Tiệc cưới
          </button>
        </div>
      )}
      {events.map((ev, i) => (
        <EventCard key={ev.id} ev={ev} index={i} count={events.length} />
      ))}
      <div className="add-row">
        <span className="muted small">Thêm:</span>
        {EVENT_KINDS.map((k) => (
          <button key={k} type="button" className="btn btn-ghost btn-sm" disabled={full} onClick={() => dispatch({ type: 'addEvent', kind: k })}>
            + {EVENT_KIND_LABELS[k]}
          </button>
        ))}
        {full && <span className="muted small">Tối đa {L.events} sự kiện.</span>}
      </div>
    </div>
  );
}
