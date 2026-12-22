"use strict";
const assert=require("node:assert/strict");
const {onsetCounts}=require("../research/piano.cjs");
// Onsets ignore offsets but still require exact pitch and one-to-one assignment.
const ref=[[.1,.18,60],[.17,.27,60],[.2,.5,65]];
assert.deepEqual(onsetCounts(ref,[[.15,.9,60],[.16,.2,60],[.2,.5,77]]),[2,3,3]);
assert.deepEqual(onsetCounts(ref,[[.13,.7,60],[.25,.8,65]]),[2,2,3]);
assert.deepEqual(onsetCounts(ref,[[.3,.4,60]]),[0,1,3]);
