/**
 * Cloudflare Turnstile, render explicit. Một widget dùng chung cho cả wizard:
 * `getToken()` chờ token, trả về rồi reset widget (token chỉ dùng được một lần).
 */
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { TURNSTILE_SITE_KEY } from './env';

interface TurnstileApi {
  render(el: HTMLElement, opts: Record<string, unknown>): string;
  reset(id: string): void;
  remove(id: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
let scriptPromise: Promise<TurnstileApi> | null = null;

function loadScript(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise<TurnstileApi>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = SCRIPT_URL;
    s.async = true;
    s.defer = true;
    s.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error('turnstile')));
    s.onerror = () => {
      scriptPromise = null;
      reject(new Error('turnstile'));
    };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

export const TURNSTILE_ERROR = 'Không tải được bước xác minh chống spam (Cloudflare Turnstile). Kiểm tra mạng rồi thử lại.';

type GetToken = () => Promise<string>;
const Ctx = createContext<GetToken | null>(null);

export function useTurnstile(): GetToken {
  const v = useContext(Ctx);
  if (!v) throw new Error('useTurnstile cần TurnstileProvider');
  return v;
}

/** Render widget (ẩn cho tới khi Cloudflare cần người dùng tương tác) và cung cấp `getToken`. */
export function TurnstileProvider({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  const token = useRef<string | null>(null);
  const waiters = useRef<{ resolve(t: string): void; reject(e: Error): void }[]>([]);
  const disabled = TURNSTILE_SITE_KEY === 'off';
  // Cloudflare cần người dùng bấm xác minh → hiện widget nổi trong tầm nhìn (không nằm lẫn cuối trang).
  const [interactive, setInteractive] = useState(false);

  const ensure = useCallback(async () => {
    if (widget.current || !box.current) return;
    const ts = await loadScript();
    if (widget.current || !box.current) return;
    widget.current = ts.render(box.current, {
      sitekey: TURNSTILE_SITE_KEY,
      appearance: 'interaction-only',
      language: 'vi',
      'refresh-expired': 'auto',
      'before-interactive-callback': () => setInteractive(true),
      'after-interactive-callback': () => setInteractive(false),
      callback: (t: string) => {
        const w = waiters.current.shift();
        if (w) {
          w.resolve(t);
          ts.reset(widget.current!);
        } else token.current = t;
      },
      'expired-callback': () => {
        token.current = null;
      },
      'error-callback': () => {
        token.current = null;
        const ws = waiters.current.splice(0);
        ws.forEach((w) => w.reject(new Error(TURNSTILE_ERROR)));
        return true;
      },
    });
  }, []);

  useEffect(() => {
    if (disabled) return;
    // Nạp sớm để token sẵn sàng khi người dùng bấm.
    ensure().catch(() => {});
    return () => {
      if (widget.current && window.turnstile) window.turnstile.remove(widget.current);
      widget.current = null;
    };
  }, [disabled, ensure]);

  const getToken = useCallback<GetToken>(async () => {
    if (disabled) return 'turnstile-disabled';
    try {
      await ensure();
    } catch {
      throw new Error(TURNSTILE_ERROR);
    }
    if (token.current) {
      const t = token.current;
      token.current = null;
      if (widget.current) window.turnstile?.reset(widget.current);
      return t;
    }
    return new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => {
        waiters.current = waiters.current.filter((w) => w.resolve !== res);
        reject(new Error('Xác minh chống spam quá lâu. Vui lòng thử lại.'));
      }, 60_000);
      const res = (t: string) => {
        clearTimeout(timer);
        resolve(t);
      };
      waiters.current.push({
        resolve: res,
        reject: (e) => {
          clearTimeout(timer);
          reject(e);
        },
      });
    });
  }, [disabled, ensure]);

  return (
    <Ctx.Provider value={getToken}>
      {children}
      <div className={interactive ? 'turnstile-wrap is-interactive' : 'turnstile-wrap'}>
        {interactive && <p className="turnstile-hint">Vui lòng bấm xác minh bên dưới để tiếp tục.</p>}
        <div ref={box} className="turnstile-box" aria-live="polite" />
      </div>
    </Ctx.Provider>
  );
}
