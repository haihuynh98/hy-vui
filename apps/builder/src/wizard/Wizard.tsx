import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { listTemplates } from '@wedding/templates';
import { ApiError, type DraftAuth, type DraftResponse, type StatusResponse } from '../lib/api';
import { api } from '../lib/api-instance';
import { navigate } from '../lib/router';
import { editLink, saveDraftAuth } from '../lib/storage';
import { useTurnstile } from '../lib/turnstile';
import { formatVnTime } from '../lib/text';
import { Logo } from '../components/SiteHeader';
import { Alert, CopyButton } from '../components/ui';
import { WizardContext, type WizardCtx } from './context';
import { Preview } from './Preview';
import { LAST_STEP, STEPS, toDraftPayload, wizardReducer, type StepIndex, type WizardAction, type WizardState } from './state';
import { StepTemplate } from './steps/StepTemplate';
import { StepCouple, coupleErrors } from './steps/StepCouple';
import { StepEvents } from './steps/StepEvents';
import { StepMedia } from './steps/StepMedia';
import { StepGift } from './steps/StepGift';
import { StepThanks } from './steps/StepThanks';
import { StepFinish } from './steps/StepFinish';
import { trackBuilder } from '../lib/analytics';

type SaveState =
  | { status: 'idle' }
  | { status: 'pending' | 'saving'; at?: Date }
  | { status: 'saved'; at: Date }
  | { status: 'error'; message: string; at?: Date };

interface Props {
  initial: WizardState;
  initialAuth: DraftAuth | null;
  initialDraft?: DraftResponse;
  /** Bản nháp cũ trên máy này (chỉ ở /tao). */
  resumable: DraftAuth | null;
  onPublished(auth: DraftAuth, status: StatusResponse): void;
}

export function Wizard({ initial, initialAuth, initialDraft, resumable, onPublished }: Props) {
  const [state, dispatch] = useReducer(wizardReducer, initial);
  const stateRef = useRef(state);
  stateRef.current = state;
  const templates = useMemo(() => listTemplates(), []);
  const manifest = templates.find((t) => t.id === state.data.template) ?? templates[0]!;
  const getTurnstile = useTurnstile();

  // ----- Bản nháp -----
  const [auth, setAuth] = useState<DraftAuth | null>(initialAuth);
  const authRef = useRef(auth);
  const creating = useRef<Promise<DraftAuth> | null>(null);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [showLink, setShowLink] = useState(false);
  const [resume, setResume] = useState(resumable);

  const ensureDraft = useCallback(async (): Promise<DraftAuth> => {
    if (authRef.current) return authRef.current;
    if (!creating.current) {
      creating.current = (async () => {
        try {
          const token = await getTurnstile();
          const r = await api.createDraft(stateRef.current.data.template, token);
          const a = { code: r.code, editToken: r.editToken };
          saveDraftAuth(a);
          authRef.current = a;
          setAuth(a);
          trackBuilder('draft_create', { template: stateRef.current.data.template });
          setShowLink(true);
          setResume(null);
          setDraftError(null);
          return a;
        } catch (e) {
          setDraftError(e instanceof Error ? e.message : 'Không tạo được bản nháp.');
          throw e;
        } finally {
          creating.current = null;
        }
      })();
    }
    return creating.current;
  }, [getTurnstile]);

  // Lần đầu sang bước 2 → tạo bản nháp.
  useEffect(() => {
    if (state.step >= 1 && !authRef.current) ensureDraft().catch(() => {});
  }, [state.step, ensureDraft]);

  // ----- Tự lưu (debounce 1,5 giây) -----
  const [save, setSave] = useState<SaveState>(() =>
    initialAuth ? { status: 'saved', at: new Date() } : { status: 'idle' },
  );
  const savedRev = useRef(initial.revision);
  const chain = useRef<Promise<void>>(Promise.resolve());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const publishedRef = useRef(false);

  const doSave = useCallback(async () => {
    const a = authRef.current;
    const s = stateRef.current;
    if (!a || s.revision === savedRev.current || publishedRef.current) return;
    const rev = s.revision;
    setSave((p) => ({ status: 'saving', at: 'at' in p ? p.at : undefined }));
    try {
      const r = await api.saveDraft(a, toDraftPayload(s.data));
      savedRev.current = Math.max(savedRev.current, rev);
      const at = new Date(r.savedAt);
      setSave(
        stateRef.current.revision === savedRev.current
          ? { status: 'saved', at: Number.isNaN(at.getTime()) ? new Date() : at }
          : { status: 'pending', at },
      );
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        // Thiệp đã xuất bản ở nơi khác → chuyển sang màn trạng thái.
        publishedRef.current = true;
        api.status(a).then((st) => onPublished(a, st), () => {});
        return;
      }
      setSave({ status: 'error', message: e instanceof Error ? e.message : 'Lỗi không xác định' });
    }
  }, [onPublished]);

  const queueSave = useCallback(() => {
    chain.current = chain.current.then(doSave, doSave);
    return chain.current;
  }, [doSave]);

  useEffect(() => {
    if (!auth || state.revision === savedRev.current) return;
    setSave((p) => ({ status: 'pending', at: 'at' in p ? p.at : undefined }));
    timer.current = setTimeout(queueSave, 1500);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [state.revision, auth, queueSave]);

  const flushSave = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    await queueSave();
    if (stateRef.current.revision !== savedRev.current) throw new Error('Chưa lưu được bản nháp. Kiểm tra mạng rồi thử lại.');
  }, [queueSave]);

  // Cảnh báo khi rời trang lúc còn thay đổi chưa lưu.
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => {
      if (authRef.current && stateRef.current.revision !== savedRev.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, []);

  // ----- Điều hướng bước -----
  const [stepErrors, setStepErrors] = useState(false);
  const formTop = useRef<HTMLDivElement>(null);
  const goto = (step: StepIndex) => {
    dispatch({ type: 'goto', step });
    setStepErrors(false);
    formTop.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
  const next = () => {
    if (state.step === 1 && Object.keys(coupleErrors(state.data)).length) {
      setStepErrors(true);
      return;
    }
    if (state.step < LAST_STEP) goto((state.step + 1) as StepIndex);
  };
  const back = () => state.step > 0 && goto((state.step - 1) as StepIndex);

  const [previewOpen, setPreviewOpen] = useState(false);
  useEffect(() => {
    document.documentElement.classList.toggle('no-scroll', previewOpen);
    return () => document.documentElement.classList.remove('no-scroll');
  }, [previewOpen]);

  const applyAndSave = useCallback(
    async (action: WizardAction) => {
      // Cập nhật stateRef ngay để doSave() gửi đúng dữ liệu mới; reducer thuần nên dispatch cho kết quả y hệt.
      stateRef.current = wizardReducer(stateRef.current, action);
      dispatch(action);
      await flushSave();
    },
    [flushSave],
  );

  const ctx: WizardCtx = { state, dispatch, api, auth, ensureDraft, manifest, templates, flushSave, applyAndSave };
  const link = auth ? editLink(window.location.origin, auth) : '';

  let body;
  switch (state.step) {
    case 0:
      body = <StepTemplate />;
      break;
    case 1:
      body = <StepCouple showErrors={stepErrors} />;
      break;
    case 2:
      body = <StepEvents />;
      break;
    case 3:
      body = <StepMedia />;
      break;
    case 4:
      body = <StepGift />;
      break;
    case 5:
      body = <StepThanks />;
      break;
    default:
      body = (
        <StepFinish
          initialEmail={initialDraft?.email}
          initialVerified={initialDraft?.emailVerified ?? false}
          onPublished={(st) => {
            publishedRef.current = true;
            if (authRef.current) onPublished(authRef.current, st);
          }}
        />
      );
  }

  return (
    <WizardContext.Provider value={ctx}>
      <div className="wizard">
        <header className="wz-header">
          <Logo />
          <div className="wz-header-right">
            <SaveIndicator save={save} hasDraft={!!auth} onRetry={() => void queueSave()} />
            {auth && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                aria-label="Link sửa thiệp"
                onClick={() => {
                  setShowLink((v) => !v);
                  formTop.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
                }}
              >
                <span className="hide-xs">Link sửa thiệp</span>
                <span className="show-xs">Link sửa</span>
              </button>
            )}
          </div>
        </header>

        <nav className="stepper" aria-label="Các bước tạo thiệp">
          <ol>
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <button
                  type="button"
                  className={`step-chip ${i === state.step ? 'is-current' : ''} ${i < state.step ? 'is-done' : ''}`}
                  aria-current={i === state.step ? 'step' : undefined}
                  onClick={() => goto(i as StepIndex)}
                >
                  <span className="step-num">{i < LAST_STEP ? i + 1 : '✓'}</span>
                  <span className="step-label">{s.short}</span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <div className="wz-main">
          <div className="wz-form" ref={formTop}>
            {resume && !auth && (
              <Alert kind="info" onClose={() => setResume(null)}>
                <p>
                  Bạn có một bản nháp đang làm dở trên máy này (mã <b>{resume.code}</b>).{' '}
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => {
                      navigate(`/edit/${resume.code}#${resume.editToken}`);
                    }}
                  >
                    Mở lại bản nháp
                  </button>
                </p>
              </Alert>
            )}
            {showLink && auth && (
              <Alert kind="success" onClose={() => setShowLink(false)}>
                <p>
                  <b>Đã tạo bản nháp.</b> Lưu link bí mật dưới đây để mở lại và sửa tiếp trên máy khác. Đừng chia sẻ link này.
                </p>
                <div className="copy-row">
                  <input className="input input-sm mono" readOnly value={link} onFocus={(e) => e.currentTarget.select()} aria-label="Link sửa thiệp" />
                  <CopyButton text={link} />
                </div>
              </Alert>
            )}
            {draftError && !auth && (
              <Alert kind="error" onClose={() => setDraftError(null)}>
                <p>
                  Chưa tạo được bản nháp: {draftError}{' '}
                  <button type="button" className="link-btn" onClick={() => ensureDraft().catch(() => {})}>
                    Thử lại
                  </button>
                </p>
              </Alert>
            )}

            <div className="step-head">
              <p className="eyebrow">
                {state.step < LAST_STEP ? `Bước ${state.step + 1}/6` : 'Bước cuối'}
              </p>
              <h1 className="display step-title">{STEPS[state.step]!.title}</h1>
            </div>

            {body}

            <div className="wz-nav">
              <button type="button" className="btn btn-ghost" onClick={back} disabled={state.step === 0}>
                ← Quay lại
              </button>
              <button type="button" className="btn btn-ghost show-mobile" onClick={() => setPreviewOpen(true)}>
                Xem trước
              </button>
              {state.step < LAST_STEP && (
                <button type="button" className="btn btn-primary" onClick={next}>
                  {state.step === LAST_STEP - 1 ? 'Hoàn tất →' : 'Tiếp tục →'}
                </button>
              )}
            </div>
          </div>

          <aside className={`wz-preview ${previewOpen ? 'is-open' : ''}`} aria-label="Xem trước thiệp">
            <div className="wz-preview-bar">
              <span>Xem trước trực tiếp</span>
              <button type="button" className="btn btn-ghost btn-sm show-mobile" onClick={() => setPreviewOpen(false)}>
                Đóng ✕
              </button>
            </div>
            <Preview data={state.data} code={auth?.code} step={state.step} />
          </aside>
        </div>
      </div>
    </WizardContext.Provider>
  );
}

function SaveIndicator({ save, hasDraft, onRetry }: { save: SaveState; hasDraft: boolean; onRetry(): void }) {
  if (!hasDraft) return <span className="save-ind muted small">Chưa lưu</span>;
  switch (save.status) {
    case 'saving':
    case 'pending':
      return (
        <span className="save-ind small">
          <span className="dot dot-pending" /> Đang lưu…
        </span>
      );
    case 'saved':
      return (
        <span className="save-ind small">
          <span className="dot dot-ok" /> Đã lưu lúc {formatVnTime(save.at)}
        </span>
      );
    case 'error':
      return (
        <span className="save-ind small text-error" title={save.message}>
          <span className="dot dot-err" /> Chưa lưu được ·{' '}
          <button type="button" className="link-btn" onClick={onRetry}>
            Thử lại
          </button>
        </span>
      );
    default:
      return <span className="save-ind muted small">Đã tạo bản nháp</span>;
  }
}
