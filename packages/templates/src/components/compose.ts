import { html, type SafeHtml } from '../lib/html';
import type { RenderContext, SectionId } from '../types';
import { monthCalendar } from './calendar';
import { families } from './families';
import { giftCards, hasGift, type GiftOptions } from './gift';
import { countdown, dateLine, heroImage, lunarLine, names } from './hero';
import { galleryGrid, sessionCards } from './photos';
import { schedule } from './schedule-section';
import { adSlot, section } from './section';
import { thanks } from './thanks';

/** Tiêu đề/câu chữ mặc định của các khối – theme ghi đè từng phần. */
export interface SectionLabels {
  heroKicker: string;
  calendar: string;
  invitation: string;
  invitationLead: string;
  schedule: string;
  sessions: string;
  gallery: string;
  galleryHint: string;
  gift: string;
  giftLead: string;
  giftGroom: string;
  giftBride: string;
  thanks: string;
}

export const DEFAULT_LABELS: SectionLabels = {
  heroKicker: 'Trân trọng báo tin lễ thành hôn',
  calendar: 'Ngày chung đôi',
  invitation: 'Lời mời',
  invitationLead:
    'Sự hiện diện của bạn là niềm vinh hạnh cho gia đình chúng tôi. Trân trọng kính mời bạn đến chung vui trong ngày trọng đại.',
  schedule: 'Lịch trình ngày cưới',
  sessions: 'Những khoảnh khắc',
  gallery: 'Album ảnh',
  galleryHint: 'Chạm vào ảnh để xem lớn',
  gift: 'Hộp mừng cưới',
  giftLead: 'Gửi lời chúc và quà mừng qua mã QR bên dưới',
  giftGroom: 'Mừng cưới chú rể',
  giftBride: 'Mừng cưới cô dâu',
  thanks: 'Cảm ơn',
};

export type SectionRenderer = (ctx: RenderContext, labels: SectionLabels) => SafeHtml;

export interface ComposeOptions {
  /** Ghi đè câu chữ. */
  labels?: Partial<SectionLabels>;
  /** Ghi đè markup của từng khối (hook tuỳ biến). Trả `html\`\`` để ẩn khối. */
  overrides?: Partial<Record<SectionId, SectionRenderer>>;
  /** Thứ tự khối; mặc định `manifest.sections`. Khối không có trong danh sách sẽ không hiện. */
  order?: readonly SectionId[];
  /** Tuỳ chọn cho thẻ mừng cưới mặc định. */
  gift?: Partial<GiftOptions>;
}

/** Markup mặc định của từng khối. Khối không có dữ liệu tự ẩn. */
export const DEFAULT_SECTIONS: Record<SectionId, SectionRenderer> = {
  cover: () => html``, // màn mở do theme.cover() sinh
  music: () => html``, // nút nhạc nằm trong header()/footer()
  hero: (ctx, l) => {
    const n = names(ctx);
    return html`<section class="sh-hero"><p class="sh-kicker">${l.heroKicker}</p><h1 class="sh-names">${n.groom}<br><span class="sh-amp">&amp;</span><br>${n.bride}</h1>${
      ctx.date ? html`<p class="sh-date">${dateLine(ctx)}</p>` : ''
    }${lunarLine(ctx)}</section>
${heroImage(ctx)}`;
  },
  countdown: (ctx) => countdown(ctx),
  calendar: (ctx, l) => {
    const cal = monthCalendar(ctx);
    return cal.value ? section('calendar', l.calendar, html`${cal}${lunarLine(ctx)}`) : html``;
  },
  invitation: (ctx, l) => section('invitation', l.invitation, families(ctx), { lead: l.invitationLead }),
  schedule: (ctx, l) => schedule(ctx, l.schedule),
  sessions: (ctx, l) => (ctx.sessions.length ? section('sessions', l.sessions, sessionCards(ctx)) : html``),
  gallery: (ctx, l) => {
    const g = galleryGrid(ctx, l.galleryHint);
    return g.value ? section('gallery', l.gallery, g) : html``;
  },
  gift: (ctx, l) =>
    hasGift(ctx)
      ? section('gift', l.gift, giftCards(ctx, { groomLabel: l.giftGroom, brideLabel: l.giftBride }), { lead: l.giftLead })
      : html``,
  thanks: (ctx, l) => thanks(ctx, { title: l.thanks, signature: true }),
};

/**
 * Ghép thân trang theo thứ tự `manifest.sections` (hoặc `o.order`), mỗi khối lấy từ `o.overrides`
 * nếu có, không thì dùng `DEFAULT_SECTIONS`. Tự chèn chỗ quảng cáo (gói free) sau `schedule` và `gallery`.
 * Theme bọc kết quả trong khung của mình (`.sh-wrap`, header…).
 */
export function composeBody(ctx: RenderContext, o: ComposeOptions = {}): SafeHtml {
  const labels: SectionLabels = { ...DEFAULT_LABELS, ...o.labels };
  const order = o.order ?? ctx.manifest.sections;
  const giftOverride: SectionRenderer | undefined = o.gift
    ? (c, l) =>
        hasGift(c)
          ? section('gift', l.gift, giftCards(c, { groomLabel: l.giftGroom, brideLabel: l.giftBride, ...o.gift }), { lead: l.giftLead })
          : html``
    : undefined;
  return html`${order.map((id) => {
    const fn = o.overrides?.[id] ?? (id === 'gift' ? giftOverride : undefined) ?? DEFAULT_SECTIONS[id];
    const out = fn ? fn(ctx, labels) : html``;
    const ad = id === 'schedule' ? adSlot(ctx.data.plan, 'after-schedule') : id === 'gallery' ? adSlot(ctx.data.plan, 'after-gallery') : '';
    return html`${out}${ad}\n`;
  })}`;
}
