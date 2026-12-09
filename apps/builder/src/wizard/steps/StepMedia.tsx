import { useId, useRef, useState, type ReactNode } from 'react';
import { INVITATION_LIMITS, type ImageRef } from '@wedding/shared';
import { HERO_MAX_EDGE, PHOTO_MAX_EDGE, formatBytes } from '../../lib/image';
import { displayUrl } from '../../lib/media-preview';
import { Alert, ProgressBar, TextArea, TextField } from '../../components/ui';
import { useWizard } from '../context';
import { remainingSlots, totalImages } from '../state';
import { uploadQueue, useUploads, type UploadItem } from '../uploads';
import { useMediaActions } from '../useMediaActions';

const L = INVITATION_LIMITS;
const ACCEPT = 'image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif';

function PickButton({ label, multiple, disabled, onFiles }: { label: ReactNode; multiple?: boolean; disabled?: boolean; onFiles(f: File[]): void }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={input}
        id={id}
        type="file"
        accept={ACCEPT}
        multiple={multiple}
        className="visually-hidden"
        disabled={disabled}
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = '';
          if (files.length) onFiles(files);
        }}
      />
      <label htmlFor={id} className={`btn btn-ghost btn-sm ${disabled ? 'is-disabled' : ''}`} aria-disabled={disabled}>
        {label}
      </label>
    </>
  );
}

function Thumbs({ images, code, onRemove }: { images: ImageRef[]; code?: string; onRemove(img: ImageRef): void }) {
  if (!images.length) return null;
  return (
    <ul className="thumbs">
      {images.map((img, i) => (
        <li key={img.url} className="thumb">
          <img src={displayUrl(img.url, code)} alt={img.alt ?? `Ảnh ${i + 1}`} loading="lazy" />
          <button type="button" className="thumb-x" aria-label="Bỏ ảnh này" onClick={() => onRemove(img)}>
            ×
          </button>
        </li>
      ))}
    </ul>
  );
}

const STATUS_TEXT: Record<UploadItem['status'], string> = {
  queued: 'Đang chờ',
  compressing: 'Đang nén…',
  uploading: 'Đang tải lên…',
  done: 'Xong',
  error: 'Lỗi',
};

export function UploadList({ filter }: { filter?: (x: UploadItem) => boolean }) {
  const items = useUploads().filter(filter ?? (() => true));
  if (!items.length) return null;
  const done = items.filter((x) => x.status === 'done').length;
  return (
    <div className="upload-list" aria-live="polite">
      <div className="upload-head">
        <span className="small">
          Đã xong {done}/{items.length} file
        </span>
        {done > 0 && (
          <button type="button" className="link-btn small" onClick={() => uploadQueue.clearFinished()}>
            Ẩn mục đã xong
          </button>
        )}
      </div>
      {items.map((x) => (
        <div key={x.id} className={`upload-item is-${x.status}`}>
          <div className="upload-row">
            <span className="upload-name" title={x.name}>
              {x.name}
            </span>
            <span className="upload-size small">
              {formatBytes(x.originalBytes)}
              {x.compressedBytes !== undefined && x.target !== 'music' && <> → {formatBytes(x.compressedBytes)}</>}
            </span>
          </div>
          {x.status === 'error' ? (
            <div className="upload-row">
              <span className="text-error small">{x.error}</span>
              <span>
                <button type="button" className="link-btn small" onClick={() => uploadQueue.retry(x.id)}>
                  Thử lại
                </button>{' '}
                ·{' '}
                <button type="button" className="link-btn small" onClick={() => uploadQueue.dismiss(x.id)}>
                  Bỏ qua
                </button>
              </span>
            </div>
          ) : (
            <div className="upload-row">
              <ProgressBar
                value={x.status === 'done' ? 1 : x.status === 'uploading' ? 0.1 + x.progress * 0.9 : x.status === 'compressing' ? 0.05 : 0}
                label={x.name}
              />
              <span className="small muted upload-status">{STATUS_TEXT[x.status]}</span>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export function StepMedia() {
  const { state, dispatch, manifest, auth } = useWizard();
  const { enqueueImages, deleteRemote } = useMediaActions();
  useUploads(); // render lại khi hàng đợi đổi (đếm chỗ trống)
  const [errors, setErrors] = useState<string[]>([]);
  const d = state.data;
  const code = auth?.code;
  const slots = remainingSlots(d, manifest.maxImages);
  const pendingSessions = d.media.sessions.reduce((n, _, i) => n + uploadQueue.pending(`session:${i}`), 0);
  const pendingGallery = uploadQueue.pending('gallery');
  const pendingAll = pendingSessions + pendingGallery + uploadQueue.pending('hero');
  const sessionsLeft = Math.max(0, Math.min(slots.sessions - pendingSessions, slots.total - pendingAll));
  const galleryLeft = Math.max(0, Math.min(slots.gallery - pendingGallery, slots.total - pendingAll));

  const add = (files: File[], left: number, opts: Parameters<typeof enqueueImages>[1]) => {
    const errs: string[] = [];
    if (files.length > left) errs.push(`Chỉ thêm được ${left} ảnh nữa – đã bỏ ${files.length - left} ảnh.`);
    errs.push(...enqueueImages(files.slice(0, left), opts));
    setErrors(errs);
  };

  return (
    <div className="stack">
      <p className="muted">
        Ảnh được nén ngay trên máy bạn (WebP, cạnh dài tối đa 1600–1920 px) trước khi tải lên. Ảnh gốc tối đa 10 MB. Đã dùng{' '}
        <b>
          {totalImages(d)}/{L.totalImages}
        </b>{' '}
        ảnh.
      </p>
      {errors.length > 0 && (
        <Alert kind="warn" onClose={() => setErrors([])}>
          <ul className="plain">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </Alert>
      )}

      <section className="card">
        <div className="card-head">
          <h2 className="card-title">Ảnh cưới chính</h2>
          <PickButton
            label={d.media.hero ? 'Đổi ảnh' : '+ Chọn ảnh'}
            disabled={uploadQueue.pending('hero') > 0 || (!d.media.hero && slots.total - pendingAll <= 0)}
            onFiles={(files) =>
              add(files.slice(0, 1), 1, {
                target: 'hero',
                prefix: 'hero',
                maxEdge: HERO_MAX_EDGE,
                onDone: (img) => {
                  const old = d.media.hero;
                  dispatch({ type: 'setHero', image: img });
                  if (old) deleteRemote(old.url);
                },
              })
            }
          />
        </div>
        <p className="field-hint">Ảnh lớn ở đầu thiệp. Nên chọn ảnh ngang hoặc dọc rõ mặt hai bạn.</p>
        {d.media.hero && (
          <Thumbs
            images={[d.media.hero]}
            code={code}
            onRemove={(img) => {
              dispatch({ type: 'setHero', image: undefined });
              deleteRemote(img.url);
            }}
          />
        )}
        <UploadList filter={(x) => x.target === 'hero'} />
      </section>

      <section className="card">
        <div className="card-head">
          <h2 className="card-title">Album theo sự kiện</h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={d.media.sessions.length >= L.sessions}
            onClick={() => dispatch({ type: 'addSession' })}
          >
            + Thêm album
          </button>
        </div>
        <p className="field-hint">
          Ví dụ: Lễ ăn hỏi, Pre-wedding. Mẫu này hiển thị tối đa {manifest.maxImages.sessions} ảnh cho tất cả album (còn{' '}
          {sessionsLeft}).
        </p>
        {d.media.sessions.map((s, i) => (
          <div key={i} className="session">
            <div className="card-head">
              <span className="pill">Album {i + 1}</span>
              <div className="icon-actions">
                <button type="button" className="icon-btn" aria-label="Lên trên" disabled={i === 0} onClick={() => dispatch({ type: 'moveSession', index: i, dir: -1 })}>
                  ↑
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Xuống dưới"
                  disabled={i === d.media.sessions.length - 1}
                  onClick={() => dispatch({ type: 'moveSession', index: i, dir: 1 })}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="icon-btn danger"
                  aria-label="Xoá album"
                  onClick={() => {
                    s.images.forEach((img) => deleteRemote(img.url));
                    dispatch({ type: 'removeSession', index: i });
                  }}
                >
                  ✕
                </button>
              </div>
            </div>
            <TextField
              label="Tên album"
              required
              value={s.title}
              maxLength={L.sessionTitle}
              onChange={(v) => dispatch({ type: 'updateSession', index: i, patch: { title: v } })}
              placeholder="Lễ ăn hỏi"
            />
            <TextArea
              label="Mô tả ngắn"
              rows={2}
              value={s.description ?? ''}
              maxLength={L.sessionDescription}
              onChange={(v) => dispatch({ type: 'updateSession', index: i, patch: { description: v } })}
            />
            <Thumbs
              images={s.images}
              code={code}
              onRemove={(img) => {
                dispatch({ type: 'removeSessionImage', index: i, url: img.url });
                deleteRemote(img.url);
              }}
            />
            <PickButton
              label="+ Thêm ảnh vào album"
              multiple
              disabled={sessionsLeft <= 0}
              onFiles={(files) =>
                add(files, sessionsLeft, {
                  target: `session:${i}`,
                  prefix: `album${i + 1}`,
                  maxEdge: PHOTO_MAX_EDGE,
                  onDone: (img) => dispatch({ type: 'addSessionImage', index: i, image: img }),
                })
              }
            />
            <UploadList filter={(x) => x.target === `session:${i}`} />
          </div>
        ))}
      </section>

      <section className="card">
        <div className="card-head">
          <h2 className="card-title">Thư viện ảnh</h2>
          <PickButton
            label="+ Thêm ảnh"
            multiple
            disabled={galleryLeft <= 0}
            onFiles={(files) =>
              add(files, galleryLeft, {
                target: 'gallery',
                prefix: 'anh',
                maxEdge: PHOTO_MAX_EDGE,
                onDone: (img) => dispatch({ type: 'addGalleryImage', image: img }),
              })
            }
          />
        </div>
        <p className="field-hint">
          Tối đa {manifest.maxImages.gallery} ảnh với mẫu này (còn {galleryLeft}). Khách bấm vào ảnh để xem lớn.
        </p>
        <Thumbs
          images={d.media.gallery}
          code={code}
          onRemove={(img) => {
            dispatch({ type: 'removeGalleryImage', url: img.url });
            deleteRemote(img.url);
          }}
        />
        <UploadList filter={(x) => x.target === 'gallery'} />
      </section>
    </div>
  );
}
