const fs=require('fs');
for(const ver of [process.env.ENGINE||'../dist/analyzer']){
const A=require(ver);let overall=0;
for(let i=0;i<8;i++){
 const path=process.argv[2]+'/'+i,labels=JSON.parse(fs.readFileSync(path+'-chords.json')),stems=[0,1,2,3].map(j=>new Float32Array(fs.readFileSync(path+'-'+j+'.raw').buffer)),x=stems[0].map((v,j)=>v+stems[1][j]+stems[2][j]+stems[3][j]),r=A.analyze(x,12000,process.argv[3]||'mix');
 let hits=0;
 for(let k=0;k<200;k++){
 const t=(k+.5)*r.duration/200,[root,tones]=labels[Math.floor(k/20)],ch=r.chords.find(c=>c.start<=t&&c.end>t);
 if(ch.root===root&&String(ch.tones)===String(tones))hits++;
 }
 console.log(i,hits);overall+=hits
}
console.log(ver,overall)
}
