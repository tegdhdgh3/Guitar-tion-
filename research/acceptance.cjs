// Score the shipped engine directly against a separately frozen local manifest.
// No predictions or precomputed percentages are accepted as input.
"use strict";
const fs=require("node:fs"),path=require("node:path"),{createHash}=require("node:crypto");
const digest=b=>createHash("sha256").update(b).digest("hex");
const primary=["common","complex","mono","poly"];
const text=x=>typeof x==="string"&&x.trim().length>0;
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
function checkManifest(m){
 assert(m.review?.representative===true&&m.review?.independent===true&&text(m.review.rationale),
  "Missing independent corpus review");
 const seen=new Map(),splits=new Set(),qualities=new Set();
 for(const r of m.tracks){
  assert(["train","validation","test"].includes(r.split),"Invalid split");
  splits.add(r.split);
  for(const field of ["artist","piece","sha256"]){
   assert(text(r[field]),"Missing "+field);
   const id=field+":"+r[field].trim().normalize("NFC").toLowerCase();
   assert(!seen.has(id)||(field!=="sha256"&&seen.get(id)===r.split),"Duplicate or split leakage: "+field);
   seen.set(id,r.split);
  }
  assert(/^[a-f0-9]{64}$/.test(r.sha256),"Invalid audio hash");
  if(r.split==="test"){
   assert(r.real===true&&text(r.style)&&text(r.source)&&text(r.annotation),"Unverified reference");
   for(const chord of r.chords??[])qualities.add(chord[3]);
   assert(r.chords||r.mono||r.poly||r.key||r.bpm||r.meter||r.modulations,"No reference");
  }
 }
 assert(splits.size===3,"Missing partition");
 assert(["","m","7","maj7","m7"].every(q=>qualities.has(q)),"Missing conventional qualities");
 assert([...qualities].some(q=>/9|11|13/.test(q)),"Missing extensions");
}
function notes(events){
 const result=[],last=new Map();
 for(const e of events)for(const midi of e.detected??[e.midi]){
  if(midi==null)continue;
  const prior=last.get(midi);
  if(prior&&prior[1]===e.start)prior[1]=e.end;
  else{const note=[e.start,e.end,midi];last.set(midi,note);result.push(note)}
 }
 return result;
}
// Maximum bipartite matching, including ambiguous repeated attacks.
function matches(ref,pred,eligible){
 const choices=ref.map(r=>pred.flatMap((p,j)=>eligible(r,p)?[j]:[]));
 const owners=new Map();
 function assign(i,visited){
  for(const j of choices[i]){
   if(visited.has(j))continue;
   visited.add(j);
   if(!owners.has(j)||assign(owners.get(j),visited)){owners.set(j,i);return true}
  }
  return false;
 }
 for(let i=0;i<ref.length;i++)assign(i,new Set());
 return [owners.size,pred.length,ref.length];
}
function noteCounts(ref,pred){
 return matches(ref,pred,([a,b,m],[x,y,p])=>m===p&&Math.abs(a-x)<=.05+1e-9&&
  Math.abs(b-y)<=Math.max(.05,.2*(b-a))+1e-9);
}
const rootNames="C C♯ D E♭ E F F♯ G A♭ A B♭ B".split(" ");
function measure(row,pcm,engine){
 const d=pcm.length/12000,out={};
 assert(d>=.5&&d<=600&&pcm.every(Number.isFinite),"Invalid mono PCM");
 const interval=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&a>=0&&b>a&&b<=d+.001;
 for(const kind of ["mono","poly"])if(row[kind]){
  const ref=row[kind];
  assert(d<=120&&ref.length&&ref.every(([a,b,m])=>interval(a,b)&&Number.isInteger(m)&&m>=0&&m<=127),
   "Invalid note or clip length");
  const ordered=[...ref].sort((a,b)=>a[0]-b[0]);
  const simultaneous=ordered.some(([a],i)=>i>0&&a<ordered[i-1][1]-.05);
  assert(kind==="poly"?simultaneous:!simultaneous,"Reference texture does not match task");
  const result=engine.analyze(pcm,12000,kind==="mono"?"melody":"poly");
  out[kind]=noteCounts(ref,notes(result.events));
 }
 if(row.chords||row.key||row.bpm||row.meter||row.modulations){
  const r=engine.analyze(pcm,12000,"extended");
  if(row.chords){
   assert(row.chords.length,"Empty chord reference");
   let last=0;
   for(const [a,b,root,quality] of row.chords){
    assert(interval(a,b)&&a>=last&&Number.isInteger(root)&&root>=0&&root<12&&typeof quality==="string",
     "Invalid or overlapping chords");
    last=b;
    const kind=["","m","7","maj7","m7"].includes(quality)?"common":"complex";
    const counts=out[kind]??=[0,0,0,0];
    counts[1]+=b-a;
    for(const c of r.chords){
     const span=Math.max(0,Math.min(b,c.end)-Math.max(a,c.start));
     if(c.root===root&&c.name===rootNames[root]+quality)counts[0]+=span;
     if(c.root===root)counts[2]+=span;
     if(c.root!==null)counts[3]+=span;
    }
   }
  }
  for(const field of ["key","meter"])if(row[field]!==undefined){
   assert(text(row[field]),"Invalid "+field);
   out[field]=[Number(r[field]?.name===row[field]),1];
  }
  if(row.bpm!==undefined){
   assert(Number.isFinite(row.bpm)&&row.bpm>0,"Invalid tempo");
   out.tempo=[Number(Math.abs(r.tempo?.bpm-row.bpm)<=.03*row.bpm),1];
  }
  if(row.modulations){
   assert(row.modulations.every(([t,k])=>Number.isFinite(t)&&t>0&&t<d&&text(k)),"Invalid key change");
   const changes=r.sections.flatMap((s,i)=>i&&s.key&&s.key!==r.sections[i-1].key?[[s.start,s.key]]:[]);
   out.modulations=matches(row.modulations,changes,([t,k],[u,l])=>k===l&&Math.abs(t-u)<=1);
  }
 }
 return out;
}
function metrics([hits,n,ref,known]){
 if(known!==undefined)return {exact:hits/n,root:ref/n,coverage:known/n,seconds:n};
 if(ref===undefined)return {exact:hits/n,n};
 return {precision:n?hits/n:0,recall:ref?hits/ref:0,f1:n+ref?2*hits/(n+ref):0,predicted:n,reference:ref};
}
function summarize(records){
 const groups=[],failed=[];
 for(const kind of [...primary,"key","tempo","meter","modulations"]){
  const rows=records.filter(r=>r.counts[kind]);
  const styles=new Set(rows.map(r=>r.style));
  if(primary.includes(kind)){
   for(const field of ["artist","piece","style"])
    if(new Set(rows.map(r=>r[field])).size<2)failed.push(kind+": insufficient "+field+" coverage");
  }
  for(const style of styles){
   const batch=rows.filter(r=>r.style===style);
   const totals=batch.map(r=>r.counts[kind]).reduce((a,b)=>a.map((x,i)=>x+b[i]));
   const score=metrics(totals);
   const values=batch.map(r=>metrics(r.counts[kind])).map(s=>s.exact??s.f1);
   const mean=values.reduce((s,v)=>s+v,0)/values.length;
   const sd=Math.sqrt(values.reduce((s,v)=>s+(v-mean)**2,0)/values.length);
   groups.push({kind,style,tracks:batch.length,mean,sd,...score});
   if(primary.includes(kind)){
    const targets=score.exact===undefined?[score.precision,score.recall,score.f1]:[score.exact];
    if(!targets.every(v=>Number.isFinite(v)&&v>=.9))failed.push(kind+" / "+style);
   }
  }
 }
 return {passed:failed.length===0,failed,groups};
}
function evaluate(filename,expected){
 assert(filename&&expected,"A frozen manifest and its pre-registered SHA-256 are required");
 const data=fs.readFileSync(filename);
 assert(digest(data)===expected,"Manifest changed");
 const manifest=JSON.parse(data);
 checkManifest(manifest);
 const engine=require("../dist/analyzer.js");
 const rows=manifest.tracks.filter(r=>r.split==="test").map(row=>{
  const b=fs.readFileSync(path.join(path.dirname(filename),row.sha256+".raw"));
  assert(b.length%4===0&&digest(b)===row.sha256,"Missing or changed recording");
  const counts=measure(row,new Float32Array(b.buffer,b.byteOffset,b.length/4),engine);
  return {...row,counts};
 });
 return {...summarize(rows),manifest:expected,engine:digest(fs.readFileSync(require.resolve("../dist/analyzer.js")))};
}
if(require.main===module){
 try{
  const result=evaluate(...process.argv.slice(2));
  console.log(JSON.stringify(result,null,2));
  process.exitCode=result.passed?0:1;
 }catch(e){console.error(JSON.stringify({passed:false,error:e.message}));process.exitCode=2}
}
module.exports={checkManifest,notes,noteCounts,measure,metrics,summarize,evaluate};
