/** Bindings của Worker phục vụ thiệp (khớp với wrangler.jsonc). */
export interface Env {
  /** Domain gốc, ví dụ "thiepcuoi.vn". Thiệp nằm ở `<mã>.<ROOT_DOMAIN>`. */
  ROOT_DOMAIN: string;
  /** D1 – metadata thiệp. Giai đoạn 1 mới dùng. */
  DB: D1Database;
  /** R2 – HTML đã build, ảnh, nhạc. Giai đoạn 1 mới dùng. */
  BUCKET: R2Bucket;
}
