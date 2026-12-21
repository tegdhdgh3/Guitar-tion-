// Input is mono 12 kHz float32 little-endian, decoded separately.
const assert=require("node:assert/strict"),fs=require("node:fs");
const A=require(process.argv[2]),x=new Float32Array(fs.readFileSync(process.argv[3]).buffer);
const t=performance.now(),r=A.analyze(x,12000,'extended'),t1=performance.now();
assert.equal(r.chords[0].start,0);assert.equal(r.chords.at(-1).end,r.duration);
r.chords.forEach((c,i)=>{if(i)assert.equal(c.start,r.chords[i-1].end)});
const layers=A.separate(x,12000),t2=performance.now();
let err=0;
for(let i=0;i<x.length;i++)err=Math.max(err,Math.abs(layers.reduce((s,l)=>s+l[i],0)-x[i]));
assert.ok(err<1e-6);
const p=A.analyze(layers[0].subarray(0,120*12000),12000,"poly");
assert.equal(p.events.at(-1).end,p.duration);
console.log({duration:r.duration,tempo:r.tempo,key:r.key?.name,meter:r.meter?.name,chords:r.chords.length,err,events:p.events.length,ms:[t1-t,t2-t1,performance.now()-t2],peakKiB:process.resourceUsage().maxRSS});
