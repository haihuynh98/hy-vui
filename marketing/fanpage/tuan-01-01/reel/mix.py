import subprocess,numpy as np,soundfile as sf
from scipy.ndimage import maximum_filter1d,uniform_filter1d
T='/tmp/tts/takes/';sr=48000;N=int(25.8*sr);v=np.zeros(N)
for n,t in zip(['0_3','7_1','8_1','9_1','4_3','5_2','6_2'],[.3,3.55,6.35,10.05,13.95,16.4,19.75]):
  x,s=sf.read(T+n+'.wav');assert s==sr;x=x if x.ndim==1 else x.mean(1)
  a=np.abs(x)>.02;x=x*(.11/np.sqrt((x[a]**2).mean()));i=int(t*sr);v[i:i+len(x)]+=x
m,_=sf.read('music.wav');m=m[int(.31*sr):][:N];m=np.pad(m,((0,N-len(m)),(0,0)))
e=uniform_filter1d(maximum_filter1d(np.abs(v),int(.35*sr)),int(.2*sr));g=1-.62*np.clip(e/.12,0,1)
m*=.055/np.sqrt((m**2).mean())
o=v[:,None]+m*g[:,None]*1.5;o[-int(.8*sr):]*=np.linspace(1,0,int(.8*sr))[:,None]
sf.write('pre.wav',o,sr,subtype='FLOAT')
