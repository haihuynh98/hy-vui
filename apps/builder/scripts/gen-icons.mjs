// Xuất icon PNG/ICO của Hỷ Vui từ thiết kế của public/favicon.svg (nền đỏ son bo góc, chữ 囍 kem)
// cho nơi không dùng được SVG: iOS (apple-touch-icon 180×180), Zalo/Messenger, /favicon.ico.
//
//   node apps/builder/scripts/gen-icons.mjs
//
// Cần @napi-rs/canvas (devDependency của @wedding/templates). Font 囍: Noto Serif TC từ Google Fonts
// (chỉ xin đúng 1 ký tự). Kết quả commit vào public/ – chỉ chạy lại khi đổi thiết kế icon.
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const pub = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const BG = '#8E2C2A';
const INK = '#F4E4C1';
const CHAR = '囍';

const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@700&text=${encodeURIComponent(CHAR)}`)).text();
const src = /src:\s*url\(([^)]+)\)/.exec(css)?.[1];
if (!src) throw new Error('Không lấy được font Noto Serif TC');
const fontFile = join(await mkdtemp(join(tmpdir(), 'hyvui-icon-')), 'hy.ttf');
await writeFile(fontFile, Buffer.from(await (await fetch(src)).arrayBuffer()));
GlobalFonts.registerFromPath(fontFile, 'HyIcon');

/** `rounded`: bo góc như favicon.svg (rx 16/64); iOS tự bo nên apple-touch-icon để vuông. */
function draw(size, rounded) {
  const c = createCanvas(size, size);
  const g = c.getContext('2d');
  g.fillStyle = BG;
  if (rounded) {
    const r = size * 0.25;
    g.beginPath();
    g.roundRect(0, 0, size, size, r);
    g.fill();
  } else g.fillRect(0, 0, size, size);
  g.fillStyle = INK;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `700 ${Math.round(size * (rounded ? 0.6 : 0.56))}px HyIcon`;
  g.fillText(CHAR, size / 2, size * 0.53);
  return c.encode('png');
}

/** ICO chứa các ảnh PNG (hợp lệ từ Windows Vista, mọi trình duyệt hiện đại đọc được). */
function ico(pngs) {
  const head = Buffer.alloc(6 + 16 * pngs.length);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(pngs.length, 4);
  let offset = head.length;
  pngs.forEach(({ size, buf }, i) => {
    const e = 6 + 16 * i;
    head.writeUInt8(size >= 256 ? 0 : size, e);
    head.writeUInt8(size >= 256 ? 0 : size, e + 1);
    head.writeUInt16LE(1, e + 4); // planes
    head.writeUInt16LE(32, e + 6); // bpp
    head.writeUInt32LE(buf.length, e + 8);
    head.writeUInt32LE(offset, e + 12);
    offset += buf.length;
  });
  return Buffer.concat([head, ...pngs.map((p) => p.buf)]);
}

const p32 = await draw(32, true);
const p48 = await draw(48, true);
await writeFile(join(pub, 'favicon-32.png'), p32);
await writeFile(join(pub, 'favicon-192.png'), await draw(192, true));
await writeFile(join(pub, 'apple-touch-icon.png'), await draw(180, false));
await writeFile(join(pub, 'favicon.ico'), ico([{ size: 32, buf: p32 }, { size: 48, buf: p48 }]));
console.log('Đã ghi favicon-32.png, favicon-192.png, apple-touch-icon.png, favicon.ico vào', pub);
