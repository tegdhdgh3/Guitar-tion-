"use strict";
// Non-acceptance benchmark. Use only the curated local output of piano.py.
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {createHash}=require("node:crypto");
const {notes,noteCounts,metrics}=require("./acceptance.cjs");

function onsetCounts(ref,pred){
 // For each MIDI pitch, pair the earliest possible attacks one to one.
 const queue=new Map();
 for(const [start,,m] of ref){
  if(!queue.has(m))queue.set(m,[]);
  queue.get(m).push(start);
 }
 let correct=0;
 for(const [start,,m] of pred){
  const q=queue.get(m);
  if(!q)continue;
  while(q.length&&q[0]<start-.050000001)q.shift();
  if(q.length&&q[0]<=start+.050000001){correct++;q.shift()}
 }
 return [correct,pred.length,ref.length];
}
function summary(label,full,onset){
 const {predicted,reference,precision,recall,f1}=metrics(full);
 const pct=x=>+(100*x).toFixed(2);
 console.log(label,reference,predicted,...[precision,recall,f1,metrics(onset).f1].map(pct));
}
function run(file,engine){
 const totals=[0,0,0],attacks=[0,0,0],start=performance.now();
 for(const row of JSON.parse(fs.readFileSync(file))){
  assert.match(row.sha256,/^[0-9a-f]{64}$/);
  const b=fs.readFileSync(path.join(path.dirname(file),row.sha256+".raw"));
  assert.equal(createHash("sha256").update(b).digest("hex"),row.sha256);
  const pcm=new Float32Array(b.buffer,b.byteOffset,b.length/4);
  const pred=notes(engine.analyze(pcm,12000,"poly").events);
  const full=noteCounts(row.poly,pred),onset=onsetCounts(row.poly,pred);
  summary(row.piece,full,onset);
  for(let i=0;i<3;i++){totals[i]+=full[i];attacks[i]+=onset[i]}
 }
 summary("overall",totals,attacks);
 console.log("ms",Math.round(performance.now()-start));
}
if(require.main===module){
 const [file,...engines]=process.argv.slice(2);
 console.log("recording ref pred precision recall F1 onsetF1 (%)");
 for(const engine of engines.length?engines:["dist/analyzer.js"]){
  console.log(engine);
  run(file,require(path.resolve(engine)));
 }
}
module.exports={onsetCounts};
