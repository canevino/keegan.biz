import test from 'node:test';
import assert from 'node:assert/strict';
import {stableFireworksField,footageWeights} from '../nye-preview/video-tapestry.mjs?v=solstice36';
import {handoffWeight} from '../festival/source-handoff.mjs?v=solstice36';
import {bridgePhases} from '../festival/materials.mjs?v=solstice38';
import {roomQualityRequest,assessFineRoom} from '../festival/room-quality.mjs?v=solstice36';
import {createCompositionDirector} from '../engine/composition.js?v=solstice38';
test('all recorded fireworks occupy a fixed contained field, independent of a burst envelope and elapsed time',()=>{
 for(const [w,h] of [[390,844],[1280,720],[1920,1080],[320,568],[500,500]]){
  const f=stableFireworksField(w,h,108,112,.98);
  assert.ok(f.x-f.pitch>=0&&f.y-f.pitch>=0);
  assert.ok(f.x+f.width+f.pitch<=w&&f.y+f.height+f.pitch<=h);
  for(let t=0;t<168.2;t+=.08){
   assert.deepEqual(stableFireworksField(w,h,108,112,.98),f);
   const q=footageWeights(t);assert.ok(q.every(v=>v>=0&&v<=1));assert.ok(Math.abs(q.reduce((a,b)=>a+b)-1)<1e-8);
  }
 }
});
test('source-owned study transitions are continuous, monotonic and reach exact source endpoints',()=>{
 for(let i=0;i<7;i++)for(let j=0;j<7;j++)for(let k=0;k<7;k++){
  let old=0;assert.equal(handoffWeight(0,i/6,j/6,k/6,.5),0);
  for(let n=1;n<=100;n++){const v=handoffWeight(n/100,i/6,j/6,k/6,.5);assert.ok(v>=old&&v-old<.08);old=v;}
  assert.equal(old,1);
 }
 const a=bridgePhases(0),b=bridgePhases(.52),c=bridgePhases(1);assert.equal(a.knit,0);assert.equal(a.field,0);assert.equal(b.knit,1);assert.equal(b.field,1);assert.equal(c.knit,0);assert.equal(c.field,0);
 let prev=0;for(let i=0;i<=1000;i++){const q=bridgePhases(i/1000);assert.ok(Math.abs(q.field-prev)<.02);prev=q.field;}
});
test('high detail is preferred automatically; source counts and explicit fallback remain verified',async()=>{
 assert.equal(roomQualityRequest(new URLSearchParams(),false),'fine');
 assert.equal(roomQualityRequest(new URLSearchParams('safe=1'),true),'safe');
 assert.equal(roomQualityRequest(new URLSearchParams('nyeFineRoom=0'),true),'legacy');
 for(const n of [901452,1352099,2704068,901453]){
  const result=await assessFineRoom(async t=>({source:'source-gaussian',sourceRows:n,ballSeconds:t+60,seconds:t+60,coverage:1,sourceMeanAlpha:.95,ms:22}));
  assert.equal(result.accepted,n!==901453);
 }
});
test('nineteen active studies get regular leases with no repeat before full coverage; old abstract studies stay retired',()=>{
 const names='panel telegraph orchid chair vase shell coral fossil refrigerator mansion berlin headlamp church jar interior hammer wall stump tower coat'.split(' ');
 let seed=41;const d=createCompositionDirector(()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296));
 let seen=[],id=-1,last=-Infinity;
 for(let i=0;i<20000&&seen.length<19;i++){
  const t=i*.2,p=d.update(.2,{enabled:true,available:true,settled:true,hardSettled:true,scene:'head',canNavigate:false,maxCopies:6,materialsReady:true,abstractMaterialsReady:true,materialObjects:names,time:t,story:{energy:.45,pressure:.55,texture:.4,harmony:.4},grid:{period:.5,bpm:120,meter:4,meterConfidence:1,confidence:1}});
  assert.ok(!['matter-atlas','night-print','coat'].includes(p?.material));
  if(!p?.studyTreatment||p.id===id||p.age<p.length*.35)continue;
  assert.ok(t-last>=52);assert.ok(!seen.includes(p.material));assert.ok(d.observeModel({planId:p.id,material:p.material,opacity:1,treatment:p.studyTreatment.signature},true));id=p.id;last=t;seen.push(p.material);
 }
 assert.equal(seen.length,19);assert.ok(last<=2100);console.log('All 19 study leases presented by simulated transport seconds',Math.round(last),seen.join(', '));
});
