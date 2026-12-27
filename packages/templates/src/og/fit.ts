/**
 * Co chữ cho ảnh OG – hàm thuần, không phụ thuộc canvas (test được bằng hàm đo giả).
 *
 * `measure(text, size)` trả bề rộng (px) của `text` ở cỡ chữ `size`. Bề rộng chữ tỉ lệ thuận
 * với cỡ chữ nên chỉ cần đo một lần ở cỡ tham chiếu.
 */
export type MeasureFn = (text: string, size: number) => number;

const REF = 100;

/** Cỡ chữ lớn nhất trong [minSize, maxSize] để `text` vừa `maxWidth` (không đảm bảo vừa nếu chạm minSize). */
export function fitSize(measure: MeasureFn, text: string, maxWidth: number, maxSize: number, minSize: number): number {
  const w = measure(text, REF);
  if (!(w > 0)) return maxSize;
  return Math.max(minSize, Math.min(maxSize, Math.floor((maxWidth * REF) / w)));
}

/** Cắt bớt cuối chuỗi và thêm "…" cho tới khi vừa `maxWidth` ở cỡ `size`. */
export function ellipsize(measure: MeasureFn, text: string, maxWidth: number, size: number): string {
  if (measure(text, size) <= maxWidth) return text;
  const chars = Array.from(text);
  while (chars.length > 1 && measure(chars.join('').trimEnd() + '…', size) > maxWidth) chars.pop();
  return chars.join('').trimEnd() + '…';
}

export interface TitleBox {
  maxWidth: number;
  maxHeight: number;
  maxSize: number;
  minSize: number;
  /** Khoảng cách dòng theo bội số cỡ chữ. */
  lineHeight: number;
}

export interface TitleFit {
  lines: string[];
  size: number;
}

/**
 * Tên đôi uyên ương: một dòng "A & B" nếu đủ lớn, không thì hai dòng "A" / "& B".
 * Chọn phương án cho cỡ chữ lớn hơn (ưu tiên một dòng khi chênh lệch nhỏ). Nếu ngay cả ở
 * `minSize` vẫn tràn thì cắt "…" – tên dài không bao giờ tràn khung.
 */
export function fitTitle(measure: MeasureFn, groom: string, bride: string, box: TitleBox): TitleFit {
  const g = groom.trim();
  const b = bride.trim();
  const one = [`${g} & ${b}`];
  const two = [g, `& ${b}`];
  const sizeFor = (lines: string[]) => {
    const byHeight = box.maxHeight / (lines.length * box.lineHeight);
    const byWidth = Math.min(...lines.map((l) => fitSize(measure, l, box.maxWidth, box.maxSize, 1)));
    return Math.floor(Math.min(box.maxSize, byHeight, byWidth));
  };
  const s1 = sizeFor(one);
  const s2 = sizeFor(two);
  const pick = s1 >= box.maxSize * 0.8 || s1 * 1.15 >= s2 ? { lines: one, size: s1 } : { lines: two, size: s2 };
  const size = Math.max(box.minSize, pick.size);
  return { size, lines: pick.lines.map((l) => ellipsize(measure, l, box.maxWidth, size)) };
}

/** Xuống dòng theo từ cho vừa `maxWidth`, tối đa `maxLines` dòng (dòng cuối cắt "…" nếu còn thừa chữ). */
export function wrapText(measure: MeasureFn, text: string, maxWidth: number, size: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  while (words.length) {
    const next = cur ? `${cur} ${words[0]}` : words[0]!;
    if (!cur || measure(next, size) <= maxWidth) {
      cur = next;
      words.shift();
    } else {
      if (lines.length === maxLines - 1) break;
      lines.push(cur);
      cur = '';
    }
  }
  if (cur) lines.push(words.length ? `${cur} ${words.join(' ')}` : cur);
  return lines.map((l) => ellipsize(measure, l, maxWidth, size));
}
