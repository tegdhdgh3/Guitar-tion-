// node research/measure.cjs /tmp/diverse 144 149 /tmp/base81.js ...
const fs=require('fs'),[dir,first,last,...engines]=process.argv.slice(2);
for(const engine of engines){
 const A=require(engine),groups=[[0,0],[0,0]],db=[[],[],[],[]];let count=0,rootHits=0;
 for(let i=+first;i<=+last;i++){
  const prefix=dir+'/'+i,labels=JSON.parse(fs.readFileSync(prefix+'.json'));
  const refs=db.map((_,j)=>new Float32Array(fs.readFileSync(prefix+'-'+j+'.raw').buffer));
  const x=refs.reduce((a,b)=>a.map((v,j)=>v+b[j])),r=A.analyze(x,12000,'extended');
  for(let k=0;k<labels.length*20;k++){
   const t=(k+.5)*r.duration/(labels.length*20),[root,suffix]=labels[Math.floor(k/20)],c=r.chords.find(c=>c.start<=t&&c.end>t);
   const g=groups[+!['','m','7','maj7','m7'].includes(suffix)];
   g[1]++;count++;rootHits+=+(c.root===root);g[0]+=+(c.name==='C C♯ D E♭ E F F♯ G A♭ A B♭ B'.split(' ')[root]+suffix);
  }
  if(!process.env.FAST)A.separate(x,12000).forEach((y,j)=>{
   const ref=refs[j];if(!ref.some(Boolean))return;
   const error=z=>ref.reduce((s,v,k)=>s+(v-z[k])**2,0);
   db[j].push(10*Math.log10(error(x)/error(y)));
  });
 }
 console.log(engine,groups,rootHits,count,db.map(d=>[d.length,(d.reduce((s,v)=>s+v,0)/d.length).toFixed(2)]));
}
