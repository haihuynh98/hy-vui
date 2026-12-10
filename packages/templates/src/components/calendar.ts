import { solarToLunar } from '@wedding/shared';
import { fmtDate } from '../lib/datetime';
import { html, type SafeHtml } from '../lib/html';
import type { RenderContext } from '../types';

export interface CalendarOptions {
  /** Hiện ngày âm nhỏ dưới mỗi ngày (mặc định true). Ngày mùng 1 hiện dạng "1/12". */
  lunar?: boolean;
  /** Nhãn tháng, mặc định "Tháng 1 · 2027". */
  title?: string;
}

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

/**
 * Lịch tháng của ngày cưới (tuần bắt đầu Thứ Hai), khoanh ngày cưới.
 * Rỗng nếu không có ngày cưới hợp lệ. Tính lúc build – không cần JS.
 *
 * Markup: `.sh-cal > .sh-cal-head + .sh-cal-grid > (.sh-cal-wd × 7, .sh-cal-e (ô trống), .sh-cal-d > b (ngày) + i (âm))`;
 * ô ngày cưới có thêm `.is-wed`. Biến CSS: `--cal-accent`, `--cal-on-accent`, `--cal-muted`.
 */
export function monthCalendar(ctx: RenderContext, o: CalendarOptions = {}): SafeHtml {
  const d = ctx.date;
  if (!d) return html``;
  const { year, month } = d;
  const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay(); // 0 = CN
  const offset = (first + 6) % 7;
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const showLunar = o.lunar !== false;
  const cells: SafeHtml[] = [];
  for (let i = 0; i < offset; i++) cells.push(html`<span class="sh-cal-e"></span>`);
  for (let day = 1; day <= days; day++) {
    const l = showLunar ? solarToLunar(day, month, year) : null;
    const lunar = l ? (l.day === 1 ? `${l.day}/${l.month}${l.leap ? 'n' : ''}` : String(l.day)) : '';
    const wed = day === d.day;
    const sun = (offset + day - 1) % 7 === 6;
    cells.push(
      html`<span class="sh-cal-d${sun ? ' sh-cal-sun' : ''}${wed ? ' is-wed' : ''}"${
        wed ? html` aria-current="date" aria-label="Ngày cưới ${fmtDate(d)}"` : ''
      }><b>${day}</b>${lunar ? html`<i>${lunar}</i>` : ''}</span>`,
    );
  }
  return html`<div class="sh-cal" aria-label="Lịch tháng ${month} năm ${year}"><p class="sh-cal-head">${
    o.title ?? `Tháng ${month} · ${year}`
  }</p><div class="sh-cal-grid">${WEEKDAYS.map((w, i) => html`<span class="sh-cal-wd${i === 6 ? ' sh-cal-sun' : ''}">${w}</span>`)}${cells}</div></div>`;
}
