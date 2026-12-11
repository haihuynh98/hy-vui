// Vẽ ảnh OG (1200×630 JPEG) trong Node bằng @napi-rs/canvas (devDependency) – dùng chung cho
// scripts/render-og.mjs và scripts/seed-demo.mjs. Hàm vẽ là `drawOgCard` của @wedding/templates
// (cùng code builder chạy trên trình duyệt).
//
// Font: tải file TTF từ Google Fonts (css2 không gửi User-Agent trình duyệt → trả TrueType đầy đủ,
// có dấu tiếng Việt), lưu cache ở packages/templates/.cache/og-fonts/ (gitignore) rồi đăng ký với canvas.
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CACHE = join(dirname(fileURLToPath(import.meta.url)), '..', '.cache', 'og-fonts');
const registered = new Set();

async function canvasLib() {
  try {
    return await import('@napi-rs/canvas');
  } catch {
    throw new Error('Thiếu @napi-rs/canvas – chạy `npm install` ở thư mục gốc repo.');
  }
}

/** Tải (có cache) và đăng ký các font mà ảnh OG cần. `lib` = module @wedding/templates đã bundle. */
export async function ensureOgFonts(lib, model) {
  const { GlobalFonts } = await canvasLib();
  await mkdir(CACHE, { recursive: true });
  for (const req of lib.ogFontRequests(model)) {
    const url = lib.googleFontCssUrl(req);
    if (registered.has(url)) continue;
    const id = createHash('sha256').update(url).digest('hex').slice(0, 16);
    const file = join(CACHE, `${req.font.family.replace(/\W+/g, '-')}-${req.font.weight}${req.font.italic ? 'i' : ''}-${id}.ttf`);
    if (!existsSync(file)) {
      const css = await (await fetch(url)).text();
      const src = /src:\s*url\(([^)]+)\)\s*format\('truetype'\)/.exec(css)?.[1];
      if (!src) throw new Error(`Không lấy được font TTF: ${url}`);
      const res = await fetch(src);
      if (!res.ok) throw new Error(`Tải font lỗi ${res.status}: ${src}`);
      await writeFile(file, Buffer.from(await res.arrayBuffer()));
    }
    if (!GlobalFonts.registerFromPath(file, req.font.family)) throw new Error(`Không đăng ký được font ${file}`);
    registered.add(url);
  }
}

/**
 * Vẽ ảnh OG cho `data` (InvitationData đã hợp lệ). Trả `{ buffer, model }`.
 * `format`: 'jpeg' (mặc định, q 0.85) hoặc 'png'.
 */
export async function renderOgImage(lib, data, { format = 'jpeg', quality = 85 } = {}) {
  const { createCanvas } = await canvasLib();
  const model = lib.ogCardModel(data);
  await ensureOgFonts(lib, model);
  const canvas = createCanvas(lib.OG_WIDTH, lib.OG_HEIGHT);
  lib.drawOgCard(canvas.getContext('2d'), model);
  const buffer = format === 'png' ? await canvas.encode('png') : await canvas.encode('jpeg', quality);
  return { buffer, model };
}

