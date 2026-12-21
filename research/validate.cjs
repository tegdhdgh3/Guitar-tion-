// node research/validate.cjs /tmp/corpus [first=40] [last=47]
// SNR improvement versus unseparated input. MIDI F1 is frame-based on the isolated accompaniment.
const fs=require("fs"),A=require(process.env.ENGINE||"../dist/analyzer");
const [dir,first=40,last=47]=process.argv.slice(2),scores=[];
for(let i=+first;i<=+last;i++){
 const [g,b,d,l]=[0,1,2,3].map(j=>new Float32Array(fs.readFileSync(dir+"/"+i+"-"+j+".raw").buffer));
 const h=g.map((x,j)=>x+l[j]),mix=h.map((x,j)=>x+b[j]+d[j]);
 const ref=JSON.parse(fs.readFileSync(dir+"/"+i+".json"));
 const z=process.env.NOTES?null:A.separate(mix,12000);
 if(z?.[3])z[0]=z[0].map((v,j)=>v+z[3][j]);
 const s=z?[h,b,d].map((x,k)=>10*Math.log10(x.reduce((s,a,j)=>s+(a-mix[j])**2,0)/x.reduce((s,a,j)=>s+(a-z[k][j])**2,0))):[];
 const p=A.analyze(g,12000,'poly').events;
 let tp=0,pred=0,actual=0,exact=0,total=0,j=0;
 for(let t=.025;t<g.length/12000;t+=.05){
  while(j+1<p.length&&p[j].end<=t)j++;
  const truth=new Set(ref.filter(([a,b])=>a<=t&&t<b).map(r=>r[2]));
  const y=p[j].detected,correct=y.filter(m=>truth.has(m)).length;
  tp+=correct;pred+=y.length;actual+=truth.size;exact+=+(correct===y.length&&correct===truth.size);total++;
 }
 const result=[...s,100*2*tp/(pred+actual),100*exact/total];scores.push(result);
 console.log(i,result.map(x=>x.toFixed(2)).join(" "));
}
console.log("mean",scores[0].map((_,k)=>(scores.reduce((s,r)=>s+r[k],0)/scores.length).toFixed(2)).join(" "));
