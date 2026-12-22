/* Local studies: audio and source documents kept separately from small metadata snapshots. */
"use strict";
(function(root){
 let opening;
 function db(){
  if(!opening)opening=new Promise((ok,no)=>{try{const req=indexedDB.open("guitartion-studies",1);req.onupgradeneeded=()=>{const d=req.result;d.createObjectStore("studies",{keyPath:"id"});d.createObjectStore("files",{keyPath:"id"})};req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error);req.onblocked=()=>no(new Error("El almacenamiento está ocupado."))}catch(e){no(e)}});
  return opening
 }
 async function write(record,files){
  const d=await db();return new Promise((ok,no)=>{const tx=d.transaction(files?["studies","files"]:["studies"],"readwrite");tx.oncomplete=()=>ok();tx.onerror=tx.onabort=()=>no(tx.error);tx.objectStore("studies").put(record);if(files)tx.objectStore("files").put({id:record.id,...files})})
 }
 async function all(){const d=await db();return new Promise((ok,no)=>{const r=d.transaction("studies").objectStore("studies").getAll();r.onsuccess=()=>ok(r.result.sort((a,b)=>b.updated-a.updated));r.onerror=()=>no(r.error)})}
 async function get(id){const d=await db();return new Promise((ok,no)=>{const tx=d.transaction(["studies","files"]),r=tx.objectStore("studies").get(id),f=tx.objectStore("files").get(id);tx.oncomplete=()=>ok({record:r.result,files:f.result});tx.onerror=()=>no(tx.error)})}
 async function remove(id){const d=await db();return new Promise((ok,no)=>{const tx=d.transaction(["studies","files"],"readwrite");tx.objectStore("studies").delete(id);tx.objectStore("files").delete(id);tx.oncomplete=()=>ok();tx.onerror=tx.onabort=()=>no(tx.error)})}
 root.GuitarStudies={write,all,get,remove};
})(window);
