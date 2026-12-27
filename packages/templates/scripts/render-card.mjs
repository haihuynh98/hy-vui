// Xuất ảnh thiệp dọc (gửi Zalo) của mọi mẫu để xem bằng mắt.
//
//   node scripts/render-card.mjs --out /đường/dẫn [--only vo-o-ly] [--photo anh.webp] [--long]
import { build } from 'esbuild';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import qrcode from 'qrcode-generator';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ensureOgFonts } from './og-node.mjs';

const pkgDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const argVal = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : undefined);
const outDir = argVal('--out') ?? join(pkgDir, 'dist-sample', 'card');
const only = argVal('--only');
const url = 'https://minh-lan.hyvui.com';

await mkdir(outDir, { recursive: true });
const tmpFile = join(outDir, '.bundle.mjs');
await build({ entryPoints: [join(pkgDir, 'src/index.ts')], bundle: true, format: 'esm', platform: 'neutral', mainFields: ['module', 'main'], outfile: tmpFile, logLevel: 'warning' });
const lib = await import(pathToFileURL(tmpFile).href);
await rm(tmpFile);

const q = qrcode(0, 'M');
q.addData(url);
q.make();
const qr = { size: q.getModuleCount(), isDark: (r, k) => q.isDark(r, k) };
const img = argVal('--photo') ? await loadImage(argVal('--photo')) : null;
const photo = img && { image: img, width: img.width, height: img.height };

for (const t of lib.listTemplates().filter((x) => !only || x.id === only)) {
  const data = lib.sampleData(t.id);
  if (args.includes('--long')) {
    Object.assign(data.couple.groom, { shortName: 'Nguyễn Hoàng Bảo Khôi Nguyên', fullName: 'Nguyễn Hoàng Bảo Khôi Nguyên' });
    Object.assign(data.couple.bride, { shortName: 'Tôn Nữ Thị Phương Quỳnh Như Ý', fullName: 'Tôn Nữ Thị Phương Quỳnh Như Ý' });
    const e = data.events.at(-1);
    e.address = 'Tầng 5, Trung tâm tiệc cưới và hội nghị Hoàng Gia, số 1234 đường Nguyễn Thị Minh Khai, phường Bến Thành, Quận 1, Thành phố Hồ Chí Minh';
    while (data.events.length < 8) data.events.push({ ...e, id: `e${data.events.length}` });
  }
  const model = lib.cardModel(data, url);
  await ensureOgFonts(lib, model);
  for (const kind of lib.CARD_KINDS) {
    const canvas = createCanvas(lib.CARD_WIDTH, lib.CARD_HEIGHT);
    lib.drawCard(canvas.getContext('2d'), model, kind, qr, photo);
    await writeFile(join(outDir, `${t.id}--${kind}.jpg`), await canvas.encode('jpeg', 88));
  }
}
