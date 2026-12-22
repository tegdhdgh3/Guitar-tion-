const assert=require("node:assert/strict"),A=require("../dist/analyzer");
const sr=12000;
const cases=[
 ["Cmaj9",[36,52,55,59,62]],["Dm9",[38,53,57,60,64]],["G9",[43,59,62,65,69]],
 ["C",[48,52,55]],["C/E",[40,48,55,60]],["C/G",[43,48,52,60]],
 ["Am/C",[48,52,57]],["D/F♯",[42,50,57]],["G/B",[47,50,55]],
 ["Dm/F",[41,50,57]],["Em/G",[43,47,52]],["F/A",[45,53,60]],
 ["A7/C♯",[49,52,55,57]],["G7/F",[41,47,50,55]],["Cmaj7/E",[40,48,55,59]]
];
const detected=[];
for(const [name,notes] of cases){
 const x=new Float32Array(sr*2);
 notes.forEach((n,j)=>{
  const f=440*2**((n-69)/12);
  for(let i=j*160;i<x.length;i++){
   const t=i/sr,a=t*2*Math.PI*f;
   x[i]+=.1*(Math.sin(a)+.4*Math.sin(2*a)+.2*Math.sin(3*a))*Math.exp(-.65*(t%.5));
  }
 });
 const chord=A.analyze(x,sr,"mix").chords.find(c=>c.start<=1&&c.end>1);
 detected.push(chord.displayName||chord.name);
}
console.log(detected);
assert.deepEqual(detected,cases.map(c=>c[0]));
