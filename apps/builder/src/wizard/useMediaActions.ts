import { useCallback } from 'react';
import type { ImageRef } from '@wedding/shared';
import { mediaNameFromUrl, withRetry, type MediaContentType } from '../lib/api';
import { checkSourceFile, compressImage, formatBytes } from '../lib/image';
import { forgetBlob, rememberBlob } from '../lib/media-preview';
import { randomId } from '../lib/text';
import { useWizard } from './context';
import { uploadQueue } from './uploads';

export const MAX_MP3_BYTES = 8 * 1024 * 1024;

/** Nén + upload ảnh/nhạc qua hàng đợi; xoá file trên server khi bỏ ảnh. */
export function useMediaActions() {
  const { api, ensureDraft, auth } = useWizard();

  const uploadBlob = useCallback(
    async (blob: Blob, prefix: string, ext: 'webp' | 'jpg' | 'mp3', type: MediaContentType, onProgress: (p: number) => void) => {
      const a = await ensureDraft();
      const name = `${prefix}-${randomId(8)}.${ext}`;
      const res = await withRetry(() => api.uploadMedia(a, name, blob, type, (l, t) => onProgress(t ? l / t : 0)));
      rememberBlob(res.url, blob);
      return res;
    },
    [api, ensureDraft],
  );

  /** Đưa file ảnh vào hàng đợi. `onDone` nhận ImageRef đã upload. Trả danh sách lỗi kiểm tra file gốc. */
  const enqueueImages = useCallback(
    (files: File[], opts: { target: string; prefix: string; maxEdge: number; onDone(img: ImageRef): void }): string[] => {
      const errors: string[] = [];
      for (const file of files) {
        const err = checkSourceFile(file);
        if (err) {
          errors.push(err);
          continue;
        }
        uploadQueue.enqueue({ name: file.name, target: opts.target, size: file.size }, async (update) => {
          await ensureDraft();
          update({ status: 'compressing' });
          const c = await compressImage(file, opts.maxEdge);
          update({ status: 'uploading', compressedBytes: c.blob.size, width: c.width, height: c.height, progress: 0 });
          const ext = c.type === 'image/webp' ? 'webp' : 'jpg';
          const res = await uploadBlob(c.blob, opts.prefix, ext, c.type, (p) => update({ progress: p }));
          opts.onDone({ key: res.key, url: res.url, width: c.width, height: c.height });
        });
      }
      return errors;
    },
    [ensureDraft, uploadBlob],
  );

  const enqueueMusic = useCallback(
    (file: File, onDone: (url: string) => void): string | null => {
      const isMp3 = file.type === 'audio/mpeg' || file.type === 'audio/mp3' || /\.mp3$/i.test(file.name);
      if (!isMp3) return 'Chỉ nhận file MP3.';
      if (file.size > MAX_MP3_BYTES) return `File nhạc nặng ${formatBytes(file.size)}, vượt giới hạn 8 MB.`;
      uploadQueue.enqueue({ name: file.name, target: 'music', size: file.size }, async (update) => {
        update({ status: 'uploading', compressedBytes: file.size });
        const res = await uploadBlob(file, 'nhac', 'mp3', 'audio/mpeg', (p) => update({ progress: p }));
        onDone(res.url);
      });
      return null;
    },
    [uploadBlob],
  );

  /** Xoá file trên server (không chặn giao diện nếu lỗi). */
  const deleteRemote = useCallback(
    (url: string) => {
      forgetBlob(url);
      const name = mediaNameFromUrl(url);
      if (auth && name) api.deleteMedia(auth, name).catch(() => {});
    },
    [api, auth],
  );

  return { enqueueImages, enqueueMusic, deleteRemote };
}
