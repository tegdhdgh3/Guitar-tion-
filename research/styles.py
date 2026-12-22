"""Generate fixtures with python research/styles.py /tmp/styles. Cases 126-137 are reserved."""
import ctypes as c, numpy as np, json,sys,os
out=sys.argv[1];os.makedirs(out,exist_ok=True)
lib=c.CDLL("libfluidsynth.so.3")
def ptr(name,*args):
 f=getattr(lib,name);f.restype=c.c_void_p
 return c.c_void_p(f(*args))
settings=ptr('new_fluid_settings')
lib.fluid_settings_setnum(settings,b'synth.sample-rate',c.c_double(12000))
for k in [b'synth.reverb.active',b'synth.chorus.active']:lib.fluid_settings_setint(settings,k,0)
s=ptr('new_fluid_synth',settings)
assert lib.fluid_synth_sfload(s,b'/usr/share/sounds/sf2/TimGM6mb.sf2',1)>=0
# 0..119 train, 120..125 development, 126..137 test.
types={'':[0,4,7],'m':[0,3,7],'7':[0,4,7,10],'maj7':[0,4,7,11],'m7':[0,3,7,10],'m7♭5':[0,3,6,10],'dim7':[0,3,6,9],'6':[0,4,7,9],'m6':[0,3,7,9],'maj9':[0,4,7,11,14],'m9':[0,3,7,10,14],'9':[0,4,7,10,14],'7♭9':[0,4,7,10,13],'13':[0,4,7,10,21]}
json.dump(types,open(out+'/types.json','w'))
rng=np.random.default_rng(9438);pick=rng.choice
for case in range(138):
 style=case%3
 period=float(rng.uniform(1.24,2.24))
 if case<126:
  labels=[(int(rng.integers(12)),str(pick(list(types)))) for _ in range(14)]
 else:
  seq=['2m9 79 0maj9 97♭9 2m7 713 0maj7 57 11m7♭5 47♭9 9m6 97','0maj9 0dim7 2m9 79 0maj7 57 4m7 97 2m7 713 06 77','0m 77♭9 0m6 07 5m 107 3maj7 2m7♭5 77 0m 77♭9 0m6'][style]
  # Root and quality separated explicitly to avoid ambiguous numeric suffixes.
  roots=[[2,7,0,9,2,7,0,5,11,4,9,9],[0,0,2,7,0,5,4,9,2,7,0,7],[0,7,0,0,5,10,3,2,7,0,7,0]][style]
  shift=int(rng.integers(12))
  labels=[((r+shift)%12,v[len(str(r)):]) for r,v in zip(roots,seq.split())]
 size=round(len(labels)*period*12000)
 programs=[[pick([0,1,4,26]),32,0,pick([65,56,66])],[pick([24,25]),pick([32,33]),0,pick([73,65,53])],[pick([0,24]),32,0,pick([23,40,21])]][style]
 for part,prog in enumerate(programs):
  lib.fluid_synth_all_sounds_off(s,-1)
  channel=9 if part==2 else 0
  if part!=2:lib.fluid_synth_program_change(s,channel,int(prog))
  events=[]
  def note(t,m,d,v):
   for a,b in [(t,v),(min(.999,t+d),0)]:events.append((round((i+a)*period*12000),int(m),int(b)))
  for i,(pc,suffix) in enumerate(labels):
   r=32+(pc-32)%12
   tones=types[suffix]
   if part==0:
    notes=[r+12+v for v in tones if not (v==0 and rng.random()<.57 or v==7 and len(tones)>3 and rng.random()<.36)]
    notes=[n-12 if n>73 else n for n in notes]
    for beat,dur in [[(0,.38),(.416,.34),(.833,.15)],[(0,.21),(.375,.2),(.625,.3)],[(0,.24),(.375,.21),(.75,.2)]][style]:
     for k,m in enumerate(notes):note(beat+.006*k,m,dur,rng.integers(70,104))
   if part==1:
    for j,v in enumerate([[0,tones[1],7,0],[0,7],[0,0,7,0]][style]):note(j/[4,2,4][style],r+v,[.24,.43,.18][style],91)
   if part==2:
    for j in range(8):
     note(j/8,pick([42,44,70,51]),.06,60)
     if j%2==0:note(j/8,36 if j%4==0 else 38,.09,83)
   if part==3:
    for j in range(4):note(j/4,r+24+(pick(tones[:4]) if rng.random()<.76 else pick([2,5,9])),rng.uniform(.15,.245),84)
  buf=np.empty(size,'f');right=np.empty_like(buf);last=0
  for at,m,v in sorted(events+[(size,0,0)]):
   if at>last:lib.fluid_synth_write_float(s,at-last,c.c_void_p(buf.ctypes.data),last,1,c.c_void_p(right.ctypes.data),last,1)
   last=at
   if v:lib.fluid_synth_noteon(s,channel,m,v)
   else:lib.fluid_synth_noteoff(s,channel,m)
  assert np.isfinite(buf).all() and buf.std()>0
  scale=rng.uniform(*[(.043,.072),(.033,.057),(.002,.012) if style==2 else (.018,.044),(.022,.049)][part])
  (buf*scale/buf.std()).tofile(f'{out}/{case}-{part}.raw')
 json.dump(labels,open(f'{out}/{case}.json','w'))
