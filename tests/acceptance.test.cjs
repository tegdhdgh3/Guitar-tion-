"use strict";
const assert=require("node:assert/strict");
const {checkManifest,notes,noteCounts,measure,metrics,summarize}=require("../research/acceptance.cjs");
const row=i=>({artist:"artist"+i,piece:"song"+i,sha256:String(i).repeat(64),
 split:["train","validation","test"][i],real:true,style:"folk",annotation:"human",source:"source",key:"C mayor"});
const m={review:{representative:true,independent:true,rationale:"fixture"},tracks:[0,1,2].map(row)};
m.tracks[2].chords=["","m","7","maj7","m7","maj9"].map((q,i)=>[i,i+1,0,q]);
checkManifest(m);
const incomplete=structuredClone(m);
incomplete.tracks[2].chords.pop();
assert.throws(()=>checkManifest(incomplete),/extensions/);
for(const field of ["artist","piece","sha256"]){
 const copy=structuredClone(m);
 copy.tracks[2][field]=copy.tracks[0][field];
 assert.throws(()=>checkManifest(copy),/leakage/);
}
const synthetic=structuredClone(m);
synthetic.tracks[2].real=false;
assert.throws(()=>checkManifest(synthetic));
const ref=[[0,.5,60],[.08,.5,60]];
assert.deepEqual(noteCounts(ref,[[.04,.5,60],[0,.5,60]]),[2,2,2]);
assert.deepEqual(noteCounts(ref,[[.04,.5,60]]),[1,1,2]);
assert.equal(noteCounts(ref,[[0,.601,60],[.08,.5,72]])[0],0);
assert.deepEqual(notes([{start:0,end:1,midi:34,pitches:[46]}]),[[0,1,34]]);
assert.deepEqual(notes([{start:0,end:1,detected:[45]},{start:1,end:2,detected:[45,57]}]),[[0,2,45],[1,2,57]]);
const estimate={chords:[{start:0,end:.9,root:0,name:"C"},{start:.9,end:1,root:null,name:"—"},
 {start:1,end:2,root:0,name:"Cmaj7"}],key:{name:"C mayor"},tempo:{bpm:200},meter:null,
 sections:[{start:0,key:"C mayor"},{start:1,key:"G mayor"}]};
const c=measure({chords:[[0,1,0,""],[1,2,0,"maj9"]],bpm:100,key:"C mayor",meter:"4/4",
 modulations:[[1.1,"G mayor"]]},new Float32Array(24000),{analyze:()=>estimate});
assert.deepEqual(c.common,[.9,1,.9,.9]);
assert.deepEqual(c.complex,[0,1,1,1]);
assert.deepEqual(c.modulations,[1,1,1]);
assert.equal(metrics(c.tempo).exact,0);
assert.equal(metrics(c.meter).exact,0);
const records=[0,1].map(i=>({...row(i),style:"genre"+i,counts:{
 common:[9,10,10,10],complex:[9,10,10,10],mono:[9,10,10],poly:[9,10,10]}}));
assert.equal(summarize(records).passed,true);
assert.equal(summarize([]).passed,false);
for(const kind of ["mono","poly","common","complex"]){
 const copy=structuredClone(records);
 copy[0].counts[kind][0]=8.99999;
 assert.equal(summarize(copy).passed,false);
 delete copy[0].counts[kind];
 assert.equal(summarize(copy).passed,false);
}
records[0].counts.mono=[9,11,9];
assert.equal(summarize(records).passed,false);
