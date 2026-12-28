/**
 * Điểm vào (lazy) cho `/tao` và `/edit/:code`.
 * - `/tao[?mau=<id>]`: wizard mới; nếu máy có bản nháp cũ thì gợi ý mở lại.
 * - `/edit/:code#<token>`: đọc token ở fragment → GET /drafts/:code → mở lại wizard,
 *   hoặc hiện màn trạng thái nếu thiệp đã xuất bản.
 */
import { useEffect, useState } from 'react';
import { listTemplates } from '@wedding/templates';
import { ApiError, type DraftAuth, type DraftResponse, type StatusResponse } from '../lib/api';
import { api } from '../lib/api-instance';
import { Link } from '../lib/router';
import { stashedHashKey } from '../lib/ads';
import { loadDraftAuth, saveDraftAuth } from '../lib/storage';
import { TurnstileProvider } from '../lib/turnstile';
import { SiteHeader } from '../components/SiteHeader';
import { fromServerData, initialState, type WizardState } from './state';
import { Wizard } from './Wizard';
import { PublishedView } from './Published';

type Phase =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'wizard'; initial: WizardState; auth: DraftAuth | null; draft?: DraftResponse }
  | { kind: 'published'; auth: DraftAuth; draft: StatusResponse };

function templateFromQuery(): string {
  const q = new URLSearchParams(window.location.search).get('mau');
  const ids = listTemplates().map((t) => t.id);
  return q && ids.includes(q) ? q : ids[0]!;
}

export default function WizardApp({ editCode }: { editCode?: string }) {
  const [phase, setPhase] = useState<Phase>(() =>
    editCode ? { kind: 'loading' } : { kind: 'wizard', initial: initialState(templateFromQuery()), auth: null },
  );

  useEffect(() => {
    if (!editCode) return;
    let cancelled = false;
    // Phần # có thể đã được gỡ khỏi URL trước khi nạp quảng cáo (lib/ads.ts) → đọc lại từ sessionStorage.
    let stashed = '';
    try {
      stashed = sessionStorage.getItem(stashedHashKey(window.location.pathname)) ?? '';
    } catch {
      /* chế độ riêng tư */
    }
    const hashToken = decodeURIComponent(window.location.hash.slice(1) || stashed);
    const stored = loadDraftAuth();
    const token = hashToken || (stored?.code === editCode ? stored.editToken : '');
    if (!token) {
      setPhase({ kind: 'error', message: 'Link sửa thiệp thiếu mã bí mật (phần sau dấu #). Hãy mở đúng link bạn đã lưu.' });
      return;
    }
    const auth = { code: editCode, editToken: token };
    // Giữ mã cho tab này: màn "Thiệp đã sẵn sàng" xoá bản nháp khỏi localStorage và URL có thể không còn #.
    try {
      sessionStorage.setItem(stashedHashKey(window.location.pathname), token);
    } catch {
      /* chế độ riêng tư */
    }
    api
      .getDraft(auth)
      .then((draft) => {
        if (cancelled) return;
        saveDraftAuth(auth);
        if (draft.status === 'draft' || draft.status === 'failed') {
          const data = fromServerData(draft.data);
          setPhase({ kind: 'wizard', initial: { step: 1, data, revision: 0 }, auth, draft });
        } else {
          setPhase({ kind: 'published', auth, draft });
        }
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        const msg =
          e instanceof ApiError
            ? e.status === 404
              ? 'Không tìm thấy bản nháp này. Có thể bản nháp đã quá hạn và bị xoá.'
              : e.message
            : 'Không mở được bản nháp.';
        setPhase({ kind: 'error', message: msg });
      });
    return () => {
      cancelled = true;
    };
  }, [editCode]);

  if (phase.kind === 'loading') {
    return (
      <div className="page-loading" role="status">
        <span className="spinner" /> Đang mở bản nháp…
      </div>
    );
  }
  if (phase.kind === 'error') {
    return (
      <>
        <SiteHeader />
        <main className="narrow center-page">
          <h1 className="display">Chưa mở được thiệp</h1>
          <p className="muted">{phase.message}</p>
          <Link href="/tao" className="btn btn-primary">
            Tạo thiệp mới
          </Link>
        </main>
      </>
    );
  }
  if (phase.kind === 'published') {
    return <PublishedView auth={phase.auth} initial={phase.draft} />;
  }
  return (
    <TurnstileProvider>
      <Wizard
        initial={phase.initial}
        initialAuth={phase.auth}
        initialDraft={phase.draft}
        resumable={!editCode ? loadDraftAuth() : null}
        onPublished={(auth, draft) => setPhase({ kind: 'published', auth, draft })}
      />
    </TurnstileProvider>
  );
}
