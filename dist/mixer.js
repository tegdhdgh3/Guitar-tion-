"use strict";
// Practice estimates, never presented as isolated instruments.
function prepareLayers(samples){
 if(!local||analysisBusy||mixerState.loading)return;
 const old=mixerState.tracks.filter(t=>t.generated);
 const upgrade=old.some(t=>t.modelVersion!==82);
 if(mixerState.tracks.length&&!upgrade)return;
 const id=++analysisRun;
 analysisKind="layers";analysisBusy=true;renderTracks();$("runAnalysis").disabled=true;
 analysisProgress(2,"Preparando separación local con IA…");
 function fail(){
  if(id!==analysisRun)return;
  cancelRunning(false);renderTracks();mixStatus("No se pudieron separar las capas. Se conservan el audio y los acordes.");saveStudy()
 }
 try{
  analysisWorker=new Worker("./analyzer.js?v=82b");
  analysisWorker.onerror=fail;
  analysisWorker.onmessage=({data:m})=>{
   if(id!==analysisRun)return;
   if(m.type==="progress"){analysisProgress(m.progress,m.message);return}
   if(m.type!=="layers"||m.layers.length!==4)return fail();
   const tracks=[];
   try{
    ["Acompañamiento","Bajo estimado","Percusión estimada","Melodía estimada"].forEach((name,i)=>{
     const previous=old.find(t=>t.name===name||(i===0&&t.name==="Parte tonal"));
     if(upgrade&&!previous&&i!==3)return;
     const file=new File([m.layers[i]],name+".wav",{type:"audio/wav"});
     tracks.push(newStem(file,{id:previous?.id||uid(),name,duration:m.duration,offset:0,scope:"full",generated:true,modelVersion:82,
      volume:previous?.volume??1,muted:previous?.muted??false,solo:previous?.solo??false,color:mixPalette[i]}))
    });
   }catch{for(const t of tracks)URL.revokeObjectURL(t.url);return fail()}
   if(upgrade&&old.some(t=>!mixerState.tracks.includes(t))){for(const t of tracks)URL.revokeObjectURL(t.url);return fail()}
   cancelRunning(false);
   for(const t of old){t.audio.pause();t.audio.removeAttribute("src");t.audio.load();URL.revokeObjectURL(t.url)}
   mixerState.tracks=[...tracks,...mixerState.tracks.filter(t=>!t.generated)];needsFileSave=true;
   if(upgrade){setMixSource(mixerState.source);mixStatus("Capas actualizadas. Se conserva tu transcripción anterior.");saveStudy();return}
   mixerState.group="layers";
   mixerState.target=tracks[0].id;setMixSource("stems");mixStatus("Capas listas. Usa M para quitar una capa o S para escucharla sola.");saveStudy()
  };
  analysisWorker.postMessage({samples,sr:12000,mode:"layers"},[samples]);
 }catch{fail()}
}

const mixerState={tracks:[],source:"original",group:"imports",target:"original",original:{muted:false,solo:false,volume:1},screen:false,scroll:0,epoch:0,loading:false};
const mixPalette=["#4b775b","#a57d4d","#738596","#875e71","#66877d","#9b8241"];
function mixStatus(message=""){ $("mixStatus").textContent=message;$("mixStatus").hidden=!message; }
function stopStemPlayback(){for(const t of mixerState.tracks)t.audio.pause()}
function clearMixer(){mixerState.epoch++;stopStemPlayback();for(const t of mixerState.tracks){t.audio.removeAttribute("src");t.audio.load();URL.revokeObjectURL(t.url)}mixerState.tracks=[];mixerState.source="original";mixerState.target="original";mixerState.original={muted:false,solo:false,volume:1};mixerState.loading=false;localAudio.muted=false;localAudio.volume=1;mixStatus();closeMixer(false)}
function stemPosition(t){return Math.max(0,Math.min(t.duration,playStart+pos-t.offset))}
function inGroup(t){return !!t.generated===(mixerState.group==="layers")}
function coversPosition(t){if(!inGroup(t))return false;const absolute=playStart+pos;return absolute>=t.offset-.015&&absolute<t.offset+t.duration-.015}
function syncStemPositions(force=false){if(!local)return;for(const t of mixerState.tracks){if(!inGroup(t))continue;const p=stemPosition(t);if(force||Math.abs(t.audio.currentTime-p)>.18){try{t.audio.currentTime=p}catch{}}}}
function mixApplyVolumes(){
 if(!local)return;
 const active=mixerState.source==="stems"?mixerState.tracks.filter(coversPosition):[],solo=active.some(t=>t.solo&&!t.muted);
 // A clipped stem cannot silence the song outside the interval it actually covers.
 localAudio.muted=active.length>0||mixerState.original.muted;localAudio.volume=mixerState.original.volume;
 for(const t of mixerState.tracks){t.audio.muted=!active.includes(t)||t.muted||(solo&&!t.solo);t.audio.volume=t.volume;t.audio.playbackRate=rate}
}
function startOneStem(t){
 if(t.starting||!t.audio.paused||!coversPosition(t))return;
 t.starting=true;t.audio.play().catch(()=>mixStatus("No se pudo reproducir una pista. Pausa y vuelve a pulsar Play.")).finally(()=>{t.starting=false;if(!playing||mixerState.source!=="stems"||!coversPosition(t))t.audio.pause()});
}
function startStemPlayback(){
 if(!local||mixerState.source!=="stems"){stopStemPlayback();return}
 syncStemPositions(true);mixApplyVolumes();
 for(const t of mixerState.tracks)if(coversPosition(t))startOneStem(t);else t.audio.pause();
}
function mixTick(){
 if(playing&&local&&mixerState.source==="stems"){syncStemPositions(false);mixApplyVolumes();for(const t of mixerState.tracks)if(coversPosition(t))startOneStem(t);else if(!t.audio.paused)t.audio.pause()}
 if(!mixerState.screen)return;
 $("mixElapsed").textContent=timeText(pos);$("mixDuration").textContent=timeText(length());$("mixSeek").max=length();$("mixSeek").value=pos;
 const b=$("mixPlay");b.textContent=playing?"Ⅱ":"▶";b.setAttribute("aria-label",playing?"Pausar":"Reproducir");
}
function openMixer(){
 toggleMenu(false);
 if(!mixerState.screen)mixerState.scroll=window.scrollY;
 mixerState.screen=true;$("studyView").hidden=true;$("mixerScreen").hidden=false;$("floatPlay").hidden=true;
 $("mixProjectTitle").textContent=$("trackTitle").textContent;
 for(const [a,b] of [["mixBpm","bpm"],["mixKey","key"],["mixMeter","meter"]])$(a).textContent=$(b).textContent;
 $("mixSpeed").value=String(rate);renderTracks();mixTick();window.scrollTo(0,0)
}
function closeMixer(scroll=true){
 if(!mixerState.screen)return;
 mixerState.screen=false;$("studyView").hidden=false;$("mixerScreen").hidden=true;playIcons();
 requestAnimationFrame(()=>{render(true);if(scroll)window.scrollTo(0,mixerState.scroll)});
}
function setMixSource(source,group=mixerState.group){
 if(source==="stems")mixerState.group=group;
 if(source==="stems"&&!mixerState.tracks.length)return;
 mixerState.source=source;mixApplyVolumes();if(playing)startStemPlayback();else stopStemPlayback();
 renderTracks();scheduleStudy();
}
function stemDisplayName(file){return file.name.replace(/\.[^.]+$/,"").replace(/[_]+/g," ").trim()||"Pista de audio"}
function newStem(file,meta){
 const audio=new Audio(),url=URL.createObjectURL(file);audio.preload="metadata";audio.src=url;audio.load();
 return {...meta,file,audio,url}
}
function addStem(file){
 if(!file||!local||studyKind==="score")return;
 if(file.size>fileLimit||!file.size){mixStatus("Elige un archivo válido de hasta 40 MB.");return}
 if(mixerState.tracks.filter(t=>!t.generated).length>=6){mixStatus("Máximo seis pistas adicionales por estudio.");return}
 if(mixerState.loading||analysisBusy)return;
 const token=mixerState.epoch,study=studyId;
 mixerState.loading=true;$("mixTranscribe").disabled=true;$("runAnalysis").disabled=true;$("stemUpload").disabled=true;mixStatus("Leyendo pista…");
 const t=newStem(file,{id:uid(),name:stemDisplayName(file),duration:0,offset:0,volume:1,muted:false,solo:false,color:mixPalette[mixerState.tracks.length%6]});
 function reject(message){t.audio.pause();t.audio.removeAttribute("src");t.audio.load();URL.revokeObjectURL(t.url);if(token===mixerState.epoch){mixerState.loading=false;$("runAnalysis").disabled=false;$("stemUpload").disabled=false;renderTracks();mixStatus(message)}}
 let settled=false;const timer=setTimeout(()=>{if(!settled){settled=true;reject("El archivo no respondió. Prueba WAV o MP3.")}},15000);
 t.audio.onloadedmetadata=()=>{
  if(settled)return;settled=true;clearTimeout(timer);
  if(token!==mixerState.epoch||study!==studyId){reject("");return}
  const d=t.audio.duration,full=Math.abs(d-fileDuration)<=Math.max(.75,fileDuration*.005),clip=Math.abs(d-(clipEnd-clipStart))<=Math.max(.75,(clipEnd-clipStart)*.005);
  if(!Number.isFinite(d)||(!full&&!clip)){reject("La pista debe durar lo mismo que el audio original o el fragmento analizado.");return}
  t.duration=d;t.offset=full?0:clipStart;t.scope=full?"full":"clip";
  t.audio.onloadedmetadata=null;t.audio.onerror=null;
  mixerState.tracks.push(t);mixerState.loading=false;$("runAnalysis").disabled=false;$("stemUpload").disabled=false;mixerState.target=t.id;needsFileSave=true;
  setMixSource("stems","imports");mixStatus("Pista añadida y sincronizada.");saveStudy();
 };
 t.audio.onerror=()=>{if(!settled){settled=true;clearTimeout(timer);reject("No se pudo leer la pista. Prueba MP3 o WAV.")}};
 if(t.audio.readyState>=1)t.audio.onloadedmetadata();
}
function removeStem(t){
 t.audio.pause();t.audio.removeAttribute("src");t.audio.load();URL.revokeObjectURL(t.url);
 mixerState.tracks=mixerState.tracks.filter(x=>x!==t);
 if(mixerState.target===t.id)mixerState.target=mixerState.tracks[0]?.id||"original";
 if(!mixerState.tracks.some(inGroup)){mixerState.source="original";stopStemPlayback()}
 needsFileSave=true;mixApplyVolumes();renderTracks();saveStudy()
}
function mixerSnapshot(){return {source:mixerState.source,group:mixerState.group,target:mixerState.target,original:{...mixerState.original},tracks:mixerState.tracks.map(({id,name,duration,offset,scope,generated,modelVersion,volume,muted,solo,color})=>({id,name,duration,offset,scope,generated,modelVersion,volume,muted,solo,color}))}}
function mixerFiles(){return mixerState.tracks.map(t=>({id:t.id,file:t.file}))}
function restoreMixer(snapshot,files){
 if(!snapshot)return;
 const map=new Map((files||[]).map(t=>[t.id,t.file]));
 mixerState.tracks=(snapshot.tracks||[]).filter(t=>map.has(t.id)).map(t=>newStem(map.get(t.id),t));
 mixerState.group=snapshot.group||(mixerState.tracks.find(t=>t.id===snapshot.target)?.generated?"layers":"imports");
 mixerState.source=snapshot.source==="stems"&&mixerState.tracks.some(inGroup)?"stems":"original";
 mixerState.target=snapshot.target==="original"||mixerState.tracks.some(t=>t.id===snapshot.target)?snapshot.target:"original";
 mixerState.original=snapshot.original||mixerState.original;mixApplyVolumes();renderTracks()
}
function rowTrack(t,{original=false,demoIndex=null}={}){
 const row=document.createElement("div");row.className="mix-track";row.classList.toggle("is-muted",!!t.muted);
 const line=document.createElement("div");line.className="mix-track-top";
 const name=document.createElement("div");name.className="mix-track-name";const dot=document.createElement("i");dot.style.background=t.color||"#66806b";
 const title=document.createElement("strong");title.textContent=original?"Audio original":t.name;name.append(dot,title);
 const make=(txt,label,state,handler)=>{const b=document.createElement("button");b.type="button";b.className="subtle mix-track-control"+(state?" active":"");b.textContent=txt;b.setAttribute("aria-label",label);b.setAttribute("aria-pressed",String(state));b.onclick=handler;return b};
 const update=()=>{mixApplyVolumes();if(demoIndex!==null){stopVoices();lastBeat=-1}renderTracks();scheduleStudy()};
 const m=make("M","Silenciar "+title.textContent,t.muted,()=>{t.muted=!t.muted;update()});
 line.append(name,m);
 if(!original){const b=make("S","Solo "+title.textContent,t.solo,()=>{t.solo=!t.solo;if(t.solo)t.muted=false;update()});line.append(b)}
 if(original&&mixerState.tracks.length){const b=make("▶","Escuchar mezcla original",mixerState.source==="original",()=>setMixSource("original"));line.append(b)}
 if(demoIndex===null&&!original){const del=make("×","Quitar "+t.name,false,()=>removeStem(t));line.append(del)}
 const bottom=document.createElement("div");bottom.className="mix-track-bottom";const vol=document.createElement("input");vol.type="range";vol.min=0;vol.max=1;vol.step=.01;vol.value=t.volume;vol.setAttribute("aria-label","Volumen "+title.textContent);
 const val=document.createElement("span");val.textContent=Math.round(t.volume*100)+"%";
 vol.oninput=()=>{t.volume=+vol.value;val.textContent=Math.round(t.volume*100)+"%";mixApplyVolumes()};vol.onchange=scheduleStudy;bottom.append(vol,val);
 row.append(line,bottom);return row
}
function renderTracks(){
 if(typeof updateChordEditor==="function"&&mixerState.screen)updateChordEditor();
 const container=$("tracks");container.replaceChildren();
 const target=$("mixTarget");target.replaceChildren();
 const addOption=(value,label)=>{const o=document.createElement("option");o.value=value;o.textContent=label;target.append(o)};
 $("mixSourceToggle").hidden=!local||!mixerState.tracks.length;
 $("stemControls").hidden=!local||studyKind==="score";$("stemUpload").disabled=mixerState.loading||analysisBusy;
 $("mixSourceOriginal").classList.toggle("active",mixerState.source==="original");$("mixSourceOriginal").setAttribute("aria-pressed",String(mixerState.source==="original"));
 for(const [id,group] of [["mixSourceLayers","layers"],["mixSourceStems","imports"]]){
  const active=mixerState.source==="stems"&&mixerState.group===group;
  $(id).hidden=!mixerState.tracks.some(t=>!!t.generated===(group==="layers"));
  $(id).classList.toggle("active",active);$(id).setAttribute("aria-pressed",String(active));
 }
 if(!local){
  instruments.forEach((t,i)=>{container.append(rowTrack(t,{demoIndex:i}));addOption("demo-"+i,t.name)});
  target.value="demo-"+focus;$("mixTrackCount").textContent="3 pistas independientes del ejercicio";$("mixAccessInfo").textContent="3 pistas del ejercicio";
 }else{
  if(mixerState.source==="original"||!mixerState.tracks.length)container.append(rowTrack(mixerState.original,{original:true}));
  else mixerState.tracks.filter(inGroup).forEach(t=>container.append(rowTrack(t)));
  for(const t of mixerState.tracks)addOption(t.id,t.name);addOption("original","Audio original");
  target.value=mixerState.target;
  $("mixTrackCount").textContent=mixerState.tracks.length?mixerState.tracks.length+" pistas + original":"Audio original · sin pistas separadas";
  $("mixAccessInfo").textContent=mixerState.tracks.length?mixerState.tracks.length+" pistas":"Audio original · escuchar";
 }
 $("voices").hidden=$("voicesLabel").hidden=!local;
 $("mixTargetHint").textContent=!local?"Selecciona una de las voces del ejercicio.":target.value==="original"?"La mezcla puede incluir notas de varios instrumentos y armónicos.":"Transcribe el intervalo de esta pista; conserva los acordes de toda la canción.";
 const selected=mixerState.tracks.find(t=>t.id===target.value);
 if(selected?.generated&&selected.name==="Percusión estimada")$("mixTargetHint").textContent="Esta capa sirve para practicar el ritmo. Los golpes y sonidos filtrados pueden producir notas falsas en la partitura.";
 $("mixTranscribe").disabled=mixerState.loading||analysisBusy||(local&&(!harmonyResult||studyKind==="score"));
}
function initMixer(){
 $("openMixerMain").onclick=openMixer;
 $("backStudy").onclick=()=>closeMixer();
 $("mixPlay").onclick=togglePlay;$("mixBack").onclick=()=>seek(pos-5);$("mixNext").onclick=()=>seek(pos+5);
 $("mixSeek").oninput=e=>seek(+e.target.value);
 $("mixSpeed").onchange=()=>{$("speed").value=$("mixSpeed").value;$("speed").dispatchEvent(new Event("change"))};
 $("mixSourceOriginal").onclick=()=>setMixSource("original");$("mixSourceStems").onclick=()=>setMixSource("stems","imports");$("mixSourceLayers").onclick=()=>setMixSource("stems","layers");
 $("stemUpload").onchange=e=>{addStem(e.target.files[0]);e.target.value=""};
 $("mixTarget").onchange=e=>{if(!local)focus=+e.target.value.split("-")[1];else mixerState.target=e.target.value;renderTracks();scheduleStudy()};
 $("mixTranscribe").onclick=()=>{if(!local){focus=+($("mixTarget").value.split("-")[1]);render(true);closeMixer();return}
  if(!harmonyResult){mixStatus("Analiza primero toda la canción.");return}
  const target=mixerState.tracks.find(t=>t.id===$("mixTarget").value);mixerState.target=target?.id||"original";
  startAnalysis("melody",target)
 };
 $("mixCancel").onclick=()=>cancelRunning(true);
}
