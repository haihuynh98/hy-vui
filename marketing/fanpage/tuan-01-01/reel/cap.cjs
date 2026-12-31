// node cap.cjs <scene>
const {chromium}=require('playwright');const fs=require('fs');const sc=process.argv[2];
const D='/tmp/reel/cap/'+sc;fs.rmSync(D,{recursive:true,force:true});fs.mkdirSync(D,{recursive:true});
const hero=fs.readFileSync('/home/user/hy-vui/apps/builder/public/demo/couple.webp');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:432,height:768},deviceScaleFactor:2.5,isMobile:true,hasTouch:true,locale:'vi-VN',timezoneId:'Asia/Ho_Chi_Minh'});
await c.route('**/*',r=>{const u=new URL(r.request().url());
 if(u.host==='demo.local')return r.fulfill({contentType:'image/webp',body:hero});
 if(u.host==='thiep.local'){const f=`/tmp/reel${u.pathname}.html`;return fs.existsSync(f)?r.fulfill({contentType:'text/html; charset=utf-8',body:fs.readFileSync(f)}):r.fulfill({status:204,body:''})}
 if(/googletagmanager|cloudflareinsights|challenges|googlesyndication/.test(u.host)||r.request().method()!=='GET')return r.abort();
 return r.continue()});
const p=await c.newPage();await p.clock.install();
let n=0,k=0;
const tick=async()=>{await p.clock.runFor(k++%3?33:34);await p.evaluate(()=>{const s=window.__s||(window.__s=new WeakSet());for(const a of document.getAnimations()){if(a.timeline!==document.timeline||typeof a.currentTime!=='number')continue;if(!s.has(a)){a.pause();s.add(a);continue}const e=a.effect.getComputedTiming().endTime,t=a.currentTime+1000/30;if(t>=e)a.finish();else a.currentTime=t}})};
const open=async u=>{await p.clock.resume();await p.goto(u,{waitUntil:'load'});await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(2000);await p.evaluate(()=>document.activeElement&&document.activeElement.blur());await p.clock.pauseAt(new Date(await p.evaluate(()=>Date.now())+400))};
const roll=async(s,each)=>{const N=Math.round(s*30);for(let i=0;i<N;i++){await tick();if(each)await each(N>1?i/(N-1):1);await p.screenshot({path:`${D}/${String(n++).padStart(5,'0')}.jpg`,type:'jpeg',quality:93,animations:'allow'})}};
const sk=async x=>{for(let i=0;i<x;i++)await tick()};
const y=v=>p.evaluate(v=>scrollTo({top:v,behavior:'instant'}),v);const ez=u=>u*u*(3-2*u);
const slide=(a,b)=>u=>y(a+(b-a)*ez(u));
const T='https://thiep.local/';
const openCard=async pal=>{await open(T+pal);await p.click('#sh-open',{noWaitAfter:true});await sk(90)};
if(sc==='open'){await open(T+'do-son');await roll(3.6);
 const o=await p.locator('#sh-open').boundingBox();fs.writeFileSync(D+'/click.json',JSON.stringify([o.x+o.width/2,o.y+o.height/2]));
 await p.click('#sh-open',{noWaitAfter:true});await roll(6.5)}
if(sc==='couple'){await openCard('do-son');await roll(1.0,slide(0,905));await roll(3.2)}
if(sc==='info'){await openCard('do-son');for(const v of [2495,3790,6101]){await y(v-120);await sk(40);await roll(1.1,slide(v-120,v-20))}}
if(sc==='pal'){for(const v of ['do-son','tim-hue','xanh-ngoc']){await openCard(v);await y(0);await roll(1.6)}}
if(sc==='site'){await open('https://hyvui.com/tao?mau=nhat-binh');await roll(3.4,u=>y(0))}
await b.close();console.log(sc,n)})().catch(e=>{console.error(sc,e);process.exit(1)})
