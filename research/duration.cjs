// Exact time overlap. All labels in diverse.py and styles.py have equal duration per track.
"use strict";
const fs=require("node:fs"), path=require("node:path");
const [dir,first,last,...engines]=process.argv.slice(2);
const names="C C♯ D E♭ E F F♯ G A♭ A B♭ B".split(" ");
const styles=["jazz","bossa","tango"];
function measure(labels,r){
 const totals=[0,0,0,0,0,0,r.duration];
 for(const [i,[root,suffix]] of labels.entries()){
  const offset=["","m","7","maj7","m7"].includes(suffix)?0:2;
  const a=i*r.duration/labels.length,b=(i+1)*r.duration/labels.length;
  totals[offset+1]+=b-a;
  for(const c of r.chords){
   const span=Math.max(0,Math.min(c.end,b)-Math.max(c.start,a));
   if(c.root!==null)totals[5]+=span;
   if(c.root===root)totals[4]+=span;
   if(c.name===names[root]+suffix)totals[offset]+=span;
  }
 }
 return totals;
}
function summary(rows){
 const sum=rows.reduce((a,b)=>a.map((v,i)=>v+b[i]));
 const [c,ct,x,xt,root,known,t]=sum;
 const pct=f=>+(100*f).toFixed(2);
 return {n:rows.length,seconds:+t.toFixed(2),common:pct(c/ct),complex:pct(x/xt),
  exact:pct((c+x)/t),root:pct(root/t),coverage:pct(known/t)};
}
for(const engine of engines){
 const model=require(path.resolve(engine)), groups={all:[]};
 const begin=performance.now(),trace=[];
 for(let i=+first;i<=+last;i++){
  const p=path.join(dir,String(i));
  const labels=JSON.parse(fs.readFileSync(p+".json"));
  const samples=[0,1,2,3].map(j=>{
   const b=fs.readFileSync(p+"-"+j+".raw");
   return new Float32Array(b.buffer,b.byteOffset,b.length/4);
  }).reduce((a,b)=>a.map((v,k)=>v+b[k]));
  const style=path.basename(dir)==="styles"?styles[i%3]:null;
  const review=process.env.CONTEXT?require("./context.cjs")(process.env.CONTEXT==="style"?style:null,trace):null;
  const r=model.analyze(samples,12000,"extended",undefined,review);
  const row=measure(labels,r);
  groups.all.push(row);
  if(style)(groups[style]??=[]).push(row);
 }
 console.log(engine,trace.length,"changes",Math.round(performance.now()-begin),"ms",JSON.stringify(
  Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,summary(v)]))));
}
