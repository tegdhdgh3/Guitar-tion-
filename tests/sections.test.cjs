const A=require('../dist/analyzer'),assert=require('node:assert/strict');
const sr=12000,x=new Float32Array(sr*48);
for(let h=0;h<2;h++)for(let t=24*h;t<24*(h+1);t+=h?.5:.6){
 const j=Math.round(t*sr);
 for(let i=0;i<800&&i+j<x.length;i++)x[i+j]=.6*Math.sin(i*.22)*Math.exp(-i/160);
}
const r=A.analyze(x,sr,"extended");
console.log(r.sections.map(s=>s.bpm));
assert.equal(r.sections[1].bpm,100);
assert.equal(r.sections.at(-2).bpm,120);
assert.equal(r.chords.at(-1).end,48);
assert.ok(A.analyze(x.slice(0,sr),sr,"classic").classic);
