// Chụp ảnh thumbnail cho bước "Chọn mẫu thiệp": mỗi mẫu một ảnh màn mở thiệp (khung điện thoại 390px,
// dữ liệu demo Minh & Lan, bảng màu mặc định) → public/template-thumbs/<mẫu>.webp (240×400).
//
//   node apps/builder/scripts/gen-template-thumbs.mjs [--only ruou-vang]
//
// Cần `playwright` có sẵn Chromium (npx playwright install chromium) và @napi-rs/canvas
// (devDependency của @wedding/templates) để nén WebP. Ảnh picsum trong dữ liệu mẫu được thay bằng
// ảnh nền trơn nên kết quả không phụ thuộc mạng. Kết quả commit vào public/ – chạy lại khi thêm mẫu
// hoặc đổi giao diện màn mở thiệp (test/thumbs.test.ts báo thiếu ảnh khi thêm mẫu mới).
import { build } from 'esbuild';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, '..', 'public', 'template-thumbs');
const tplEntry = join(here, '..', '..', '..', 'packages', 'templates', 'src', 'index.ts');
const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : undefined;

// Khung chụp: 390×650 (tỉ lệ 3:5) ở giữa màn 390×780, chụp @2x rồi thu về 240×400.
const VIEW = { width: 390, height: 780 };
const CROP = { x: 0, y: 65, width: 390, height: 650 };
const OUT = { width: 240, height: 400 };
// Mẫu có nội dung màn mở nằm thấp (chữ dồn xuống đáy) thì dời khung chụp xuống.
const CROP_Y = { editorial: 130 };

let chromium;
try {
  ({ chromium } = await import('playwright'));
} catch {
  throw new Error('Thiếu playwright: chạy `npm i -g playwright && npx playwright install chromium` rồi thử lại.');
}

const tmp = await mkdtemp(join(tmpdir(), 'hyvui-thumbs-'));
const bundle = join(tmp, 'templates.mjs');
await build({
  entryPoints: [tplEntry],
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  mainFields: ['module', 'main'],
  outfile: bundle,
  logLevel: 'warning',
});
const lib = await import(pathToFileURL(bundle).href);

// Ảnh thay cho picsum: một ô màu kem trơn (SVG), để chỗ ảnh không hiện chữ alt/ảnh vỡ.
const placeholder = `<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"><rect width="8" height="8" fill="#d9cfc4"/></svg>`;

await mkdir(outDir, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: VIEW, deviceScaleFactor: 2 });
await page.route('**/*', (route) => {
  const url = route.request().url();
  if (url.startsWith('file:') || url.startsWith('data:') || /fonts\.(googleapis|gstatic)\.com/.test(url)) return route.continue();
  if (route.request().resourceType() === 'image') {
    return route.fulfill({ status: 200, contentType: 'image/svg+xml', body: placeholder });
  }
  return route.abort(); // nhạc, analytics…
});

const results = [];
for (const t of lib.listTemplates().filter((x) => !only || x.id === only)) {
  const file = join(tmp, `${t.id}.html`);
  await writeFile(file, lib.render(lib.sampleData(t.id), { preview: true }));
  await page.goto(pathToFileURL(file).href, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1800); // chờ hiệu ứng xuất hiện của màn mở thiệp
  const png = await page.screenshot({ clip: { ...CROP, y: CROP_Y[t.id] ?? CROP.y } });

  const img = await loadImage(png);
  const c = createCanvas(OUT.width, OUT.height);
  c.getContext('2d').drawImage(img, 0, 0, OUT.width, OUT.height);
  const webp = await c.encode('webp', 82);
  await writeFile(join(outDir, `${t.id}.webp`), webp);
  results.push(`${t.id}.webp  ${(webp.length / 1024).toFixed(1)} KB`);
}
await browser.close();
await rm(tmp, { recursive: true, force: true });
console.log(`Đã xuất ${results.length} thumbnail vào ${outDir}:\n  ` + results.join('\n  '));
