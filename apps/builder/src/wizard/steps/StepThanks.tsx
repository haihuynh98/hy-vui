import { useId, useState } from 'react';
import { INVITATION_LIMITS, type MusicInfo } from '@wedding/shared';
import { sampleData } from '@wedding/templates';
import { Alert, TextArea } from '../../components/ui';
import { displayUrl } from '../../lib/media-preview';
import { useWizard } from '../context';
import { useMediaActions } from '../useMediaActions';
import { UploadList } from './StepMedia';

/**
 * Thư viện nhạc không bản quyền. Giai đoạn 1 mới có 1 bài (lấy từ sampleData, CC BY 3.0, ghi công trong title).
 * TODO: chuyển sang file trên R2 của nền tảng + danh sách từ API khi có thư viện nhạc chính thức.
 */
export const MUSIC_LIBRARY: (MusicInfo & { title: string })[] = (() => {
  const m = sampleData().music;
  return m ? [{ ...m, title: m.title ?? 'Canon in D' }] : [];
})();

const THANKS_SUGGESTIONS = [
  'Cảm ơn bạn đã dành thời gian đọc tấm thiệp này.\nSự có mặt và lời chúc của bạn là món quà quý nhất với chúng mình.',
  'Thật vui vì được chia sẻ ngày trọng đại này cùng bạn.\nHẹn gặp bạn trong tiệc cưới của chúng mình!',
];

export function StepThanks() {
  const { state, dispatch, auth } = useWizard();
  const { enqueueMusic, deleteRemote } = useMediaActions();
  const [rights, setRights] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileId = useId();
  const music = state.data.music;
  const mode: 'none' | 'library' | 'upload' = music ? music.source : 'none';

  const setMusic = (m: MusicInfo | undefined) => {
    if (music?.source === 'upload' && music.url !== m?.url) deleteRemote(music.url);
    dispatch({ type: 'setMusic', music: m });
  };

  return (
    <div className="stack">
      <section className="card">
        <TextArea
          label="Lời cảm ơn"
          rows={5}
          value={state.data.thanks ?? ''}
          maxLength={INVITATION_LIMITS.thanks}
          onChange={(v) => dispatch({ type: 'setThanks', value: v })}
          placeholder="Vài lời gửi tới khách mời…"
        />
        <div className="add-row">
          <span className="muted small">Gợi ý:</span>
          {THANKS_SUGGESTIONS.map((t, i) => (
            <button key={i} type="button" className="btn btn-ghost btn-sm" onClick={() => dispatch({ type: 'setThanks', value: t })}>
              Mẫu {i + 1}
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <h2 className="card-title">Nhạc nền</h2>
        <p className="field-hint">Nhạc chỉ phát sau khi khách bấm “Mở thiệp”, và khách có thể tắt bất cứ lúc nào.</p>
        <div className="radio-list" role="radiogroup" aria-label="Nhạc nền">
          <label className={`radio-card ${mode === 'none' ? 'is-active' : ''}`}>
            <input type="radio" name="music" checked={mode === 'none'} onChange={() => setMusic(undefined)} />
            <span>Không dùng nhạc</span>
          </label>
          {MUSIC_LIBRARY.map((m) => (
            <label key={m.url} className={`radio-card ${music?.url === m.url ? 'is-active' : ''}`}>
              <input type="radio" name="music" checked={music?.url === m.url} onChange={() => setMusic({ url: m.url, title: m.title, source: 'library' })} />
              <span>
                <span className="block">Thư viện: {m.title.split(' – ')[0]}</span>
                <span className="muted small">{m.title}</span>
              </span>
            </label>
          ))}
          <label className={`radio-card ${mode === 'upload' ? 'is-active' : ''}`}>
            <input
              type="radio"
              name="music"
              checked={mode === 'upload'}
              onChange={() => {
                /* chọn bằng nút tải file bên dưới */
              }}
              disabled={mode !== 'upload'}
            />
            <span>
              <span className="block">Nhạc của bạn (MP3)</span>
              <span className="muted small">{mode === 'upload' ? music?.title ?? 'Đã tải lên' : 'Tối đa 8 MB'}</span>
            </span>
          </label>
        </div>

        {music && (
          <audio className="audio" controls preload="none" src={displayUrl(music.url, auth?.code)}>
            Trình duyệt không phát được nhạc.
          </audio>
        )}

        <div className="upload-music">
          <label className="check">
            <input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} />
            <span>Tôi có quyền sử dụng bản nhạc này (tự sáng tác, đã mua bản quyền hoặc nhạc không bản quyền).</span>
          </label>
          <input
            id={fileId}
            type="file"
            accept="audio/mpeg,.mp3"
            className="visually-hidden"
            disabled={!rights}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              const title = f.name.replace(/\.mp3$/i, '').slice(0, INVITATION_LIMITS.musicTitle);
              const err = enqueueMusic(f, (url) => setMusic({ url, title, source: 'upload' }));
              setError(err);
            }}
          />
          <label htmlFor={fileId} className={`btn btn-ghost btn-sm ${!rights ? 'is-disabled' : ''}`} aria-disabled={!rights}>
            Tải lên file MP3
          </label>
          {!rights && <span className="muted small">Tick xác nhận để tải nhạc lên.</span>}
        </div>
        {error && (
          <Alert kind="error" onClose={() => setError(null)}>
            {error}
          </Alert>
        )}
        <UploadList filter={(x) => x.target === 'music'} />
      </section>

      <section className="card">
        <h2 className="card-title">Tự động cuộn</h2>
        <label className="check">
          <input
            type="checkbox"
            checked={!!state.data.autoScroll}
            onChange={(e) => dispatch({ type: 'setAutoScroll', value: e.target.checked })}
          />
          <span>Tự động cuộn thiệp khi khách vừa mở</span>
        </label>
        <p className="field-hint">
          Thiệp trôi từ từ xuống và dừng vài giây ở đầu mỗi phần. Khách bấm nút tạm dừng ở góc màn hình hoặc tự vuốt để dừng. Nếu
          không bật, thiệp đứng yên và khách có thể bấm nút phát để bắt đầu cuộn.
        </p>
      </section>
    </div>
  );
}
