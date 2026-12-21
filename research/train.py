"""OPENBLAS_NUM_THREADS=1 python research/train.py /tmp/corpus mask 12 14"""
import numpy as np, sys,json
from scipy.ndimage import median_filter,uniform_filter1d
from sklearn.neural_network import MLPClassifier
path,task,width,epochs=sys.argv[1:]
rng=np.random.default_rng(445)
def spec(x,n,hop):
 y=np.lib.stride_tricks.sliding_window_view(np.pad(x,n//2),n)[::hop]
 w=np.sin(np.pi*np.arange(n)/n) if n==2048 else np.hanning(n)
 return np.fft.rfft(y*w).astype('complex64')
def separation(g,b,d,l,i):
 if i%7==0:l*=0
 if i%9==0:d*=0
 if i%8==0:b*=0
 parts=np.stack([spec(x,2048,512) for x in (g+l,b,d)],axis=-1)
 a=abs(parts.sum(axis=2));peak=a.max(axis=1,keepdims=True)+1e-8
 med=median_filter(a,(7,1),mode='nearest')
 wide=uniform_filter1d(a,17,axis=1,mode='constant')
 # Draw bins by energy with some coverage of quiet material.
 p=(a**1.6+1e-6).ravel();p/=p.sum()
 j,k=np.unravel_index(rng.choice(p.size,8000,p=p),a.shape)
 z=a[j,k];eps=peak[j,0]*1e-5
 def ratio(u,v):return u/(u+v+eps)
 x=[np.log2(1+k)/10,np.minimum(1,k/40),np.minimum(1,k/20),np.sqrt(z/peak[j,0]),ratio(med[j,k],z),ratio(wide[j,k],z),ratio(med[j,k],wide[j,k])]
 for delta in [-2,-1,1,2]:
  x.append(ratio(a[(j+delta).clip(0,len(a)-1),k],z))
 for o in [.5,1/3,2,3]:
  u=np.floor(k*o+.5).astype(int).clip(0,1024)
  x.append(ratio(med[j,u],z))
 x.append(ratio(med[j,6:24].max(axis=1),z))
 return np.stack(x,axis=1),abs(parts[j,k]).argmax(axis=1)
def notes(g,b,d,l,i,refs=None):
 a=abs(spec(g,4096,1024))
 peak=a.max(axis=1)+1e-8
 t=np.arange(len(a))*1024/12000
 m=np.arange(40,81)
 target=np.zeros((len(t),len(m)),bool)
 for start,end,n in refs or json.load(open(f'{path}/{i}.json')):
  if n in m:target[(t>=start)&(t<end),n-40]=True
 def sample(f):
  u=np.floor(f*4096/12000+.5).astype(int).clip(1,2047)
  return np.maximum.reduce([a[:,u+d] for d in [-1,0,1]])
 hz=440*2.**((m-69)/12);z=sample(hz)
 x=[np.broadcast_to((m-40)/40,z.shape),np.sqrt(z/peak[:,None])]
 for o in [.5,1/3,.25,2,3,4,5,2**(-1/12),2**(1/12),.97,1.03]:
  u=sample(hz*o);x.append(u/(u+z+1e-8))
 for delta in [-2,-1,1,2]:
  u=z[(np.arange(len(t))+delta).clip(0,len(t)-1)];x.append(u/(u+z+1e-8))
 keep=(z>peak[:,None]*.045)
 return np.stack(x,axis=2)[keep],target[keep].astype(int)
data=[]
for i in range(40):
 args=[np.fromfile(f'{path}/{i}-{j}.raw','f') for j in range(4)]
 data.append((separation if task=='mask' else notes)(*args,i))
if task=='notes':
 # Alternate timbre and articulation with overlapping octaves.
 for case in range(32):
  g=np.zeros(12000*12,'f');refs=[]
  for j in range(12):
   root=int(rng.integers(40,57))
   pitches=[root,root+int(rng.choice([3,4])),root+7]
   if rng.random()<.6:pitches.append(root+int(rng.choice([10,11])))
   if rng.random()<.55:pitches.append(root+12)
   for m in pitches:
    start=j+rng.uniform(0,.085);end=min(12,start+rng.uniform(.65,1.08))
    refs.append([start,end,m])
    z=np.arange(int(start*12000),int(end*12000));t=z/12000-start
    a=t*(440*2**((m-69+rng.uniform(-.18,.18))/12))*2*np.pi
    g[z]+=rng.uniform(.035,.18)*np.exp(-rng.uniform(.3,3)*t)*(np.sin(a)+rng.uniform(.1,1.2)*np.sin(2*a)+rng.uniform(.1,.6)*np.sin(3*a)+.16*np.sin(4*a)+.1*np.sin(5*a))
  g+=rng.normal(0,.007,len(g))
  data.append(notes(g,None,None,None,None,refs))
x,y=[np.concatenate(z) for z in zip(*data)]
net=MLPClassifier(hidden_layer_sizes=(int(width),),max_iter=int(epochs),batch_size=512,random_state=213,learning_rate_init=.005,tol=1e-6)
net.fit(x.astype('f'),y)
print(task,x.shape,net.loss_)
json.dump([[np.round(w.astype(float),6).ravel().tolist(),np.round(b.astype(float),6).tolist()] for w,b in zip(net.coefs_,net.intercepts_)],open(task+'.json','w'),separators=(',',':'))
