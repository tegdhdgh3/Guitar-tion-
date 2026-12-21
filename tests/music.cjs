const fs=require('fs'),A=require(process.env.ENGINE||'../dist/analyzer'),dir=process.argv[2]||'/tmp/music';
function read(path){const b=fs.readFileSync(path);return new Float32Array(b.buffer,b.byteOffset,b.length/4)}
for(const i of process.argv.slice(3)){
 const [period,labels,refs]=JSON.parse(fs.readFileSync(dir+'/'+i+'.json')), [g,b,d,l]=[0,1,2,3].map(k=>read(dir+'/'+i+'-'+k+'.raw')),h=g.map((x,j)=>x+l[j]),mix=h.map((x,j)=>x+b[j]+d[j]);
 const r=A.analyze(mix,12000,'mix'),p=A.analyze(g,12000,'poly');
 let hits=0,tp=0,n=0,wrong=[];
 labels.forEach((label,k)=>{for(let j=0;j<20;j++){
 const t=(k+(j+.5)/20)*period,c=r.chords.find(x=>x.start<=t&&x.end>t)?.name;
 if(c===label)hits++;else if(j===10)wrong.push(label+'→'+c);
 const notes=p.events.find(x=>x.start<=t&&x.end>t)?.detected||[];
 if(j%10>=1&&j%10<=8){tp+=notes.filter(x=>refs[k].includes(x)).length;n+=notes.length+refs[k].length}
 }});
 console.log(i,hits+'/320',wrong.join(' '),'sustained F1',2*tp/n);
 if(A.separate){
 const stems=A.separate(mix,12000),snr=(x,y)=>10*Math.log10(x.reduce((s,a)=>s+a*a,0)/x.reduce((s,a,j)=>s+(a-y[j])**2,0));
 if(stems[3])stems[0]=stems[0].map((v,j)=>v+stems[3][j]);
 console.log('dB improvement',[h,b,d].map((x,k)=>(snr(x,stems[k])-snr(x,mix)).toFixed(2)));
 }
}
