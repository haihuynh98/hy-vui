import { EVENT_KIND_LABELS, type WeddingEvent } from '@wedding/shared';
import { fmtDate, fmtTime, parseVnDate, vnParts } from '../lib/datetime';
import { html, type SafeHtml } from '../lib/html';
import { sanitizeLinkUrl } from '../lib/url';
import type { RenderContext } from '../types';

/** Link "Chỉ đường": mapsUrl (https) → toạ độ → tìm theo tên + địa chỉ. */
export function directionsUrl(ev: WeddingEvent): string {
  const maps = sanitizeLinkUrl(ev.mapsUrl);
  if (maps) return maps;
  if (typeof ev.lat === 'number' && typeof ev.lng === 'number' && Number.isFinite(ev.lat) && Number.isFinite(ev.lng)) {
    return `https://www.google.com/maps/search/?api=1&query=${ev.lat},${ev.lng}`;
  }
  const q = [ev.venueName, ev.address].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

export function eventTitle(ev: WeddingEvent): string {
  return ev.title?.trim() || EVENT_KIND_LABELS[ev.kind] || 'Sự kiện';
}

export interface ScheduleOptions {
  /** Hiện nút "Thêm vào lịch" dạng viền (mặc định) – theme đặt class nút. */
  mapBtnClass?: string;
  calBtnClass?: string;
  /** Hiện dòng ngày âm dưới ngày dương (mặc định true). */
  lunar?: boolean;
  /** Chữ trước ngày âm, mặc định "Tức ngày". */
  lunarPrefix?: string;
  /** Hình minh hoạ đầu thẻ theo loại sự kiện (SVG tĩnh của theme). */
  icon?: (kind: WeddingEvent['kind']) => SafeHtml;
}

/** Danh sách thẻ sự kiện; rỗng nếu không có sự kiện. */
export function scheduleCards(ctx: RenderContext, o: ScheduleOptions = {}): SafeHtml {
  if (!ctx.events.length) return html``;
  return html`<div class="sh-events">${ctx.events.map((ev) => {
    const ms = parseVnDate(ev.startsAt);
    const p = ms === null ? null : vnParts(ms);
    return html`<article class="sh-ev">${o.icon?.(ev.kind)}<p class="sh-ev-lbl">${eventTitle(ev)}</p><p class="sh-ev-time">${
      p ? fmtTime(p) : '--:--'
    }</p>${p ? html`<p class="sh-ev-date">${p.weekday}, ${fmtDate(p)}</p>` : ''}${
      ms !== null && o.lunar !== false && ctx.lunarOf(ms) ? html`<p class="sh-ev-lunar">${o.lunarPrefix ?? 'Tức ngày'} ${ctx.lunarOf(ms)}</p>` : ''
    }<p class="sh-ev-place">${ev.venueName}<br>${ev.address}</p>${
      ev.hideActions
        ? ''
        : html`<div class="sh-ev-actions"><a class="sh-btn ${
            o.mapBtnClass ?? 'sh-btn--solid'
          }" href="${directionsUrl(ev)}" target="_blank" rel="noopener noreferrer" data-sh-map="${ev.id}">Chỉ đường</a>${
            ms === null ? '' : html`<button type="button" class="sh-btn ${o.calBtnClass ?? 'sh-btn--outline'}" data-sh-ics="${ev.id}">Thêm vào lịch</button>`
          }</div>`
    }</article>`;
  })}</div>`;
}
