/** Bindings của Worker phục vụ thiệp (khớp với wrangler.jsonc). */
export interface Env {
  /** Domain gốc, ví dụ "thiepcuoi.vn". Thiệp nằm ở `<mã>.<ROOT_DOMAIN>`. */
  ROOT_DOMAIN: string;
  /**
   * "true" khi ROOT_DOMAIN dùng chung với một website có sẵn: mọi request có Host
   * KHÔNG phải thiệp hợp lệ (domain gốc, www, subdomain dành riêng, Host lạ) được
   * chuyển nguyên về origin bằng `fetch(request)`. Mặc định "false".
   */
  PASSTHROUGH_NON_INVITATION?: string;
  /**
   * Host chính của nền tảng, ví dụ "songhy.hitechviet.vn": trả trang chủ Song Hỷ
   * (được index) và đường dẫn dự phòng `/t/<mã>`. Bỏ trống → dùng domain gốc.
   */
  PLATFORM_HOST?: string;
  /**
   * Danh sách subdomain chặn thêm, phân tách bằng dấu phẩy (ví dụ "shop,news").
   * Host có nhãn trong danh sách này không bao giờ được coi là thiệp.
   */
  EXTRA_RESERVED?: string;
  /** D1 – metadata thiệp. Giai đoạn 1 mới dùng. */
  DB: D1Database;
  /** R2 – HTML đã build, ảnh, nhạc. Giai đoạn 1 mới dùng. */
  BUCKET: R2Bucket;
}
