const A=require(process.env.ENGINE||'../dist/analyzer'),sr=12000;
let seed=Number(process.argv[2]||10);const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const types=[['',[0,4,7]],['m',[0,3,7]],['7',[0,4,7,10]],['maj7',[0,4,7,11]],['m7',[0,3,7,10]]],names='C C♯ D E♭ E F F♯ G A♭ A B♭ B'.split(' ');
const hard=process.argv.includes("--hard");let target=[],samples=new Float32Array(sr*48);
for(let i=0;i<40;i++){
 const root=41+Math.floor(rng()*12),[suffix,tones]=types[Math.floor(rng()*5)],notes=tones.map((v,j)=>root+v+(j<i%3?12:0)).sort((a,b)=>a-b);
 if(hard&&i%2===0)notes.push(notes[0]+12);
 target.push([names[root%12]+suffix,notes]);
 const detune=(rng()-.5)*.42;
 for(let j=0;j<notes.length;j++){
 const f=440*2**((notes[j]-69+detune)/12),amp=(hard?.025:.045)+.15*rng(),start=i*14400+Math.floor(j*sr*.035),harm=hard?.15+rng()*.96:.25+rng()*.6;
 for(let k=0;k<14400&&k+start<samples.length;k++){
 const t=k/sr,x=t*f*2*Math.PI;
 samples[start+k]+=amp*Math.exp(-1.7*t)*(Math.sin(x)+harm*Math.sin(x*2)+(hard?.5:.35)*Math.sin(x*3)+.15*Math.sin(x*4)+.12*Math.sin(x*5))
 }}
 for(let k=0;k<14400;k++)samples[i*14400+k]+=(rng()-.5)*(.02+.6*Math.exp(-(k%7200)/230));
}
const mix=A.analyze(samples,sr,'mix'),poly=A.analyze(samples,sr,process.env.MODE||'poly');
let total=0,hits=0,exact=0,tp=0,expected=0,pred=0;
target.forEach(([name,notes],i)=>{for(let k=0;k<12;k++){
const offset=.05+.1*k,truth=notes.filter((_,j)=>j*.035<=offset);if(i)truth.push(...target[i-1][1].filter((_,j)=>j*.035>offset));const active=[...new Set(truth)].sort((a,b)=>a-b);const t=i*1.2+offset,c=mix.chords.find(c=>c.start<=t&&t<c.end),p=poly.events.find(c=>c.start<=t&&t<c.end)?.pitches||[];
total++;hits+=+(name===c?.name);if(!hard&&(k<2||k>10))continue;
expected+=active.length;pred+=p.length;tp+=p.filter(n=>active.includes(n)).length;exact+=+(String(active)===String(p));
if(process.env.DEBUG&&k===5&&(name!==c?.name||String(notes)!==String(p)))console.log(i,name,c?.name,notes,p);
}});
if(!process.env.ENGINE){require("node:assert").ok(hits>300&&2*tp/(expected+pred)>.75)}
console.log({hits,total,exact,tp,expected,pred,F1:2*tp/(expected+pred)});
