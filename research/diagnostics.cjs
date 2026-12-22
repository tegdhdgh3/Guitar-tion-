"use strict";
const fs=require("node:fs"),path=require("node:path");
const [dir,engine="dist/analyzer.js",...profiles]=process.argv.slice(2);
const model=require(path.resolve(engine));
const rows=JSON.parse(fs.readFileSync(path.join(dir,"diagnostic.json")));
const samples=row=>{
 const b=fs.readFileSync(path.join(dir,row.sha256+".raw"));
 return new Float32Array(b.buffer,b.byteOffset,b.length/4);
};
const pct=(a,b)=>+(100*a/b).toFixed(2);
for(const profile of profiles.length?profiles:["extended","classic","mix"]){
 const stats=new Map(),errors=new Map();
 let total=0,matched=0,known=0;
 for(const row of rows.filter(r=>r.label)){
  const r=model.analyze(samples(row),12000,profile);
  const c=stats.get(row.label)||{hit:0,duration:0};
  c.duration+=r.duration;total+=r.duration;
  for(const seg of r.chords){
   const span=seg.end-seg.start;
   if(seg.root!==null)known+=span;
   if(seg.name===row.label){c.hit+=span;matched+=span}
   else{
    const pair=row.label+" → "+seg.name;
    errors.set(pair,(errors.get(pair)||0)+span);
   }
  }
  stats.set(row.label,c);
 }
 console.log(profile,{total,matched,exact:pct(matched,total),coverage:pct(known,total)},
  Object.fromEntries([...stats].map(([k,v])=>[k,pct(v.hit,v.duration)])),
  [...errors].sort((a,b)=>b[1]-a[1]).slice(0,6));
}
const {measure,metrics}=require("./acceptance.cjs");
for(const row of rows.filter(r=>!r.label)){
 const x=samples(row);
 if(row.poly){
  console.log("poly",metrics(measure(row,x,model).poly));
  continue;
 }
 const {key,tempo,meter}=model.analyze(x,12000,"extended");
 console.log({referenceBpm:row.bpm,bpm:tempo?.bpm??null,
  inTolerance:Math.abs(tempo?.bpm-row.bpm)<=row.bpm*.03,
  meter:meter?.name??null,estimatedKey:key?.name??null,
  tonicMatch:row.tonic===undefined?null:key?.root===row.tonic});
}
