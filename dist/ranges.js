/* Two handles and moveable center. Native pointer and keyboard controls. */
"use strict";
function createRange(root,opts){
 let min=opts.min,max=opts.max,step=opts.step,lo=opts.lo,hi=opts.hi,maxSpan=opts.maxSpan??Infinity,minSpan=opts.minSpan??step,drag=null;
 root.innerHTML='<div class="dual-rail"><div class="dual-fill" role="slider" tabindex="0" aria-label="Desplazar región completa"></div><button class="dual-handle left" type="button" role="slider" aria-label="Inicio del intervalo"></button><button class="dual-handle right" type="button" role="slider" aria-label="Fin del intervalo"></button></div>';
 const rail=root.firstElementChild,fill=rail.firstElementChild,left=fill.nextElementSibling,right=left.nextElementSibling;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),snap=v=>Math.round(v/step)*step,pct=v=>100*(v-min)/Math.max(.0001,max-min);
 function paint(){
  const x=pct(lo),y=pct(hi);left.style.left=x+"%";right.style.left=y+"%";fill.style.left=x+"%";fill.style.width=(y-x)+"%";
  left.textContent=opts.short?.(lo)??String(lo);right.textContent=opts.short?.(hi)??String(hi);
  for(const [element,val,a,b] of [[left,lo,min,hi-minSpan],[right,hi,lo+minSpan,max],[fill,lo,min,max-(hi-lo)]]){
   element.setAttribute("aria-valuemin",String(a));element.setAttribute("aria-valuemax",String(b));element.setAttribute("aria-valuenow",String(val));element.setAttribute("aria-valuetext",element===fill?opts.format(lo)+" a "+opts.format(hi):opts.format(val))
  }
 }
 function set(a,b,notify=true){lo=clamp(a,min,max);hi=clamp(b,lo,max);paint();if(notify)opts.change(lo,hi)}
 function move(kind,delta,a,b){if(kind==="left")set(clamp(snap(a+delta),Math.max(min,b-maxSpan),Math.max(min,b-minSpan)),b);else if(kind==="right")set(a,clamp(snap(b+delta),Math.min(max,a+minSpan),Math.min(max,a+maxSpan)));else{const d=clamp(snap(delta),min-a,max-b);set(a+d,b+d)}}
 for(const [e,kind] of [[left,"left"],[right,"right"],[fill,"center"]]){
  e.onpointerdown=event=>{if(root.classList.contains("disabled"))return;event.preventDefault();drag={id:event.pointerId,kind,x:event.clientX,a:lo,b:hi};try{root.setPointerCapture(event.pointerId)}catch{}};
  e.onkeydown=event=>{if(root.classList.contains("disabled"))return;const d=event.key==="ArrowRight"||event.key==="ArrowUp"?step:event.key==="ArrowLeft"||event.key==="ArrowDown"?-step:0;if(d){event.preventDefault();move(kind,d,lo,hi)}};
 }
 root.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;const delta=(e.clientX-drag.x)/Math.max(1,rail.clientWidth)*(max-min);move(drag.kind,delta,drag.a,drag.b)};
 root.onpointerup=root.onpointercancel=e=>{if(drag?.id===e.pointerId){drag=null;opts.end?.(lo,hi)}};
 paint();
 return {setBounds(a,b,l,h){min=a;max=b;set(l,h,false)},set,disable(v){root.classList.toggle("disabled",v);for(const el of [left,right,fill]){el.setAttribute("aria-disabled",String(v));el.tabIndex=v?-1:0}}};
}
