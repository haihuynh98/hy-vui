// Xuất thiệp mẫu ra dist-sample/ để mở bằng trình duyệt.
// Bundle src/index.ts bằng esbuild (platform neutral → bảo đảm không dùng API Node) rồi gọi render().
import { build } from 'esbuild';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const pkgDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(pkgDir, 'dist-sample');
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

const { render, listTemplates, sampleData, minimalData } = await import(pathToFileURL(tmpFile).href);
await rm(tmpFile);

const files = [];
for (const t of listTemplates()) {
  const full = render(sampleData(t.id), { baseUrl: 'https://minh-lan.hitechviet.vn' });
  await writeFile(join(outDir, `${t.id}.html`), full);
  await writeFile(join(outDir, `${t.id}-toi-thieu.html`), render(minimalData(t.id)));
  files.push(`${t.id}.html (${(full.length / 1024).toFixed(1)} KB)`, `${t.id}-toi-thieu.html`);
}
console.log(`Đã xuất ${files.length} file vào ${outDir}:\n  ` + files.join('\n  '));
