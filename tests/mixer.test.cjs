"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const nodes=new Map();
class Node{
 constructor(){this.children=[];this.hidden=false;this.value="";this.textContent="";this.style={};this.classList={toggle(){}};this.attrs={}}
 append(...x){this.children.push(...x)}
 replaceChildren(...x){this.children=x}
 setAttribute(k,v){this.attrs[k]=v}
}
const $=id=>{if(!nodes.has(id))nodes.set(id,new Node());return nodes.get(id)};
let schedule=0;
const sandbox={$,
 console,document:{createElement:()=>new Node()},window:{scrollY:17,scrollTo:()=>{}},requestAnimationFrame:f=>f(),
 local:true,localAudio:{muted:false,volume:1},playStart:5,playEnd:20,pos:3,rate:.75,playing:false,studyKind:"audio",selectedClip:{start:5,end:20},harmonyResult:{fullSong:true},analysisBusy:false,focus:0,
 instruments:[{name:"Melodía",volume:.7,muted:false,solo:false},{name:"Bajo",volume:.7,muted:false,solo:false}],
 length:()=>15,timeText:String,toggleMenu(){},playIcons(){},render(){},scheduleStudy(){schedule++},stopVoices(){},
 needsFileSave:false,saveStudy(){},URL:{revokeObjectURL(){}},
 togglePlay(){},seek(){},startAnalysis(){},cancelRunning(){}
};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(__dirname+"/../dist/mixer.js","utf8"),sandbox);
const run=s=>vm.runInContext(s,sandbox);
run('mixerState.tracks=[{id:"a",name:"Guitarra",duration:20,offset:5,volume:.8,muted:false,solo:false,audio:{currentTime:0,pause(){this.paused=true},play(){this.paused=false;return Promise.resolve()},load(){},removeAttribute(){}}},{id:"b",name:"Bajo",duration:20,offset:5,volume:.6,muted:false,solo:false,audio:{currentTime:0,pause(){this.paused=true},play(){this.paused=false;return Promise.resolve()},load(){},removeAttribute(){}}}];mixerState.source="stems";mixerState.target="a";');
run("mixApplyVolumes();syncStemPositions(true)");
assert.equal(run("localAudio.muted"),true);
assert.equal(run("mixerState.tracks[0].audio.currentTime"),3);
run("pos=21;mixApplyVolumes()");assert.equal(run("localAudio.muted"),false);run("pos=3;mixApplyVolumes()");assert.equal(run("localAudio.muted"),true);
assert.equal(run("mixerState.tracks[0].audio.volume"),.8);
run("mixerState.tracks[0].muted=true;mixApplyVolumes()");
assert.equal(run("mixerState.tracks[0].audio.muted"),true);
assert.equal(run("mixerState.tracks[1].audio.muted"),false);
run("mixerState.tracks[0].muted=false;mixerState.tracks[0].solo=true;mixApplyVolumes()");
assert.equal(run("mixerState.tracks[1].audio.muted"),true);
run("openMixer()");
assert.equal($("studyView").hidden,true);assert.equal($("mixerScreen").hidden,false);
assert.equal($("tracks").children.length,2);
run("closeMixer()");
assert.equal($("studyView").hidden,false);assert.equal($("mixerScreen").hidden,true);
assert.equal(run("pos"),3);
run('setMixSource("original")');
assert.equal(run("localAudio.muted"),false);assert.equal($("tracks").children.length,1);
assert.equal(run("mixerSnapshot().tracks.length"),2);
run('setMixSource("stems");startStemPlayback();stopStemPlayback()');
assert.equal(run("mixerState.tracks.every(t=>t.audio.paused)"),true);
console.log("Mixer state test: actual-track rows, mute, solo, volume, source switching, shared position and non-destructive screen navigation passed.");
