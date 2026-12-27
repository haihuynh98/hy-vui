/**
 * JavaScript chạy phía khách xem thiệp (nhúng inline). ES5-ish + Promise để chạy được trên
 * WebView của Zalo/Messenger đời cũ. Đọc cấu hình từ `<script id="sh-data" type="application/json">`.
 *
 * Tracking: `track(name, params)` gọi gtag (nếu đã nạp) và `navigator.sendBeacon('/__ev')`.
 * Ở chế độ preview không gửi gì.
 *
 * LƯU Ý khi sửa: chuỗi dưới là String.raw – không dùng backtick hay "dollar + ngoặc nhọn".
 */
export const RUNTIME_JS = String.raw`(function(){
'use strict';
var doc=document,root=doc.documentElement,D={};
try{D=JSON.parse(doc.getElementById('sh-data').textContent||'{}')}catch(e){}
function $(id){return doc.getElementById(id)}
function all(sel){return Array.prototype.slice.call(doc.querySelectorAll(sel))}
function closest(el,sel){while(el&&el.nodeType===1){if(el.matches?el.matches(sel):el.msMatchesSelector(sel))return el;el=el.parentNode}return null}

/* ---------- Tracking ---------- */
function track(name,params){
  if(D.preview)return;
  var p={};params=params||{};for(var k in params){if(Object.prototype.hasOwnProperty.call(params,k))p[k]=params[k]}
  p.invitation_id=D.code;
  try{if(typeof window.gtag==='function')window.gtag('event',name,p)}catch(e){}
  try{if(navigator.sendBeacon)navigator.sendBeacon('/__ev',JSON.stringify({e:name,c:D.code,p:params,t:Date.now()}))}catch(e){}
}
window.shTrack=track;
track('invitation_view',{template:D.template});

/* ---------- Toast ---------- */
var toastTimer;
function toast(msg){var t=$('sh-toast');if(!t)return;t.textContent=msg;t.classList.add('is-on');clearTimeout(toastTimer);toastTimer=setTimeout(function(){t.classList.remove('is-on')},2200)}

/* ---------- Nhạc ---------- */
var audio=$('sh-audio'),musicBtns=all('[data-sh-music]');
function setPlaying(on){musicBtns.forEach(function(b){b.setAttribute('aria-pressed',on?'true':'false');if(on)b.classList.add('is-on');else b.classList.remove('is-on')})}
function playMusic(){
  if(!audio)return;
  var p;
  try{p=audio.play()}catch(e){setPlaying(false);return}
  if(p&&typeof p.then==='function'){p.then(function(){setPlaying(true);track('music_play',{})},function(){setPlaying(false)})}
  else{setPlaying(true);track('music_play',{})}
}
function pauseMusic(){if(audio){audio.pause()}setPlaying(false)}
musicBtns.forEach(function(b){b.addEventListener('click',function(){if(!audio)return;if(audio.paused)playMusic();else pauseMusic()})});
if(audio){
  audio.addEventListener('pause',function(){setPlaying(false)});
  audio.addEventListener('play',function(){setPlaying(true)});
  doc.addEventListener('visibilitychange',function(){if(doc.hidden&&!audio.paused)pauseMusic()});
}
var header=$('sh-header'),floatBtn=doc.querySelector('.sh-music--float');
if(header&&floatBtn&&'IntersectionObserver' in window){
  new IntersectionObserver(function(es){floatBtn.hidden=es[0].isIntersecting}).observe(header);
}

/* ---------- Lưu tuỳ chọn (localStorage có thể bị chặn trong WebView) ---------- */
function getPref(k){try{return window.localStorage.getItem(k)}catch(e){return null}}
function setPref(k,v){try{window.localStorage.setItem(k,v)}catch(e){}}
var RM=false;try{RM=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)}catch(e){}

/* ---------- Chữ lớn ---------- */
var fsBtns=all('[data-sh-fs]');
function setBig(on){if(on)root.classList.add('sh-big');else root.classList.remove('sh-big');fsBtns.forEach(function(b){b.setAttribute('aria-pressed',on?'true':'false')})}
setBig(getPref('sh-big')==='1');
fsBtns.forEach(function(b){b.addEventListener('click',function(){var on=!root.classList.contains('sh-big');setBig(on);setPref('sh-big',on?'1':'0')})});

/* ---------- Hiệu ứng rơi nhẹ (canvas, tối đa 18 hạt, ~30 khung/giây) ---------- */
var fxCv=$('sh-fx'),fxBtn=doc.querySelector('[data-sh-fx]'),fxKind=D.ambient,fxCtx=null,fxParts=[],fxRaf=0,fxLast=0,fxW=0,fxH=0,fxColor='#d9a3ad',fxOn=getPref('sh-fx')!=='0',fxReady=false;
function fxResize(){
  var dpr=Math.min(2,window.devicePixelRatio||1);fxW=window.innerWidth;fxH=window.innerHeight;
  fxCv.width=Math.round(fxW*dpr);fxCv.height=Math.round(fxH*dpr);fxCtx.setTransform(dpr,0,0,dpr,0,0);
}
function fxSpawn(p,first){
  var star=fxKind==='stars';
  p.x=Math.random()*fxW;p.y=first?Math.random()*fxH:-24;
  p.s=star?2+Math.random()*3:(fxKind==='snow'?2+Math.random()*3:7+Math.random()*7);
  p.vy=star?4+Math.random()*6:14+Math.random()*22;p.vx=(Math.random()-.5)*12;
  p.r=Math.random()*6.28;p.vr=(Math.random()-.5)*1.4;p.ph=Math.random()*6.28;
  return p;
}
function fxDraw(p,t){
  var c=fxCtx;c.save();c.translate(p.x+Math.sin(t/1600+p.ph)*10,p.y);c.rotate(p.r);
  if(fxKind==='stars'){
    c.globalAlpha=.35+.65*Math.abs(Math.sin(t/900+p.ph));var s=p.s;c.beginPath();
    c.moveTo(0,-s*2);c.quadraticCurveTo(0,0,s*2,0);c.quadraticCurveTo(0,0,0,s*2);c.quadraticCurveTo(0,0,-s*2,0);c.quadraticCurveTo(0,0,0,-s*2);c.fill();
  }else if(fxKind==='snow'){c.globalAlpha=.8;c.beginPath();c.arc(0,0,p.s,0,6.283);c.fill()}
  else if(fxKind==='hy'){c.globalAlpha=.55;c.font=Math.round(p.s*1.7)+'px serif';c.textAlign='center';c.textBaseline='middle';c.fillText('囍',0,0)}
  else if(fxKind==='leaves'){c.globalAlpha=.65;var l=p.s;c.beginPath();c.moveTo(0,-l);c.quadraticCurveTo(l*.9,0,0,l);c.quadraticCurveTo(-l*.9,0,0,-l);c.fill()}
  else{c.globalAlpha=.6;c.beginPath();c.moveTo(0,-p.s*.7);c.bezierCurveTo(p.s*.8,-p.s*.6,p.s*.6,p.s*.5,0,p.s*.7);c.bezierCurveTo(-p.s*.6,p.s*.5,-p.s*.8,-p.s*.6,0,-p.s*.7);c.fill()}
  c.restore();
}
function fxFrame(t){
  fxRaf=window.requestAnimationFrame(fxFrame);
  if(t-fxLast<32)return;var dt=Math.min(.1,(t-(fxLast||t))/1000);fxLast=t;
  fxCtx.clearRect(0,0,fxW,fxH);fxCtx.fillStyle=fxColor;
  for(var i=0;i<fxParts.length;i++){
    var p=fxParts[i];p.y+=p.vy*dt;p.x+=p.vx*dt;p.r+=p.vr*dt;
    if(p.y>fxH+24||p.x<-40||p.x>fxW+40)fxSpawn(p,false);
    fxDraw(p,t);
  }
}
function fxStop(){if(fxRaf){window.cancelAnimationFrame(fxRaf);fxRaf=0}if(fxCtx)fxCtx.clearRect(0,0,fxW,fxH)}
function fxPlay(){if(!fxReady||!fxOn||doc.hidden||fxRaf)return;fxLast=0;fxRaf=window.requestAnimationFrame(fxFrame)}
function fxInit(){
  if(fxReady||!fxCv||RM||!fxKind||fxKind==='none'||!fxCv.getContext||!window.requestAnimationFrame)return;
  fxCtx=fxCv.getContext('2d');if(!fxCtx)return;fxReady=true;
  try{var col=window.getComputedStyle(root).getPropertyValue('--fx-color').trim()||window.getComputedStyle(root).getPropertyValue('--accent').trim();if(col)fxColor=col}catch(e){}
  fxResize();window.addEventListener('resize',fxResize);
  var n=fxW<600?12:18;for(var i=0;i<n;i++)fxParts.push(fxSpawn({},true));
  doc.addEventListener('visibilitychange',function(){if(doc.hidden)fxStop();else fxPlay()});
  if(fxBtn){fxBtn.hidden=false;fxBtn.setAttribute('aria-pressed',fxOn?'true':'false')}
  fxPlay();
}
if(fxBtn)fxBtn.addEventListener('click',function(){fxOn=!fxOn;setPref('sh-fx',fxOn?'1':'0');fxBtn.setAttribute('aria-pressed',fxOn?'true':'false');if(fxOn)fxPlay();else fxStop()});

/* ---------- Hiện dần khi cuộn ---------- */
if(!D.preview&&!RM&&'IntersectionObserver' in window){
  var rvEls=all('.sh-sec,.sh-rv');
  if(rvEls.length){
    root.classList.add('sh-reveal');
    var rvIo=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){en.target.classList.add('is-in');rvIo.unobserve(en.target)}})},{rootMargin:'0px 0px -6% 0px'});
    rvEls.forEach(function(el){rvIo.observe(el)});
  }
}

/* ---------- Bố cục chia đôi: đổi ảnh cột trái theo mục đang xem ---------- */
var splitImgs=all('[data-sh-split]');
if(splitImgs.length>1&&'IntersectionObserver' in window){
  var spIo=new IntersectionObserver(function(es){es.forEach(function(en){
    if(!en.isIntersecting)return;var k=en.target.getAttribute('data-sh-split-key'),hit=null;
    splitImgs.forEach(function(im){if(im.getAttribute('data-sh-split')===k)hit=im});
    if(hit)splitImgs.forEach(function(im){if(im===hit)im.classList.add('is-on');else im.classList.remove('is-on')});
  })},{rootMargin:'-45% 0px -45% 0px'});
  all('[data-sh-split-key]').forEach(function(el){spIo.observe(el)});
}

/* ---------- Tên khách mời riêng (?g=<mã>) – chỉ khi engine nhúng danh sách ---------- */
if(D.guests){
  var gm=/[?&]g=([a-z0-9]{3,12})(?:&|#|$)/.exec(location.search||''),gName=gm&&Object.prototype.hasOwnProperty.call(D.guests,gm[1])?D.guests[gm[1]]:null;
  var gEl=$('sh-guest');
  if(gName&&gEl){var gSlot=gEl.querySelector('[data-sh-guest]');if(gSlot){gSlot.textContent=String(gName);gEl.hidden=false}}
}

/* ---------- Tự động cuộn ---------- */
/* Trôi chậm xuống, tăng/giảm tốc êm, dừng AS_HOLD giây ở đầu mỗi khối. Khách vuốt, lăn chuột, bấm phím cuộn */
/* hay bấm nút/link trong thiệp (mở ảnh, hộp mừng cưới, chỉ đường…) thì tạm dừng để không tranh cuộn. */
var asBtn=doc.querySelector('[data-sh-scroll]'),asSecs=all('.sh-page section'),AS_HOLD=2.5,AS_ACC=60,asOn=false,asRaf=0,asLast=0,asPos=0,asV=0,asWait=0,asStop=null,asTy=null;
function asY(){return window.pageYOffset||root.scrollTop||0}
/* Khối kế tiếp phía dưới vị trí y (bỏ khối ẩn, và khối mở đầu vốn đã thấy ngay ở đầu trang). */
function asNext(y){
  var best=null,bt=0,now=asY(),min=Math.max(y+40,window.innerHeight/4);
  asSecs.forEach(function(el){var r=el.getBoundingClientRect(),t=r.top+now;if(r.height&&t>min&&(!best||t<bt)){best=el;bt=t}});
  return best;
}
function asSet(on,wait){
  if(!asBtn||on===asOn)return;
  asOn=on;if(on)asBtn.classList.add('is-on');else asBtn.classList.remove('is-on');
  var lbl=on?'Tạm dừng tự động cuộn':'Tự động cuộn';asBtn.setAttribute('aria-label',lbl);asBtn.title=lbl;
  /* CSS scroll-behavior:smooth sẽ làm trễ từng bước cuộn nhỏ → tắt trong lúc chạy. */
  root.style.scrollBehavior=on?'auto':'';
  if(!on){window.cancelAnimationFrame(asRaf);return}
  if(asY()>=root.scrollHeight-window.innerHeight-2){window.scrollTo(0,0);wait=1}
  asPos=asY();asV=0;asLast=0;asWait=wait||0;asStop=asNext(asPos);
  asRaf=window.requestAnimationFrame(asFrame);
}
function asFrame(t){
  asRaf=window.requestAnimationFrame(asFrame);
  var dt=Math.min(.1,(t-(asLast||t))/1000),y=asY(),h=window.innerHeight,max=Math.max(0,root.scrollHeight-h);asLast=t;
  if(Math.abs(y-asPos)>2){asPos=y;asStop=asNext(y)}
  if(asWait>0){asWait-=dt;return}
  var dest=asStop?Math.min(max,asStop.getBoundingClientRect().top+y):max,left=dest-asPos;
  if(left<=.5){
    if(asPos>=max-1){asSet(false);return}
    asV=0;asWait=AS_HOLD;asStop=asNext(asPos);return;
  }
  asV=Math.min(Math.max(55,Math.min(90,h/11)),asV+AS_ACC*dt,Math.sqrt(2*AS_ACC*left)+4);
  asPos=Math.min(dest,asPos+asV*dt);window.scrollTo(0,asPos);
}
if(asBtn){
  asBtn.addEventListener('click',function(){asSet(!asOn)});
  window.addEventListener('wheel',function(){asSet(false)},{passive:true});
  doc.addEventListener('touchstart',function(e){asTy=closest(e.target,'.sh-tools')?null:e.touches[0].clientY},{passive:true});
  doc.addEventListener('touchmove',function(e){if(asTy!==null&&Math.abs(e.touches[0].clientY-asTy)>8)asSet(false)},{passive:true});
  /* Kéo thanh cuộn trên máy tính. */
  doc.addEventListener('mousedown',function(e){if(e.target===root)asSet(false)});
  doc.addEventListener('keydown',function(e){
    if(/^(Arrow(Up|Down)|Page(Up|Down)|Home|End)$/.test(e.key)||(e.key===' '&&!closest(e.target,'button')))asSet(false);
  });
  doc.addEventListener('click',function(e){var b=closest(e.target,'.sh-page a,.sh-page button');if(b&&!b.hasAttribute('data-sh-music'))asSet(false)});
}

/* ---------- Màn mở thiệp ---------- */
var cover=$('sh-cover'),openBtn=$('sh-open'),COVER_MS={classic:0,envelope:1400,doors:1150,fold:1050,film:2450,seal:750};
/* Tự chạy khi chủ thiệp bật; không tự chạy trong khung xem trước hay khi khách chọn giảm chuyển động. */
/* shAds: banner AdSense gói free (components/section.ts) – chỉ nạp sau khi mở thiệp. */
function afterOpen(){fxInit();if(window.shAds)window.shAds();if(D.autoScroll&&!D.preview&&!RM)asSet(true,AS_HOLD)}
if(cover&&openBtn){
  root.classList.add('sh-locked');
  try{openBtn.focus({preventScroll:true})}catch(e){}
  var variant=cover.getAttribute('data-cover')||'classic',opening=false,closed=false,coverTimer=0,skipBtn=cover.querySelector('[data-sh-skip]');
  var finish=function(){
    if(closed)return;closed=true;clearTimeout(coverTimer);if(skipBtn)skipBtn.hidden=true;
    cover.classList.add('is-leaving');root.classList.remove('sh-locked');
    setTimeout(function(){cover.hidden=true;afterOpen()},RM?0:650);
  };
  var openCover=function(){
    if(opening)return;opening=true;
    playMusic();
    track('invitation_open',{cover:variant});
    if(RM){cover.hidden=true;closed=true;root.classList.remove('sh-locked');afterOpen();return}
    cover.classList.add('is-opening');
    if(skipBtn)skipBtn.hidden=false;
    coverTimer=setTimeout(finish,COVER_MS[variant]||0);
  };
  openBtn.addEventListener('click',function(e){e.stopPropagation();openCover()});
  if(skipBtn)skipBtn.addEventListener('click',function(e){e.stopPropagation();finish()});
  /* Màn phim: bấm vào đâu cũng mở (vẫn là thao tác người dùng → phát nhạc được). */
  if(variant==='film')cover.addEventListener('click',function(){if(!opening)openCover()});
}else{root.classList.remove('sh-locked');afterOpen()}

/* ---------- Đếm ngược ---------- */
var cd={d:doc.querySelector('[data-cd="d"]'),h:doc.querySelector('[data-cd="h"]'),m:doc.querySelector('[data-cd="m"]'),s:doc.querySelector('[data-cd="s"]')};
function pad(n){return n<10?'0'+n:String(n)}
function tick(){
  if(!cd.d||!D.target)return false;
  var diff=Math.max(0,D.target-Date.now()),s=Math.floor(diff/1000);
  cd.d.textContent=pad(Math.floor(s/86400));cd.h.textContent=pad(Math.floor(s%86400/3600));
  cd.m.textContent=pad(Math.floor(s%3600/60));cd.s.textContent=pad(s%60);
  return diff>0;
}
if(tick()){var cdTimer=setInterval(function(){if(!tick())clearInterval(cdTimer)},1000)}

/* ---------- Lịch (.ics) ---------- */
function icsEsc(s){return String(s||'').replace(/\\/g,'\\\\').replace(/;/g,'\;').replace(/,/g,'\\,').replace(/\r?\n/g,'\\n')}
function icsDate(ms){var d=new Date(ms);return d.getUTCFullYear()+pad(d.getUTCMonth()+1)+pad(d.getUTCDate())+'T'+pad(d.getUTCHours())+pad(d.getUTCMinutes())+pad(d.getUTCSeconds())+'Z'}
/* Gấp dòng theo RFC 5545: tối đa 75 octet UTF-8, không cắt giữa cặp surrogate hay chuỗi thoát "\x". */
function fold(line){
  var out='',cur='',bytes=0,i=0;
  while(i<line.length){
    var c=line.charCodeAt(i),n=1,b=c<0x80?1:c<0x800?2:3;
    if(c>=0xD800&&c<=0xDBFF){n=2;b=4}
    if(line.charAt(i)==='\\')n=2;
    var ch=line.substr(i,n);if(n===2&&b<4)b+=1;
    if(bytes+b>74){out+=cur+'\r\n ';cur='';bytes=1}
    cur+=ch;bytes+=b;i+=n;
  }
  return out+cur;
}
function buildIcs(ev){
  var lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Hy Vui//Thiep cuoi//VI','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT',
    'UID:'+ev.id+'-'+D.code+'@songhy','DTSTAMP:'+icsDate(Date.now()),'DTSTART:'+icsDate(ev.start),'DTEND:'+icsDate(ev.end),
    'SUMMARY:'+icsEsc(ev.title+' – '+D.couple),'LOCATION:'+icsEsc(ev.venue+', '+ev.address),
    'DESCRIPTION:'+icsEsc('Thiệp mời: '+location.href),
    'BEGIN:VALARM','TRIGGER:-PT2H','ACTION:DISPLAY','DESCRIPTION:'+icsEsc(ev.title),'END:VALARM',
    'END:VEVENT','END:VCALENDAR'];
  return lines.map(fold).join('\r\n')+'\r\n';
}
function findEvent(id){var es=D.events||[];for(var i=0;i<es.length;i++){if(es[i].id===id)return es[i]}return null}
/* iPhone/iPad (Safari, Chrome, in-app): mở file .ics thật do Worker trả (/cal/<id>.ics) – iOS không mở được file lịch tạo bằng JS.
   Android: Google Calendar (Android không có trình mở .ics mặc định). Máy tính: tải file .ics. */
function gcalUrl(ev){return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(ev.title+' – '+D.couple)+'&dates='+icsDate(ev.start)+'/'+icsDate(ev.end)+'&location='+encodeURIComponent(ev.venue+', '+ev.address)+'&details='+encodeURIComponent('Thiệp mời: '+location.origin+'/')}
function downloadIcs(ev){
  var ua=navigator.userAgent,ics,name=(ev.id||'su-kien')+'.ics';
  var ios=/iP(hone|ad|od)/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  if(ios&&!D.preview){location.href='/cal/'+encodeURIComponent(ev.id)+'.ics';return}
  if(/Android/i.test(ua)){var w=window.open(gcalUrl(ev),'_blank');if(!w)location.href=gcalUrl(ev);return}
  ics=buildIcs(ev);
  if(!window.Blob||!window.URL||!URL.createObjectURL){location.href='data:text/calendar;charset=utf-8,'+encodeURIComponent(ics);return}
  var url=URL.createObjectURL(new Blob([ics],{type:'text/calendar;charset=utf-8'}));
  var a=doc.createElement('a');a.href=url;a.download=name;a.rel='noopener';doc.body.appendChild(a);a.click();
  setTimeout(function(){URL.revokeObjectURL(url);if(a.parentNode)a.parentNode.removeChild(a)},1500);
}

/* ---------- Sao chép ---------- */
function legacyCopy(text){
  var ta=doc.createElement('textarea');ta.value=text;ta.setAttribute('readonly','');
  ta.style.cssText='position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px';
  doc.body.appendChild(ta);ta.focus();ta.select();try{ta.setSelectionRange(0,text.length)}catch(e){}
  var ok=false;try{ok=doc.execCommand('copy')}catch(e){}
  doc.body.removeChild(ta);return ok;
}
function manualCopy(label,text){try{window.prompt(label,text)}catch(e){toast(label+' '+text)}}
function copyText(text){
  return new Promise(function(res,rej){
    function fb(){legacyCopy(text)?res():rej()}
    if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(text).then(res,fb)}else fb();
  });
}

/* ---------- Lightbox ---------- */
var lb=$('sh-lb'),lbImg=$('sh-lb-img'),lbCount=$('sh-lb-count'),lbItems=[],lbIdx=0,lbReturn=null;
function lbShow(){
  var it=lbItems[lbIdx];if(!it)return;
  var inner=it.querySelector('img');
  lbImg.src=it.getAttribute('data-full');lbImg.alt=inner?inner.alt:'';
  lbCount.textContent=lbItems.length>1?(lbIdx+1)+' / '+lbItems.length:'';
  all('[data-lb-prev],[data-lb-next]').forEach(function(b){b.hidden=lbItems.length<2});
}
function lbOpen(item){
  var g=item.getAttribute('data-lb');
  lbItems=all('.sh-lb-item').filter(function(x){return x.getAttribute('data-lb')===g});
  lbIdx=Math.max(0,lbItems.indexOf(item));lbReturn=item;
  lbShow();lb.hidden=false;root.classList.add('sh-noscroll');
  var c=lb.querySelector('[data-lb-close]');if(c)c.focus();
  track('gallery_open',{group:g,index:lbIdx});
}
function lbClose(){lb.hidden=true;lbImg.removeAttribute('src');root.classList.remove('sh-noscroll');if(lbReturn){try{lbReturn.focus({preventScroll:true})}catch(e){}}}
function lbStep(d){if(!lbItems.length)return;lbIdx=(lbIdx+d+lbItems.length)%lbItems.length;lbShow()}
if(lb){
  lb.addEventListener('click',function(e){
    if(closest(e.target,'[data-lb-close]')||e.target===lb)return lbClose();
    if(closest(e.target,'[data-lb-prev]'))return lbStep(-1);
    if(closest(e.target,'[data-lb-next]'))return lbStep(1);
  });
  doc.addEventListener('keydown',function(e){
    if(lb.hidden)return;
    if(e.key==='Escape')lbClose();else if(e.key==='ArrowLeft')lbStep(-1);else if(e.key==='ArrowRight')lbStep(1);
  });
  var tx=null,ty=null;
  lb.addEventListener('touchstart',function(e){if(e.touches.length===1){tx=e.touches[0].clientX;ty=e.touches[0].clientY}},{passive:true});
  lb.addEventListener('touchend',function(e){
    if(tx===null)return;var t=e.changedTouches[0],dx=t.clientX-tx,dy=t.clientY-ty;tx=null;
    if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))lbStep(dx<0?1:-1);
    else if(dy>90&&Math.abs(dy)>Math.abs(dx))lbClose();
  },{passive:true});
}

/* ---------- Click chung ---------- */
doc.addEventListener('click',function(e){
  var t=e.target,el;
  if((el=closest(t,'.sh-lb-item'))&&lb){e.preventDefault();lbOpen(el);return}
  if((el=closest(t,'[data-sh-gift]'))){
    var gb=$(el.getAttribute('aria-controls')||'');
    if(gb&&gb.hidden){gb.hidden=false;gb.classList.add('is-open');el.setAttribute('aria-expanded','true');el.hidden=true;
      var cp=gb.querySelector('[data-sh-copy]');if(cp){try{cp.focus({preventScroll:true})}catch(er){}}
      track('gift_qr_view',{side:el.getAttribute('data-sh-gift')});}
    return;
  }
  if((el=closest(t,'[data-sh-map]'))){track('map_click',{event_id:el.getAttribute('data-sh-map')});return}
  if((el=closest(t,'[data-sh-ics]'))){var ev=findEvent(el.getAttribute('data-sh-ics'));if(ev){downloadIcs(ev);track('calendar_add',{event_id:ev.id})}return}
  if((el=closest(t,'[data-sh-copy]'))){
    var num=el.getAttribute('data-sh-copy'),side=el.getAttribute('data-side'),btn=el;
    copyText(num).then(function(){
      toast('Đã sao chép số tài khoản '+num);
      if(!btn.getAttribute('data-label'))btn.setAttribute('data-label',btn.textContent);
      btn.textContent='Đã sao chép ✓';setTimeout(function(){btn.textContent=btn.getAttribute('data-label')},2000);
    },function(){manualCopy('Sao chép số tài khoản:',num)});
    track('account_copy',{side:side});return;
  }
  if((el=closest(t,'[data-sh-share]'))){
    var url=location.href.split('#')[0];
    if(navigator.share){navigator.share({title:doc.title,url:url}).then(function(){},function(){});track('share_click',{method:'native'})}
    else{copyText(url).then(function(){toast('Đã sao chép link thiệp')},function(){manualCopy('Sao chép link thiệp:',url)});track('share_click',{method:'copy'})}
  }
});

})();`;

/** Bản nhúng vào trang: bỏ thụt đầu dòng và dòng chú thích `/* … *\/` (giữ xuống dòng để không ảnh hưởng ASI). */
export const RUNTIME_MIN = RUNTIME_JS.split('\n')
  .map((l) => l.trim())
  .filter((l) => l && !/^\/\*.*\*\/$/.test(l))
  .join('\n');
