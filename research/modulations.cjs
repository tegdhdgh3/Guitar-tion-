"use strict";
const path=require("node:path");
const {metrics,measure}=require("./acceptance.cjs");
const names="C C♯ D E♭ E F F♯ G A♭ A B♭ B".split(" ");
const sr=12000;
function passage(root,change,at,minor){
 const x=new Float32Array(48*sr);
 const notes=minor?[[0,3,7],[5,8,12],[7,11,14,17],[0,3,7]]:[[0,4,7],[5,9,12],[7,11,14,17],[0,4,7]];
 for(let t=0;t<48;t++){
  const offset=t<at?root:(root+change)%12;
  const chord=notes[(t<at?t:t-at)%4];
  for(const pitch of [chord[0]-12,...chord]){
   const w=2*Math.PI*440*2**((48+offset+pitch-69)/12)/sr;
   for(let i=0;i<sr;i++){
    const envelope=.12*Math.min(1,i/110)*Math.exp(-2*i/sr);
    x[t*sr+i]+=envelope*(Math.sin(i*w)+.25*Math.sin(2*i*w));
   }
  }
 }
 return x;
}
module.exports={passage};
if(require.main===module)for(const file of process.argv.slice(2)){
 const engine=require(path.resolve(file));
 let correct=0,stable=0,n=0,falseChanges=0,total=[0,0,0];
 const roots=process.env.CONFIRM?[1,4,8]:[0,5,10];
 for(const root of roots)for(const minor of [false,true])for(const [delta,at] of (process.env.CONFIRM?[[0,24],[2,22],[7,26]]:[[0,24],[2,23],[7,25]])){
  const key=t=>names[(root+(t>=at?delta:0))%12]+(minor?" menor":" mayor");
  const x=passage(root,delta,at,minor);
  const r=engine.analyze(x,sr,"extended");
  if(!delta&&r.key?.name===key(0))stable++;
  for(let t=.5;t<48;t++)if(r.sections.findLast(s=>s.start<=t)?.key===key(t))correct++;
  const counts=measure({modulations:delta?[[at,key(at)]]:[]},x,{analyze:()=>r}).modulations;
  if(!delta)falseChanges+=counts[1];
  total=total.map((v,i)=>v+counts[i]);n++;
 }
 console.log(file,{n,global:[stable,roots.length*2],local:correct/(n*48),falseChanges,...metrics(total)});
}
