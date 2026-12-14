// node record-final.mjs <final.html> <outDir>  → outDir/final.mp4 (dọc, 1080x2340)
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const [HTML, OUT] = process.argv.slice(2);
const FR = join(OUT, 'fframes');
rmSync(FR, { recursive: true, force: true });
mkdirSync(FR, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
  locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh',
});
await ctx.addInitScript(() => {
  if (window.top !== window) return;
  document.addEventListener('pointerdown', (e) => {
    const r = document.createElement('div');
    r.style.cssText = `position:fixed;left:${e.clientX}px;top:${e.clientY}px;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;
      background:rgba(255,255,255,.55);border:2px solid rgba(176,138,74,.9);z-index:2147483647;pointer-events:none;transition:transform .5s ease-out,opacity .5s`;
    document.body.appendChild(r);
    requestAnimationFrame(() => { r.style.transform = 'scale(1.8)'; r.style.opacity = '0'; });
    setTimeout(() => r.remove(), 600);
  }, true);
});
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
const frames = [];
cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
  const f = join(FR, `${String(frames.length).padStart(6, '0')}.jpg`);
  writeFileSync(f, Buffer.from(data, 'base64'));
  frames.push({ f, t: metadata.timestamp });
  try { await cdp.send('Page.screencastFrameAck', { sessionId }); } catch {}
});
const wait = (ms) => page.waitForTimeout(ms);

await page.goto('file://' + resolve(HTML));
await page.waitForLoadState('networkidle').catch(() => {});
await page.evaluate(() => document.activeElement?.blur());
await wait(500);
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1170, maxHeight: 2532, everyNthFrame: 1 });
await wait(2500);
const open = page.locator('#sh-open');
const b = await open.boundingBox();
await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2);
await wait(3500);

// Cuộn chậm hết trang, dừng ở từng khối.
const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
let y = 0;
while (y < total) {
  const step = Math.min(9, total - y);
  y += step;
  await page.evaluate((y) => window.scrollTo(0, y), y);
  await wait(16);
  if (y % 700 < 9) await wait(900);
}
await wait(2500);
await cdp.send('Page.stopScreencast');
await browser.close();

const lines = [];
for (let i = 0; i < frames.length; i++) {
  const d = i + 1 < frames.length ? frames[i + 1].t - frames[i].t : 1.0;
  lines.push(`file '${frames[i].f.replace(OUT + '/', '')}'`, `duration ${d.toFixed(4)}`);
}
lines.push(`file '${frames.at(-1).f.replace(OUT + '/', '')}'`);
writeFileSync(join(OUT, 'flist.txt'), lines.join('\n'));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(OUT, 'flist.txt'),
  '-vf', 'fps=30,scale=1080:2338:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18',
  '-movflags', '+faststart', join(OUT, 'final-mobile.mp4')], { stdio: 'inherit' });
console.log('frames', frames.length, 'secs', (frames.at(-1).t - frames[0].t).toFixed(1));
