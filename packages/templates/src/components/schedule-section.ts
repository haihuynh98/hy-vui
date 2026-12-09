import { html, type SafeHtml } from '../lib/html';
import type { RenderContext } from '../types';
import { scheduleCards, type ScheduleOptions } from './schedule';
import { section } from './section';

/** Section lịch trình – ẩn nếu không có sự kiện. */
export function schedule(ctx: RenderContext, title: string, o?: ScheduleOptions): SafeHtml {
  return ctx.events.length ? section('schedule', title, scheduleCards(ctx, o)) : html``;
}
