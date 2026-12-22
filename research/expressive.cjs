"use strict";
const fs=require("fs"),A=require(process.env.ENGINE||'../dist/analyzer');
const [dir,mode,start,end]=process.argv.slice(2),names="C C♯ D E♭ E F F♯ G A♭ A B♭ B".split(" ");
let hits=0,roots=0,n=0;
for(let i=+start;i<=+end;i++){
 const path=dir+'/'+i,labels=JSON.parse(fs.readFileSync(path+'.json')),stems=[0,1,2,3].map(j=>new Float32Array(fs.readFileSync(path+'-'+j+'.raw').buffer)),x=stems[0].map((v,j)=>v+stems[1][j]+stems[2][j]+stems[3][j]),r=A.analyze(x,12000,mode);
 for(let k=0;k<labels.length*20;k++){
  const t=(k+.5)*r.duration/(labels.length*20),[root,suffix]=labels[Math.floor(k/20)],ch=r.chords.find(c=>c.start<=t&&c.end>t);
  n++;roots+=+(ch?.root===root);hits+=+(ch?.name===names[root]+suffix);
 }
}
console.log({mode,hits,roots,n,accuracy:hits/n});
