import numpy as np, soundfile as sf
sr=48000; bpm=116; b=60/bpm; T=24.9; rng=np.random.default_rng(7)
L=np.zeros((int(sr*(T+3)),2))
def add(x,t,g,pan=0):
  i=max(0,int(t*sr)); x=x[:len(L)-i]
  if len(x)==0: return
  L[i:i+len(x),0]+=x*g*np.sqrt((1-pan)/2); L[i:i+len(x),1]+=x*g*np.sqrt((1+pan)/2)
def pluck(m,d=1.6,br=.5,dec=.996):
  # Karplus-Strong, chỉnh cao độ bằng nội suy
  f=440*2**((m-69)/12); N=sr/f; n=int(N); from_=rng.uniform(-1,1,n); 
  for _ in range(int(3*(1-br))+1): from_=(from_+np.roll(from_,1))/2
  out=np.empty(int(d*sr)); buf=from_-from_.mean()
  k=0
  while k<len(out):
    e=min(len(out),k+n); out[k:e]=buf[:e-k]; buf=dec*(.5*buf+.5*np.roll(buf,1)); k+=n
  r=(n+.5)/N; idx=np.arange(0,len(out)-2)*r; idx=idx[idx<len(out)-1]
  o=np.interp(idx,np.arange(len(out)),out); o[-2000:]*=np.linspace(1,0,2000); return o/np.abs(o).max()
def bass(m,d):
  t=np.arange(int(d*sr))/sr; f=440*2**((m-69)/12)
  return (np.sin(2*np.pi*f*t)+.35*np.sin(4*np.pi*f*t))*np.exp(-t*3.2)*np.minimum(1,t*200)
def drum(f0=95,d=.35):
  t=np.arange(int(d*sr))/sr; return np.sin(2*np.pi*(f0*t+18*(1-np.exp(-t*28))/6))*np.exp(-t*13)
def stick():
  t=np.arange(int(.07*sr))/sr; return (np.sin(2*np.pi*1750*t)+.6*np.sin(2*np.pi*2630*t))*np.exp(-t*75)
def shaker():
  t=np.arange(int(.06*sr))/sr; x=rng.normal(size=len(t)); return np.diff(x,prepend=0)*np.exp(-t*60)*.4
def bell(m):
  t=np.arange(int(1.8*sr))/sr; f=440*2**((m-69)/12); return (np.sin(2*np.pi*f*t)+.4*np.sin(2*np.pi*2.76*f*t)*np.exp(-t*6))*np.exp(-t*3)
R=None
chords=[(50,[62,66,69]),(47,[59,62,66]),(43,[59,62,67]),(45,[61,64,69])]
# giai điệu ngũ cung Rê trưởng (tự viết): (phách, nốt)
A=[(0,74),(.5,76),(1,78),(2,81),(3,78),(3.5,76)]; B=[(0,74),(1,71),(1.5,74),(2,76),(3,74)]
C=[(0,71),(.5,74),(1,76),(2,78),(2.5,76),(3,74)]; D=[(0,76),(1,78),(1.5,81),(2,83),(3,81),(3.5,78)]
E_=[(0,81),(.5,83),(1,86),(2,83),(2.5,81),(3,78)]; F=[(0,78),(.5,76),(1,74),(1.5,71),(2,74),(3,78)]
G=[(0,76),(.5,78),(1,76),(2,74),(3,71)]; H=[(0,76),(.5,78),(1,81),(2,76),(3,81)]
mel=[A,B,C,D,E_,F,G,H]
bars=int(T/(4*b))
for k in range(bars):
  t0=k*4*b; r,ch=chords[k%4]; last=k==bars-1
  if last:
    for i,m in enumerate([62,66,69,74,78,81,86]): add(pluck(m,2.6,.6),t0+i*.05,.3,(-1)**i*.3)
    add(bass(38+12,1.5),t0,.5); add(drum(),t0,.6); add(bell(86),t0+.35,.12); break
  for q,m in mel[k%8]:
    v=.34 if q%1==0 else .27
    add(pluck(m,1.5,.65),t0+q*b+rng.normal(0,.004),v,.15)
    if q==2: add(pluck(m,.5,.65),t0+q*b-.07,.14,.15)
  for q in range(8):
    add(pluck(ch[q%3]+(12 if q%4==3 else 0),1.1,.25),t0+q*b/2+rng.normal(0,.004),.15,-.45)
  add(bass(r,.9*b*1.6),t0,.5); add(bass(r+7 if k%2 else r,.8),t0+2*b,.36)
  if k>=1:
    for q in (0,1.5,2): add(drum(),t0+q*b,.5 if q==0 else .34)
    for q in (1,3): add(stick(),t0+q*b,.11,.3)
    for q in range(8): add(shaker(),t0+q*b/2,.05 if q%2 else .03,-.3)
  if k%4==0: add(bell(86),t0,.09,.4)
# vang nhẹ
ir=rng.normal(size=(int(1.1*sr),2))*np.exp(-np.arange(int(1.1*sr))/sr*5.5)[:,None]
from scipy.signal import fftconvolve
wet=np.stack([fftconvolve(L[:,c],ir[:,c])[:len(L)] for c in (0,1)],1); L+=wet*.10*np.abs(L).max()/np.abs(wet).max()*2
L*=.8/np.abs(L).max(); sf.write('/tmp/reel/music.wav',L,sr); print(bars*4*b, len(L)/sr)
