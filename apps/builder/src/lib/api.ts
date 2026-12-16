/**
 * Client có type cho API Hỷ Vui – theo đúng hợp đồng `docs/phase-1-api.md`.
 * Không phụ thuộc DOM ngoài `fetch` (tiêm được để test/mock) và XHR (chỉ để có tiến độ upload).
 */
import type { InvitationData, InvitationPlan, VietQrBank } from '@wedding/shared';
import type { ThemeManifest } from '@wedding/templates';

/** Trạng thái bản nháp/thiệp phía server (InvitationStatus mở rộng ở giai đoạn 1). */
export type DraftStatus = 'draft' | 'building' | 'active' | 'expired' | 'pending_payment' | 'failed';

/** Quyền sửa một bản nháp: mã thiệp + editToken (gửi bằng `Authorization: Bearer`). */
export interface DraftAuth {
  code: string;
  editToken: string;
}

export interface CreateDraftResponse extends DraftAuth {
  editUrl: string;
}

export interface DraftResponse {
  code: string;
  status: DraftStatus;
  plan: InvitationPlan;
  data: Partial<InvitationData>;
  email?: string;
  emailVerified: boolean;
  expiresAt?: string;
  publishedUrl?: string;
  /** Tên miền đặt theo tên (gói trả phí), ví dụ `minh-lan`. */
  slug?: string;
}

/** `GET /drafts/:code/subdomain?name=…` – kiểm tra tên miền đặt theo tên cô dâu chú rể. */
export interface SubdomainCheckResponse {
  /** Tên miền thiệp đang dùng (nếu đã gắn). */
  current?: string;
  /** Gói trả phí đã mở bán tên miền riêng chưa. */
  sellable: boolean;
  /** Gợi ý còn trống, từ tên cô dâu chú rể. */
  suggestions: string[];
  /** Tên đã chuẩn hoá (chỉ khi có `name`). */
  slug?: string;
  available?: boolean;
  reason?: 'too_short' | 'too_long' | 'invalid' | 'reserved' | 'taken';
  message?: string;
  url?: string;
}

export interface SaveDraftResponse {
  ok: boolean;
  savedAt: string;
}

export interface UploadResponse {
  key: string;
  url: string;
}

export interface StatusResponse {
  status: DraftStatus;
  plan?: InvitationPlan;
  publishedUrl?: string;
  expiresAt?: string;
  /** Có khi publish gói trả phí: đơn cần thanh toán. */
  order?: OrderView;
}

export interface PaidPackageInfo {
  days: number;
  price: number;
}

/** `GET /plans` */
export interface PlansResponse {
  paidOpen: boolean;
  freeDays: number;
  packages: PaidPackageInfo[];
}

/** Đơn thanh toán gói trả phí (`GET /orders/:code`). */
export interface OrderView {
  code: string;
  kind: 'new' | 'renew';
  days: number;
  amount: number;
  paidAmount: number;
  remaining: number;
  status: 'pending' | 'paid' | 'cancelled' | 'expired';
  bonusDays: number;
  createdAt: string;
  expiresAt: string;
  paidAt?: string;
  payment?: { bank: string; accountNumber: string; accountName?: string; amount: number; memo: string; qrUrl: string };
  invitation?: { status: DraftStatus; publishedUrl?: string; expiresAt?: string };
}

export interface EventStat {
  count: number;
  visitors: number;
}

/** `GET /drafts/:code/stats` – bộ đếm nội bộ của thiệp. */
export interface StatsResponse {
  views: number;
  /** Tổng khách khác nhau theo từng ngày. */
  visitors: number;
  opens: number;
  events: Record<string, EventStat>;
  daily: { day: string; views: number; visitors: number }[];
  updatedAt: string;
}

export type MediaContentType = 'image/webp' | 'image/avif' | 'image/jpeg' | 'audio/mpeg';

/** Lỗi API đã chuẩn hoá. `code` lấy từ body `{ error: { code } }`, hoặc `network` / `http_<status>`. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: unknown;
  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
  /** Lỗi có thể thử lại (mạng, 5xx, 429). */
  get retryable(): boolean {
    return this.code === 'network' || this.status >= 500 || this.status === 429;
  }
}

const DEFAULT_MESSAGES: Record<number, string> = {
  400: 'Dữ liệu gửi lên chưa hợp lệ.',
  401: 'Link sửa thiệp không đúng hoặc đã hết hiệu lực.',
  403: 'Bạn không có quyền thực hiện thao tác này.',
  404: 'Không tìm thấy bản nháp.',
  409: 'Thiệp đã được tạo, không sửa được nữa.',
  413: 'File quá lớn.',
  415: 'Định dạng file không được hỗ trợ.',
  429: 'Bạn thao tác quá nhanh, vui lòng đợi một chút rồi thử lại.',
};

function defaultMessage(status: number): string {
  return DEFAULT_MESSAGES[status] ?? (status >= 500 ? 'Máy chủ đang bận, vui lòng thử lại sau ít phút.' : `Lỗi ${status}.`);
}

export const NETWORK_ERROR_MESSAGE = 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.';

/** Đọc body lỗi theo quy ước `{ error: { code, message, details? } }`. */
export async function toApiError(res: Response): Promise<ApiError> {
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    /* body không phải JSON */
  }
  const e = (body as { error?: { code?: unknown; message?: unknown; details?: unknown } } | null)?.error;
  const code = typeof e?.code === 'string' ? e.code : `http_${res.status}`;
  const message = typeof e?.message === 'string' && e.message ? e.message : defaultMessage(res.status);
  return new ApiError(res.status, code, message, e?.details);
}

export interface UploadRequest {
  url: string;
  headers: Record<string, string>;
  body: Blob;
  onProgress?: (loaded: number, total: number) => void;
}

/** Hàm gửi bytes (PUT). Mặc định dùng XHR để có tiến độ; test tiêm hàm khác. */
export type Uploader = (req: UploadRequest) => Promise<Response>;

export interface ApiClientOptions {
  baseUrl: string;
  fetch?: typeof fetch;
  uploader?: Uploader;
}

export interface ApiClient {
  health(): Promise<{ ok: boolean }>;
  templates(): Promise<ThemeManifest[]>;
  banks(): Promise<VietQrBank[]>;
  createDraft(template: string, turnstileToken: string): Promise<CreateDraftResponse>;
  getDraft(auth: DraftAuth): Promise<DraftResponse>;
  saveDraft(auth: DraftAuth, data: Partial<InvitationData>): Promise<SaveDraftResponse>;
  uploadMedia(
    auth: DraftAuth,
    name: string,
    body: Blob,
    contentType: MediaContentType,
    onProgress?: (loaded: number, total: number) => void,
  ): Promise<UploadResponse>;
  deleteMedia(auth: DraftAuth, name: string): Promise<void>;
  sendOtp(auth: DraftAuth, email: string, turnstileToken: string): Promise<{ ok?: boolean }>;
  verifyOtp(auth: DraftAuth, email: string, otp: string): Promise<{ ok: boolean }>;
  publish(auth: DraftAuth, plan: InvitationPlan, turnstileToken: string): Promise<StatusResponse>;
  /** Publish gói trả phí → `{ status: 'pending_payment', order }`. */
  publishPaid(auth: DraftAuth, days: number, subdomain: string | null, turnstileToken: string): Promise<StatusResponse>;
  plans(): Promise<PlansResponse>;
  draftOrder(auth: DraftAuth): Promise<OrderView>;
  cancelOrder(auth: DraftAuth): Promise<{ ok: boolean; status: DraftStatus }>;
  /** Gia hạn / nâng cấp thiệp đã publish. */
  renew(auth: DraftAuth, days: number): Promise<OrderView>;
  orderStatus(code: string): Promise<OrderView>;
  status(auth: DraftAuth): Promise<StatusResponse>;
  stats(auth: DraftAuth): Promise<StatsResponse>;
  checkSubdomain(auth: DraftAuth, name?: string): Promise<SubdomainCheckResponse>;
}

/** Tên file media theo hợp đồng: `[a-z0-9-]{1,40}\.(webp|avif|jpg|mp3)`. */
export const MEDIA_NAME_RE = /^[a-z0-9-]{1,40}\.(webp|avif|jpg|mp3)$/;

export function createApiClient(opts: ApiClientOptions): ApiClient {
  const base = opts.baseUrl.replace(/\/+$/, '');
  const doFetch: typeof fetch = opts.fetch ?? ((input, init) => globalThis.fetch(input, init));
  const uploader: Uploader = opts.uploader ?? defaultUploader(doFetch);

  async function request<T>(
    method: string,
    path: string,
    o: { auth?: DraftAuth; body?: unknown; turnstile?: string } = {},
  ): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (o.body !== undefined) headers['Content-Type'] = 'application/json';
    if (o.auth) headers.Authorization = `Bearer ${o.auth.editToken}`;
    if (o.turnstile !== undefined) headers['CF-Turnstile-Response'] = o.turnstile;
    let res: Response;
    try {
      res = await doFetch(base + path, {
        method,
        headers,
        body: o.body === undefined ? undefined : JSON.stringify(o.body),
      });
    } catch {
      throw new ApiError(0, 'network', NETWORK_ERROR_MESSAGE);
    }
    if (!res.ok) throw await toApiError(res);
    if (res.status === 204) return undefined as T;
    try {
      return (await res.json()) as T;
    } catch {
      throw new ApiError(res.status, 'bad_response', 'Máy chủ trả dữ liệu không đọc được.');
    }
  }

  const draftPath = (auth: DraftAuth, rest = '') => `/drafts/${encodeURIComponent(auth.code)}${rest}`;

  return {
    health: () => request('GET', '/health'),
    templates: () => request('GET', '/templates'),
    banks: () => request('GET', '/banks'),
    createDraft: (template, token) => request('POST', '/drafts', { body: { template }, turnstile: token }),
    getDraft: (auth) => request('GET', draftPath(auth), { auth }),
    saveDraft: (auth, data) => request('PUT', draftPath(auth), { auth, body: { data } }),
    async uploadMedia(auth, name, body, contentType, onProgress) {
      if (!MEDIA_NAME_RE.test(name)) throw new ApiError(0, 'bad_name', `Tên file không hợp lệ: ${name}`);
      let res: Response;
      try {
        res = await uploader({
          url: base + draftPath(auth, `/media/${name}`),
          headers: { Authorization: `Bearer ${auth.editToken}`, 'Content-Type': contentType },
          body,
          onProgress,
        });
      } catch {
        throw new ApiError(0, 'network', NETWORK_ERROR_MESSAGE);
      }
      if (!res.ok) throw await toApiError(res);
      return (await res.json()) as UploadResponse;
    },
    deleteMedia: (auth, name) => request('DELETE', draftPath(auth, `/media/${name}`), { auth }),
    sendOtp: (auth, email, token) => request('POST', draftPath(auth, '/otp'), { auth, body: { email }, turnstile: token }),
    verifyOtp: (auth, email, otp) => request('POST', draftPath(auth, '/otp/verify'), { auth, body: { email, otp } }),
    publish: (auth, plan, token) =>
      request('POST', draftPath(auth, '/publish'), { auth, body: { plan, consent: true }, turnstile: token }),
    publishPaid: (auth, days, subdomain, token) =>
      request('POST', draftPath(auth, '/publish'), {
        auth,
        body: { plan: 'paid', days, subdomain: subdomain ?? undefined, consent: true },
        turnstile: token,
      }),
    plans: () => request('GET', '/plans'),
    draftOrder: (auth) => request('GET', draftPath(auth, '/order'), { auth }),
    cancelOrder: (auth) => request('POST', draftPath(auth, '/order/cancel'), { auth }),
    renew: (auth, days) => request('POST', draftPath(auth, '/orders'), { auth, body: { days } }),
    orderStatus: (code) => request('GET', `/orders/${encodeURIComponent(code)}`),
    status: (auth) => request('GET', draftPath(auth, '/status'), { auth }),
    stats: (auth) => request('GET', draftPath(auth, '/stats'), { auth }),
    checkSubdomain: (auth, name) =>
      request('GET', draftPath(auth, `/subdomain${name ? `?name=${encodeURIComponent(name)}` : ''}`), { auth }),
  };
}

/** XHR khi có (để báo tiến độ upload), nếu không thì fetch. */
function defaultUploader(doFetch: typeof fetch): Uploader {
  return (req) => {
    if (typeof XMLHttpRequest === 'undefined' || !req.onProgress) {
      return doFetch(req.url, { method: 'PUT', headers: req.headers, body: req.body });
    }
    return new Promise<Response>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', req.url);
      for (const [k, v] of Object.entries(req.headers)) xhr.setRequestHeader(k, v);
      xhr.upload.onprogress = (e) => req.onProgress?.(e.loaded, e.lengthComputable ? e.total : req.body.size);
      xhr.onload = () =>
        resolve(
          new Response(xhr.status === 204 ? null : xhr.responseText, {
            status: xhr.status,
            headers: { 'Content-Type': xhr.getResponseHeader('Content-Type') ?? 'application/json' },
          }),
        );
      xhr.onerror = () => reject(new TypeError('network'));
      xhr.ontimeout = () => reject(new TypeError('timeout'));
      xhr.timeout = 120_000;
      xhr.send(req.body);
    });
  };
}

/**
 * Chạy `fn` và thử lại khi lỗi có thể thử lại (mạng, 5xx, 429), chờ tăng dần.
 * Lỗi khác (400, 401, 413…) ném ngay.
 */
export async function withRetry<T>(
  fn: (attempt: number) => Promise<T>,
  opts: { retries?: number; delays?: number[]; sleep?: (ms: number) => Promise<void> } = {},
): Promise<T> {
  const retries = opts.retries ?? 3;
  const delays = opts.delays ?? [800, 2000, 4000];
  const sleep = opts.sleep ?? ((ms) => new Promise<void>((r) => setTimeout(r, ms)));
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn(attempt);
    } catch (err) {
      const retryable = err instanceof ApiError ? err.retryable : true;
      if (!retryable || attempt >= retries) throw err;
      await sleep(delays[Math.min(attempt, delays.length - 1)] ?? 1000);
    }
  }
}

/** Tên file trong URL `/media/<mã>/<tên>` (để gọi DELETE). */
export function mediaNameFromUrl(url: string): string | null {
  const m = /\/media\/[^/]+\/([a-z0-9-]{1,40}\.(?:webp|avif|jpg|mp3))$/.exec(url);
  return m ? m[1]! : null;
}
