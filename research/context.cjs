"use strict";
// Re-score entire ambiguous runs, never isolated frames of a confident run.
// Style is a fixture tag, never inferred from the decoded sequence.
function reviewer(style,trace=[]){
 return ({path,observations,chromaFrames,bassFrames,step,grid})=>{
  const result=path.slice();
  for(let i=0,j;i<path.length;i=j){
   const current=path[i];
   j=i+1;
   while(j<path.length&&path[j].name===current.name)j++;
   if(current.root===null||path.slice(i,j).some(c=>c.coverage>.76))continue;
   const prev=path[i-1],next=path[j];
   if(prev?.root==null||next?.root==null)continue;
   const chroma=new Float64Array(12),bass=new Float64Array(12);
   let n=0;
   for(let k=Math.ceil(i*grid/step);k*step<j*grid&&k<chromaFrames.length;k++){
    n++;
    for(let pc=0;pc<12;pc++){
     chroma[pc]+=chromaFrames[k][pc];
     bass[pc]+=bassFrames[k][pc];
    }
   }
   if(!n)continue;
   const evidence=c=>c.tones.reduce((sum,t)=>sum+chroma[(c.root+t)%12],0)/n;
   const rank=c=>{
    const fifth=(next.root-c.root+12)%12===5;
    const chain=(c.root-prev.root+12)%12===5;
    const dominant=c.tones.includes(4)&&c.tones.includes(10);
    let bonus=(fifth||chain) ? .012 : 0;
    if((style==="jazz"||style==="bossa")&&chain&&fifth&&dominant&&prev.tones.includes(3))bonus+=.012;
    if(style==="tango"&&fifth&&dominant&&next.tones.includes(3))bonus+=.012;
    return bonus;
   };
   let gain=0,choice;
   for(const alt of observations[i]){
    if(alt.name===current.name||rank(alt)<=rank(current))continue;
    const added=alt.tones.map(t=>(alt.root+t)%12)
     .filter(pc=>!current.tones.some(t=>(current.root+t)%12===pc));
    if(added.some(pc=>chroma[pc]<.04*n))continue;
    if(bass[alt.root]<.1*n||evidence(alt)<evidence(current))continue;
    const candidates=observations.slice(i,j).map(row=>row.find(c=>c.name===alt.name));
    if(candidates.some((c,k)=>!c||observations[i+k][0].score-c.score>.035))continue;
    const delta=candidates.reduce((s,c,k)=>s+c.score-path[i+k].score,0)/(j-i)
     +rank(alt)-rank(current);
    if(delta>gain){gain=delta;choice=candidates}
   }
   if(choice){
    trace.push({at:i*grid,before:current.name,after:choice[0].name,gain,
     support:evidence(choice[0]),bass:bass[choice[0].root]/n});
    result.splice(i,j-i,...choice);
   }
  }
  return result;
 };
}
module.exports=reviewer;
