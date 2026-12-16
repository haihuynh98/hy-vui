/**
 * Xem trước bằng chính template thật: `srcdoc = render(data, { preview: true, skipCover: true })`,
 * cập nhật sau 300 ms kể từ lần gõ cuối. Giữ vị trí cuộn khi nội dung đổi; đổi bước thì cuộn tới khối tương ứng.
 */
import { useEffect, useMemo, useRef } from 'react';
import { render } from '@wedding/templates';
import { displayUrl } from '../lib/media-preview';
import { useDebounced } from '../components/ui';
import { PhoneFrame } from '../components/PhoneFrame';
import { toPreviewData, type EditableData, type StepIndex } from './state';

/** Khối cần cuộn tới theo bước (id `sh-<section>` của template). */
const STEP_SECTIONS: Record<StepIndex, string[]> = {
  0: [],
  1: [],
  2: ['sh-schedule'],
  3: ['sh-sessions', 'sh-gallery'],
  4: ['sh-gift'],
  5: ['sh-thanks'],
  6: [],
};

export function Preview({ data, code, step }: { data: EditableData; code?: string; step: StepIndex }) {
  const debounced = useDebounced(data, 300);
  const html = useMemo(() => {
    try {
      return render(toPreviewData(debounced, { code, resolveUrl: (u) => displayUrl(u, code) }), {
        preview: true,
        skipCover: true,
        adPlaceholder: true,
      });
    } catch (e) {
      return `<!doctype html><meta charset="utf-8"><p style="font:14px sans-serif;padding:24px;color:#a33">Không dựng được bản xem trước: ${String(
        (e as Error).message,
      ).replace(/[<>&]/g, '')}</p>`;
    }
  }, [debounced, code]);

  const frame = useRef<HTMLIFrameElement>(null);
  const scrollY = useRef(0);
  const target = useRef<string[] | null>(null);
  const stepRef = useRef(step);

  // Đổi bước → cuộn tới khối liên quan.
  useEffect(() => {
    if (stepRef.current === step) return;
    stepRef.current = step;
    const ids = STEP_SECTIONS[step];
    const win = frame.current?.contentWindow;
    if (!win) return;
    if (!ids.length) {
      win.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    const el = ids.map((id) => win.document.getElementById(id)).find(Boolean);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    else target.current = ids;
  }, [step]);

  const onLoad = () => {
    const win = frame.current?.contentWindow;
    if (!win) return;
    const ids = target.current;
    const el = ids?.map((id) => win.document.getElementById(id)).find(Boolean);
    if (el) {
      el.scrollIntoView({ block: 'start' });
      target.current = null;
    } else win.scrollTo(0, scrollY.current);
    win.addEventListener('scroll', () => (scrollY.current = win.scrollY), { passive: true });
  };

  return (
    <PhoneFrame
      ref={frame}
      html={html}
      title="Xem trước thiệp"
      className="preview-phone"
      screenHeight={760}
      onLoad={onLoad}
      // Không sandbox: HTML do chính renderer của nền tảng sinh (mọi dữ liệu đã escape), cần cùng origin
      // để giữ vị trí cuộn và hiển thị ảnh blob: vừa upload. (sandbox allow-scripts + allow-same-origin
      // cũng tương đương mà trình duyệt còn cảnh báo.)
    />
  );
}
