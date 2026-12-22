"use strict";
const assert=require("node:assert/strict"),http=require("node:http"),fs=require("node:fs"),path=require("node:path");
const {chromium}=require("playwright"),root=path.join(__dirname,"../dist");
const types={".html":"text/html",".js":"application/javascript",".css":"text/css",".wav":"audio/wav",".png":"image/png",".ttf":"font/ttf",".mjs":"text/javascript",".webmanifest":"application/manifest+json"};
const server=http.createServer((req,res)=>{const u=new URL(req.url,"http://localhost"),p=path.join(root,u.pathname==="/"?"index.html":u.pathname);if(!p.startsWith(root)||!fs.existsSync(p)||!fs.statSync(p).isFile()){res.writeHead(404);res.end();return}res.writeHead(200,{"Content-Type":types[path.extname(p)]||"application/octet-stream"});fs.createReadStream(p).pipe(res)});
(async()=>{
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 let browser;
 try{
  browser=await chromium.launch({executablePath:"/usr/bin/chromium",headless:true,args:["--no-sandbox","--autoplay-policy=no-user-gesture-required"]});
  const page=await browser.newPage({viewport:{width:360,height:740},isMobile:true,hasTouch:true});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.goto("http://127.0.0.1:"+server.address().port);
  await page.locator("#openMixerMain").click();
  await page.locator("#mixerScreen").waitFor({state:"visible"});
  assert.equal(await page.locator(".mix-track").count(),3);
  await page.locator("#mixPlay").click();await page.waitForTimeout(250);
  assert.equal(await page.evaluate(()=>playing),true);
  await page.locator('button[aria-label="Silenciar Bajo"]').click();assert.equal(await page.evaluate(()=>instruments[2].muted),true);
  await page.locator("#mixPlay").click();await page.locator("#backStudy").click();
  await page.locator("#studyView").waitFor({state:"visible"});
  await page.locator("#menuBtn").click();await page.locator("#settingsBtn").click();
  assert.equal(await page.locator('input[data-panel="mixerPanel"]').count(),0);await page.locator('button.primary-btn[data-close="settingsDialog"]').click();assert.equal(await page.locator("#mixerPanel").isVisible(),true);
  await page.locator("#menuBtn").click();await page.locator("#importBtn").click();await page.locator("#upload").setInputFiles(path.join(root,"sample-mix.wav"));
  await page.waitForFunction(()=>harmonyResult?.fullSong===true,null,{timeout:25000});
  await page.locator("#mixerScreen").waitFor({state:"visible",timeout:25000});await page.waitForFunction(()=>mixerState.tracks.length===4&&!analysisBusy);assert.equal(await page.locator(".mix-track").count(),4);
  await page.locator("#stemUpload").setInputFiles(path.join(root,"sample-melody.wav"));
  await page.waitForFunction(()=>mixerState.tracks.length===5);
  assert.equal(await page.evaluate(()=>mixerState.source),"stems");
  await page.locator("#mixPlay").click();await page.waitForTimeout(350);
  assert.equal(await page.evaluate(()=>playing&&localAudio.muted&&!mixerState.tracks[4].audio.paused),true);
  await page.locator('button[aria-label="Silenciar sample-melody"]').click();assert.equal(await page.evaluate(()=>mixerState.tracks[4].audio.muted),true);
  await page.locator('button[aria-label="Solo sample-melody"]').click();assert.equal(await page.evaluate(()=>mixerState.tracks[4].solo&&!mixerState.tracks[4].audio.muted),true);
  await page.locator("#mixPlay").click();await page.locator("#mixSeek").evaluate(e=>{e.value=3;e.dispatchEvent(new Event("input"))});
  assert.equal(await page.evaluate(()=>Math.abs(mixerState.tracks[4].audio.currentTime-3)<.2),true);
  await page.locator("#backStudy").click();assert.equal(await page.evaluate(()=>Math.abs(pos-3)<.2),true);
  await page.locator("#openMixerMain").click();assert.equal(await page.evaluate(()=>mixerState.tracks.length),5);
  await page.locator("#mixTranscribe").click();
  await page.locator("#studyView").waitFor({state:"visible",timeout:30000});assert.equal(await page.evaluate(()=>analysis.mode),"melody");assert.equal(await page.evaluate(()=>harmonyResult.mode),"mix");
  assert.equal(await page.locator("#scorePanel").isVisible(),true);
  await page.waitForFunction(()=>document.querySelector("#saveStatus").textContent.includes("Guardado"));
  await page.reload();await page.waitForFunction(()=>mixerState.tracks.length===5 && analysis?.mode==="melody",null,{timeout:20000});
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
  await page.context().setOffline(true);
  await page.reload();
  await page.waitForFunction(()=>mixerState.tracks.length===5 && analysis?.mode==="melody",null,{timeout:20000});
  assert.equal(await page.evaluate(()=>harmonyResult.fullSong),true);
  if(process.env.STEM_DIR){
   await page.locator("#openMixerMain").click();
   const stems=["other","bass","drums","vocals"];
   for(const [i,name] of stems.entries()){
    await page.locator("#stemUpload").setInputFiles(path.join(process.env.STEM_DIR,name+".wav"));
    await page.waitForFunction(n=>mixerState.tracks.length===n,6+i);
   }
   assert.deepEqual(await page.evaluate(()=>mixerState.tracks.slice(5).map(t=>t.name)),stems);
   assert.ok(await page.evaluate(()=>mixerState.tracks.slice(5).every(t=>t.scope==="full"&&t.offset===0)));
  }
  assert.deepEqual(errors,[]);
  console.log("Mobile browser flow: full-song auto harmony, separate mixer, actual imported stem, mute/solo/seek, independent transcript, restored study passed.");
 }finally{await browser?.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
