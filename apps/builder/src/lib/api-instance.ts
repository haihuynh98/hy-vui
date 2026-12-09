import { createApiClient } from './api';
import { API_BASE } from './env';

/** Client dùng chung của ứng dụng. */
export const api = createApiClient({ baseUrl: API_BASE });
