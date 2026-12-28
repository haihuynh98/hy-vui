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
   * Danh sách subdomain chặn thêm, phân tách bằng dấu phẩy (ví dụ "shop,news").
   * Host có nhãn trong danh sách này không bao giờ được coi là thiệp.
   */
  EXTRA_RESERVED?: string;
  /**
   * Domain cũ, phân tách bằng dấu phẩy (ví dụ "hyvui.com"). Request tới domain cũ:
   * `<mã>.<cũ>` → 301 `<mã>.<ROOT_DOMAIN>`, `<LEGACY_BUILDER_LABEL>.<cũ>` → 301 builder,
   * `api.<cũ>` → 308 `api.<ROOT_DOMAIN>`, còn lại (domain gốc, www…) → passthrough về origin.
   */
  LEGACY_DOMAINS?: string;
  /** Nhãn builder cũ trên domain cũ (ví dụ "songhy"). */
  LEGACY_BUILDER_LABEL?: string;
  /** Origin của builder (link "Tạo thiệp" trên trang hết hạn, frame-ancestors). */
  BUILDER_ORIGIN?: string;
  /** Secret (tuỳ chọn): muối cho khoá khách ẩn danh của bộ đếm. Không có → dùng ROOT_DOMAIN. */
  VISITOR_SALT?: string;
  /**
   * Công tắc banner AdSense cuối trang thiệp gói free: "off" → gỡ khối quảng cáo khỏi HTML khi trả
   * về (không cần build lại thiệp). Mặc định / "on" → giữ nguyên.
   */
  INVITATION_ADS?: string;
  /** D1 – metadata thiệp (bảng `invitations`, `event_hits`). */
  DB: D1Database;
  /** R2 – HTML đã build (`sites/<mã>/index.html`), ảnh, nhạc (`media/<mã>/…`). */
  BUCKET: R2Bucket;
}
