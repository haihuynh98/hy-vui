import json,glob,subprocess,sys,math
from PIL import Image,ImageDraw,ImageFilter
R='/tmp/reel/';FPS=30;END=25.8
S={k:sorted(glob.glob(R+f'cap/{k}/*.jpg')) for k in('open','couple','info','pal','site')}
# (bắt đầu, cảnh, khung đầu, zoom đầu, zoom cuối, tâm y)
C=[(0,'hold',0,1.0,1.06,.42),(4.12,'open',107,1.06,1.0,.42),(5.6,'open',152,1.0,1.10,.34),(9.95,'couple',0,1.0,1.0,.3),(11.3,'couple',41,1.0,1.10,.28),(13.8,'info',4,1,1,.5),(14.45,'info',37,1,1,.5),(15.05,'info',70,1,1,.5),(16.3,'pal',10,1.04,1.0,.4),(17.04,'pal',58,1.04,1.0,.4),(17.62,'pal',106,1.04,1.0,.4),(18.4,'tri',0,1.0,1.05,.5),(19.62,'site',10,1.0,1.10,.42),(22.45,'end',0,1.0,1.03,.5),(END,)]
caps=json.load(open(R+'caps.json'));cp=[]
for i,c in enumerate(caps):
  im=Image.open(R+f'ov/c{i}.png').convert('RGBA');w,h=im.size;pad=40
  sh=Image.new('RGBA',(w+80,h+80));m=Image.new('L',(w+80,h+80));ImageDraw.Draw(m).rounded_rectangle((40,50,w+40,h+50),24,fill=90);sh.putalpha(m.filter(ImageFilter.GaussianBlur(14)))
  sh.alpha_composite(im,(40,40));cp.append(sh)
from functools import lru_cache
@lru_cache(4)
def im(f): return Image.open(f).convert('RGB')
def base(t):
  for j in range(len(C)-1):
    if C[j][0]<=t<C[j+1][0]: break
  s,k,f0,z0,z1,cy=C[j];d=C[j+1][0]-s;u=(t-s)/d;n=f0+round((t-s)*FPS)
  if k=='hold':f=S['open'][min(n,100)]
  elif k=='tri':f=R+'tri.png'
  elif k=='end':f=R+'end.png'
  else:f=S[k][min(n,len(S[k])-1)]
  z=z0+(z1-z0)*u*u*(3-2*u);x=im(f)
  if z>1.0005:
    w,h=1080/z,1920/z;l=(1080-w)/2;o=(1920-h)*cy;x=x.resize((1080,1920),Image.BICUBIC,box=(l,o,l+w,o+h))
  return x.copy(),k
CUTS=(9.95,22.45)
def frame(t):
  x,k=base(t)
  for c in CUTS:
    if 0<=t-c<.2: x=Image.blend(base(c-1/FPS)[0],x,(t-c)/.2)
  if 3.72<=t<4.45:
    v=(t-3.72)/.73;o=Image.new('RGBA',x.size);d=ImageDraw.Draw(o);cx,cy=540,1222
    r=60 if v<.45 else 60+90*(v-.45);a=int(230*min(1,v*5)*(1 if v<.55 else (1-v)/.45))
    d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=(255,255,255,a//2),outline=(255,240,200,a),width=7);x.paste(o,(0,0),o)
  for c,p in zip(caps,cp):
    if c['a']-.04<=t<c['b']:
      v=min(1,(t-c['a']+.04)/.16);z=.86+.14*(1-(1-v)**3)+(.03*math.sin(v*math.pi));q=p if v>=1 else p.resize((int(p.width*z),int(p.height*z)),Image.BICUBIC)
      if v<1:q=q.copy();q.putalpha(q.getchannel('A').point(lambda a:int(a*min(1,v*2))))
      x.paste(q,(540-q.width//2,c['y']-q.height//2),q)
  return x
if __name__=='__main__':
  if len(sys.argv)>1 and sys.argv[1]=='sheet':
    ts=[.5,2,3.9,4.5,5.2,7,9,10.5,12,13,14.2,14.8,15.6,16.6,17.3,18,19,20.2,21.5,24];W=Image.new('RGB',(10*216,2*384))
    for i,t in enumerate(ts):W.paste(frame(t).resize((216,384)),(i%10*216,i//10*384))
    W.save(R+'sheet.png');sys.exit()
  a,b=int(sys.argv[1]),int(sys.argv[2]);P=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r','30','-i','-','-c:v','libx264','-preset','medium','-crf','17','-threads','1','-pix_fmt','yuv420p',R+f'part{a:04d}.mp4'],stdin=subprocess.PIPE)
  for i in range(a,b):P.stdin.write(frame(i/FPS).tobytes())
  P.stdin.close();sys.exit(P.wait())
