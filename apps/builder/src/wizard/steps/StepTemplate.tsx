import { NewTemplateChip } from '../../components/NewTemplateChip';
import { useWizard } from '../context';

/** Ảnh chụp sẵn phần đầu thiệp (sau khi mở) của từng mẫu – sinh bằng scripts/gen-template-thumbs.mjs. */
export const templateThumb = (id: string) => `/template-thumbs/${id}.webp`;

export function StepTemplate() {
  const { state, dispatch, templates, manifest } = useWizard();
  const palette = state.data.palette ?? manifest.palettes[0]?.id;
  return (
    <div className="stack">
      <p className="muted">Chọn phong cách cho thiệp. Bạn có thể đổi mẫu bất cứ lúc nào, nội dung đã nhập vẫn giữ nguyên.</p>
      <div className="choice-grid" role="radiogroup" aria-label="Mẫu thiệp">
        {templates.map((t) => {
          const p0 = t.palettes[0]?.colors ?? {};
          const active = t.id === state.data.template;
          return (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={active}
              className={`choice ${active ? 'is-active' : ''}`}
              onClick={() => dispatch({ type: 'setTemplate', template: t.id })}
            >
              <span className="choice-art" style={{ background: p0.bg }} aria-hidden="true">
                <img
                  src={templateThumb(t.id)}
                  alt=""
                  width={240}
                  height={480}
                  loading="lazy"
                  decoding="async"
                  onError={(e) => (e.currentTarget.style.visibility = 'hidden')}
                />
              </span>
              <span className="choice-body">
                {t.isNew && <NewTemplateChip />}
                <span className="choice-title">{t.name}</span>
                <span className="choice-desc">{t.description}</span>
                <span className="choice-fonts">Chữ: {t.fonts.join(' · ')}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="card">
        <h2 className="card-title">Bảng màu</h2>
        <div className="palette-row" role="radiogroup" aria-label="Bảng màu">
          {manifest.palettes.map((p) => (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={p.id === palette}
              className={`palette ${p.id === palette ? 'is-active' : ''}`}
              onClick={() => dispatch({ type: 'setPalette', palette: p.id })}
            >
              <span className="palette-dots" aria-hidden="true">
                {['bg', 'accent', 'ph', 'ink'].map((k) =>
                  p.colors[k] ? <span key={k} style={{ background: p.colors[k] }} /> : null,
                )}
              </span>
              <span>{p.name}</span>
            </button>
          ))}
        </div>
        <p className="field-hint">
          Mẫu này hiển thị tối đa {manifest.maxImages.sessions} ảnh trong các album và {manifest.maxImages.gallery} ảnh trong
          thư viện ảnh.
        </p>
      </div>
    </div>
  );
}
