"use strict";
const assert=require("node:assert/strict"),A=require("../dist/analyzer");
const sr=12000,period=1.92,progression=[
 ["Em",40,[52,55,59,64,67]],["D",38,[50,54,57,62,66]],["C",36,[48,52,55,60,64]],["D",38,[50,54,57,62,66]],
 ["G",43,[55,59,62,67,71]],["Bm",35,[47,54,59,62,66]],["Am",45,[52,57,60,64,69]],["D7",38,[50,54,57,60,66]],
 ["Gmaj7",43,[55,59,62,66,67]],["F♯m",42,[54,57,61,66,69]],["A7",45,[52,55,57,61,64]],["Dm7",38,[50,53,57,60,65]]
];
let seed=423;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
function synth(noise){
 const buf=new Float32Array(Math.round(sr*progression.length*period));
 function add(at,m,amp,dur,decay,style){const f=440*2**((m-69)/12),begin=Math.floor(at*sr),n=Math.min(buf.length-begin,Math.floor(dur*sr));for(let i=0;i<n;i++){const t=i/sr,e=Math.min(t/.012,1)*Math.exp(-t*decay)*Math.min(1,(n-i)/120);let v=0;for(let h=1;h<=(style?5:3);h++)v+=Math.sin(2*Math.PI*f*h*t+.13*h)*Math.exp(-t*h*.4)/Math.pow(h,1.35);buf[begin+i]+=amp*v*e}}
 progression.forEach(([name,root,notes],c)=>{const at=c*period;for(let b=0;b<4;b++){const t=at+b*.48;add(t,root+(b===2?7:0),.18,.39,3.6,0);notes.forEach((m,i)=>add(t+i*.021,m,.09,.43,4,1));if(noise){add(t,notes[(b+2)%notes.length]+12,.09,.36,4.5,0);for(let i=0;i<Math.floor(.08*sr);i++)buf[Math.floor(t*sr)+i]+=noise*(rng()*2-1)*Math.exp(-i/(.013*sr))}}});
 return buf
}
for(const noise of [0,.4,.9]){
 const x=synth(noise),r=A.analyze(x,sr,"mix");
 assert.deepEqual(r.chords.map(c=>c.name),progression.map(p=>p[0]));
 assert.equal(r.chords[0].start,0);assert.ok(Math.abs(r.chords.at(-1).end-x.length/sr)<1e-6);
 let count=0,correct=0;for(let i=0;i<progression.length;i++)for(let k=.25;k<period-.25;k+=.12){const t=i*period+k,c=r.chords.find(c=>c.start<=t&&t<c.end);count++;if(c?.name===progression[i][0])correct++}
 assert.equal(correct,count);
 console.log("Controlled progression, noise "+noise+": "+correct+"/"+count+" interior samples correct.");
}
for(const style of ["silence","white noise","unpitched percussion","single sine"]){
 const x=new Float32Array(sr*12);for(let i=0;i<x.length;i++){const t=i/sr;x[i]=style==="white noise"?(rng()*2-1)*.3:style==="unpitched percussion"?(rng()*2-1)*Math.exp(-(t%.48)*60)*.6:style==="single sine"?Math.sin(t*2*Math.PI*440)*.2:0}
 const r=A.analyze(x,sr,"mix");assert.ok(r.chords.every(c=>c.root===null),"Should not invent harmony: "+style)
}
console.log("Silence, noise, unpitched percussion, and a single note rejected as chords.");
