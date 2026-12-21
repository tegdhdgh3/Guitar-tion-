"use strict";
const assert=require("node:assert/strict");
const engine=require("../dist/analyzer.js");
const {pulse}=require("../research/rhythm.cjs");
for(const [bpm,meter,style] of [[84,3,"straight"],[116,4,"syncopated"],[100,3,"swing"]]){
 const x=pulse(bpm,meter,style,383+meter*bpm,.014);
 const t=engine.estimateTempo(x,12000);
 assert.ok(Math.abs(t.bpm-bpm)<=bpm*.03);
 assert.equal(engine.estimateMeter(x,12000,t)?.name,meter+"/4");
}
assert.equal(engine.estimateTempo(new Float32Array(120000),12000),null);
