/* Experimental optical recognition of simple, printed treble-clef melody staves.
   Pitch candidates only: clef/key signature/accidentals/rhythm require review. */
"use strict";
(function(root){
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function threshold(gray){
  const h=new Uint32Array(256);for(const v of gray)h[v]++;let sum=0;for(let i=0;i<256;i++)sum+=i*h[i];
  let left=0,ls=0,best=-1,t=160;
  for(let i=0;i<255;i++){left+=h[i];ls+=i*h[i];if(!left||left===gray.length)continue;const d=ls/left-(sum-ls)/(gray.length-left),score=left*(gray.length-left)*d*d;if(score>best){best=score;t=i}}
  return clamp(t+12,70,190)
 }
 function naturalMidi(step){
  // E4 is the bottom line of a standard treble staff.
  const diatonic=4*7+2+step, octave=Math.floor(diatonic/7),pc=[0,2,4,5,7,9,11][((diatonic%7)+7)%7];return (octave+1)*12+pc
 }
 function recognize(gray,w,h){
  if(w<200||h<70)throw new Error("La imagen es demasiado pequeña. Usa una foto nítida y cercana.");
  const t=threshold(gray),dark=new Uint8Array(gray.length),counts=new Uint32Array(h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=y*w+x;dark[p]=gray[p]<t?1:0;counts[y]+=dark[p]}
  const rows=[];let r=null;
  const minLine=w*.32;
  for(let y=0;y<h;y++){if(counts[y]>=minLine){if(!r)r={a:y,b:y,sum:0,weighted:0};r.b=y;r.sum+=counts[y];r.weighted+=counts[y]*y}else if(r){rows.push({...r,y:r.weighted/r.sum});r=null}}
  if(r)rows.push({...r,y:r.weighted/r.sum});
  const staffs=[];
  for(let i=0;i<rows.length-4;i++){
   const group=rows.slice(i,i+5),gap=(group[4].y-group[0].y)/4;
   if(gap<5||gap>75||group.some((g,j)=>j>0&&Math.abs(g.y-group[j-1].y-gap)>gap*.24)||group.some(g=>g.b-g.a>gap*.4))continue;
   let x0=w,x1=0;for(const line of group){const y=Math.round(line.y);for(let x=0;x<w;x++)if(dark[y*w+x]){x0=Math.min(x0,x);x1=Math.max(x1,x)}}
   staffs.push({lines:group,gap,x0,x1,top:group[0].y,bottom:group[4].y});i+=4
  }
  if(!staffs.length)throw new Error("No pude identificar cinco líneas regulares. Endereza la foto, recorta la partitura y evita sombras.");
  const notes=[];
  for(let s=0;s<staffs.length;s++){
   const st=staffs[s],g=st.gap,offset=Math.max(1,Math.round(g/7)),candidates=[];
   const nearLine=y=>st.lines.some(l=>y>=l.a-1&&y<=l.b+1);
   function score(x,y){
    let inside=0,ink=0,outer=0,noise=0;
    const delta=Math.max(1,g*.16);
    for(let dy=-g*.73;dy<=g*.73;dy+=delta)for(let dx=-g*.97;dx<=g*.97;dx+=delta){
     const xx=Math.round(x+dx),yy=Math.round(y+dy);if(xx<0||xx>=w||yy<0||yy>=h||nearLine(yy))continue;
     const d=(dx/(g*.60))**2+(dy/(g*.38))**2;
     if(d<=1){inside++;ink+=dark[yy*w+xx]}else if(Math.abs(dx)>g*.70&&Math.abs(dy)<g*.50){outer++;noise+=dark[yy*w+xx]}
    }
    const fill=ink/Math.max(1,inside),side=noise/Math.max(1,outer);
    return inside>=4&&fill>.72&&side<.48?fill-.45*side:0
   }
   // Ignore the clef and initial time/key signature area; review controls can add omitted pitches.
   const xStart=Math.round(st.x0+g*3.3),xEnd=Math.round(st.x1-g*.4);
   for(let step=-4;step<=12;step++){
    const y=st.bottom-step*g/2;if(y<2||y>=h-2)continue;
    for(let x=xStart;x<=xEnd;x+=offset){const v=score(x,y);if(v>.69)candidates.push({x,y,step,score:v,staff:s})}
   }
   candidates.sort((a,b)=>b.score-a.score);
   const keep=[];
   for(const c of candidates){
    if(keep.some(n=>Math.abs(n.x-c.x)<g*.95&&Math.abs(n.y-c.y)<g*.73))continue;
    // Check width: a stem by itself is too narrow to be a notehead.
    keep.push(c)
   }
   keep.sort((a,b)=>a.x-b.x||b.y-a.y);
   // This beta is intentionally monophonic: one highest-scoring candidate per x-position.
   const mono=[];
   for(const c of keep){const last=mono.at(-1);if(last&&Math.abs(last.x-c.x)<g*.8){if(c.score>last.score)mono[mono.length-1]=c}else mono.push(c)}
   for(const c of mono)notes.push({...c,midi:naturalMidi(c.step),beats:1})
  }
  return {staffs:staffs.map(({top,bottom,gap,x0,x1})=>({top,bottom,gap,x0,x1})),notes:notes.slice(0,256)}
 }
 function makeAudio(notes,bpm,guitar){
  const sr=22050,beat=60/bpm,events=[];let duration=0;
  for(const n of notes){let p=n.midi-(guitar?12:0);const original=p;while(p<40)p+=12;while(p>76)p-=12;const end=duration+n.beats*beat;events.push({start:duration,end,midi:original,pitches:[p],adapted:original!==p});duration=end}
  if(duration>180.001)throw new Error("El estudio supera tres minutos. Reduce las notas o cambia el tempo.");
  const frames=Math.ceil(duration*sr),bytes=new ArrayBuffer(44+frames*2),v=new DataView(bytes);
  const ascii=(off,str)=>[...str].forEach((c,i)=>v.setUint8(off+i,c.charCodeAt(0)));
  ascii(0,"RIFF");v.setUint32(4,36+frames*2,true);ascii(8,"WAVE");ascii(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sr,true);v.setUint32(28,sr*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);ascii(36,"data");v.setUint32(40,frames*2,true);
  for(const e of events){const f=440*2**((e.pitches[0]-69)/12),start=Math.round(e.start*sr),end=Math.min(frames,Math.round(e.end*sr));for(let i=start;i<end;i++){const t=(i-start)/sr,attack=Math.min(1,t/.008),release=Math.min(1,(end-i)/(sr*.028)),sound=(Math.sin(2*Math.PI*f*t)+.25*Math.sin(4*Math.PI*f*t)*Math.exp(-t*3)+.11*Math.sin(6*Math.PI*f*t)*Math.exp(-t*5))*Math.exp(-t*2.1)*attack*release*.23;v.setInt16(44+i*2,Math.round(sound*32767),true)}}
  return {bytes,events,duration}
 }
 const api={recognize,naturalMidi,makeAudio};if(typeof module!=="undefined")module.exports=api;else root.GuitarOMR=api
})(typeof self!=="undefined"?self:globalThis);
