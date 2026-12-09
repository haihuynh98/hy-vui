import { ApiError } from './errors';

export const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

interface SiteverifyResult {
  success: boolean;
  'error-codes'?: string[];
}

/**
 * Xác minh token Turnstile (header `CF-Turnstile-Response`) bằng siteverify.
 * Fail closed: thiếu secret, thiếu token, lỗi mạng → ném ApiError.
 */
export async function verifyTurnstile(
  secret: string | undefined,
  token: string | undefined | null,
  remoteIp: string | undefined,
): Promise<void> {
  if (!secret) throw new ApiError(500, 'config_error', 'Máy chủ chưa cấu hình Turnstile.');
  if (!token || token.length > 2048) {
    throw new ApiError(403, 'turnstile_required', 'Vui lòng hoàn tất bước xác minh chống robot.');
  }
  const form = new FormData();
  form.append('secret', secret);
  form.append('response', token);
  if (remoteIp) form.append('remoteip', remoteIp);
  let result: SiteverifyResult;
  try {
    const res = await fetch(SITEVERIFY_URL, { method: 'POST', body: form });
    result = (await res.json()) as SiteverifyResult;
  } catch {
    throw new ApiError(503, 'turnstile_unavailable', 'Không kiểm tra được xác minh chống robot, vui lòng thử lại.');
  }
  if (!result.success) {
    throw new ApiError(403, 'turnstile_failed', 'Xác minh chống robot không hợp lệ, vui lòng thử lại.', {
      errorCodes: result['error-codes'] ?? [],
    });
  }
}
