/** Lưới mẫu thiệp ở trang chủ: render thật từ `sampleData` (nạp lười cùng chunk template). */
import { useMemo } from 'react';
import { listTemplates, render } from '@wedding/templates';
import { demoData } from '../lib/demo';
import { Link } from '../lib/router';
import { NewTemplateChip } from './NewTemplateChip';
import { PhoneFrame } from './PhoneFrame';

export default function TemplateGallery() {
  const items = useMemo(
    () =>
      listTemplates().map((m) => ({
        manifest: m,
        html: render(demoData(m.id), { preview: true, skipCover: true }),
      })),
    [],
  );
  return (
    <div className="template-grid">
      {items.map(({ manifest: m, html }) => (
        <article key={m.id} className="template-card">
          {m.isNew && <NewTemplateChip />}
          <Link href={`/tao?mau=${m.id}`} className="template-thumb" aria-label={`Dùng mẫu ${m.name}`}>
            <PhoneFrame html={html} inert screenHeight={700} title={`Mẫu ${m.name}`} loading="lazy" sandbox="allow-scripts" />
          </Link>
          <div className="template-meta">
            <div className="template-title-row">
              <h3>{m.name}</h3>
              <span className="swatches" aria-hidden="true">
                {m.palettes.map((p) => (
                  <span key={p.id} className="swatch" style={{ background: p.colors.accent ?? p.colors.ink }} />
                ))}
              </span>
            </div>
            <p className="muted small">{m.description}</p>
            <Link href={`/tao?mau=${m.id}`} className="btn btn-ghost btn-sm">
              Dùng mẫu này →
            </Link>
          </div>
        </article>
      ))}
    </div>
  );
}
