const assert=require('node:assert/strict'),A=require('../dist/analyzer'),fs=require("fs"),vm=require("vm");
for(const size of [6000,12011,48000]){
 const x=Float32Array.from({length:size},(_,j)=>.16*Math.sin(j*.04)+.14*Math.sin(j*.26)+.35*Math.sin(j*j)*Math.exp(-(j%4000)/250));
 const parts=A.separate(x,12000);
 for(let i=0;i<size;i++)assert.ok(Math.abs(parts[0][i]+parts[1][i]+parts[2][i]+parts[3][i]-x[i])<1e-6);
 for(const b of A.wavLayers(x,12000)){
  const buf=Buffer.from(b);
  assert.equal(buf.length,size*2+44);assert.equal(buf.readUInt32LE(24),12000);
  assert.equal(buf.readUInt32LE(40),size*2);
 }
}
const self={postMessage(m){if(m.type!=="progress")this.sent=m}};
vm.runInNewContext(fs.readFileSync(__dirname+'/../dist/analyzer.js','utf8'),{self});
self.onmessage({data:{samples:new Float32Array(12000).buffer,sr:12000,mode:"mix"}});
assert.equal(self.sent.result.mode,"mix");
self.onmessage({data:{samples:self.sent.samples,sr:12000,mode:"layers"}});
assert.equal(self.sent.layers.length,4);
for(const buf of self.sent.layers)assert.ok(new Int16Array(buf,44).every(x=>x===0));
console.log("Layer reconstruction, worker handoff, WAV lengths, silence passed.");
