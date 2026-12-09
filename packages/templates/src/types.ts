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
   * Origin của thiệp, vd `https://lan-minh.hitechviet.vn`. Dùng cho og:url và đổi ảnh
   * `/media/…` thành URL tuyệt đối trong og:image (Zalo/Messenger cần URL tuyệt đối).
   */
  baseUrl?: string;
  /** Bỏ qua màn "Mở thiệp" (wizard xem trước từng bước). Nhạc khi đó chỉ phát khi bấm nút nhạc. */
  skipCover?: boolean;
}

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
  /** Google Fonts dùng trong mẫu (để wizard hiển thị). */
  fonts: string[];
}

/** Dữ liệu đã chuẩn bị sẵn cho component (đã sắp xếp, cắt theo giới hạn mẫu). */
export interface RenderContext {
  data: InvitationData;
  opts: Required<Pick<RenderOptions, 'preview' | 'skipCover'>> & { baseUrl: string | null };
  manifest: ThemeManifest;
  groom: PersonInfo;
  bride: PersonInfo;
  /** Ngày cưới theo giờ VN, null nếu chuỗi ngày không hợp lệ (chỉ xảy ra ở preview). */
  date: VnDateParts | null;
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
