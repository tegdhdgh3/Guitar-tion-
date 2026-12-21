"use strict";
const assert=require("node:assert/strict");
const review=require("../research/context.cjs");
const {analyze}=require("../dist/analyzer.js");
const dm={name:"Dm",root:2,tones:[0,3,7]}, c={name:"C",root:0,tones:[0,4,7]};
const g={name:"G",root:7,tones:[0,4,7],score:.74,coverage:.5};
const g7={...g,name:"G7",tones:[0,4,7,10],score:.73};
function run(style,current=g,alt=g7,bass=1,seventh=.25){
 const f=Array(12).fill(0);
 f[7]=bass;
 const chroma=Array(12).fill(0);
 for(const i of [7,11,2,5])chroma[i]=.25;
 chroma[5]=seventh;
 return review(style)({path:[dm,current,c],observations:[[dm],[current,alt],[c]],
  chromaFrames:[f,chroma,f],bassFrames:[f,f,f],step:1,grid:1})[1].name;
}
assert.equal(run("jazz",g,g7,1,0),"G");
assert.equal(run(null),"G");
assert.equal(run("jazz"),"G7");
assert.equal(run("jazz",{...g,coverage:.95}),"G");
assert.equal(run("jazz",g,{...g7,score:.5}),"G");
assert.equal(run("jazz",g,g7,0),"G");
assert.equal(run("jazz",{root:null,name:"—"}),"—");
const sr=12000,x=new Float32Array(7*sr);
for(const [i,tones] of [[0,[48,52,55]],[1,[45,48,52]],[2,[43,47,50,53]]]){
 for(let j=i*2*sr;j<(i+1)*2*sr;j++)
  for(const m of tones)x[j]+=.12*Math.sin(2*Math.PI*j/sr*440*2**((m-69)/12));
}
const {chords}=analyze(x,sr,"extended");
assert.ok(chords.length>=3);
assert.equal(chords[0].start,0);
assert.equal(chords.at(-1).end,7);
for(const [i,chord] of chords.entries()){
 assert.ok(chord.end>chord.start);
 if(i)assert.equal(chords[i-1].end,chord.start);
}
