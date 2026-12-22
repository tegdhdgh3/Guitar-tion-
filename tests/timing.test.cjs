"use strict";
const assert=require("node:assert/strict");
const {analyze}=require("../dist/analyzer");
const sr=12000, samples=new Float32Array(sr*3);
const ref=[[.21,.44,38],[.56,.77,55],[.89,1.15,57],[1.25,1.5,62],[1.65,1.85,65]];
for(const [a,b,m] of ref){
 for(let i=Math.round(a*sr);i<Math.round(b*sr);i++)
  samples[i]=.2*Math.sin(2*Math.PI*440*2**((m-69)/12)*(i/sr-a));
}
const result=analyze(samples,sr,"melody");
const notes=result.events.filter(e=>e.midi!==null);
assert.deepEqual(notes.map(e=>e.midi),ref.map(r=>r[2]));
assert.deepEqual(notes[0].pitches,[50]);
for(const [i,e] of notes.entries()){
 assert.ok(Math.abs(e.start-ref[i][0])<=.05);
 assert.ok(Math.abs(e.end-ref[i][1])<=.05);
}

// A future triad must not leak into the initial rest through the long FFT.
const triad=new Float32Array(sr*2);
for(let i=.24*sr;i<1.2*sr;i++)
 for(const m of [53,57,60])triad[i]+=.15*Math.sin(2*Math.PI*i/sr*440*2**((m-69)/12));
const poly=analyze(triad,sr,"poly");
assert.ok(Math.abs(poly.events.find(e=>e.detected.length).start-.24)<=.05);
assert.deepEqual(poly.events.find(e=>e.start<=.6&&e.end>.6).detected,[53,57,60]);

// Two staccato attacks at the same pitch must not vote across the rest.
const repeated=new Float32Array(1.5*sr);
const spans=[[.21,.46],[.64,.89]];
for(const [a,b] of spans)for(let i=Math.round(a*sr);i<Math.round(b*sr);i++){
 for(const m of [53,57,60]){
  const phase=2*Math.PI*i/sr*440*2**((m-69)/12);
  repeated[i]+=.14*(Math.sin(phase)+.4*Math.sin(2*phase)+.2*Math.sin(3*phase));
 }
}
const attacks=analyze(repeated,sr,"poly").events.filter(e=>e.detected.length);
assert.equal(attacks.length,2);
for(const [i,e] of attacks.entries()){
 assert.deepEqual(e.detected,[53,57,60]);
 assert.ok(Math.abs(e.start-spans[i][0])<=.05);
 assert.ok(Math.abs(e.end-spans[i][1])<=.05);
}
