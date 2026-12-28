import assert from 'node:assert/strict';
import * as candidate from '../engine/review-next1-auto1-composition.js';
// Optional exact pre-fix reference supplied as a verified local ES module.
const baseline=process.argv[2]?await import(new URL(process.argv[2],'file://'+process.cwd()+'/')):null;
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
let checks=0;
const equal=(a,b,l)=>{assert.deepEqual(a,b,l);checks++};
const input=(time,opts={})=>({enabled:true,available:false,settled:true,hardSettled:true,spatialReady:true,busy:false,scene:'head',maxCopies:4,cloudReady:true,canNavigate:true,musicPresent:true,time,track:'A',story:{energy:.5},...opts});
const cue=t=>({energy:.5,major:{type:'section',t,strength:.9}});
const fix=candidate.createCompositionDirector(rng(41));
if(baseline){const old=baseline.createCompositionDirector(rng(41));old.update(0,input(12,{jump:true,story:cue(13)}));equal(old.diagnostics().cue,'section','reproduce stale cue on jump');}
fix.update(0,input(12,{jump:true,story:cue(13)}));equal(fix.diagnostics().cue,null,'reject jump-frame cue');
fix.update(.1,input(12.1,{story:cue(13)}));equal(fix.diagnostics().cue,'section','accept fresh next-frame cue');
if(baseline)for(let seed=1;seed<=64;seed++){
 const a=baseline.createCompositionDirector(rng(seed)),b=candidate.createCompositionDirector(rng(seed));
 for(let i=0;i<480;i++){let time=i*.1;let x=input(time,{available:true,story:{energy:.5+.4*Math.sin(time*.3),...(i%43===0?cue(time+.6):{})},motif:Math.floor(i/40)%3});
  let pa=a.update(.1,x),pb=b.update(.1,x);equal(pa,pb,'no-jump plan '+seed+':'+i);equal(a.controls(.1),b.controls(.1),'no-jump control');equal(a.diagnostics(),b.diagnostics(),'no-jump diagnostics');
 }
}
for(let seed=1;seed<=64;seed++){
 let b=candidate.createCompositionDirector(rng(seed));
 b.update(.1,input(20,{story:cue(21)}));equal(b.diagnostics().cue,'section','old cue armed');
 b.update(0,input(3,{track:'B',jump:true,story:cue(4)}));equal(b.diagnostics().cue,null,'track reset clears stale cue');equal(b.diagnostics().scheduled,null,'track reset clears scheduled');
 b.update(.1,input(3.1,{track:'B',story:cue(4.1)}));equal(b.diagnostics().cue,'section','new track actual cue allowed');
 const p=candidate.createPlannedCompositionDirector(seed);
 p.update(0,input(3,{jump:true,story:cue(4)}));equal(p.diagnostics().cue,null,'planned jump retained');
}
console.log(JSON.stringify({checks,baselineFailureReproduced:!!baseline,native:false}));
