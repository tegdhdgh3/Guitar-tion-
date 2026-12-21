"""Generate fixtures with python research/render.py /tmp/corpus. Cases 40-47 are reserved."""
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
types={'':[0,4,7],'m':[0,3,7],'7':[0,4,7,10],'maj7':[0,4,7,11],'m7':[0,3,7,10]}
names='C C♯ D E♭ E F F♯ G A♭ A B♭ B'.split()
extra="--chords" in sys.argv
rng=np.random.default_rng(21897 if extra else int(os.getenv("GT_SEED","820")))
pick=rng.choice
for case in range(8 if extra else 48):
 period=float(rng.uniform(.95,2.6))
 roots=rng.integers(31,46,10)
 chords=[[int(r+12+d) for d in types[pick(list(types))]] for r in roots]
 size=round(len(roots)*period*12000)
 refs=[]
 for part,prog in enumerate([pick([0,1,4,24,25,26,27,28,48]),pick([32,33,34,35]),0,pick([40,56,65,66,73,53,26])]):
  lib.fluid_synth_all_sounds_off(s,-1)
  channel=9 if part==2 else 0
  if part!=2:lib.fluid_synth_program_change(s,channel,int(prog))
  events=[]
  def note(t,m,d,v):
   for a,b in [(t,v),(t+d,0)]:events.append((round((i+a)*period*12000),int(m),int(b)))
   if part==0:refs.append([(i+t)*period,(i+t+d)*period,int(m)])
  for i,(r,notes) in enumerate(zip(roots,chords)):
   if part==0:
    if rng.random()<.4:notes=notes+[notes[0]+12]
    for beat in [0,.5]:
     for k,m in enumerate(notes):note(beat+k*.012,m,.43,rng.integers(63,115))
   if part==1:
    for j in range(2):note(j*.5,r+(pick([0,7,0,12]) if j else 0),rng.uniform(.3,.49),rng.integers(66,111))
   if part==2:
    for j in range(8):
     if rng.random()<.8:note(j/8,pick([42,44,46,70]),.08,rng.integers(40,80))
     if j%2==0:note(j/8,pick([35,36]) if j%4==0 else pick([38,40,37,47]),.11,rng.integers(69,110))
   if part==3:
    for j in range(4):note(j/4,pick(notes)+pick([0,12,12]),.22,rng.integers(60,91))
  buf=np.empty(size,'f');right=np.empty_like(buf);last=0
  for at,m,v in sorted(events+[(size,0,0)]):
   if at>last:lib.fluid_synth_write_float(s,at-last,c.c_void_p(buf.ctypes.data),last,1,c.c_void_p(right.ctypes.data),last,1)
   last=at
   if v:lib.fluid_synth_noteon(s,channel,m,v)
   else:lib.fluid_synth_noteoff(s,channel,m)
  assert np.isfinite(buf).all() and buf.std()>0
  (buf/np.sqrt(np.mean(buf**2))*rng.uniform(.026,.064)).tofile(f'{out}/{case}-{part}.raw')
 if extra:json.dump([[int(r)%12,sorted(set(int(n-r)%12 for n in chord))] for r,chord in zip(roots,chords)],open(f"{out}/{case}-chords.json","w"))
 json.dump(refs,open(f'{out}/{case}.json','w'))
