"""OPENBLAS_NUM_THREADS=1 python research/split.py /tmp/styles split2 32 42"""
import numpy as np, sys,json
from scipy.ndimage import median_filter,uniform_filter1d
from sklearn.neural_network import MLPClassifier
path,task,width,epochs=sys.argv[1:]
rng=np.random.default_rng(445)
def spec(x,n,hop):
 y=np.lib.stride_tricks.sliding_window_view(np.pad(x,n//2),n)[::hop]
 w=np.sin(np.pi*np.arange(n)/n) if n==2048 else np.hanning(n)
 return np.fft.rfft(y*w).astype('complex64')
def separation(g,b,d,l,i,programs):
 if i%7==0:l*=0
 if i%9==0:d*=0
 if i%8==0:b*=0
 def family(p):
  return 0 if 24<=p<=31 else 3 if p in [0,1,4,16,19] else 4
 sources=np.zeros((5,len(g)),'f');sources[family(programs[0])]+=g;sources[family(programs[3])]+=l;sources[1]+=b;sources[2]+=d
 parts=np.stack([spec(x,2048,512) for x in sources],axis=-1)
 a=abs(parts.sum(axis=2));peak=a.max(axis=1,keepdims=True)+1e-8
 med=median_filter(a,(7,1),mode='nearest')
 wide=uniform_filter1d(a,17,axis=1,mode='constant')
 # Draw bins by energy with some coverage of quiet material.
 p=(a**1.6+1e-6).ravel();p/=p.sum()
 j,k=np.unravel_index(rng.choice(p.size,4500,p=p),a.shape)
 z=a[j,k];eps=peak[j,0]*1e-5
 def ratio(u,v):return u/(u+v+eps)
 x=[np.log2(1+k)/10,np.minimum(1,k/40),np.minimum(1,k/20),np.sqrt(z/peak[j,0]),ratio(med[j,k],z),ratio(wide[j,k],z),ratio(med[j,k],wide[j,k])]
 for delta in [-2,-1,1,2]:
  x.append(ratio(a[(j+delta).clip(0,len(a)-1),k],z))
 for o in [.5,1/3,2,3]:
  u=np.floor(k*o+.5).astype(int).clip(0,1024)
  x.append(ratio(med[j,u],z))
 x.append(ratio(med[j,6:24].max(axis=1),z))
 for off in [-3,3]:
  x.append(ratio(a[j,(k+off).clip(0,1024)],z))
 for f in [4,5,.25]:
  x.append(ratio(a[j,np.round(k*f).astype(int).clip(0,1024)],z))
 for lo,hi in [(24,48),(48,96),(96,192)]:
  x.append(ratio(a[j,lo:hi].max(axis=1),z))
 return np.stack(x,axis=1),abs(parts[j,k]).argmax(axis=1)

data=[]
for i in range(144):
 args=[np.fromfile(f'{path}/{i}-{j}.raw','f') for j in range(4)]
 programs=json.load(open(f'{path}/{i}-programs.json'))
 data.append(separation(*args,i,programs))
x,y=[np.concatenate(z) for z in zip(*data)]
net=MLPClassifier(hidden_layer_sizes=(int(width),),max_iter=int(epochs),batch_size=512,random_state=213,learning_rate_init=.005,tol=1e-6)
net.fit(x.astype('f'),y)
print(task,x.shape,net.loss_)
json.dump([[np.round(w.astype(float),6).ravel().tolist(),np.round(b.astype(float),6).tolist()] for w,b in zip(net.coefs_,net.intercepts_)],open(task+'.json','w'),separators=(',',':'))
