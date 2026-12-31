const {chromium}=require('playwright');const fs=require('fs');(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:432,height:768},deviceScaleFactor:2.5,isMobile:true});const p=await c.newPage();
await p.route('https://*.local/**',r=>r.fulfill({status:204,body:''}));
for(const n of ['do-son','tim-hue','xanh-ngoc']){await p.goto('file:///tmp/reel/'+n+'.html');await p.waitForTimeout(1200);await p.evaluate(()=>document.activeElement.blur());await p.screenshot({path:`c-${n}.jpg`,type:'jpeg',quality:93})}await b.close()})()
