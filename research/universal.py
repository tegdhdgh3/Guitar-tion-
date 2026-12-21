"""Train a transposition-equivariant classifier with 12 candidate roots."""
import numpy as np,json,sys
from sklearn.neural_network import MLPClassifier
path=sys.argv[1];types=json.load(open(path+'/types.json'))
rng=np.random.default_rng(391)
n=8192;hop=1024;sr=12000
m=np.arange(28,88)
bins=440*2**((m-69)/12)*n/sr
def features(x):
 frames=np.lib.stride_tricks.sliding_window_view(np.pad(x,n//2),n)[::hop]
 a=abs(np.fft.rfft(frames*np.hanning(n))).astype('f')
 g=np.floor(bins+.5).astype(int)
 z=np.maximum.reduce([a[:,g+i] for i in [-1,0,1]])
 z/=z.max(axis=1,keepdims=True)+1e-7
 return z
xs=[];ys=[]
for i in range(228):
 folder=path if i<144 else path+"/../styles"
 i=i%144
 stems=[np.fromfile(f'{folder}/{i}-{j}.raw','f') for j in range(4)]
 labels=json.load(open(f'{folder}/{i}.json'))
 variants=[sum(stems),stems[0]+stems[1]+.15*stems[3]]
 for audio in variants:
  z=features(audio);t=np.arange(len(z))*hop/sr
  period=len(audio)/sr/len(labels)
  for j,(r,suffix) in enumerate(labels):
   for shift in [.21,.38,.55,.74]:
    center=(j+shift)*period;w=np.maximum(0,1-abs(t-center)/.62)
    y=w@z/w.sum();y/=y.max()+1e-7
    a=np.roll(y.reshape(5,12),4,axis=1)
    # Correct the octave boundary by using a contiguous chromatic rotation.
    for root in [r,r,*rng.choice([n for n in range(12) if n!=r],4,replace=False)]:
     xs.append(np.roll(a,-root,axis=1).ravel())
     ys.append(1+list(types).index(suffix) if root==r else 0)
x=np.array(xs,'f');y=np.array(ys)
for width,epochs in [(64,24),(96,42)]:
 model=MLPClassifier(hidden_layer_sizes=(width,),random_state=4,batch_size=256,learning_rate_init=.004,max_iter=epochs,tol=1e-7)
 model.fit(x,y)
 print(width,model.loss_,model.score(x,y))
 json.dump([[np.round(w.astype(float),6).ravel().tolist(),np.round(b.astype(float),6).tolist()] for w,b in zip(model.coefs_,model.intercepts_)],open(f'harm{width}.json','w'),separators=(',',':'))
