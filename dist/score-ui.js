"use strict";
(function(){
 const by=id=>document.getElementById(id),canvas=by("scorePreview"),ctx=canvas.getContext("2d"),original=document.createElement("canvas"),originalCtx=original.getContext("2d");
 let doc=null,source=null,page=1,rotation=0,notes=[],revision=0,ready=false;
 const labelMidi=m=>["C","C♯","D","E♭","E","F","F♯","G","A♭","A","B♭","B"][m%12]+(Math.floor(m/12)-1);
 function status(t){by("omrStatus").textContent=t}
 function reset(){notes=[];ready=false;if(doc)doc.destroy().catch(()=>{});by("scoreReview").hidden=true;by("scorePreviewWrap").hidden=true;by("scorePager").hidden=true;doc=null;source=null;page=1;rotation=0}
 function draw(){
  canvas.width=original.width;canvas.height=original.height;ctx.drawImage(original,0,0);
  for(let i=0;i<notes.length;i++){const n=notes[i];if(!Number.isFinite(n.x))continue;const r=Math.max(9,Math.min(18,canvas.width*.012));ctx.strokeStyle="#228250";ctx.lineWidth=2.5;ctx.beginPath();ctx.ellipse(n.x,n.y,r*1.16,r*.8,0,0,Math.PI*2);ctx.stroke();ctx.fillStyle="#205b3e";ctx.font="bold "+Math.max(11,r*.9)+"px system-ui";ctx.fillText(String(i+1),n.x-r,n.y-r-3)}
 }
 async function renderPage(token=revision){
  const pg=await doc.getPage(page);if(token!==revision)return;
  const base=pg.getViewport({scale:1,rotation:(pg.rotate+rotation)%360}),scale=Math.min(2.8,2000/Math.max(base.width,base.height)),view=pg.getViewport({scale,rotation:(pg.rotate+rotation)%360});
  original.width=Math.ceil(view.width);original.height=Math.ceil(view.height);
  await pg.render({canvas:original,canvasContext:originalCtx,viewport:view}).promise;if(token!==revision)return;
  by("pageNumber").textContent=page+" / "+doc.numPages;by("pagePrev").disabled=page<=1;by("pageNext").disabled=page>=doc.numPages;notes=[];by("scoreReview").hidden=true;draw();by("scorePreviewWrap").hidden=false;by("scorePager").hidden=false;ready=true;status("Página lista. Toca Detectar notas.");
 }
 async function readFile(file){
  if(!file)return;if(file.size>25*1024*1024){status("El archivo supera 25 MB.");return}
  const token=++revision;reset();source=file;status("Abriendo partitura…");
  try{
   if(file.type==="application/pdf"||/\.pdf$/i.test(file.name)){
    const pdf=await import("./pdf/pdf.min.mjs");pdf.GlobalWorkerOptions.workerSrc=new URL("./pdf/pdf.worker.min.mjs",location.href).href;
    const data=new Uint8Array(await file.arrayBuffer());
    const task=pdf.getDocument({data,cMapUrl:new URL("./pdf/cmaps/",location.href).href,cMapPacked:true,standardFontDataUrl:new URL("./pdf/standard_fonts/",location.href).href,wasmUrl:new URL("./pdf/wasm/",location.href).href,iccUrl:new URL("./pdf/iccs/",location.href).href,isEvalSupported:false});
    const document=await task.promise;if(token!==revision){document.destroy();return}doc=document;await renderPage(token);
   }else{
    const url=URL.createObjectURL(file);try{
     const img=new Image();await new Promise((res,rej)=>{img.onload=res;img.onerror=rej;img.src=url});if(token!==revision)return;
     const scale=Math.min(1,2000/Math.max(img.naturalWidth,img.naturalHeight));original.width=Math.round(img.naturalWidth*scale);original.height=Math.round(img.naturalHeight*scale);originalCtx.fillStyle="#fff";originalCtx.fillRect(0,0,original.width,original.height);originalCtx.drawImage(img,0,0,original.width,original.height);
    }finally{URL.revokeObjectURL(url)}
    draw();ready=true;by("scorePreviewWrap").hidden=false;status("Imagen lista. Toca Detectar notas.");
   }
  }catch(err){if(token===revision)status("No se pudo abrir la partitura. Prueba JPG, PNG o un PDF sin contraseña. "+(err?.message||""))}
 }
 function review(){
  by("scoreReview").hidden=false;by("noteReviewList").replaceChildren();
  notes.forEach((n,i)=>{
   const row=document.createElement("div");row.className="note-review-row";
   const num=document.createElement("span");num.textContent=String(i+1);num.className="review-index";
   const select=document.createElement("select");select.setAttribute("aria-label","Nota "+(i+1));for(let p=48;p<=88;p++){const o=new Option(labelMidi(p),String(p));o.selected=p===n.midi;select.add(o)}select.onchange=()=>{n.midi=+select.value};
   const dur=document.createElement("select");dur.setAttribute("aria-label","Duración de nota "+(i+1));for(const [value,name] of [[.25,"Semicorchea"],[.5,"Corchea"],[1,"Negra"],[1.5,"Negra con puntillo"],[2,"Blanca"],[3,"Blanca con puntillo"],[4,"Redonda"]]){const o=new Option(name,String(value));o.selected=value===n.beats;dur.add(o)}dur.onchange=()=>{n.beats=+dur.value};
   const del=document.createElement("button");del.type="button";del.className="subtle note-remove";del.textContent="×";del.setAttribute("aria-label","Quitar nota "+(i+1));del.onclick=()=>{notes.splice(i,1);review();if(ready)draw()};
   row.append(num,select,dur,del);by("noteReviewList").append(row)
  });
  by("applyScore").disabled=!notes.length;
 }
 function detect(){
  if(!ready)return;
  try{
   status("Reconociendo pentagramas y notas…");const data=originalCtx.getImageData(0,0,original.width,original.height).data,gray=new Uint8Array(data.length/4);
   for(let i=0;i<gray.length;i++)gray[i]=Math.round(.299*data[i*4]+.587*data[i*4+1]+.114*data[i*4+2]);
   const result=GuitarOMR.recognize(gray,original.width,original.height);notes=result.notes;draw();review();status(result.staffs.length+" pentagrama(s) · "+notes.length+" notas candidatas. Confirma altura, alteraciones y duración antes de abrir.");
  }catch(err){notes=[];draw();review();status(err.message+" También puedes añadir notas manualmente.");}
 }
 by("scoreImportBtn").onclick=()=>{toggleMenu(false);by("scoreImportDialog").showModal()};
 by("openOriginalScore").onclick=async()=>{if(!studyDocument)return;by("scoreImportDialog").showModal();await readFile(studyDocument);if(doc&&scorePage>1&&scorePage<=doc.numPages){page=scorePage;await renderPage(++revision)}};
 by("scoreFile").onchange=e=>readFile(e.target.files[0]);by("scoreCamera").onchange=e=>readFile(e.target.files[0]);
 by("scoreExample").onclick=async()=>{const r=await fetch("./sample-score.png");readFile(new File([await r.blob()],"Ejercicio de lectura.png",{type:"image/png"}))};
 by("detectScore").onclick=detect;
 by("rotateScore").onclick=async()=>{if(!ready)return;rotation=(rotation+90)%360;if(doc){await renderPage();return}const temp=document.createElement("canvas");temp.width=original.width;temp.height=original.height;temp.getContext("2d").drawImage(original,0,0);original.width=temp.height;original.height=temp.width;originalCtx.translate(original.width,0);originalCtx.rotate(Math.PI/2);originalCtx.drawImage(temp,0,0);originalCtx.setTransform(1,0,0,1,0,0);notes=[];draw();by("scoreReview").hidden=true;status("Imagen girada. Toca Detectar notas.")};
 by("pagePrev").onclick=async()=>{if(doc&&page>1){page--;await renderPage(++revision)}};by("pageNext").onclick=async()=>{if(doc&&page<doc.numPages){page++;await renderPage(++revision)}};
 by("addScoreNote").onclick=()=>{notes.push({midi:notes.at(-1)?.midi||64,beats:1});review()};
 by("applyScore").onclick=()=>{
  if(!notes.length)return;const bpm=Math.max(40,Math.min(240,+by("scoreBpm").value||100));
  try{const generated=GuitarOMR.makeAudio(notes,bpm,by("guitarWritten").checked),name=(source?.name||"Partitura").replace(/\.[^.]+$/,""),file=new File([generated.bytes],name+".wav",{type:"audio/wav"});
   const result={mode:"melody",duration:generated.duration,tempo:{bpm,certainty:"manual"},key:null,meter:null,chords:[],events:generated.events};
   by("scoreImportDialog").close();loadAudio(file,{scoreResult:result,title:name,document:source,scorePage:page,scoreNotes:notes.map(n=>({midi:n.midi,beats:n.beats})),guitarWritten:by("guitarWritten").checked});
  }catch(err){status(err.message)}
 };
})();
