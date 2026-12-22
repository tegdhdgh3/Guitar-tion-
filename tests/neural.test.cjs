const assert=require("node:assert/strict"),A=require("../dist/analyzer");
const sr=12000;
for(let midi=40;midi<=76;midi++){
 const f=440*2**((midi-69)/12);
 const x=Float32Array.from({length:sr*2},(_,j)=>.1*Math.sin(2*Math.PI*f*j/sr));
 const result=A.analyze(x,sr,'poly');
 assert.deepEqual(result.events.find(e=>e.start<=1&&e.end>1).detected,[midi]);
}
const x=new Float32Array(sr*2);
assert.ok(A.analyze(x,sr,'poly').events.every(e=>!e.detected.length));
for(let i=0;i<x.length;i++)x[i]=.1*Math.sin(2*Math.PI*110*i/sr)+.1*Math.sin(2*Math.PI*440*i/sr);
const z=A.separate(x,sr);
for(let i=0;i<x.length;i++)assert.ok(Math.abs(x[i]-z[0][i]-z[1][i]-z[2][i]-z[3][i])<1e-6);
assert.ok(z[1].some(n=>Math.abs(n)>.005));
console.log("Neural pitch, silence, multiple octaves and additive layers passed.");
const silence=A.analyze(new Float32Array(sr*2),sr,"extended");
assert.ok(silence.extended&&silence.mode==="mix"&&silence.chords.every(c=>c.root===null));
assert.equal(z.length,4);
