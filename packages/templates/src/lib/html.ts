/**
 * Tagged template `html` tự escape mọi giá trị chèn vào – cách duy nhất để sinh markup
 * trong package này. Không dùng eval/new Function (Workers cấm), không cần engine template.
 *
 *   html`<p class="x">${userText}</p>`      // userText được escape
 *   html`<a href="${safeUrl(u)}">…</a>`     // URL phải qua safeUrl/attrUrl trước
 *   html`<div>${otherHtml}</div>`           // SafeHtml lồng nhau giữ nguyên
 *
 * Quy ước: attribute LUÔN đặt trong dấu nháy kép, nên escape `& < > " '` là đủ cho cả
 * text node lẫn giá trị attribute.
 */

export class SafeHtml {
  constructor(readonly value: string) {}
  toString(): string {
    return this.value;
  }
}

const ESC: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '`': '&#96;',
};

/** Escape chuỗi cho text node và attribute (trong nháy kép). */
export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"'`]/g, (ch) => ESC[ch] ?? ch);
}

export type HtmlValue = SafeHtml | string | number | boolean | null | undefined | readonly HtmlValue[];

function toHtml(v: HtmlValue): string {
  if (v === null || v === undefined || v === false || v === true) return '';
  if (v instanceof SafeHtml) return v.value;
  if (Array.isArray(v)) return v.map(toHtml).join('');
  return escapeHtml(v);
}

export function html(strings: TemplateStringsArray, ...values: HtmlValue[]): SafeHtml {
  let out = strings[0] ?? '';
  for (let i = 0; i < values.length; i++) {
    out += toHtml(values[i]) + (strings[i + 1] ?? '');
  }
  return new SafeHtml(out);
}

/** Đánh dấu chuỗi do CHÍNH package sinh ra (CSS, JS, SVG tĩnh) là an toàn. Không bao giờ dùng với dữ liệu người dùng. */
export function raw(trusted: string): SafeHtml {
  return new SafeHtml(trusted);
}

/** Văn bản nhiều dòng: escape rồi đổi xuống dòng thành `<br>`. */
export function multiline(text: string | undefined): SafeHtml {
  return new SafeHtml(
    escapeHtml(text ?? '')
      .replace(/\r\n?/g, '\n')
      .replace(/\n/g, '<br>'),
  );
}

/**
 * JSON nhúng trong `<script type="application/json">`: thoát `<`, `>`, `&`, U+2028/2029
 * để không thể đóng thẻ script (`</script>`) hay mở comment HTML.
 */
export function jsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
