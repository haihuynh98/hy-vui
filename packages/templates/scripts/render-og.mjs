// Xuất ảnh OG (1200×630) của mọi mẫu × mọi bảng màu để xem bằng mắt.
//
//   node scripts/render-og.mjs [--out /đường/dẫn] [--only ruou-vang] [--png]
//
// Mỗi mẫu: <mẫu>--<palette>.jpg (dữ liệu mẫu) + <mẫu>--dai.jpg (tên rất dài, kiểm tra co chữ).
import { build } from 'esbuild';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { renderOgImage } from './og-node.mjs';

const pkgDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const argVal = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : undefined);
const outDir = argVal('--out') ?? join(pkgDir, 'dist-sample', 'og');
const only = argVal('--only');
const format = args.includes('--png') ? 'png' : 'jpeg';
const ext = format === 'png' ? 'png' : 'jpg';

await mkdir(outDir, { recursive: true });
const tmpFile = join(outDir, '.bundle.mjs');
await build({
  entryPoints: [join(pkgDir, 'src/index.ts')],
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  mainFields: ['module', 'main'],
  outfile: tmpFile,
  logLevel: 'warning',
});
const lib = await import(pathToFileURL(tmpFile).href);
await rm(tmpFile);

for (const t of lib.listTemplates().filter((x) => !only || x.id === only)) {
  for (const p of t.palettes) {
    const data = { ...lib.sampleData(t.id), palette: p.id };
    const { buffer } = await renderOgImage(lib, data, { format });
    const f = join(outDir, `${t.id}--${p.id}.${ext}`);
    await writeFile(f, buffer);
    console.log(`${f}  ${(buffer.length / 1024).toFixed(0)} KB`);
  }
  const long = lib.sampleData(t.id);
  long.couple.groom.shortName = 'Nguyễn Hoàng Bảo Khôi Nguyên';
  long.couple.bride.shortName = 'Tôn Nữ Thị Phương Quỳnh Như Ý';
  const { buffer } = await renderOgImage(lib, long, { format });
  const f = join(outDir, `${t.id}--dai.${ext}`);
  await writeFile(f, buffer);
  console.log(`${f}  ${(buffer.length / 1024).toFixed(0)} KB`);
}
