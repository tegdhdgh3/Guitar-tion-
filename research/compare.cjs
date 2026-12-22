const A=require(process.env.ENGINE||"../dist/analyzer"),fs=require("fs"),[dir,mode,start,end]=process.argv.slice(2);
const names="C C♯ D E♭ E F F♯ G A♭ A B♭ B".split(" ");
const scores=[[],[],[]];
for(let i=+start;i<=+end;i++){
 const path=dir+'/'+i,labels=JSON.parse(fs.readFileSync(path+'.json')),stems=[0,1,2,3].map(j=>new Float32Array(fs.readFileSync(path+'-'+j+'.raw').buffer)),x=stems[0].map((v,j)=>v+stems[1][j]+stems[2][j]+stems[3][j]),r=A.analyze(x,12000,mode);
 let hits=0,roots=0;
 for(let k=0;k<labels.length*20;k++){
 const t=(k+.5)*r.duration/(labels.length*20),[root,suffix]=labels[Math.floor(k/20)],ch=r.chords.find(c=>c.start<=t&&c.end>t);
 if(ch.root===root)roots++;
 if(ch.name===names[root]+suffix)hits++;
 }
 const row=[hits*5/labels.length,roots*5/labels.length];
 if(!process.env.FAST){
 const z=A.separate(x,12000),[g,b,d,l]=stems;
 const score=(ref,est)=>10*Math.log10(ref.reduce((s,v,j)=>s+(v-x[j])**2,0)/ref.reduce((s,v,j)=>s+(v-est[j])**2,0));
 row.push(score(g.map((v,k)=>v+l[k]),z[3]?z[0].map((v,k)=>v+z[3][k]):z[0]),score(b,z[1]),score(d,z[2]),score(g,z[0]),score(l,z[3]||z[0]));
 }
 scores[i%3].push(row);
 console.log(i,row.map(v=>v.toFixed(2)).join(" "));
}
for(const group of scores)console.log("mean",group[0].map((_,k)=>(group.reduce((s,a)=>s+a[k],0)/group.length).toFixed(2)).join(" "));
