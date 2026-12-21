"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),p=require("node:path"),omr=require("../dist/omr");
const r=omr.recognize(fs.readFileSync(p.join(__dirname,"score-fixture.gray")),1000,240);
assert.equal(r.staffs.length,1);
assert.deepEqual(r.notes.map(n=>n.midi),[60,62,64,65,67,69,71,72]);
const a=omr.makeAudio(r.notes,100,true);
assert.equal(a.events[0].pitches[0],48);assert.equal(a.events.at(-1).pitches[0],60);assert.ok(Math.abs(a.duration-4.8)<1e-7);
assert.throws(()=>omr.recognize(new Uint8Array(1000*240).fill(255),1000,240),/cinco líneas/);
console.log("OMR: eight expected noteheads, correct guitar octave, generated audio and blank-image rejection.");
