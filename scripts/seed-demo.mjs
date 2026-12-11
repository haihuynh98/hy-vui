#!/usr/bin/env node
// Đăng một thiệp DEMO lên production, bỏ qua wizard công khai (Turnstile/OTP chỉ dành cho người thật).
// Dùng đúng đường code của Queue build: validateInvitationData → render() → R2 `sites/<mã>/index.html`,
// ảnh ở R2 `media/<mã>/<tên>` (URL `/media/<mã>/<tên>`), dòng D1 `invitations` (+ `media`).
//
//   node scripts/seed-demo.mjs scripts/demo/ngoc-ly-thanh-van --images /đường/dẫn/ảnh [--dry-run]
//
// Thư mục demo chứa `data.json` (nội dung, commit được). Ảnh gốc KHÔNG commit: truyền `--images`
// (mặc định `<thư-mục-demo>/images`). `heroFile` = ảnh chính; mọi .jpg/.jpeg/.png/.webp còn lại → gallery
// theo thứ tự tên file. Ảnh được chép sang thư mục tạm rồi nén WebP (cwebp, cạnh dài ≤ 1600px, q80);
// file gốc không bị đụng tới.
//
// Cần: cwebp + sips (macOS), wrangler đã đăng nhập. Account luôn được ghim qua CLOUDFLARE_ACCOUNT_ID.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { copyFile, mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ACCOUNT_ID = '88765c3943a12796b64544c2b60bf7bf';
const ROOT_DOMAIN = 'hitechviet.vn';
const BUCKET = 'songhy-assets';
const DB = 'songhy-db';
const MAX_EDGE = 1600;
const QUALITY = 80;
const HTML_LIMIT = 60 * 1024;

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const apiDir = join(repo, 'apps/api');
const args = process.argv.slice(2);
const argVal = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] : undefined);
const dryRun = args.includes('--dry-run');
const demoDir = args[0] && !args[0].startsWith('--') ? resolve(args[0]) : null;
if (!demoDir) {
  console.error('Cách dùng: node scripts/seed-demo.mjs <thư-mục-demo> [--images <dir>] [--dry-run]');
  process.exit(1);
}
const imagesDir = resolve(argVal('--images') ?? join(demoDir, 'images'));
const cfg = JSON.parse(await readFile(join(demoDir, 'data.json'), 'utf8'));
const code = cfg.code;

// --- Bundle shared + templates (giống scripts/render-sample.mjs) -------------------------------
const work = await mkdtemp(join(tmpdir(), 'songhy-demo-'));
const entry = join(work, 'entry.ts');
await writeFile(
  entry,
  `export { validateInvitationData, isValidInvitationCode, isReservedSubdomain, countImages } from ${JSON.stringify(join(repo, 'packages/shared/src/index.ts'))};
export { render, getTemplate } from ${JSON.stringify(join(repo, 'packages/templates/src/index.ts'))};`,
);
await build({
  entryPoints: [entry],
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  mainFields: ['module', 'main'],
  outfile: join(work, 'bundle.mjs'),
  logLevel: 'warning',
});
const lib = await import(pathToFileURL(join(work, 'bundle.mjs')).href);

if (!lib.isValidInvitationCode(code) || lib.isReservedSubdomain(code)) {
  throw new Error(`Mã thiệp "${code}" không hợp lệ hoặc bị dành riêng`);
}

// --- Ảnh: chép sang thư mục tạm → WebP ------------------------------------------------------
const sh = (cmd, a, opts = {}) => execFileSync(cmd, a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts });
function dims(file) {
  const out = sh('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', file]);
  return { width: Number(/pixelWidth: (\d+)/.exec(out)[1]), height: Number(/pixelHeight: (\d+)/.exec(out)[1]) };
}
const files = (await readdir(imagesDir)).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).sort();
if (!files.includes(cfg.heroFile)) throw new Error(`Không thấy ảnh hero ${cfg.heroFile} trong ${imagesDir}`);
const galleryFiles = files.filter((f) => f !== cfg.heroFile);

const outDir = join(work, 'webp');
await mkdir(join(work, 'src'), { recursive: true });
await mkdir(outDir, { recursive: true });

async function convert(file, baseName, alt) {
  const copy = join(work, 'src', basename(file));
  await copyFile(join(imagesDir, file), copy);
  const d = dims(copy);
  const resize = Math.max(d.width, d.height) > MAX_EDGE ? (d.width >= d.height ? ['-resize', String(MAX_EDGE), '0'] : ['-resize', '0', String(MAX_EDGE)]) : [];
  const tmp = join(outDir, `${baseName}.tmp.webp`);
  sh('cwebp', ['-quiet', '-q', String(QUALITY), '-metadata', 'none', ...resize, copy, '-o', tmp]);
  const buf = await readFile(tmp);
  // Tên kèm hash nội dung: đổi ảnh = đổi URL (site-worker cache media 1 năm).
  const name = `${baseName}-${createHash('sha256').update(buf).digest('hex').slice(0, 8)}.webp`;
  const out = join(outDir, name);
  await writeFile(out, buf);
  await rm(tmp);
  const od = dims(out);
  return { name, path: out, size: buf.length, ref: { key: `media/${code}/${name}`, url: `/media/${code}/${name}`, width: od.width, height: od.height, alt } };
}

const coupleAlt = `${cfg.data.couple.groom.shortName} và ${cfg.data.couple.bride.shortName}`;
const hero = await convert(cfg.heroFile, 'hero', `Ảnh cưới ${coupleAlt}`);
const gallery = [];
for (const [i, f] of galleryFiles.entries()) {
  gallery.push(await convert(f, `g${String(i + 1).padStart(2, '0')}`, `Ảnh cưới ${coupleAlt} ${i + 1}`));
}
const images = [hero, ...gallery];

// --- Dữ liệu + render (cùng đường build của Queue) -----------------------------------------
const now = Date.now();
const expiresAtMs = now + (cfg.expiresInDays ?? 30) * 86400_000;
const plan = cfg.plan === 'paid' ? 'paid' : 'free'; // demo trưng bày: 'paid' = không quảng cáo (không có giao dịch thật)
const userData = {
  ...cfg.data,
  media: { hero: hero.ref, sessions: [], gallery: gallery.map((g) => g.ref) },
};
const merged = {
  ...userData,
  invitationCode: code,
  plan,
  expiresAt: new Date(expiresAtMs).toISOString(),
  features: { guestNames: false }, // GUEST_NAMES_SELLABLE = false
};
delete merged.guests;
const v = lib.validateInvitationData(merged);
if (!v.ok) throw new Error('Dữ liệu không hợp lệ:\n  ' + v.errors.join('\n  '));
const html = lib.render(v.data, { baseUrl: `https://${code}.${ROOT_DOMAIN}` });
const htmlBytes = Buffer.byteLength(html);
const htmlPath = join(work, 'index.html');
await writeFile(htmlPath, html);

console.log(`Mã thiệp: ${code}  →  https://${code}.${ROOT_DOMAIN}`);
console.log(`Ảnh: ${images.length} (hero + ${gallery.length} gallery), tổng ${(images.reduce((n, i) => n + i.size, 0) / 1024).toFixed(0)} KB`);
for (const i of images) console.log(`  ${i.name}  ${i.ref.width}x${i.ref.height}  ${(i.size / 1024).toFixed(0)} KB`);
console.log(`HTML: ${(htmlBytes / 1024).toFixed(1)} KB${htmlBytes > HTML_LIMIT ? '  (VƯỢT 60 KB!)' : ''}`);
console.log(`Hết hạn: ${new Date(expiresAtMs).toISOString()}`);
console.log(`Thư mục tạm: ${work}`);
if (dryRun) process.exit(0);

// --- Đẩy lên Cloudflare ---------------------------------------------------------------------
const env = { ...process.env, CLOUDFLARE_ACCOUNT_ID: ACCOUNT_ID };
const wrangler = (a) => sh('npx', ['wrangler', ...a], { cwd: apiDir, env, stdio: ['ignore', 'pipe', 'inherit'] });

for (const i of images) {
  wrangler(['r2', 'object', 'put', `${BUCKET}/${i.ref.key}`, '--file', i.path, '--content-type', 'image/webp', '--remote']);
  console.log(`R2 ← ${i.ref.key}`);
}
wrangler(['r2', 'object', 'put', `${BUCKET}/sites/${code}/index.html`, '--file', htmlPath, '--content-type', 'text/html; charset=utf-8', '--remote']);
console.log(`R2 ← sites/${code}/index.html`);

const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const editTokenHash = createHash('sha256').update(randomBytes(32)).digest('hex'); // token bỏ đi: không ai sửa được qua API
const email = cfg.ownerEmail ?? 'demo@songhy.local';
const sql = [
  `INSERT INTO invitations (code, status, plan, template, data_json, edit_token_hash, email, email_norm, email_verified_at, created_at, updated_at, submitted_at, published_at, expires_at, build_error)
   VALUES (${q(code)}, 'active', ${q(plan)}, ${q(v.data.template)}, ${q(JSON.stringify(userData))}, ${q(editTokenHash)}, ${q(email)}, ${q(email)}, ${now}, ${now}, ${now}, ${now}, ${now}, ${expiresAtMs}, NULL)
   ON CONFLICT(code) DO UPDATE SET status = 'active', plan = excluded.plan, template = excluded.template, data_json = excluded.data_json,
     email = excluded.email, email_norm = excluded.email_norm, updated_at = excluded.updated_at,
     published_at = COALESCE(invitations.published_at, excluded.published_at), expires_at = excluded.expires_at, build_error = NULL;`,
  `DELETE FROM media WHERE code = ${q(code)};`,
  ...images.map(
    (i) => `INSERT INTO media (code, name, size, content_type, created_at) VALUES (${q(code)}, ${q(i.name)}, ${i.size}, 'image/webp', ${now});`,
  ),
].join('\n');
const sqlPath = join(work, 'seed.sql');
await writeFile(sqlPath, sql);
wrangler(['d1', 'execute', DB, '--remote', '--file', sqlPath, '--yes']);
console.log(`D1 ← invitations/${code} (active, ${plan}, hết hạn ${new Date(expiresAtMs).toISOString()})`);

await rm(work, { recursive: true, force: true });
console.log('Xong.');
