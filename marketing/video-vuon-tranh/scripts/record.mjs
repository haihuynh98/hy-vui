// Quay video demo tạo thiệp "Vườn tranh" trên builder local (mock API).
// node record.mjs <outDir>
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const OUT = process.argv[2] ?? 'out';
const FRAMES = join(OUT, 'frames');
rmSync(OUT, { recursive: true, force: true });
mkdirSync(FRAMES, { recursive: true });
const BASE = 'http://localhost:5173';
const SHOTS = process.env.SHOTS === '1';

const browser = await chromium.launch();
const ctx = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  deviceScaleFactor: 1.5,
  locale: 'vi-VN',
  timezoneId: 'Asia/Ho_Chi_Minh',
});

// Con trỏ chuột giả + hiệu ứng click (headless không vẽ con trỏ).
await ctx.addInitScript(() => {
  if (window.top !== window) return;
  const css = `
  #__cur{position:fixed;left:0;top:0;width:26px;height:26px;z-index:2147483647;pointer-events:none;transform:translate(-3px,-2px);transition:transform .05s}
  #__cur svg{filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
  .__rip{position:fixed;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;z-index:2147483646;pointer-events:none;
    border:3px solid rgba(176,138,74,.9);animation:__r .55s ease-out forwards}
  @keyframes __r{to{transform:scale(3.4);opacity:0}}`;
  const boot = () => {
    if (document.getElementById('__cur')) return;
    const st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);
    const c = document.createElement('div');
    c.id = '__cur';
    c.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24"><path d="M4 2l15 11.5-6.6.9 3.9 7.3-2.6 1.4-3.9-7.4L4 20z" fill="#fff" stroke="#222" stroke-width="1.4" stroke-linejoin="round"/></svg>';
    c.style.left = (window.__cx ?? 640) + 'px';
    c.style.top = (window.__cy ?? 400) + 'px';
    document.body.appendChild(c);
  };
  document.addEventListener('mousemove', (e) => {
    window.__cx = e.clientX; window.__cy = e.clientY;
    const c = document.getElementById('__cur');
    if (c) { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; }
  }, true);
  document.addEventListener('mousedown', (e) => {
    const r = document.createElement('div');
    r.className = '__rip'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px';
    document.body.appendChild(r); setTimeout(() => r.remove(), 700);
  }, true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
});

const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
const frames = [];
cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
  const f = join(FRAMES, `${String(frames.length).padStart(6, '0')}.jpg`);
  writeFileSync(f, Buffer.from(data, 'base64'));
  frames.push({ f, t: metadata.timestamp });
  try { await cdp.send('Page.screencastFrameAck', { sessionId }); } catch {}
});

const wait = (ms) => page.waitForTimeout(ms);
let mx = 640, my = 400, shot = 0;
const snap = async (name) => { if (SHOTS) await page.screenshot({ path: join(OUT, `${String(++shot).padStart(2, '0')}-${name}.png`) }); };

async function smoothIntoView(loc, block = 'center') {
  await loc.evaluate((el, block) => el.scrollIntoView({ behavior: 'smooth', block }), block);
  await wait(700);
}
async function moveTo(loc) {
  const b = await loc.boundingBox();
  if (!b) throw new Error('không thấy phần tử để di chuột');
  const x = b.x + Math.min(b.width / 2, 60 + b.width * 0.1), y = b.y + b.height / 2;
  const dist = Math.hypot(x - mx, y - my);
  await page.mouse.move(x, y, { steps: Math.max(8, Math.min(35, Math.round(dist / 18))) });
  mx = x; my = y;
}
async function click(loc, { scroll = true, pause = 250 } = {}) {
  loc = loc.first();
  await loc.waitFor({ state: 'visible' });
  if (scroll) {
    const inView = await loc.evaluate((el) => { const r = el.getBoundingClientRect(); return r.top > 70 && r.bottom < innerHeight - 40; });
    if (!inView) await smoothIntoView(loc);
  }
  await moveTo(loc);
  await wait(pause);
  await page.mouse.down(); await wait(60); await page.mouse.up();
  await wait(250);
}
async function type(loc, text, delay = 45) {
  await click(loc);
  await loc.first().pressSequentially(text, { delay });
  await wait(250);
}
async function fill(loc, value) {
  await click(loc);
  await loc.first().fill(value);
  await wait(400);
}
const byLabel = (label, root = page) => root.getByLabel(label, { exact: true });
async function next() {
  await click(page.getByRole('button', { name: /Tiếp tục →|Hoàn tất →/ }));
  await wait(1300);
}

await page.goto(BASE + '/');
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForLoadState('networkidle');
await wait(400);
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 1920, maxHeight: 1200, everyNthFrame: 1 });
await page.mouse.move(mx, my);
await wait(1800);
await snap('home');

// ===== Cảnh 1: trang chủ → chọn mẫu Vườn tranh =====
await click(page.getByRole('link', { name: 'Xem mẫu thiệp' }));
await wait(1500);
const card = page.locator('article.template-card', { has: page.getByRole('heading', { name: 'Vườn tranh' }) });
await smoothIntoView(card, 'center');
await wait(1200);
await moveTo(card.locator('.template-thumb'));
await wait(900);
await snap('gallery');
await click(card.getByRole('link', { name: 'Dùng mẫu này →' }));
await page.waitForURL(/\/tao/);
await wait(1800);
await snap('step1');

// ===== Bước 1: mẫu + bảng màu =====
await click(page.getByRole('radio', { name: /Lam sứ/ }));
await wait(1200);
await click(page.getByRole('radio', { name: /Ô liu/ }));
await wait(1000);
await next();

// ===== Bước 2: cô dâu chú rể =====
const groom = page.locator('fieldset', { has: page.locator('legend', { hasText: 'Chú rể' }) });
const bride = page.locator('fieldset', { has: page.locator('legend', { hasText: 'Cô dâu' }) });
await type(groom.getByLabel(/Họ và tên/), 'Đặng Hoàng Nam');
await type(groom.getByLabel(/Họ tên bố/), 'Đặng Văn Hùng');
await type(groom.getByLabel(/Họ tên mẹ/), 'Lê Thị Thu');
await type(groom.getByLabel(/Địa chỉ nhà trai/), 'Số 12 đường Hoa Sữa, phường Tân Định, TP. Hồ Chí Minh', 30);
await type(bride.getByLabel(/Họ và tên/), 'Trịnh Thảo Vy');
await type(bride.getByLabel(/Họ tên bố/), 'Trịnh Quốc Bảo');
await type(bride.getByLabel(/Họ tên mẹ/), 'Phạm Thị Hạnh');
await type(bride.getByLabel(/Địa chỉ nhà gái/), 'Số 8 đường Ngọc Lan, phường Bến Thành, TP. Hồ Chí Minh', 30);
await fill(page.getByLabel(/Ngày dương lịch/), '2027-01-10');
await wait(1500);
await snap('step2');
await next();

// ===== Bước 3: lịch trình =====
await click(page.getByRole('button', { name: 'Thêm nhanh Lễ gia tiên + Tiệc cưới' }));
await wait(900);
const ev = page.locator('fieldset.event-card');
await fill(ev.nth(0).getByLabel(/^Bắt đầu/), '2027-01-10T08:00');
await type(ev.nth(0).getByLabel(/^Địa điểm/), 'Tư gia nhà gái');
await type(ev.nth(0).getByLabel(/^Địa chỉ/), 'Số 8 đường Ngọc Lan, phường Bến Thành, TP. Hồ Chí Minh', 25);
await fill(ev.nth(1).getByLabel(/^Bắt đầu/), '2027-01-10T11:00');
await fill(ev.nth(1).getByLabel(/^Kết thúc/), '2027-01-10T14:00');
await type(ev.nth(1).getByLabel(/^Địa điểm/), 'Nhà hàng Vườn Xanh – Sảnh Hoa Cau');
await type(ev.nth(1).getByLabel(/^Địa chỉ/), '25 đường Lá Me, phường Thảo Điền, TP. Hồ Chí Minh', 25);
await wait(1500);
await snap('step3');
await next();

// ===== Bước 4: ảnh (mẫu Vườn tranh đẹp cả khi chưa có ảnh) =====
await wait(1500);
await snap('step4');
await next();

// ===== Bước 5: mừng cưới =====
const gGroom = page.locator('section.card', { has: page.getByRole('heading', { name: 'Tài khoản chú rể' }) });
const gBride = page.locator('section.card', { has: page.getByRole('heading', { name: 'Tài khoản cô dâu' }) });
await click(gGroom.getByRole('button', { name: '+ Thêm tài khoản' }));
await type(gGroom.getByLabel(/Ngân hàng/), 'Vietcombank', 70);
await wait(500);
await click(gGroom.getByRole('option').first());
await type(gGroom.getByLabel(/Số tài khoản/), '0123456789', 70);
await wait(1500);
await click(gBride.getByRole('button', { name: '+ Thêm tài khoản' }));
await type(gBride.getByLabel(/Ngân hàng/), 'Techcombank', 70);
await wait(500);
await click(gBride.getByRole('option').first());
await type(gBride.getByLabel(/Số tài khoản/), '9876543210', 70);
await wait(2000);
await snap('step5');
await next();

// ===== Bước 6: lời cảm ơn + nhạc =====
await click(page.getByRole('button', { name: 'Mẫu 1' }));
await wait(1200);
await click(page.getByRole('radiogroup', { name: 'Nhạc nền' }).locator('label.radio-card').nth(1));
await wait(1500);
await snap('step6');
await next();

// ===== Bước cuối: gói + OTP + tạo thiệp =====
await wait(800);
await type(page.locator('#email'), 'namvy.cuoi@example.com', 40);
await click(page.getByRole('button', { name: 'Gửi mã' }));
await wait(1500);
await type(page.locator('#otp'), '123456', 150);
await wait(2000);
await snap('finish');
await click(page.getByRole('checkbox').last());
await wait(900);
const publishBtn = page.locator('.btn-lg.btn-primary');
await smoothIntoView(publishBtn);
await wait(800);
await click(publishBtn);
await wait(6000);
await snap('published');
await page.mouse.move(mx + 200, my - 150, { steps: 20 });
await wait(3500);

await cdp.send('Page.stopScreencast');
const draft = await page.evaluate(() => localStorage.getItem('songhy:draft'));
writeFileSync(join(OUT, 'draft.json'), draft ?? 'null');
await browser.close();

// Ghép khung hình theo dấu thời gian thật → mp4 30 fps.
const lines = [];
for (let i = 0; i < frames.length; i++) {
  const d = i + 1 < frames.length ? frames[i + 1].t - frames[i].t : 1.0;
  lines.push(`file '${frames[i].f.replace(OUT + '/', '')}'`, `duration ${d.toFixed(4)}`);
}
lines.push(`file '${frames.at(-1).f.replace(OUT + '/', '')}'`);
writeFileSync(join(OUT, 'list.txt'), lines.join('\n'));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', join(OUT, 'list.txt'),
  '-vf', 'fps=30,scale=1920:1200:flags=lanczos,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18',
  '-movflags', '+faststart', join(OUT, 'wizard.mp4')], { stdio: 'inherit' });
console.log('frames', frames.length, 'secs', (frames.at(-1).t - frames[0].t).toFixed(1));
