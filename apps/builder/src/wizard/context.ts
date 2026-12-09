import { createContext, useContext, type Dispatch } from 'react';
import type { ThemeManifest } from '@wedding/templates';
import type { ApiClient, DraftAuth } from '../lib/api';
import type { WizardAction, WizardState } from './state';

export interface WizardCtx {
  state: WizardState;
  dispatch: Dispatch<WizardAction>;
  api: ApiClient;
  auth: DraftAuth | null;
  /** Tạo bản nháp nếu chưa có (POST /drafts + Turnstile), trả quyền sửa. */
  ensureDraft(): Promise<DraftAuth>;
  manifest: ThemeManifest;
  templates: ThemeManifest[];
  /** Lưu ngay (bỏ qua debounce), dùng trước khi publish. */
  flushSave(): Promise<void>;
}

export const WizardContext = createContext<WizardCtx | null>(null);

export function useWizard(): WizardCtx {
  const v = useContext(WizardContext);
  if (!v) throw new Error('useWizard ngoài WizardContext');
  return v;
}
