"""Render original multitrack fixtures with FluidSynth 2 and TimGM6mb. Usage: python tests/music.py /tmp/music"""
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
for case,(instrument,lead,period,shift) in enumerate([(24,73,2,0),(25,65,1.6,5),(0,40,2.4,2),(26,56,1.2,9)]):
 seq="C Am Dm7 G7 Cmaj7 Em F G Dm G7 Em7 A7 Dm7 G7 C Am".split() if case<2 else "Am F C G Dm Em7 Fmaj7 E7 Am Dm G7 C F Bm E7 Am".split()
 roots=[33+(names.index(x[0])+shift-33)%12 for x in seq]
 labels=[names[r%12]+x[1:] for x,r in zip(seq,roots)]
 size=round(len(seq)*period*12000)
 refs=[]
 for part,prog in enumerate([instrument,32,0,lead]):
  lib.fluid_synth_all_sounds_off(s,-1)
  channel=9 if part==2 else 0
  if part!=2:lib.fluid_synth_program_change(s,channel,prog)
  events=[]
  def note(t,m,d,v):
   for a,b in [(t,v),(t+d,0)]:events.append((round((i+a)*period*12000),m,b))
  for i,(r,x) in enumerate(zip(roots,seq)):
   notes=[r+12+j for j in types[x[1:]]]
   if part==0:
    refs.append(notes)
    for beat in [0,.5]:
     for k,m in enumerate(notes):note(beat+k*.012,m,.45,89-k*3)
   if part==1:
    note(0,r,.46,86);note(.5,r+7,.44,77)
   if part==2:
    for j in range(8):
     note(j/8,42,.065,63)
     if j%2==0:note(j/8,36 if j%4==0 else 38,.095,91)
   if part==3:
    for j in range(4):note(j/4,notes[(j+i)%len(notes)]+12 if j!=2 else r+26,.21,76)
  buf=np.empty(size,'f');right=np.empty_like(buf);last=0
  for at,m,v in sorted(events+[(size,0,0)]):
   if at>last:lib.fluid_synth_write_float(s,at-last,c.c_void_p(buf.ctypes.data),last,1,c.c_void_p(right.ctypes.data),last,1)
   last=at
   if v:lib.fluid_synth_noteon(s,channel,m,v)
   else:lib.fluid_synth_noteoff(s,channel,m)
  assert np.isfinite(buf).all() and buf.std()>0
  (buf/np.sqrt(np.mean(buf**2))*[.055,.044,.042,.035][part]).tofile(f'{out}/{case}-{part}.raw')
 json.dump([period,labels,refs],open(f'{out}/{case}.json','w'))
