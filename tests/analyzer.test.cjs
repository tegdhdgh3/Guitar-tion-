"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),a=require("../dist/analyzer");
function wav(name){const b=fs.readFileSync(path.join(__dirname,"../dist",name)),sr=b.readUInt32LE(24),x=new Float32Array((b.length-44)/2);for(let i=0;i<x.length;i++)x[i]=b.readInt16LE(44+i*2)/32768;return {x,sr}}
const mix=wav("sample-mix.wav"),m=a.analyze(mix.x,mix.sr,"mix");
assert.equal(m.tempo.bpm,100);assert.equal(m.key.name,"C mayor");
assert.deepEqual(m.chords.map(c=>c.name),["Dm7","G7","Cmaj7","A7","Dm7","C♯7","Cmaj7"]);
assert.equal(m.meter,null);
const melody=wav("sample-melody.wav"),n=a.analyze(melody.x,melody.sr,"melody");
assert.deepEqual(n.events.filter(e=>e.pitches.length).map(e=>e.pitches[0]),[53,57,60,64,62,60,59,65,64,67,71,69,61,64,67,54,53,57,60,64,61,65,67,59,60,64,67,71,69,67,64,60]);
const sr=12000;
for(const meter of [3,4]){
 const x=new Float32Array(sr*24);for(let n=0;n<40;n++){const start=Math.round(n*.6*sr),amp=n%meter===0?.8:.19;for(let t=0;t<sr*.07&&start+t<x.length;t++)x[start+t]=amp*Math.exp(-t/170)*Math.sin(t*.22)}
 const tempo=a.estimateTempo(x,sr);assert.equal(tempo.bpm,100);assert.equal(a.estimateMeter(x,sr,tempo).name,meter+"/4")
}
console.log("Audio fixtures: 100 BPM, C mayor, chords, exact melody pitches and two accent meter patterns passed.");
