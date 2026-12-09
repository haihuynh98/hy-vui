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

/* ---------- Màn mở thiệp ---------- */
var cover=$('sh-cover'),openBtn=$('sh-open');
if(cover&&openBtn){
  root.classList.add('sh-locked');
  try{openBtn.focus({preventScroll:true})}catch(e){}
  openBtn.addEventListener('click',function(){
    if(cover.classList.contains('is-leaving'))return;
    playMusic();
    cover.classList.add('is-leaving');
    root.classList.remove('sh-locked');
    setTimeout(function(){cover.hidden=true},650);
    track('invitation_open',{});
  });
}else{root.classList.remove('sh-locked')}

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
  var lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Song Hy//Thiep cuoi//VI','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT',
    'UID:'+ev.id+'-'+D.code+'@songhy','DTSTAMP:'+icsDate(Date.now()),'DTSTART:'+icsDate(ev.start),'DTEND:'+icsDate(ev.end),
    'SUMMARY:'+icsEsc(ev.title+' – '+D.couple),'LOCATION:'+icsEsc(ev.venue+', '+ev.address),
    'DESCRIPTION:'+icsEsc('Thiệp mời: '+location.href),
    'BEGIN:VALARM','TRIGGER:-PT2H','ACTION:DISPLAY','DESCRIPTION:'+icsEsc(ev.title),'END:VALARM',
    'END:VEVENT','END:VCALENDAR'];
  return lines.map(fold).join('\r\n')+'\r\n';
}
function findEvent(id){var es=D.events||[];for(var i=0;i<es.length;i++){if(es[i].id===id)return es[i]}return null}
function downloadIcs(ev){
  var ics=buildIcs(ev),name=(ev.id||'su-kien')+'.ics';
  var ios=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  if(ios||!window.Blob||!window.URL||!URL.createObjectURL){location.href='data:text/calendar;charset=utf-8,'+encodeURIComponent(ics);return}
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

/* ---------- QR được xem ---------- */
var qrs=all('[data-sh-qr]');
if(qrs.length&&'IntersectionObserver' in window){
  var seen={};
  var io=new IntersectionObserver(function(es){es.forEach(function(en){
    var side=en.target.getAttribute('data-sh-qr');
    if(en.isIntersecting&&!seen[side]){seen[side]=1;track('gift_qr_view',{side:side});io.unobserve(en.target)}
  })},{threshold:.6});
  qrs.forEach(function(q){io.observe(q)});
}
})();`;
