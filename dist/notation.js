"use strict";
// Standard duration values for legible practice notation. Timing stays in seconds.
const GuitarNotation=(()=>{
 const durations=[
  {beats:.125,flags:3,rest:"𝅀"},{beats:.1875,flags:3,dot:true,rest:"𝅀"},
  {beats:.25,flags:2,rest:"𝄿"},{beats:.375,flags:2,dot:true,rest:"𝄿"},
  {beats:.5,flags:1,rest:"𝄾"},{beats:.75,flags:1,dot:true,rest:"𝄾"},
  {beats:1,flags:0,rest:"𝄽"},{beats:1.5,flags:0,dot:true,rest:"𝄽"},
  {beats:2,flags:0,hollow:true,rest:"𝄼"},{beats:3,flags:0,hollow:true,dot:true,rest:"𝄼"},
  {beats:4,flags:0,hollow:true,whole:true,rest:"𝄻"},{beats:6,flags:0,hollow:true,whole:true,dot:true,rest:"𝄻"}
 ];
 function rhythm(beats){
  if(!Number.isFinite(beats)||beats<=0)beats=1;
  return durations.reduce((best,next)=>Math.abs(Math.log(beats/next.beats))<Math.abs(Math.log(beats/best.beats))?next:best,durations[0])
 }
 function writtenPitch(m,name){
  const letter=name[0];let oct=Math.floor((m+12)/12)-1;if(name==="C♭")oct++;if(name==="B♯")oct--;
  return {staffStep:oct*7+"CDEFGAB".indexOf(letter)-(4*7+2),accidental:name.slice(1),letter,oct}
 }
 return {rhythm,writtenPitch}
})();
if(typeof module!=="undefined")module.exports=GuitarNotation;
