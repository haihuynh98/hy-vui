/**
 * Bộ ảnh thiệp dọc (thiệp mời + lịch trình) để gửi Zalo hoặc in, có mã QR mở thiệp.
 * Vẽ khi người dùng bấm, để màn quản lý thiệp không phải tải font và ảnh khi không cần.
 */
import { useEffect, useState } from 'react';
import type { CardKind } from '@wedding/templates';
import { trackBuilder } from '../lib/analytics';
import type { DraftAuth } from '../lib/api';
import { api } from '../lib/api-instance';
import { cardFileName, renderCards } from '../lib/card';
import { displayUrl } from '../lib/media-preview';
import { formatVnDateTime } from '../lib/text';
import { fromServerData, toPreviewData } from './state';

const LABELS: Record<CardKind, string> = { invite: 'Thiệp mời', details: 'Lịch trình' };

interface Item {
  kind: CardKind;
  file: File;
  src: string;
}

function canShareFiles(files: File[]): boolean {
  try {
    return !!navigator.share && !!navigator.canShare?.({ files });
  } catch {
    return false;
  }
}

export function ShareCards({ auth, url, expiresAt }: { auth: DraftAuth; url: string; expiresAt?: string }) {
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [photoFailed, setPhotoFailed] = useState(false);

  useEffect(() => () => items.forEach((i) => URL.revokeObjectURL(i.src)), [items]);

  const make = async () => {
    setBusy(true);
    setError('');
    try {
      const draft = await api.getDraft(auth);
      const data = toPreviewData(fromServerData(draft.data), { code: auth.code, resolveUrl: (u) => displayUrl(u, auth.code) });
      data.plan = draft.plan;
      const set = await renderCards(data, url);
      setPhotoFailed(set.photoFailed);
      setItems(
        set.images.map(({ kind, blob }) => ({
          kind,
          file: new File([blob], cardFileName(auth.code, kind), { type: 'image/jpeg' }),
          src: URL.createObjectURL(blob),
        })),
      );
      trackBuilder('share_card_create', { template: data.template });
    } catch {
      setError('Chưa tạo được ảnh. Kiểm tra mạng rồi thử lại.');
    } finally {
      setBusy(false);
    }
  };

  const files = items.map((i) => i.file);
  const share = async () => {
    try {
      await navigator.share({ files });
      trackBuilder('share_card_share');
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setError('Máy không mở được bảng chia sẻ. Hãy tải ảnh về rồi gửi.');
    }
  };

  return (
    <section className="cards-box" aria-busy={busy}>
      <h2 className="stats-title">Ảnh thiệp gửi Zalo</h2>
      <p className="small muted">Hai ảnh dọc theo đúng mẫu của bạn, có mã QR mở thiệp. Gửi qua Zalo cho người lớn tuổi hoặc đem in.</p>
      {(busy || items.length > 0) && (
        <div className="cards-grid">
          {busy
            ? Object.keys(LABELS).map((k) => (
                <div key={k} className="cards-wait">
                  <span className="spinner" />
                </div>
              ))
            : items.map((i) => (
                <figure key={i.kind}>
                  <img src={i.src} alt={`Ảnh ${LABELS[i.kind].toLowerCase()}`} width={1080} height={1512} />
                  <figcaption>{LABELS[i.kind]}</figcaption>
                  <a
                    href={i.src}
                    download={i.file.name}
                    className="btn btn-ghost"
                    aria-label={`Tải ảnh ${LABELS[i.kind].toLowerCase()}`}
                    onClick={() => trackBuilder('share_card_download', { kind: i.kind })}
                  >
                    Tải ảnh
                  </a>
                </figure>
              ))}
        </div>
      )}
      {items.length === 0 && (
        <button type="button" className="btn btn-primary" onClick={make} disabled={busy}>
          {busy ? 'Đang vẽ ảnh…' : 'Tạo ảnh thiệp'}
        </button>
      )}
      {items.length > 0 && canShareFiles(files) && (
        <button type="button" className="btn btn-primary" onClick={share}>
          Gửi cả hai ảnh
        </button>
      )}
      {error && (
        <p className="small text-error" role="alert">
          {error}
        </p>
      )}
      {items.length > 0 && (
        <p className="stats-note">
          {photoFailed && 'Chưa tải được ảnh cưới nên ảnh chỉ có chữ. '}
          Nếu nút Tải ảnh không chạy, hãy nhấn giữ vào ảnh để lưu.
          {expiresAt && ` Mã QR mở được thiệp đến ${formatVnDateTime(expiresAt)}.`}
        </p>
      )}
    </section>
  );
}
