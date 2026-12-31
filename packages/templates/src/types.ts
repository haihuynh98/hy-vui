import type { ImageRef, InvitationData, PersonInfo, WeddingEvent } from '@wedding/shared';
import type { SafeHtml } from './lib/html';
import type { VnDateParts } from './lib/datetime';

/** Tuỳ chọn cho `render()`. */
export interface RenderOptions {
  /**
   * Chế độ xem trước trong wizard:
   * - không nạp gtag, không gửi sự kiện tracking;
   * - cho phép ảnh/nhạc `blob:` / `data:` (chưa upload);
   * - khối thiếu ảnh hiện nhãn gợi ý ("Ảnh cưới chính"…) thay vì khối màu trơn.
   */
  preview?: boolean;
  /**
   * Origin của thiệp, vd `https://lan-minh.hyvui.com`. Dùng cho og:url và đổi ảnh
   * `/media/…` thành URL tuyệt đối trong og:image (Zalo/Messenger cần URL tuyệt đối).
   */
  baseUrl?: string;
  /** Bỏ qua màn "Mở thiệp" (wizard xem trước từng bước). Nhạc khi đó chỉ phát khi bấm nút nhạc. */
  skipCover?: boolean;
  /**
   * Ghi đè cấu hình manifest khi render – CHỈ để xem thử/kiểm thử (script sample, wizard muốn
   * cho xem kiểu mở khác). API build không dùng.
   */
  overrides?: { cover?: CoverVariant; ambient?: AmbientEffect };
  /**
   * Origin trang chủ nền tảng (builder), mặc định `https://hyvui.com`. Dùng cho link ghi nguồn
   * ở chân thiệp (mở tab mới) và favicon Hỷ Vui (`<platformUrl>/favicon.svg`, `/apple-touch-icon.png`).
   */
  platformUrl?: string;
  /**
   * Chỉ có tác dụng cùng `preview`: hiện khung giữ chỗ "Quảng cáo" ở cuối thiệp gói miễn phí,
   * để người tạo thiệp thấy trước vị trí banner. Wizard bật; ảnh demo/thumbnail không bật.
   */
  adPlaceholder?: boolean;
}

/** Origin mặc định của nền tảng (builder). */
export const DEFAULT_PLATFORM_URL = 'https://hyvui.com';

/** Kiểu màn mở thiệp. Xem `THEMING.md` để biết cấu trúc DOM và biến CSS của từng kiểu. */
export type CoverVariant = 'classic' | 'envelope' | 'doors' | 'fold' | 'film' | 'seal';
export const COVER_VARIANTS: readonly CoverVariant[] = ['classic', 'envelope', 'doors', 'fold', 'film', 'seal'];

/** Hiệu ứng rơi nhẹ phía sau nội dung (canvas, ≤ 18 hạt). */
export type AmbientEffect = 'petals' | 'leaves' | 'hy' | 'stars' | 'snow' | 'none';
export const AMBIENT_EFFECTS: readonly AmbientEffect[] = ['petals', 'leaves', 'hy', 'stars', 'snow', 'none'];

/** `single`: một cột; `split`: desktop chia đôi (ảnh cố định trái / nội dung phải), mobile xếp chồng. */
export type ThemeLayout = 'single' | 'split';

/** Một bảng màu của mẫu. `colors` là các biến CSS (không kèm `--`). */
export interface ThemePalette {
  id: string;
  name: string;
  colors: Record<string, string>;
}

export type SectionId =
  | 'cover'
  | 'hero'
  | 'countdown'
  | 'calendar'
  | 'invitation'
  | 'schedule'
  | 'sessions'
  | 'gallery'
  | 'gift'
  | 'thanks'
  | 'music';

/** Nội dung `manifest.json` của mỗi mẫu – wizard đọc qua `listTemplates()`. */
export interface ThemeManifest {
  id: string;
  name: string;
  description: string;
  /** Bảng màu, phần tử đầu là mặc định. */
  palettes: ThemePalette[];
  /** Các khối mẫu hỗ trợ, theo thứ tự hiển thị. */
  sections: SectionId[];
  /** Số ảnh tối đa mẫu hiển thị: tổng ảnh mọi session và số ảnh gallery (hero luôn 1). */
  maxImages: { sessions: number; gallery: number };
  /** Google Fonts dùng trong mẫu (tên family đúng như trên Google Fonts; mọi font phải có subset vietnamese). */
  fonts: string[];
  /** Thứ tự hiển thị trong thư viện mẫu (nhỏ trước), sau nhóm mẫu mới. Mẫu đầu danh sách là mặc định của wizard. */
  order: number;
  /** Mẫu mới: có chip "Mẫu mới" và đứng đầu danh sách (trong nhóm, `order` lớn hơn = ra sau = đứng trước). Hết mới thì xoá dòng này. */
  isNew?: boolean;
  /** Màn mở thiệp. */
  cover: { variant: CoverVariant };
  /** Hiệu ứng rơi nhẹ. Màu lấy từ biến CSS `--fx-color` (mặc định `--accent`). */
  ambient: AmbientEffect;
  /** Bố cục trang, mặc định `single`. */
  layout?: ThemeLayout;
  /** Ảnh chia sẻ mạng xã hội 1200×630 (xem `src/og/`). Mẫu nào cũng nên có. */
  og?: OgSpec;
}

/** Khung viền ảnh OG. */
export type OgFrame = 'none' | 'single' | 'double' | 'ornament';
export const OG_FRAMES: readonly OgFrame[] = ['none', 'single', 'double', 'ornament'];

/** Hoạ tiết riêng của ảnh OG (hình học đơn giản, tự vẽ). */
export type OgMotif = 'none' | 'hy' | 'stars' | 'seal' | 'petals' | 'leaves' | 'film' | 'rules' | 'masthead' | 'split';
export const OG_MOTIFS: readonly OgMotif[] = ['none', 'hy', 'stars', 'seal', 'petals', 'leaves', 'film', 'rules', 'masthead', 'split'];

/** Một font Google Fonts dùng trên ảnh OG (phải có subset vietnamese). */
export interface OgFont {
  family: string;
  weight: number;
  italic?: boolean;
  /** Viết hoa toàn bộ. */
  upper?: boolean;
}

/**
 * Cấu hình ảnh OG của một mẫu. Các màu là TÊN BIẾN palette (không kèm `--`, ví dụ `"gold"`)
 * hoặc `#RRGGBB` – nhờ vậy mỗi palette cho ra một ảnh đúng tông.
 */
export interface OgSpec {
  /** Nền toàn ảnh. */
  bg: string;
  /** Tấm thiệp bên trong (tuỳ chọn) – chữ nằm trên tấm này. */
  panel?: string;
  /** Chữ chính (ngày). */
  ink: string;
  /** Tên cô dâu chú rể (mặc định `ink`). */
  title?: string;
  /** Chữ phụ (âm lịch). */
  muted: string;
  /** Dòng mời nhỏ, hoạ tiết phân cách. */
  accent: string;
  /** Khung viền. */
  line: string;
  /** Màu hoạ tiết riêng (cánh hoa, chữ trên dấu sáp…), mặc định `accent`. */
  decor?: string;
  frame: OgFrame;
  motif: OgMotif;
  /** Dòng mời nhỏ phía trên tên, ví dụ "Trân trọng kính mời". */
  kicker: string;
  /** Font tên (tiêu đề). */
  display: OgFont;
  /** Font dòng mời + ngày. */
  body: OgFont;
}

/** Dữ liệu đã chuẩn bị sẵn cho component (đã sắp xếp, cắt theo giới hạn mẫu). */
export interface RenderContext {
  data: InvitationData;
  opts: Required<Pick<RenderOptions, 'preview' | 'skipCover' | 'platformUrl' | 'adPlaceholder'>> & { baseUrl: string | null };
  manifest: ThemeManifest;
  groom: PersonInfo;
  bride: PersonInfo;
  /** Ngày cưới theo giờ VN, null nếu chuỗi ngày không hợp lệ (chỉ xảy ra ở preview). */
  date: VnDateParts | null;
  /** Ngày âm của ngày cưới: `couple.lunarDate` nhập tay, không có thì tự tính. Rỗng nếu không có ngày. */
  lunar: string;
  /** Ngày âm của một mốc (epoch ms): trùng ngày cưới và có nhập tay → dùng bản nhập tay, không thì tự tính. */
  lunarOf(ms: number | null): string;
  /** Kiểu mở thiệp và hiệu ứng thực tế (manifest + overrides). */
  coverVariant: CoverVariant;
  ambient: AmbientEffect;
  /** Tên khách mời riêng đang bật (features.guestNames === true và có danh sách). */
  guestNames: boolean;
  /** Mốc đếm ngược (epoch ms) hoặc null. */
  countdownTarget: number | null;
  events: WeddingEvent[];
  sessions: { title: string; description?: string; images: ImageRef[] }[];
  gallery: ImageRef[];
  /** URL ảnh/nhạc đã qua sanitize theo chính sách hiện tại. */
  mediaUrl(url: string | undefined): string | null;
}

/** Một mẫu: manifest + CSS + hàm ghép các component. */
export interface Theme {
  manifest: ThemeManifest;
  /** href Google Fonts. */
  fontsHref: string;
  /** CSS riêng của mẫu (dùng biến màu từ palette). */
  css: string;
  /** Sinh phần thân trang (trong `.sh-page`). */
  body(ctx: RenderContext): SafeHtml;
  /** Màn "Mở thiệp" của mẫu. */
  cover(ctx: RenderContext): SafeHtml;
}
