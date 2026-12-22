"use strict";
const path=require("node:path");
function pulse(bpm,meter,style,seed,jitter){
 const sr=12000,beat=60/bpm;
 const x=new Float32Array(Math.round((9*meter*beat+.15)*sr));
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
 function hit(t,v,hz){
  const start=Math.round((.06+t*beat+(rand()-.5)*jitter)*sr);
  const amp=v*(.9+rand()*.2);
  for(let k=0;k<950&&start+k<x.length;k++)
   x[start+k]+=amp*Math.exp(-k/175)*(.8*Math.sin(2*Math.PI*k*hz/sr)+.2*(2*rand()-1));
 }
 for(let i=0;i<9*meter;i++){
  const down=i%meter===0;
  hit(i,down?.8:style==="syncopated"?.12:.34,down?90:180);
  if(style==="straight")hit(i+.5,.16,1270);
  if(style==="swing")hit(i+2/3,.22,870);
  if(style==="syncopated"){
   if(i%meter===1)hit(i+.5,.56,430);
   if(i%meter===2)hit(i+.25,.39,520);
   if(i%meter===meter-1)hit(i+.5,.24,780);
  }
 }
 return x;
}
function evaluate(A,confirm){
 const tempos=confirm?[73,91,103,119,127,143,157]:[68,84,100,116,132,148,164];
 const result={};
 for(const style of ["beat","straight","swing","syncopated"]){
  const group=result[style]={tempo:0,meter:0,n:0,misses:[]};
  for(const bpm of tempos)for(const meter of [3,4]){
   const x=pulse(bpm,meter,style,(confirm?7941:383)+meter*bpm,confirm?.024:.014);
   const t=A.estimateTempo(x,12000),m=A.estimateMeter(x,12000,t);
   group.n++;
   if(Math.abs(t?.bpm-bpm)<=.03*bpm)group.tempo++;
   else group.misses.push([bpm,meter,t?.bpm]);
   if(m?.name===meter+"/4")group.meter++;
  }
 }
 return result;
}
if(require.main===module)for(const e of process.argv.slice(2)){
 console.log(e,JSON.stringify(evaluate(require(path.resolve(e)),!!process.env.CONFIRM)));
}
module.exports={pulse,evaluate};
