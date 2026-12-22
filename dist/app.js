"use strict";
const $=id=>document.getElementById(id), clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const beat=.6, total=32*beat, tuning=[64,59,55,50,45,40];
const bars=[
 {name:"Dm7",root:2,tones:[0,3,7,10],func:"ii7",voicing:[50,57,60,65],notes:[53,57,60,64]},
 {name:"G7",root:7,tones:[0,4,7,10],func:"V7",voicing:[43,53,59,62],notes:[62,60,59,65],approach:[1]},
 {name:"Cmaj7",root:0,tones:[0,4,7,11],func:"Imaj7",voicing:[48,55,59,64],notes:[64,67,71,69]},
 {name:"A7",root:9,tones:[0,4,7,10],func:"V7/ii",voicing:[45,55,61,64],notes:[61,64,67,54],approach:[3]},
 {name:"Dm7",root:2,tones:[0,3,7,10],func:"ii7",voicing:[50,57,60,65],notes:[53,57,60,64]},
 {name:"D♭7",root:1,tones:[0,4,7,10],func:"subV7",voicing:[49,56,59,65],notes:[61,65,67,59],sub:true},
 {name:"Cmaj7",root:0,tones:[0,4,7,11],func:"Imaj7",voicing:[48,55,59,64],notes:[60,64,67,71]},
 {name:"Cmaj7",root:0,tones:[0,4,7,11],func:"Imaj7",voicing:[48,55,59,64],notes:[69,67,64,60]}
];
const instruments=[{name:"Melodía",color:"#477958",volume:.82,muted:false,solo:false},{name:"Acompañamiento",color:"#ac8651",volume:.43,muted:false,solo:false},{name:"Bajo",color:"#7c8796",volume:.6,muted:false,solo:false}];
const names=["C","C♯","D","E♭","E","F","F♯","G","A♭","A","B♭","B"];
const degrees=["1","♭9","9","♯9","3","11","♯11","5","♭13","13","♭7","7"];
const panelList=[["progressionPanel","Progresión armónica",true],["scorePanel","Pentagrama",true],["fretPanel","Diapasón",true],["tabPanel","Tablatura",false]];
let prefs={};try{prefs=JSON.parse(localStorage.getItem("armonia-panels")||"{}")}catch{}
let mode="harmonic",focus=0,pos=0,rate=1,playing=false,local=false,trackURL=null,localAudio=new Audio(),lastT=0,lastBeat=-1,lastRender=-1,loop=false,loopA=0,loopB=total,mainVisible=true,audioCtx=null,activeVoices=[],zoom=1;
let selectedBar=-1;
let analysis=null,harmonyResult=null,analysisEvents=[],activeFile=null,analysisWorker=null,analysisRun=0,analysisBusy=false,analysisKind=null,scrubTime=null;
let fileDuration=0,clipStart=0,clipEnd=0,playStart=0,playEnd=0,loadingFile=0,fixedStart=3,fixedEnd=9,selectedClip=null;
let studyId=null,studyTitle="",studyCreated=0,studyKind="audio",studyDocument=null,scorePage=1,scoreNotes=null,guitarWritten=true,restoring=false,saveTimer=null,saveQueue=Promise.resolve(),needsFileSave=false,studyLoadEpoch=0;
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+"-"+Math.random().toString(36).slice(2);
function saveStatus(t){$("saveStatus").hidden=!studyId;$("saveStatus").textContent=t}
function snapshotStudy(){
 if(!studyId||!activeFile||!fileDuration||restoring||analysisBusy)return null;
 return {id:studyId,title:studyTitle,created:studyCreated,updated:Date.now(),kind:studyKind,fileName:activeFile.name,fileType:activeFile.type,duration:fileDuration,clipStart,clipEnd,playStart,playEnd,selectedClip,analysis,harmonyResult,scorePage,scoreNotes,guitarWritten,mixer:mixerSnapshot(),practice:{pos,rate,zoom,loop,loopA,loopB,mode,position:$("position").value,fixedStart,fixedEnd}}
}
function saveStudy(){
 clearTimeout(saveTimer);saveTimer=null;const r=snapshotStudy();if(!r)return saveQueue;
 const withFile=needsFileSave,files=withFile?{audio:activeFile,document:studyDocument,stems:mixerFiles()}:null;needsFileSave=false;
 if(r.id===studyId)saveStatus("Guardando…");
 saveQueue=saveQueue.catch(()=>{}).then(()=>GuitarStudies.write(r,files)).then(()=>{if(r.id===studyId){saveStatus("Guardado en este dispositivo");try{localStorage.setItem("guitartion-last-study",r.id)}catch{}}}).catch(()=>{if(r.id===studyId){if(withFile)needsFileSave=true;saveStatus("No se pudo guardar · revisa el espacio disponible")}});
 return saveQueue;
}
function scheduleStudy(){if(!studyId||restoring||analysisBusy)return;clearTimeout(saveTimer);saveTimer=setTimeout(saveStudy,400)}
function clearStudy(){clearTimeout(saveTimer);studyId=null;studyTitle="";studyDocument=null;scoreNotes=null;studyKind="audio";restoring=false;needsFileSave=false;saveStatus("");try{localStorage.removeItem("guitartion-last-study")}catch{}}
function showScoreStudy(result){
 $("clipEditor").hidden=true;$("openOriginalScore").hidden=!studyDocument;
 $("sourceTag").textContent="PARTITURA · REVISADA";$("sourceInfo").textContent="Reproducción sintetizada · tempo elegido";
 $("analysisStatus").textContent=result.events.length+" notas revisadas de la partitura";
 $("analysisSummary").textContent="Lectura adaptada a guitarra. Alturas y duraciones según tu revisión; sin inferir armonía.";
 $("bpm").textContent=result.tempo.bpm+" BPM";$("key").textContent="Sin indicar";$("meter").textContent="Sin indicar";
}
async function openStudy(id){
 const epoch=++studyLoadEpoch;await saveStudy();
 try{const {record,files}=await GuitarStudies.get(id);if(epoch!==studyLoadEpoch)return;if(!record||!files?.audio){$("studiesStatus").textContent="El audio de este estudio no está disponible.";return}
  const file=new File([files.audio],record.fileName,{type:record.fileType||files.audio.type});
  if($("studiesDialog").open)$("studiesDialog").close();
  loadAudio(file,{restore:record,document:files.document,stems:files.stems});
 }catch{$("studiesStatus").textContent="No se pudo abrir el estudio guardado."}
}
async function refreshStudies(){
 $("studiesStatus").textContent="Cargando…";$("studiesList").replaceChildren();
 try{await saveStudy();const entries=await GuitarStudies.all();$("studiesStatus").textContent=entries.length?entries.length+" estudios guardados":"Todavía no tienes estudios. Importa un audio o una partitura.";
 for(const r of entries){const card=document.createElement("div");card.className="study-entry";const main=document.createElement("button");main.className="study-open";const title=document.createElement("strong"),info=document.createElement("small");title.textContent=r.title;info.textContent=(r.kind==="score"?"Partitura revisada":r.analysis?"Audio analizado":"Audio pendiente de análisis")+" · "+shortTime(r.playEnd-r.playStart)+(r.analysis?.tempo?.bpm?" · "+r.analysis.tempo.bpm+" BPM":"");main.append(title,info);main.onclick=()=>openStudy(r.id);
  const del=document.createElement("button");del.type="button";del.className="subtle study-delete";del.textContent="×";del.setAttribute("aria-label","Eliminar "+r.title);del.onclick=async()=>{if(!confirm("¿Eliminar este estudio y sus archivos de este dispositivo?"))return;await saveStudy();if(studyId===r.id){clearStudy();$("demoBtn").click()}try{await GuitarStudies.remove(r.id);refreshStudies()}catch{$("studiesStatus").textContent="No se pudo eliminar."}};
  card.append(main,del);$("studiesList").append(card)}
 }catch{$("studiesStatus").textContent="El navegador no permite acceder al almacenamiento local."}
}

const maxClip=120,defaultClip=60, fileLimit=40*1024*1024, maxSourceDuration=600;
const shortTime=t=>Math.floor(t/60)+":"+String(Math.floor(t%60)).padStart(2,"0");
const unknownChord={name:"—",root:null,tones:[],func:"",certainty:"baja"};
function ready(){return !local||!!analysis||!!harmonyResult}
function hasTranscript(){return !local||analysis?.mode==="melody"}
function inTranscript(t=pos){return !local||studyKind==="score"&&hasTranscript()||hasTranscript()&&!!selectedClip&&t>=selectedClip.start-.001&&t<=selectedClip.end+.001}
function refreshEventTimeline(){
 if(!analysis){analysisEvents=[];return}
 if(analysis.mode==="mix"){analysisEvents=(harmonyResult?.chords||[]).map(c=>({start:c.start,end:c.end,pitches:[],chord:c}));return}
 const offset=studyKind==="score"?0:selectedClip?.start||0;
 analysisEvents=(analysis.events||[]).map(e=>({...e,start:e.start+offset,end:e.end+offset}));
}
function showStudyState(){
 if(!local){$("studyStatus").hidden=true;$("workspace").hidden=false;return}
 const active=inTranscript();$("workspace").hidden=!hasTranscript()||!active;
 const label=studyKind==="score"?"":!harmonyResult?"Análisis de la canción pendiente.":!hasTranscript()?"Aún no hay fragmento transcrito. Selecciónalo en el mezclador.":!active?"Fuera del fragmento transcrito · "+shortTime(selectedClip.start)+"–"+shortTime(selectedClip.end):"Fragmento transcrito · "+shortTime(selectedClip.start)+"–"+shortTime(selectedClip.end);
 $("studyStatus").hidden=!label;if($("studyStatus").textContent!==label)$("studyStatus").textContent=label;
}
function eventCount(){return local?analysisEvents.length:32}
function eventTime(i){return local?(analysisEvents[clamp(i,0,Math.max(0,eventCount()-1))]?.start||0):i*beat}
function eventEnd(i){return local?(analysisEvents[i]?.end||eventTime(i)):eventTime(i)+beat}
function unitBeat(){return local&&(harmonyResult||analysis)?.tempo?.bpm?60/(harmonyResult||analysis).tempo.bpm:beat}
function findEvent(t){if(!analysisEvents.length)return 0;let lo=0,hi=analysisEvents.length-1;while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(analysisEvents[mid].start<=t+.0001)lo=mid;else hi=mid-1}return lo}
function cursorTime(){if(scrubTime!==null)return scrubTime;if(!local)return scoreCursor*beat;const i=Math.floor(scoreCursor),frac=scoreCursor-i;return eventTime(i)+frac*(eventTime(i+1)-eventTime(i))}
function jumpEvent(delta){if(local&&(!hasTranscript()||!inTranscript())){seek(pos+delta*5);return}const idx=currentIndex(),n=clamp(idx+delta,0,Math.max(0,eventCount()-1));seek(eventTime(n))}

const landscape=window.matchMedia("(orientation: landscape)"), reduceMotion=window.matchMedia("(prefers-reduced-motion: reduce)");
let scoreCursor=0,scoreFrom=0,scoreTarget=0,scoreStart=0,scoreDuration=0;
function updateScoreCursor(now=performance.now()){
 if(!scoreDuration){scoreCursor=scoreTarget;return false}
 const t=clamp((now-scoreStart)/scoreDuration,0,1),e=t*t*(3-2*t);
 scoreCursor=scoreFrom+(scoreTarget-scoreFrom)*e;
 if(t>=1){scoreCursor=scoreTarget;scoreDuration=0}return true;
}
function aimScore(idx,immediate=false){
 if(idx===scoreTarget&&!immediate)return;
 updateScoreCursor();
 if(!Number.isFinite(scoreCursor)||immediate||reduceMotion.matches||Math.abs(idx-scoreCursor)>4){scoreCursor=scoreTarget=idx;scoreDuration=0;return}
 scoreFrom=scoreCursor;scoreTarget=idx;scoreStart=performance.now();
 scoreDuration=clamp(beat/rate*1000*.62,135,310);
}
function redrawNotation(idx=currentIndex()){
 if(!$("scorePanel").hidden)drawScore(idx);
 if(!$("tabPanel").hidden)drawScore(idx,true);
}
function currentIndex(t=pos){return local?findEvent(t):clamp(Math.floor(t/beat+.00001),0,31)}
function chordIndexAt(t){const list=harmonyResult?.chords||[];let lo=0,hi=Math.max(0,list.length-1);while(lo<hi){let mid=Math.ceil((lo+hi)/2);if(list[mid].start<=t+.0001)lo=mid;else hi=mid-1}return lo}
function barAt(idx){return local?(harmonyResult?.chords[chordIndexAt(idx===currentIndex()?pos:eventTime(idx))]||unknownChord):bars[Math.floor(clamp(idx,0,31)/4)]}
function events(idx,voice=focus){
 if(idx<0||idx>=eventCount())return [];
 if(local)return analysisEvents[idx]?.pitches||[];
 const b=barAt(idx), n=idx%4;
 if(voice===0)return [b.notes[n]];
 if(voice===1)return b.voicing;
 const p=36+(b.root+(n%2?7:0))%12;return [p<40?p+12:p];
}
function noteName(m,b){
 let pc=(m%12+12)%12,d=(pc-(b.root??0)+12)%12;
 if(b.name==="D♭7"){const spell={1:"D♭",5:"F",8:"A♭",11:"C♭",7:"G"};if(spell[pc])return spell[pc]}
 if(b.name==="A7"&&pc===1)return "C♯";
 if(b.name==="Dm7"&&d===3)return "F";
 return names[pc];
}
function labelFor(m,idx,source=focus){
 const b=barAt(idx);if(b.root===null)return {name:noteName(m,b),degree:"",label:noteName(m,b),kind:"unclassified"};
 const d=(m-b.root+120)%12;
 // A brief, isolated non-chord tone resolving by semitone is a possible approach.
 const here=local?analysisEvents[idx]:null,next=local?analysisEvents[idx+1]:null;
 const resolves=here?.pitches?.length===1&&here.pitches[0]===m&&next?.pitches?.length===1&&
  here.end-here.start<=.45&&Math.abs(next.start-here.end)<.04&&Math.abs(next.pitches[0]-m)===1&&
  !b.tones.includes(d)&&barAt(idx+1).root!==null&&barAt(idx+1).tones.includes((next.pitches[0]-barAt(idx+1).root+120)%12);
 const approach=resolves||!local&&source===0&&(b.approach||[]).includes(idx%4)&&m===b.notes[idx%4];
 let degree=degrees[d]; if(d===3&&b.tones.includes(3)&&!b.extensions?.includes(3))degree="♭3";
 if(d===2&&!b.ninth&&b.tones.includes(2))degree="2";
 if(d===9&&b.tones.includes(9)&&!b.extensions?.includes(9))degree=b.name.endsWith("dim7")?"♭♭7":"6";
 if(d===5&&b.name.endsWith("sus4"))degree="4";
 if(d===8&&b.tones.includes(8))degree="♯5";
 if(d===6&&b.tones.includes(6))degree="♭5";
 const kind=approach?"approach":d===0?"root":b.extensions?.includes(d)||d===2&&b.ninth?"extension":b.tones.includes(d)?"tone":[1,3,6,8].includes(d)?"alteration":"extension";
 return {name:noteName(m,b),degree,kind,label:noteName(m,b)+"/"+degree};
}
function timeText(t){if(!Number.isFinite(t))return "0:00.0";const tenths=Math.floor(t*10+.000001);return Math.floor(tenths/600)+":"+String(Math.floor(tenths/10)%60).padStart(2,"0")+"."+(tenths%10)}
function length(){return local?Math.max(0,playEnd-playStart):total}
function playIcons(){document.body.classList.toggle("floating-active",!mainVisible);for(const id of ["play","floatPlay","scorePlay","mixPlay"]){$(id).textContent=playing?"Ⅱ":"▶";$(id).setAttribute("aria-label",(playing?"Pausar":"Reproducir")+(id==="scorePlay"?" en la partitura":""))} $("floatPlay").hidden=mainVisible||mixerState.screen}
function stopVoices(){if(!audioCtx)return;for(const v of activeVoices){try{v.g.gain.cancelScheduledValues(audioCtx.currentTime);v.g.gain.setTargetAtTime(0,audioCtx.currentTime,.01);v.o.stop(audioCtx.currentTime+.06)}catch{}}activeVoices=[]}
function synth(m,vol,dur,type="triangle"){
 if(!audioCtx||vol<=0)return;
 const t=audioCtx.currentTime,osc=audioCtx.createOscillator(),g=audioCtx.createGain();
 osc.type=type;osc.frequency.value=440*Math.pow(2,(m-69)/12);
 const level=Math.min(.2,vol);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.001,level),t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+Math.max(.09,dur));
 osc.connect(g);g.connect(audioCtx.destination);osc.start(t);osc.stop(t+Math.max(.1,dur)+.03);const v={o:osc,g};activeVoices.push(v);osc.onended=()=>{activeVoices=activeVoices.filter(x=>x!==v);osc.disconnect();g.disconnect()};
}
function trackVol(i){const v=instruments[i];return v.muted||(instruments.some(t=>t.solo)&&!v.solo)?0:v.volume}
function soundBeat(idx){
 const b=barAt(idx),dur=beat/rate;
 synth(b.notes[idx%4],trackVol(0)*.15,dur*.92,"triangle");
 // Light, plucked harmony and bass are original, independent demo voices.
 b.voicing.forEach(m=>synth(m,trackVol(1)*.038,dur*.82,"sine"));
 let bass=36+(b.root+(idx%2?7:0))%12;synth(bass,trackVol(2)*.16,dur*.85,"sine");
}
async function togglePlay(){
 if(playing){pause();return}
 if(local){if(!length())return;if(pos>=length()-.03){localAudio.currentTime=playStart;pos=0}try{await localAudio.play();playing=true;startStemPlayback();playIcons()}catch{ $("sourceInfo").textContent="No se pudo reproducir este formato. Prueba MP3 o WAV." }return}
 if(pos>=total-.02||(loop&&pos>=loopB)){pos=loop?loopA:0}
 try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();await audioCtx.resume()}catch{$("sourceInfo").textContent="Este navegador no pudo iniciar el sonido.";return}
 playing=true;lastT=performance.now();lastBeat=-1;playIcons();
}
function pause(){playing=false;if(local)localAudio.pause();stopStemPlayback();stopVoices();playIcons();scheduleStudy()}
function seek(t){
 pos=clamp(t,0,length());if(local&&Number.isFinite(localAudio.duration))localAudio.currentTime=playStart+pos;syncStemPositions(true);
 stopVoices();lastBeat=-1;lastT=performance.now();render(true);scheduleStudy();
}
function frame(now){
 if(playing){
  if(local){pos=clamp(localAudio.currentTime-playStart,0,length());if(loop&&pos>=loopB){localAudio.currentTime=playStart+loopA;pos=loopA;syncStemPositions(true)}else if(pos>=length()-.015||localAudio.ended){pos=length();pause()}}
  else{
   pos+=Math.max(0,now-lastT)/1000*rate;lastT=now;
   if(loop&&pos>=loopB){pos=loopA;stopVoices();lastBeat=-1}
   if(pos>=total){pos=total;pause()}
   const idx=currentIndex();if(playing&&idx!==lastBeat){lastBeat=idx;soundBeat(idx)}
  }
  render(false);
 }else if(hasTranscript()&&inTranscript()&&scoreDuration){updateScoreCursor(now);redrawNotation()}
 mixTick();requestAnimationFrame(frame);
}
const rangeCache=new Map();
function rangeFor(idx){
 if($("position").value==="fixed")return fixedStart;
 if($("position").value==="estimate"&&!local)return Math.floor(idx/4)===5?5:3;
 // Keep the practice position stable during a measure and prioritize compact, playable fingerings.
 const bstart=Math.floor(idx/4)*4,around=[],cacheKey=focus+":"+bstart;
 if(rangeCache.has(cacheKey))return rangeCache.get(cacheKey);
 for(let i=bstart-1;i<=bstart+4;i++)around.push(...events(i));
 let best=3,bestScore=Infinity;
 for(let start=0;start<=6;start++){
  let cost=Math.abs(start-3)*.45;
  around.forEach(n=>{const fs=tuning.map(t=>n-t).filter(f=>f>=start&&f<=start+6);cost+=fs.length?Math.min(...fs.map(f=>Math.abs(f-(start+3))))*.18:15});
  for(let i=bstart;i<=bstart+3;i++){
   const ev=events(i),assign=fingering(ev,start);
   cost+=assign.some(o=>o.f<start||o.f>start+6)?12:0;
  }
  if(cost<bestScore){best=start;bestScore=cost}
 }rangeCache.set(cacheKey,best);return best;
}
const fingerCache=new Map();
function fingering(pitches,start){
 const right=$("position").value==="fixed"?fixedEnd:start+6, key=pitches.join(",")+":"+start+":"+right;
 if(fingerCache.has(key))return fingerCache.get(key);
 const candidates=pitches.map(p=>tuning.map((t,s)=>({s,f:p-t,p})).filter(o=>o.f>=0&&o.f<=12));
 let best=[],bestCost=Infinity;
 function visit(index,used,choices,cost){
  if(index===pitches.length){
   const fs=choices.filter(o=>o.f>0).map(o=>o.f);
   const spread=fs.length>1?Math.max(...fs)-Math.min(...fs):0;
   const totalCost=cost+spread*.6+(spread>4?(spread-4)*3:0);
   if(totalCost<bestCost){bestCost=totalCost;best=choices.slice()}return;
  }
  // A missing note is much less desirable than a position outside the preferred region.

  for(const o of candidates[index]){
   if(used.has(o.s))continue;
   const distance=o.f<start?start-o.f:o.f>right?o.f-right:0;
   const c=distance*22+Math.abs(o.f-(start+right)/2)+.08*o.s;
   if(cost+c>=bestCost)continue;
   used.add(o.s);choices.push(o);visit(index+1,used,choices,cost+c);choices.pop();used.delete(o.s);
  }
  if(cost+300<bestCost)visit(index+1,used,choices,cost+300);
 }
 visit(0,new Set(),[],0);fingerCache.set(key,best);return best;
}
function renderFret(idx){
 const preferred=rangeFor(idx),wide=landscape.matches,fixed=$("position").value==="fixed",start=wide?0:preferred,end=wide?12:fixed?fixedEnd:Math.min(12,preferred+6),regionStart=fixed?fixedStart:start,regionEnd=fixed?fixedEnd:end,b=barAt(idx);
 const board=$("fretboard");board.classList.toggle("full-neck",wide);board.classList.toggle("fixed-region",fixed);
 board.style.setProperty("--frets",end-start+1);board.setAttribute("aria-label",wide?"Diapasón completo: cuerdas al aire y trastes 1 a 12":"Diapasón de guitarra, trastes "+start+" a "+end);
 $("fretRange").textContent=fixed?"Región "+fixedStart+"–"+fixedEnd:wide?"0 — 12":"Trastes "+start+"–"+end;
 let map=new Map(),pitchClasses=new Set(),usedStrings=new Set(),activeCount=0;
 const pc=m=>((m%12)+12)%12,allowed=(f)=>f>=regionStart&&f<=regionEnd,visibleEvents=[idx,idx-1,idx+1,idx-2,idx+2];
 function place(o,e,selected=false,extra=false){
  if(!allowed(o.f))return;const k=o.s+":"+o.f;
  if(map.get(k)?.selected)return;
  const n=labelFor(o.p,e),same=pc(o.p);
  if(!fixed&&pitchClasses.has(same))return;
  if(!fixed)pitchClasses.add(same);usedStrings.add(o.s);
  map.set(k,{...n,midi:o.p,context:!selected,selected,phrase:!extra,base:extra});if(selected)activeCount++;
 }
 // Only the recommended fingering of a pitch class is displayed in automatic modes.
 for(const e of visibleEvents){
  if(e<0||e>=eventCount())continue;
  for(const o of fingering(events(e),wide&&!fixed?rangeFor(e):preferred))place(o,e,e===idx);
 }
 // In a freely chosen region, show a compact chord voicing only once per pitch class.
 if(mode==="harmonic"&&b.root!==null){
  const center=(regionStart+regionEnd)/2;
  for(const d of b.tones){
   const target=pc(b.root+d);if(!fixed&&pitchClasses.has(target))continue;
   const candidates=[];
   for(let s=0;s<6;s++)for(let f=regionStart;f<=regionEnd;f++)if(pc(tuning[s]+f)===target&&!map.has(s+":"+f))candidates.push({s,f,p:tuning[s]+f});
   candidates.sort((a,b)=>Math.abs(a.f-center)-Math.abs(b.f-center)+(usedStrings.has(a.s)?2.5:0)-(usedStrings.has(b.s)?2.5:0)+.05*(a.s-b.s));
   if(fixed)candidates.forEach(o=>place(o,idx,false,true));else if(candidates.length)place(candidates[0],idx,false,true);
  }
 }
 // In a fixed region, also reveal alternate positions for the displayed phrase notes.
 if(fixed){
  for(const e of visibleEvents){if(e<0||e>=eventCount())continue;
   for(const pitch of events(e))for(let s=0;s<6;s++)for(let f=regionStart;f<=regionEnd;f++){
    const p=tuning[s]+f;if(pc(p)!==pc(pitch)||map.has(s+":"+f))continue;
    place({s,f,p},e,false,true);
   }
  }
 }
 let html='<div class="fret-num string-corner"></div>';
 const fretClasses=f=>(f===0?" open-fret":"")+([3,5,7,9,12].includes(f)?" inlay":"");
 for(let f=start;f<=end;f++)html+='<div class="fret-num'+fretClasses(f)+(f===12?" octave":"")+(fixed&&!allowed(f)?" out-region":"")+'"><span>'+f+'</span></div>';
 const strings=["E","B","G","D","A","E"];
 for(let s=0;s<6;s++){
  html+='<div class="string-name">'+strings[s]+'</div>';
  for(let f=start;f<=end;f++){
   const n=map.get(s+":"+f);
   html+='<div class="fret-cell'+(f===0?' open-fret':'')+(fixed&&!allowed(f)?' out-region':'')+'" style="--string-width:'+(1+s*.32)+'px">'+(n?'<button type="button" data-midi="'+n.midi+'" class="marker '+n.kind+(n.base?' chord-base':'')+(n.phrase?' phrase-tone':'')+(n.context?' context':'')+(n.selected?' selected':'')+'" title="'+n.name+(n.degree?' · '+n.degree:'')+(n.selected?' · Nota actual':'')+'" aria-label="Escuchar '+n.name+(Math.floor(n.midi/12)-1)+' · '+(n.degree||'nota')+'">'+n.label+'</button>':'')+'</div>'
  }
 }
 board.innerHTML=html;
 const actual=events(idx).map(m=>labelFor(m,idx)),kind=actual[0]?.kind;
 if(local&&analysis?.mode==="mix"){
  $("eventLabel").textContent=b.root===null?"Sin acorde fiable":b.displayName||b.name;
  $("eventDetail").textContent=b.root===null?"No se fuerza una identificación":"Voicing sugerido · estimación "+b.certainty;
 }else{
  $("eventLabel").textContent=actual.length?actual.map(x=>x.label).join(" · "):"Silencio";
  $("eventDetail").textContent=!actual.length?"Sin nota activa":!activeCount?"Nota fuera de la región elegida":local?(analysisEvents[idx]?.adapted?"Adaptada una octava para guitarra":b.root===null?(studyKind==="score"?"Nota revisada · sin acorde inferido":"Nota estimada · sin acorde fiable"):"Nota estimada · "+b.name):({root:"Fundamental",tone:"Nota del acorde",extension:"Tensión / extensión",alteration:"Alteración armónica",approach:"Aproximación cromática"})[kind]||"";
 }
 $("noteLabel").textContent=actual.length>1?actual.map(n=>n.name).join(" · "):actual[0]?.label||"Silencio";
 if(local&&analysis?.polyphonic&&analysisEvents[idx]?.detected?.length){
  const raw=analysisEvents[idx].detected;
  $("eventDetail").textContent="En audio ≈ "+raw.map(m=>names[m%12]+(Math.floor(m/12)-1)).join(" · ")+(analysisEvents[idx].adapted?" · octava adaptada":"");
 }
 $("scoreVoice").textContent=local?(studyKind==="score"?"Melodía revisada · clave de sol":(analysis?.trackName||"Melodía estimada")+(analysis?.polyphonic?" · polifonía estimada":" · melodía estimada")+" · clave de sol"):instruments[focus].name+" · clave de sol";
}
function canvasContext(id,h){
 const el=$(id),rect=el.getBoundingClientRect(),w=rect.width;if(w<2)return null;h=rect.height||h;
 const dpr=Math.min(2,window.devicePixelRatio||1);
 const cw=Math.round(w*dpr),ch=Math.round(h*dpr);
 if(el.width!==cw||el.height!==ch){el.width=cw;el.height=ch}
 const c=el.getContext("2d");c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h);return {c,w,h}
}
function drawScore(idx,tab=false){
 const setup=canvasContext(tab?"tabCanvas":"scoreCanvas",tab?130:155);if(!setup)return;
 const {c,w,h}=setup, middle=w/2,step=Math.max(38,Math.min(62,w/7)),t=cursorTime(),unit=unitBeat();
 c.strokeStyle="#8d826e";c.lineWidth=.85;const spacing=tab?Math.min(14,(h-28)/5):Math.min(13,(h-32)/9),bottom=tab?h-15:Math.round(h*.67),tabTop=bottom-spacing*5;
 for(let l=0;l<(tab?6:5);l++){let y=tab?tabTop+l*spacing:bottom-l*spacing;c.beginPath();c.moveTo(9,y);c.lineTo(w-9,y);c.stroke()}
 c.fillStyle="#897c6840";c.fillRect(middle-13,9,26,h-18);c.strokeStyle="#31734a";c.beginPath();c.moveTo(middle,8);c.lineTo(middle,h-8);c.stroke();
 c.fillStyle="#493f34";if(tab){c.font="bold 12px system-ui";c.fillText("TAB",9,19)}else{
  c.font=(spacing*3.55)+"px GuitarMusic, serif";c.fillText("𝄞",9,bottom+spacing*.15);
  c.font="bold 9px system-ui";c.fillText("8",18,bottom+spacing*1.8);
 }
 // Show measures only when meter is known. For a recording, these guides are approximate.
 const mm=local?(harmonyResult||analysis)?.meter?.name:"4/4",mParsed=mm?.match(/^(\d+)\/(\d+)$/);
 const measure=mParsed?+mParsed[1]*4/+mParsed[2]:0;
 if(measure&&unit>0){
  if(!tab){c.fillStyle="#493f34";c.font="bold "+Math.round(spacing*1.45)+"px Georgia";c.textAlign="center";c.fillText(mParsed[1],40,bottom-spacing*2.13);c.fillText(mParsed[2],40,bottom-spacing*.12);c.textAlign="left"}
  let k=Math.max(1,Math.ceil((t-w/2/step*unit)/(measure*unit)));
  c.strokeStyle="#8a806d";c.lineWidth=.9;if(local)c.setLineDash([3,3]);
  for(;k*measure*unit<=t+w/2/step*unit;k++){const bx=middle+(k*measure*unit-t)/unit*step-step*.25;if(bx<57||bx>w-9)continue;c.beginPath();c.moveTo(bx,tab?tabTop:bottom-4*spacing);c.lineTo(bx,bottom);c.stroke()}c.setLineDash([])
 }
 const min=local?Math.max(0,findEvent(t-w/step/2*unit)-1):Math.max(0,Math.floor(t/beat-w/step/2)-1),max=local?Math.min(eventCount()-1,findEvent(t+w/step/2*unit)+1):Math.min(31,Math.ceil(t/beat+w/step/2)+1);
 for(let i=min;i<=max;i++){
  let x=middle+(eventTime(i)-t)/unit*step;if(x<(tab?38:measure?59:46)||x>w-9)continue;
  c.strokeStyle="#766c5b";c.fillStyle=i===idx?"#27734a":"#493f34";
  if(!local&&i%4===0){const chord=barAt(i);c.font="bold 12px system-ui";c.fillText(chord.name,x-8,16);}
  const ev=events(i),rh=GuitarNotation.rhythm((eventEnd(i)-eventTime(i))/unit);
  if(local&&!ev.length){if(!tab){c.fillStyle=i===idx?"#26734b":"#493f34";c.font=(spacing*2.9)+"px GuitarMusic, serif";const m=c.measureText(rh.rest);const cy=bottom-(rh.whole?2.65:2)*spacing;const y=cy+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;c.fillText(rh.rest,x-m.width/2,y);if(rh.dot){c.beginPath();c.arc(x+m.width/2+3,cy,1.6,0,Math.PI*2);c.fill()}}continue}
  if(tab){
   fingering(ev,rangeFor(i)).filter(o=>$("position").value!=="fixed"||o.f>=fixedStart&&o.f<=fixedEnd).forEach(o=>{let y=tabTop+o.s*spacing;c.fillStyle="#faf5e9";c.fillRect(x-8,y-7,16,14);c.fillStyle=i===idx?"#27734a":"#493f34";c.font="bold 11px system-ui";c.textAlign="center";c.fillText(String(o.f),x,y+4);c.textAlign="left"})
  }else{
   ev.forEach((m,j)=>{
    const b=barAt(i),name=noteName(m,b),wp=GuitarNotation.writtenPitch(m,name);
    let acc=wp.accidental;
    if(!acc&&measure){for(let prev=i-1;prev>=Math.max(0,i-16)&&Math.floor(eventTime(prev)/unit/measure)===Math.floor(eventTime(i)/unit/measure);prev--){const match=events(prev).map(p=>GuitarNotation.writtenPitch(p,noteName(p,barAt(prev)))).find(a=>a.staffStep===wp.staffStep);if(match){if(match.accidental)acc="♮";break}}}
    const y=bottom-wp.staffStep*spacing/2;
    const xx=x+(j&&Math.abs(ev[j]-ev[j-1])<=2?10:0),hollow=!!rh.hollow,whole=!!rh.whole;
    c.strokeStyle="#776d5c";c.lineWidth=1;
    for(let ly=bottom+spacing;ly<=y+.1;ly+=spacing){c.beginPath();c.moveTo(xx-10,ly);c.lineTo(xx+10,ly);c.stroke()}
    for(let ly=bottom-5*spacing;ly>=y-.1;ly-=spacing){c.beginPath();c.moveTo(xx-10,ly);c.lineTo(xx+10,ly);c.stroke()}
    c.fillStyle=i===idx?"#26734b":"#493f34";c.save();c.translate(xx,y);c.rotate(-.22);c.beginPath();c.ellipse(0,0,6.8,4.6,0,0,Math.PI*2);if(hollow){c.strokeStyle=c.fillStyle;c.lineWidth=1.5;c.stroke()}else c.fill();c.restore();
    if(acc){c.font=(spacing*1.65)+"px GuitarMusic, serif";c.fillText(acc,xx-17,y+spacing*.35)}
    if(!whole){c.strokeStyle=c.fillStyle;c.lineWidth=1.3;c.beginPath();const down=y<bottom-2*spacing,stemX=down?xx-6:xx+6,stemY=y+(down?27:-27);c.moveTo(stemX,y);c.lineTo(stemX,stemY);c.stroke();
    if(rh.flags){for(let flag=0;flag<rh.flags;flag++){const yy=stemY+(down?-1:1)*flag*6;c.beginPath();c.moveTo(stemX,yy);c.quadraticCurveTo(stemX+10,yy+(down?-5:6),stemX+8,yy+(down?-13:14));c.stroke()}}
    }
    if(rh.dot){c.beginPath();c.arc(xx+11,y-1,1.8,0,Math.PI*2);c.fill()}
    if(local){c.strokeStyle=i===idx?"#40885e":"#c3b59a";c.lineWidth=2;c.beginPath();c.moveTo(xx,h-7);c.lineTo(Math.min(w-8,xx+Math.max(3,(eventEnd(i)-eventTime(i))/unit*step-3)),h-7);c.stroke()}
   });
  }
 }
}
function renderChords(idx){
 const list=local?(harmonyResult?.chords||[]):bars,bidx=local?chordIndexAt(pos):Math.floor(idx/4);if(!list.length)return;
 if(bidx===selectedBar)return;selectedBar=bidx;
 const b=list[bidx]||unknownChord;
 $("currentChord").textContent=local?(b.root===null?"Sin acorde fiable":(b.displayName||b.name)+(b.manual?" · corregido":b.certainty==="baja"?" · confianza baja":" · estimado")):b.name+" · "+b.func;
 const first=clamp(bidx-1,0,Math.max(0,list.length-4));
 $("chords").innerHTML=list.slice(first,first+4).map((b,i)=>'<button class="chord '+(first+i===bidx?'active ':'')+(b.sub?'sub ':'')+(local&&b.certainty==="baja"?"uncertain":"")+'" data-bar="'+(first+i)+'" aria-label="Ir a '+(b.root===null?"segmento sin acorde":b.displayName||b.name)+'">'+(b.root===null?"—":b.displayName||b.name)+'<small>'+(local?timeText(b.start):b.func)+'</small></button>').join("");
 $("chords").querySelectorAll("button").forEach(b=>b.onclick=()=>seek(local?list[+b.dataset.bar].start:+b.dataset.bar*beat*4));
}
// Key transitions may fall between regular tempo updates. Older studies
// without explicit starts retain the original four-second spacing.
function sectionAt(sections,t){
 let lo=0,hi=sections.length;
 while(lo<hi){
  const mid=(lo+hi)>>>1;
  if((sections[mid].start??mid*4)<=t)lo=mid+1;
  else hi=mid;
 }
 return sections[lo-1];
}
function render(force=false){
 $("elapsed").textContent=timeText(pos);$("duration").textContent=timeText(length());$("seek").value=pos;
 if(zoom>1&&playing){const t=$("timeline"),sc=(pos/Math.max(length(),.01))*$("timelineTrack").scrollWidth; if(sc<t.scrollLeft+12||sc>t.scrollLeft+t.clientWidth-15)t.scrollLeft=sc-t.clientWidth/2}
 if(local&&harmonyResult?.sections?.length){
  const part=prefs.sections?sectionAt(harmonyResult.sections,pos):null;
  const bpm=part?.bpm??harmonyResult.tempo?.bpm,key=part?.key??harmonyResult.key?.name;
  for(const [name,value] of [["bpm",bpm?"≈ "+bpm+" BPM":"No fiable"],["key",key?"≈ "+key:"No fiable"],["mixBpm",bpm?"≈ "+bpm+" BPM":"No fiable"],["mixKey",key?"≈ "+key:"No fiable"]]){
   if($(name).textContent!==value)$(name).textContent=value;
  }
 }
 if(mixerState.screen){updateChordEditor();  return;
 }
 showStudyState();
 if(!ready())return;
 const idx=currentIndex(),chordChanged=selectedBar!==(local?chordIndexAt(pos):Math.floor(idx/4));
 if(scrubTime===null){aimScore(idx);updateScoreCursor()}
 renderChords(idx);
 if(!hasTranscript()||!inTranscript())return;
 if(force||idx!==lastRender||chordChanged){
  lastRender=idx;renderFret(idx);
  $("beatBlocks").querySelectorAll(".beat").forEach((el,i)=>el.classList.toggle("past",local?(i+1)/32<=pos/Math.max(.01,length()):i<=idx));
 }
 redrawNotation(idx);
}
function savePrefs(){try{localStorage.setItem("armonia-panels",JSON.stringify(prefs))}catch{}}
function applyPin(){
 const pinned=prefs.pinProgression!==false;
 $("progressionPanel").classList.toggle("unpinned",!pinned);
 $("pinProgression").setAttribute("aria-pressed",String(pinned));
 $("pinProgression").title=pinned?"Liberar progresión":"Mantener la progresión visible al desplazarte";
 $("pinProgression").setAttribute("aria-label",pinned?"Liberar progresión":"Fijar progresión");
 $("pinText").textContent=pinned?"Fija":"Fijar";
 $("pinPreference").checked=pinned;
}
function setPin(pinned){prefs.pinProgression=pinned;savePrefs();applyPin()}
function applyPanels(){
 applyPin();$("fretLegend").hidden=prefs.fretLegend===false;
 const availability={progressionPanel:!local||!!harmonyResult,scorePanel:hasTranscript(),fretPanel:hasTranscript(),tabPanel:hasTranscript()};
 panelList.forEach(([id,n,d])=>{$(id).hidden=!availability[id]||!(prefs[id]??d)});
 showStudyState();$("localNotice").hidden=!local||studyKind==="score";$("mixerPanel").hidden=local&&studyKind==="score";
 $("practiceToolbar").hidden=$("scorePanel").hidden&&$("fretPanel").hidden&&$("tabPanel").hidden;
 $("practiceFretControls").hidden=$("fretPanel").hidden;
 $("harmonic").disabled=local&&!harmonyResult;$("melodic").disabled=!hasTranscript();
 $("position").querySelector('option[value="estimate"]').disabled=local;
 document.querySelector(".music-area").classList.toggle("paired",!$("scorePanel").hidden&&!$("fretPanel").hidden);
 $("panelChoices").innerHTML=panelList.map(([id,n,d])=>'<label class="choice">'+n+'<input type="checkbox" data-panel="'+id+'" '+((prefs[id]??d)?"checked":"")+'></label>').join("");
 $("panelChoices").querySelectorAll("input").forEach(e=>e.onchange=()=>{prefs[e.dataset.panel]=e.checked;savePrefs();applyPanels();render(true)});
}
function setLoop(v){loop=v;$("loop").setAttribute("aria-pressed",String(v));$("loopSettings").hidden=!v;if(v&&(pos<loopA||pos>=loopB))seek(loopA)}
function setMode(m){mode=m;["harmonic","melodic"].forEach(id=>{$(id).classList.toggle("active",id===m);$(id).setAttribute("aria-pressed",String(id===m))});render(true)}
function setSource(isLocal){
 cancelRunning(false);clearMixer();analysis=null;harmonyResult=null;analysisEvents=[];selectedClip=null;rangeCache.clear();fingerCache.clear();
 local=isLocal;pause();pos=0;aimScore(0,true);lastRender=-1;selectedBar=-1;loopA=0;loopB=length();
 $("seek").max=length();$("aTime").textContent=timeText(loopA);$("bTime").textContent=timeText(loopB);
 $("sourceTag").textContent=local?"ARCHIVO DE AUDIO LOCAL":"EJERCICIO ORIGINAL · DEMOSTRACIÓN";
 $("sourceInfo").textContent=local?"Reproducción y análisis locales.":"Una frase con dominantes, tensiones y resolución.";
 $("demoBtn").hidden=!local;
 if(!local){$("trackTitle").textContent="Entre acordes";$("bpm").textContent="100 BPM";$("key").textContent="C mayor";$("meter").textContent="4/4"}else{$("bpm").textContent="Sin analizar";$("key").textContent="—";$("meter").textContent="—"}
 $("beatBlocks").innerHTML=Array(32).fill('<span class="beat"></span>').join("");
 if(!local)setMode("harmonic");applyPanels();renderTracks();render(true);
}
$("play").onclick=$("floatPlay").onclick=$("scorePlay").onclick=togglePlay;
$("back").onclick=$("scoreBack").onclick=()=>jumpEvent(-1);$("next").onclick=$("scoreNext").onclick=()=>jumpEvent(1);
$("seek").oninput=e=>seek(+e.target.value);
$("speed").onchange=()=>{rate=+$("speed").value;localAudio.playbackRate=rate;$("mixSpeed").value=String(rate);mixApplyVolumes();stopVoices();lastBeat=-1};
$("zoom").oninput=()=>{zoom=+$("zoom").value;$("timelineTrack").style.width=zoom*100+"%";$("timeline").scrollLeft=Math.max(0,(pos/Math.max(.01,length()))*$("timelineTrack").scrollWidth-$("timeline").clientWidth/2)};
$("loop").onclick=()=>setLoop(!loop);
$("markA").onclick=()=>{loopA=Math.min(pos,Math.max(0,loopB-.1));$("aTime").textContent=timeText(loopA)};
$("markB").onclick=()=>{loopB=Math.max(pos,Math.min(length(),loopA+.1));$("bTime").textContent=timeText(loopB)};
$("harmonic").onclick=()=>setMode("harmonic");$("melodic").onclick=()=>setMode("melodic");
$("position").onchange=()=>{$("fixedLabel").hidden=$("position").value!=="fixed";$("positionHint").hidden=$("position").value!=="estimate";render(true)};
const fixedControl=createRange($("fixedRange"),{min:0,max:12,step:1,lo:fixedStart,hi:fixedEnd,minSpan:1,format:String,change:(a,b)=>{fixedStart=a;fixedEnd=b;$("fixedValue").textContent=a+"–"+b;rangeCache.clear();fingerCache.clear();render(true)}});
const clipControl=createRange($("clipRange"),{min:0,max:120,step:.5,lo:0,hi:60,maxSpan:120,minSpan:.5,format:shortTime,short:shortTime,change:(a,b)=>{clipStart=a;clipEnd=b;showClipLabels();scheduleStudy();}});
$("pinProgression").onclick=()=>setPin(prefs.pinProgression===false);
$("pinPreference").onchange=()=>setPin($("pinPreference").checked);
function toggleMenu(v){$("mainMenu").hidden=!v;$("menuBtn").setAttribute("aria-expanded",String(v))}
$("menuBtn").onclick=()=>toggleMenu($("mainMenu").hidden);
document.addEventListener("click",e=>{if(!e.target.closest(".brand-menu-wrap"))toggleMenu(false)});
$("settingsBtn").onclick=()=>{toggleMenu(false);$("settingsDialog").showModal()};
$("importBtn").onclick=()=>{toggleMenu(false);$("importDialog").showModal()};
$("sectionPreference").checked=!!prefs.sections;
$("sectionPreference").onchange=()=>{prefs.sections=$("sectionPreference").checked;savePrefs();render(true)};
$("soundPreference").checked=prefs.noteSound!==false;
$("legendPreference").checked=prefs.fretLegend!==false;
$("legendPreference").onchange=()=>{prefs.fretLegend=$("legendPreference").checked;savePrefs();applyPanels()};
$("studiesBtn").onclick=()=>{toggleMenu(false);$("studiesDialog").showModal();refreshStudies()};
let installPrompt=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;$("nativeInstall").hidden=false});
window.addEventListener("appinstalled",()=>{installPrompt=null;$("nativeInstall").hidden=true;$("installStatus").textContent="Guitar-tion está instalada."});
$("installBtn").onclick=()=>{toggleMenu(false);$("installDialog").showModal();if(window.matchMedia("(display-mode: standalone)").matches)$("installStatus").textContent="Ya estás usando Guitar-tion como aplicación instalada."};
$("nativeInstall").onclick=async()=>{if(installPrompt){try{await installPrompt.prompt();const result=await installPrompt.userChoice;$("installStatus").textContent=result.outcome==="accepted"?"Instalación aceptada.":"Puedes instalarla luego desde Chrome."}catch{}finally{installPrompt=null;$("nativeInstall").hidden=true}}};

$("soundPreference").onchange=()=>{prefs.noteSound=$("soundPreference").checked;savePrefs()};
let previewNode=null;
async function previewNote(m){
 if(prefs.noteSound===false)return;
 try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();await audioCtx.resume();
 const f=440*2**((m-69)/12),sr=audioCtx.sampleRate,buffer=audioCtx.createBuffer(1,Math.floor(sr*.85),sr),a=buffer.getChannelData(0);
 // Original synthesized plucked, nylon-like sound, no recordings or sample service.
 for(let i=0;i<a.length;i++){const t=i/sr,at=Math.min(1,t/.003),fund=Math.sin(2*Math.PI*f*t);let v=fund*Math.exp(-t*4.1);for(let h=2;h<=6;h++)v+=Math.sin(2*Math.PI*f*h*t)*Math.exp(-t*(4+h*2))/(h*h*.74);a[i]=v*.25*at*Math.min(1,(a.length-i)/(sr*.025))}
 try{previewNode?.stop()}catch{}const n=audioCtx.createBufferSource();n.buffer=buffer;n.connect(audioCtx.destination);n.start();previewNode=n;n.onended=()=>{n.disconnect();if(previewNode===n)previewNode=null};
 }catch{$("eventDetail").textContent="No se pudo iniciar el sonido en este navegador."}
}
$("fretboard").addEventListener("click",e=>{const n=e.target.closest("[data-midi]");if(n)previewNote(+n.dataset.midi)});
document.querySelectorAll("[data-close]").forEach(e=>e.onclick=()=>$(e.dataset.close).close());
function showClipLabels(){
 $("clipFrom").textContent="Inicio "+shortTime(clipStart);
 $("clipTo").textContent="Fin "+shortTime(clipEnd);
 $("clipTotal").textContent="Total "+shortTime(fileDuration);
 $("clipLength").textContent=shortTime(clipEnd-clipStart)+" / 2:00";
}
function updatePlayWindow(a,b){
 pause();playStart=a;playEnd=b;pos=0;loopA=0;loopB=length();
 $("seek").max=length();$("aTime").textContent=timeText(0);$("bTime").textContent=timeText(loopB);
 if(Number.isFinite(localAudio.duration)){try{localAudio.currentTime=playStart;syncStemPositions(true)}catch{}}
 render(true);
}
function chooseClip(start,span=defaultClip){
 if(!local||!fileDuration)return;span=clamp(span,.5,Math.min(maxClip,fileDuration));clipStart=clamp(start,0,Math.max(0,fileDuration-.5));clipEnd=Math.min(fileDuration,clipStart+span);clipControl.set(clipStart,clipEnd,false);showClipLabels();scheduleStudy();
}
$("clipHere").onclick=()=>chooseClip(pos,clipEnd-clipStart||defaultClip);
$("clipNext").onclick=()=>chooseClip(clipEnd,clipEnd-clipStart||defaultClip);
function loadAudio(file,options={}){
 if(!file)return;
 if(file.size>fileLimit){$("importStatus").textContent="El archivo supera 40 MB. Elige una copia más ligera (MP3 o WAV).";return}
 if(!file.size){$("importStatus").textContent="El archivo está vacío. Elige otro audio.";return}
 saveStudy();++studyLoadEpoch;const token=++loadingFile;pause();if(trackURL)URL.revokeObjectURL(trackURL);
 const restored=options.restore;studyId=restored?.id||uid();studyCreated=restored?.created||Date.now();studyTitle=restored?.title||options.title||file.name.replace(/\.[^.]+$/,"");studyKind=restored?.kind||(options.scoreResult?"score":"audio");studyDocument=options.document||null;scorePage=restored?.scorePage||options.scorePage||1;scoreNotes=restored?.scoreNotes||options.scoreNotes||null;guitarWritten=restored?.guitarWritten??options.guitarWritten??true;needsFileSave=!restored;restoring=true;saveStatus(restored?"Abriendo estudio…":"Preparando estudio…");
 trackURL=URL.createObjectURL(file);activeFile=file;playStart=playEnd=fileDuration=0;selectedClip=null;
 setSource(true);$("openOriginalScore").hidden=true;$("trackTitle").textContent=studyTitle;$("analysisStatus").textContent="Leyendo archivo…";$("clipEditor").hidden=true;$("analysisSummary").textContent="Preparando análisis de toda la canción.";
 $("importDialog").close();$("upload").value="";$("importStatus").textContent="MP3, WAV y otros formatos compatibles · hasta 40 MB y 10 min por archivo.";
 let done=false;
 function prepare(duration){
  if(token!==loadingFile||done)return;done=true;
  if(!Number.isFinite(duration)||duration<(studyKind==="score"?.05:.5)){restoring=false;$("analysisStatus").textContent="El audio no tiene una duración válida.";saveStatus("No guardado");return}
  fileDuration=duration;clipStart=clamp(restored?.clipStart??0,0,Math.max(0,duration-.5));clipEnd=clamp(restored?.clipEnd??Math.min(duration,defaultClip),clipStart+.5,Math.min(duration,clipStart+maxClip));clipControl.setBounds(0,duration,clipStart,clipEnd);showClipLabels();
  $("clipEditor").hidden=studyKind==="score";$("analysisStatus").textContent="Archivo recibido";$("analysisSummary").textContent="El análisis armónico cubre toda la grabación. El audio no sale de tu dispositivo.";
  updatePlayWindow(0,duration);
  selectedClip=restored?.selectedClip||(options.scoreResult?{start:0,end:duration}:null);
  const oldResult=restored?.analysis||options.scoreResult;
  if(oldResult||restored?.harmonyResult){
   const oldHarmony=restored?.harmonyResult||(oldResult?.mode==="mix"?oldResult:null);
   // Never label legacy fragment-only harmony as full-song analysis.
   if(oldHarmony?.fullSong&&(oldHarmony.engineVersion===82||oldHarmony.edits?.length)&&Math.abs(oldHarmony.duration-duration)<1)harmonyResult=oldHarmony;
   if(oldResult?.mode==="melody"){$("voices").value=oldResult.polyphonic?"poly":"melody";analysis=oldResult;refreshEventTimeline();finishAnalysis(oldResult,analysisRun,selectedClip)}
   else if(harmonyResult)finishAnalysis(harmonyResult,analysisRun);
  }
  if(studyKind==="score"&&analysis)showScoreStudy(analysis);
  if(restored?.practice){const p=restored.practice;rate=p.rate||1;$("speed").value=String(rate);localAudio.playbackRate=rate;zoom=p.zoom||1;$("zoom").value=zoom;$("timelineTrack").style.width=zoom*100+"%";fixedStart=p.fixedStart??3;fixedEnd=p.fixedEnd??9;fixedControl.set(fixedStart,fixedEnd,false);$("fixedValue").textContent=fixedStart+"–"+fixedEnd;$("position").value=p.position||"easy";$("fixedLabel").hidden=$("position").value!=="fixed";const legacyOffset=restored?.harmonyResult?.fullSong?0:(restored?.playStart||0);loopA=clamp((p.loopA??0)+legacyOffset,0,length());loopB=clamp((p.loopB??length())+legacyOffset,loopA,length());$("aTime").textContent=timeText(loopA);$("bTime").textContent=timeText(loopB);loop=!!p.loop;$("loop").setAttribute("aria-pressed",String(loop));$("loopSettings").hidden=!loop;setMode(p.mode||"harmonic");seek(clamp((p.pos||0)+legacyOffset,0,length()))}
  if(harmonyResult)$("harmonyProfile").value=harmonyResult.classic?"classic":harmonyResult.extended?"extended":"mix";
  if(restored)restoreMixer(restored.mixer,options.stems);restoring=false;saveStudy();if(studyKind==="audio"&&!harmonyResult){openMixer();startAnalysis("mix")}else{applyPanels();render(true)}
 }
 localAudio.onloadedmetadata=()=>{if(token===loadingFile)prepare(localAudio.duration)};
 localAudio.onerror=()=>{if(token===loadingFile){restoring=false;saveStatus("No guardado · archivo no compatible");$("analysisStatus").textContent="No se pudo leer este formato. Prueba MP3 o WAV."; $("analysisSummary").textContent="Prueba un MP3 estándar o un WAV PCM; el formato o archivo podría no ser compatible."}};
 localAudio.src=trackURL;localAudio.playbackRate=rate;localAudio.load();
}
$("upload").onchange=()=>loadAudio($("upload").files[0]);
$("importDialog").addEventListener("dragover",e=>{e.preventDefault();e.dataTransfer.dropEffect="copy"});
$("importDialog").addEventListener("drop",e=>{e.preventDefault();loadAudio(e.dataTransfer.files[0])});
async function loadExample(kind){try{$("importStatus").textContent="Cargando audio de ejemplo…";const r=await fetch("./sample-"+kind+".wav");if(!r.ok)throw new Error();const blob=await r.blob();loadAudio(new File([blob],kind==="mix"?"Entre acordes — mezcla.wav":"Entre acordes — melodía.wav",{type:"audio/wav"}))}catch{$("importStatus").textContent="No se pudo cargar el audio de ejemplo."}}
$("exampleAudio").onclick=()=>loadExample("mix");$("exampleMelody").onclick=()=>loadExample("melody");
$("demoBtn").onclick=()=>{saveStudy();++studyLoadEpoch;clearStudy();loadingFile++;pause();localAudio.removeAttribute("src");localAudio.load();if(trackURL)URL.revokeObjectURL(trackURL);trackURL=null;activeFile=null;selectedClip=null;$("upload").value="";setSource(false)};
function analysisProgress(p,message){
 const harmony=analysisKind==="mix";$("analysisProgress").hidden=!harmony;$("mixProgress").hidden=harmony;
 $("analysisMeter").value=p;$("analysisPercent").textContent=p+"%";$("mixProgressBar").value=p;$("mixProgressText").textContent=p+"%";
 if(harmony)$("analysisStatus").textContent=message;else mixStatus(message);
}
function cancelRunning(report=true){
 const previous=analysisKind;analysisRun++;if(analysisWorker){analysisWorker.terminate();analysisWorker=null}
 analysisBusy=false;analysisKind=null;$("harmonyProfile").disabled=false;$("mixProgress").hidden=true;$("analysisProgress").hidden=true;$("cancelAnalysis").hidden=true;$("runAnalysis").disabled=false;clipControl.disable(false);$("mixTranscribe").disabled=local&&(!harmonyResult||studyKind==="score");
 if(previous==="layers"||previous==="mix"||previous==="melody"){renderTracks();if(report)saveStudy()}
 if(report){if(previous==="layers")mixStatus("Separación cancelada. Conservas el audio y los acordes.");else if(previous==="mix")$("analysisStatus").textContent="Análisis cancelado. Vuelve a intentarlo.";else mixStatus("Transcripción cancelada. Se conserva el fragmento anterior.")}
}
function finishAnalysis(result,id,clip=null){
 if(id!==analysisRun||!local)return;
 analysisWorker?.terminate();analysisWorker=null;const kind=result.mode;analysisBusy=false;analysisKind=null;$("harmonyProfile").disabled=false;$("mixProgress").hidden=true;$("analysisProgress").hidden=true;$("cancelAnalysis").hidden=true;$("runAnalysis").disabled=false;clipControl.disable(false);
 if(kind==="mix"){
  harmonyResult=result;$("harmonyProfile").value=result.classic?"classic":result.extended?"extended":"mix";
  if(!analysis||analysis.mode!=="melody")analysis=result;
 }else{
  analysis=result;if(clip)selectedClip={...clip};
 }
 refreshEventTimeline();rangeCache.clear();fingerCache.clear();lastRender=-1;selectedBar=-1;
 const meta=harmonyResult||result;
 $("bpm").textContent=meta.tempo?"≈ "+meta.tempo.bpm+" BPM":"No fiable";
 $("key").textContent=meta.key?"≈ "+meta.key.name:"No fiable";$("meter").textContent=meta.meter?"≈ "+meta.meter.name:"No fiable";
 for(const [a,b] of [["mixBpm","bpm"],["mixKey","key"],["mixMeter","meter"]])$(a).textContent=$(b).textContent;
 $("position").value=$("position").value==="estimate"?"easy":$("position").value;$("positionHint").hidden=true;
 if(kind==="mix"){
  const known=result.chords.reduce((sum,c)=>sum+(c.root===null?0:c.end-c.start),0),coverage=Math.round(100*known/Math.max(.01,result.duration));
  $("analysisStatus").textContent="Canción completa · "+shortTime(fileDuration)+" · "+coverage+"% con hipótesis de acorde";
  $("analysisSummary").textContent="Acordes estimados, no una transcripción exacta."+(meta.key?.certainty==="baja"?" Tonalidad ambigua: "+meta.key.name+" / "+meta.key.alternative+".":"")+(meta.meter?" Métrica tentativa.":" Métrica no fiable.");
  if(!hasTranscript())setMode("harmonic");
 }else if(studyKind==="audio"){
  const n=result.events.filter(e=>e.pitches.length).length;
  mixStatus(n+" eventos estimados · "+shortTime(selectedClip.start)+"–"+shortTime(selectedClip.end)+".");
  if(!restoring){setMode("melodic");seek(selectedClip.start)}
 }
 $("sourceInfo").textContent=studyKind==="score"?"Reproducción sintetizada · tempo elegido":harmonyResult?"Armonía de toda la canción · estimación local":"Audio local · armonía pendiente";
 applyPanels();renderTracks();aimScore(currentIndex(),true);render(true);
 if(studyKind==="score")showScoreStudy(result);else if(!restoring){if(kind==="mix"){if(mixerState.screen)renderTracks()}else closeMixer()}
 saveStudy();
}
async function startAnalysis(kind="mix",target=null){
 if(!activeFile||!local||!fileDuration||studyKind==="score")return;
 if(fileDuration>maxSourceDuration){$("analysisStatus").textContent="Esta beta analiza canciones completas de hasta 10 minutos, por memoria del celular.";mixStatus($("analysisStatus").textContent);return}
 const start=kind==="mix"?0:clipStart,end=kind==="mix"?fileDuration:clipEnd;
 if(!Number.isFinite(start)||!Number.isFinite(end)||end-start<.5||(kind==="melody"&&end-start>maxClip+.001)){mixStatus("Elige un intervalo de medio segundo a dos minutos.");return}
 if(kind==="melody"&&!harmonyResult){mixStatus("Analiza primero la canción completa.");return}
 const engine=kind==="mix"?($("harmonyProfile").value||"extended"):$("voices").value==="poly"?"poly":"melody";
 const offset=target?.offset||0;
 if(target&&(start<offset-.04||end>offset+target.duration+.25)){mixStatus("La pista elegida no cubre todo el intervalo. Selecciona un tramo dentro de esa pista.");return}
 cancelRunning(false);const id=++analysisRun,file=target?.file||activeFile;
 pause();analysisBusy=true;analysisKind=kind;$("harmonyProfile").disabled=true;$("stemUpload").disabled=true;$("mixTranscribe").disabled=true;$("runAnalysis").disabled=true;clipControl.disable(true);$("cancelAnalysis").hidden=kind!=="mix";analysisProgress(2,kind==="mix"?"Preparando canción completa…":"Preparando intervalo…");
 let ctx;
 try{
  const AC=window.AudioContext||window.webkitAudioContext,Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  if(!AC||!Offline||!window.Worker)throw new Error("Este navegador no dispone del procesamiento necesario.");
  // Decode directly at the analysis sample rate when supported, reducing the memory footprint.
  try{ctx=new AC({sampleRate:12000})}catch{ctx=new AC()}
  const data=await file.arrayBuffer();if(id!==analysisRun)return;
  const decoded=await ctx.decodeAudioData(data);if(id!==analysisRun)return;
  const from=Math.max(0,start-offset),duration=Math.min(end-offset,decoded.duration)-from;if(duration<.5)throw new Error("El intervalo es demasiado corto.");
  const sr=12000,offline=new Offline(1,Math.ceil(duration*sr),sr),source=offline.createBufferSource();source.buffer=decoded;source.connect(offline.destination);source.start(0,from,duration);
  analysisProgress(6,kind==="mix"?"Preparando audio completo…":"Preparando intervalo…");
  const mono=await offline.startRendering();if(id!==analysisRun)return;
  const samples=new Float32Array(mono.getChannelData(0));
  analysisWorker=new Worker("./analyzer.js?v=82d");
  analysisWorker.onmessage=e=>{if(id!==analysisRun)return;const m=e.data;if(m.type==="progress")analysisProgress(m.progress,m.message);else if(m.type==="result"){
   if(kind==="mix"){if(harmonyResult?.edits?.length)applyCorrections(m.result,harmonyResult.edits);m.result.fullSong=true;m.result.engineVersion=82}
   else{m.result.mode="melody";m.result.polyphonic=engine==="poly";m.result.trackName=target?.name||"Audio original";m.result.trackId=target?.id||"original"}
   finishAnalysis(m.result,id,kind==="melody"?{start,end:Math.min(end,start+m.result.duration)}:null);
   if(kind==="mix"&&m.samples)prepareLayers(m.samples)
  }else if(m.type==="error"){cancelRunning(false);if(kind==="mix")$("analysisStatus").textContent=m.message;mixStatus(m.message)}};
  analysisWorker.onerror=()=>{if(id===analysisRun){cancelRunning(false);const msg="El motor de análisis tuvo un error. Prueba WAV o MP3.";if(kind==="mix")$("analysisStatus").textContent=msg;mixStatus(msg)}};
  analysisWorker.postMessage({samples:samples.buffer,sr,mode:engine},[samples.buffer]);
 }catch(err){if(id===analysisRun){cancelRunning(false);const msg=err.message||"No se pudo analizar el archivo.";if(kind==="mix")$("analysisStatus").textContent=msg;mixStatus(msg)}}finally{try{await ctx?.close()}catch{}}
}
const chordShapes=[
 ["",[0,4,7]],["m",[0,3,7]],["dim",[0,3,6]],["aug",[0,4,8]],["sus2",[0,2,7]],["sus4",[0,5,7]],
 ["6",[0,4,7,9]],["m6",[0,3,7,9]],["7",[0,4,7,10]],["maj7",[0,4,7,11]],["m7",[0,3,7,10]],["dim7",[0,3,6,9]],["m7♭5",[0,3,6,10]],
 ["add9",[0,4,7,14]],["9",[0,4,7,10,14]],["maj9",[0,4,7,11,14]],["m9",[0,3,7,10,14]],["11",[0,4,7,10,14,17]],["m11",[0,3,7,10,14,17]],["13",[0,4,7,10,21]],
 ["7♭9",[0,4,7,10,13]],["7♯9",[0,4,7,10,15]],["7♭5",[0,4,6,10]],["7♯5",[0,4,8,10]]
];
function manualChord(start,end,root,index,bass){
 const [suffix,intervals]=chordShapes[index],name=names[root]+suffix;
 return {start,end,root,name,displayName:name+(bass>=0&&bass!==root?"/"+names[bass]:""),bass:bass<0?root:bass,
  tones:intervals.map(v=>v%12),extensions:intervals.filter(v=>v>11).map(v=>v%12),ninth:intervals.includes(14),manual:true,certainty:"manual"};
}
function applyCorrections(result,edits){
 const original=result.originalChords||result.chords;
 result.originalChords=original;
 result.edits=edits;
 // Rebuild from the original intervals so undo also restores split segments.
 let list=original;
 for(const edit of edits){
  const a=edit.start,b=Math.min(result.duration,edit.end);
  if(b<=a)continue;
  const left=[],right=[];
  for(const c of list){
   if(c.start<a)left.push(c.end<=a?c:{...c,end:a});
   if(c.end>b)right.push(c.start>=b?c:{...c,start:b});
  }
  list=[...left,{...edit,end:b},...right];
 }
 result.chords=list;
}
function updateChordEditor(){
  const c=harmonyResult?.chords[chordIndexAt(pos)];
  $("editChord").disabled=analysisBusy||!c;
  const label=c?"Corregir acorde · "+(c.displayName||c.name):"Corregir acorde";
  if($("editChord").textContent!==label)$("editChord").textContent=label;
}
let editingChord=null;
$("editChord").onclick=()=>{
 if(analysisBusy||!harmonyResult)return;
 pause();
 const c=harmonyResult.chords[chordIndexAt(pos)];if(!c)return;
 editingChord=c;
 $("editTimes").textContent=(c.displayName||c.name)+" · "+timeText(c.start)+" – "+timeText(c.end);
 $("editRoot").innerHTML=names.map((n,i)=>'<option value="'+i+'">'+n+'</option>').join("");
 $("editBass").innerHTML='<option value="-1">Fundamental</option>'+$("editRoot").innerHTML;
 $("editShape").innerHTML=chordShapes.map(([s],i)=>'<option value="'+i+'">'+(s||"Mayor")+'</option>').join("");
 $("editRoot").value=String(c.root??0);
 $("editShape").value=String(Math.max(0,chordShapes.findIndex(([s])=>names[c.root]+s===c.name)));
 $("editBass").value=String(c.bass===c.root?-1:c.bass??-1);
 $("undoChord").hidden=!c.manual;
 $("chordDialog").showModal();
};
function saveChordEdit(undo){
 const c=editingChord;if(!c||!harmonyResult||!harmonyResult.chords.includes(c))return;
 const edits=(harmonyResult.edits||[]).filter(e=>e.start!==c.start);
 if(!undo)edits.push(manualChord(c.start,c.end,+$("editRoot").value,+$("editShape").value,+$("editBass").value));
 applyCorrections(harmonyResult,edits);
 if(analysis?.mode==="mix")analysis=harmonyResult;
 selectedBar=-1;lastRender=-1;rangeCache.clear();fingerCache.clear();refreshEventTimeline();
 $("chordDialog").close();editingChord=null;render(true);saveStudy();
}
$("saveChord").onclick=()=>saveChordEdit(false);
$("undoChord").onclick=()=>saveChordEdit(true);

$("runAnalysis").onclick=()=>startAnalysis("mix");$("cancelAnalysis").onclick=()=>cancelRunning(true);
// Horizontal finger/mouse dragging scrubs the score; vertical gestures still scroll the page.
function attachScrub(canvas){
 let drag=null;
 canvas.addEventListener("pointerdown",e=>{if(!hasTranscript()||!inTranscript()||!eventCount()||e.button>0)return;drag={x:e.clientX,y:e.clientY,base:pos,playing,moved:false,id:e.pointerId}});
 canvas.addEventListener("pointermove",e=>{
  if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved){if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){drag=null;return}if(Math.abs(dx)<8)return;drag.moved=true;pause();try{canvas.setPointerCapture(e.pointerId)}catch{}canvas.classList.add("scrubbing")}
  const step=Math.max(38,Math.min(62,canvas.getBoundingClientRect().width/7));
  scrubTime=clamp(drag.base-dx/step*unitBeat(),local&&studyKind!=="score"?selectedClip.start:0,local&&studyKind!=="score"?selectedClip.end:length());seek(scrubTime);
 });
 const end=e=>{if(!drag||e.pointerId!==drag.id)return;const wasPlaying=drag.playing,moved=drag.moved;drag=null;canvas.classList.remove("scrubbing");if(moved){scrubTime=null;aimScore(currentIndex(),true);render(true);if(wasPlaying&&e.type!=="pointercancel")togglePlay()}};
 canvas.addEventListener("pointerup",end);canvas.addEventListener("pointercancel",end);
}
attachScrub($("scoreCanvas"));attachScrub($("tabCanvas"));
localAudio.onended=()=>{if(local){pos=length();pause();render(true)}};
new IntersectionObserver(entries=>{mainVisible=entries[0].isIntersecting;playIcons()},{threshold:.12}).observe($("transport"));
window.addEventListener("resize",()=>render(true));
landscape.addEventListener?.("change",()=>requestAnimationFrame(()=>render(true)));
document.addEventListener("visibilitychange",()=>{if(document.hidden){if(!local)pause();saveStudy()}});
window.addEventListener("pagehide",()=>saveStudy());
document.addEventListener("change",scheduleStudy);
for(const id of ["markA","markB","loop","harmonic","melodic","fixedRange","clipRange"])$(id).addEventListener("pointerup",scheduleStudy);
setInterval(()=>{if(playing&&studyId)saveStudy()},5000);
initMixer();setSource(false);playIcons();requestAnimationFrame(frame);document.fonts?.load("30px GuitarMusic").then(()=>render(true)).catch(()=>{});
try{const id=localStorage.getItem("guitartion-last-study");if(id)openStudy(id)}catch{}
if("serviceWorker" in navigator)navigator.serviceWorker.register("./sw.js",{updateViaCache:"none"}).catch(()=>{});
