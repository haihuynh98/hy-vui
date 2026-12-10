// Xuất thiệp mẫu ra dist-sample/ để mở bằng trình duyệt.
// Bundle src/index.ts bằng esbuild (platform neutral → bảo đảm không dùng API Node) rồi gọi render().
//
//   node scripts/render-sample.mjs                    # mỗi mẫu: bản đầy đủ + tối thiểu
//   node scripts/render-sample.mjs --variants         # thêm <mẫu>--<kiểu-mở>.html cho mọi kiểu màn mở
//   node scripts/render-sample.mjs --out /đường/dẫn   # xuất ra thư mục khác
//   node scripts/render-sample.mjs --only tem-sap     # chỉ một mẫu
import { build } from 'esbuild';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const pkgDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const argVal = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : undefined);
const outDir = argVal('--out') ?? join(pkgDir, 'dist-sample');
const only = argVal('--only');
const withVariants = args.includes('--variants');
const tmpFile = join(outDir, '.bundle.mjs');

await mkdir(outDir, { recursive: true });
await build({
  entryPoints: [join(pkgDir, 'src/index.ts')],
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  mainFields: ['module', 'main'],
  outfile: tmpFile,
  logLevel: 'warning',
});

const { render, listTemplates, sampleData, minimalData, COVER_VARIANTS } = await import(pathToFileURL(tmpFile).href);
await rm(tmpFile);

const files = [];
for (const t of listTemplates().filter((x) => !only || x.id === only)) {
  const full = render(sampleData(t.id), { baseUrl: 'https://minh-lan.hitechviet.vn' });
  await writeFile(join(outDir, `${t.id}.html`), full);
  await writeFile(join(outDir, `${t.id}-toi-thieu.html`), render(minimalData(t.id)));
  files.push(`${t.id}.html (${(Buffer.byteLength(full) / 1024).toFixed(1)} KB)`, `${t.id}-toi-thieu.html`);
  if (withVariants) {
    for (const v of COVER_VARIANTS) {
      // Ghi đè tạm kiểu màn mở (manifest giữ nguyên) để xem thử mọi kiểu trên mẫu này.
      const doc = render(sampleData(t.id), { baseUrl: 'https://minh-lan.hitechviet.vn', overrides: { cover: v } });
      await writeFile(join(outDir, `${t.id}--${v}.html`), doc);
      files.push(`${t.id}--${v}.html (${(Buffer.byteLength(doc) / 1024).toFixed(1)} KB)`);
    }
    const g = sampleData(t.id);
    g.features = { guestNames: true };
    g.guests = [{ code: 'tuan01', name: 'Anh Tuấn và gia đình' }, { code: 'xss01', name: '<img src=x onerror=alert(1)>' }];
    await writeFile(join(outDir, `${t.id}--khach.html`), render(g));
    files.push(`${t.id}--khach.html (thêm ?g=tuan01)`);
  }
}
console.log(`Đã xuất ${files.length} file vào ${outDir}:\n  ` + files.join('\n  '));
