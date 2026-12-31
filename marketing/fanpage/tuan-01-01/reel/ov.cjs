const {chromium}=require('playwright');const fs=require('fs');
const caps=require('./caps.json');const b64=f=>'data:image/jpeg;base64,'+fs.readFileSync(f).toString('base64');
const F=`<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@600;800&family=Cormorant+Garamond:ital,wght@0,600;1,600&family=Noto+Serif+TC:wght@700&display=swap" rel="stylesheet">`;
const cov=['do-son','tim-hue','xanh-ngoc'].map(x=>b64(`c-${x}.jpg`)), heroes=[20,68,116].map(i=>b64(`cap/pal/${String(i).padStart(5,'0')}.jpg`));
const base=`<style>*{box-sizing:border-box}html,body{margin:0;width:1080px;height:1920px;overflow:hidden}body{font-family:'Be Vietnam Pro';color:#3b1714;background:linear-gradient(160deg,#fbf3e6,#f7ead0 60%,#efd9b5);text-align:center;position:relative}
.wm{position:absolute;right:-60px;bottom:-60px;font:700 760px/1 'Noto Serif TC';color:rgba(142,44,42,.05)}
.br{display:inline-flex;align-items:center;gap:20px;font:600 56px 'Cormorant Garamond';color:#8E2C2A}.lg{width:80px;height:80px;border-radius:20px;background:#8E2C2A;color:#F4E4C1;display:flex;align-items:center;justify-content:center;font:700 48px 'Noto Serif TC'}
h1{font:600 124px/1.05 'Cormorant Garamond';color:#8E2C2A;margin:34px 0 0}h1 i{font-weight:600}
.ph{position:absolute;border-radius:34px;border:10px solid #2a1210;box-shadow:0 26px 60px #3b171455;overflow:hidden}.ph img{display:block;width:100%}
.url{display:inline-block;background:#8E2C2A;color:#F4E4C1;font-weight:800;font-size:66px;padding:22px 56px;border-radius:26px}</style>`;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
const set=async h=>{await p.setContent(F+h,{waitUntil:'networkidle'});await p.evaluate(()=>document.fonts.ready)};
await set(`<style>body{margin:0;background:transparent}.c{position:absolute;left:0;display:inline-block;white-space:nowrap;font:800 56px/1.3 'Be Vietnam Pro';color:#2b1512;background:#fffaf2;border-radius:24px;padding:20px 36px;text-align:center}.c b{color:#A61E1C}</style>`+caps.map((c,i)=>`<div class="c" id="c${i}">${c.t}</div>`).join(''));
for(let i=0;i<caps.length;i++){const w=await p.evaluate(i=>{document.querySelectorAll('.c').forEach((e,k)=>e.style.visibility=k===i?'visible':'hidden');return document.getElementById('c'+i).offsetWidth},i);if(w>1000)console.log('RONG',w,caps[i].t);await p.locator('#c'+i).screenshot({path:`ov/c${i}.png`,omitBackground:true})}
await set(base+`<div class="wm">囍</div><div style="padding-top:170px"><span class="br"><span class="lg">囍</span>Hỷ Vui</span><h1>Áo Nhật Bình<br><i>lên thiệp cưới</i></h1></div>
<div class="ph" style="width:390px;left:70px;top:720px;transform:rotate(-7deg)"><img src="${cov[1]}"></div><div class="ph" style="width:390px;right:70px;top:720px;transform:rotate(7deg)"><img src="${cov[2]}"></div><div class="ph" style="width:430px;left:325px;top:670px"><img src="${cov[0]}"></div>
<div style="position:absolute;left:0;right:0;top:1490px"><span class="url">hyvui.com</span><p style="font-weight:600;font-size:44px;margin:24px 0">Tạo thiệp miễn phí</p></div>`);
await p.screenshot({path:'end.png'});
await set(base+`<style>body{background:radial-gradient(circle at 50% 40%,#a3383a,#8E2C2A 55%,#6e1f1f)}.t{position:absolute;top:620px;width:330px;border-radius:26px;overflow:hidden;box-shadow:0 20px 50px #0007;border:5px solid #F0CF82}.t img{width:100%;display:block}.k{position:absolute;top:1235px;width:330px;font-weight:800;font-size:44px;color:#F4E4C1}h1{color:#F4E4C1;position:absolute;left:0;right:0;top:330px;margin:0}</style><h1>Đám cưới bạn<br><i>màu gì?</i></h1>${['Đỏ son','Tím Huế','Xanh ngọc'].map((x,i)=>`<div class="k" style="left:${22+i*353}px">${x}</div>`).join('')}${heroes.map((h,i)=>`<div class="t" style="left:${22+i*353}px"><img src="${h}"></div>`).join('')}`);
await p.screenshot({path:'tri.png'});
await set(base+`<style>body{background:url(${cov[0]}) center/cover}</style><div style="position:absolute;left:0;right:0;top:0;height:1920px;background:linear-gradient(#4a0b0ee6 0,#4a0b0e00 30%)"></div>
<div style="position:absolute;left:50%;top:1330px;transform:translateX(-50%);width:940px;background:#fffaf2;border-radius:36px;padding:34px 30px 40px;box-shadow:0 20px 50px #0006"><div style="font-weight:800;font-size:34px;letter-spacing:7px;color:#A61E1C">MẪU THIỆP MỚI</div><div style="font:600 124px/1.05 'Cormorant Garamond';color:#8E2C2A">Nhật Bình</div></div>`);
await p.screenshot({path:'bia.jpg',type:'jpeg',quality:93});
await b.close()})()
