import { build } from '/home/user/hy-vui/node_modules/esbuild/lib/main.js';
import { writeFile, readFile } from 'node:fs/promises';
const P='/home/user/hy-vui/packages/templates';
await build({entryPoints:[P+'/src/index.ts'],bundle:true,format:'esm',platform:'neutral',mainFields:['module','main'],outfile:'/tmp/reel/b.mjs',logLevel:'warning'});
const {render,sampleData}=await import('/tmp/reel/b.mjs');
const img='data:image/webp;base64,'+(await readFile('/home/user/hy-vui/apps/builder/public/demo/couple.webp')).toString('base64');
for (const p of ['do-son','tim-hue','xanh-ngoc']){
 const d=sampleData('nhat-binh'); const f=(i)=>({...i,key:'x.webp',url:'https://demo.local/couple.webp',width:1200,height:800});
 d.media.hero=f(d.media.hero); d.media.sessions.forEach(s=>s.images=s.images.map(f)); d.media.gallery=d.media.gallery.slice(0,5).map(f);
 d.palette=p; delete d.music;
 await writeFile(`/tmp/reel/${p}.html`,render(d,{baseUrl:'https://minh-lan.hyvui.com'}));
}
