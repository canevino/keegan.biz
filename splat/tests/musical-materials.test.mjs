import assert from 'node:assert/strict';
import {createCompositionDirector} from '../engine/composition.js';
let seed=41;
const director=createCompositionDirector(()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296));
const materialObjects='panel telegraph orchid chair vase shell coral fossil refrigerator mansion'.split(' ');
const input={enabled:true,available:true,materialsReady:true,materialObjects,settled:true,hardSettled:true,scene:'head',canNavigate:false,maxCopies:6,
 grid:{period:.5,bpm:120,meter:4,meterConfidence:1,confidence:1},
 story:{pressure:.8,energy:.45,texture:.4,harmony:.4,strand:1}};
let id=-1,start=-Infinity,modelStart=-Infinity,garden=0,responded=false,jumped=false;
const models=[];
for(let i=0;i<54000;i++){
 const t=i*.2,p=director.update(.2,{...input,time:t});
 if(!p?.material)continue;
 if(id===p.id){
  if(p.pressure>0&&p.thread>0&&p.warmth>0)responded=true;
  if(!jumped&&p.age>2){assert.equal(director.update(0,{...input,time:t,jump:true}),null);jumped=true}
  continue;
 }
 assert.ok(t-start>=71.8);id=p.id;start=t;
 assert.equal(p.length%2,0);
 if(p.material==='tapestry'){assert.equal(p.length,38);assert.equal(p.gardenCycle,garden++)}
 if(materialObjects.includes(p.material)){assert.ok(t-modelStart>=139.8);modelStart=t;models.push(p.material)}
}
assert.ok(responded&&jumped&&garden>=3);
assert.equal(new Set(models.slice(0,10)).size,10);
console.log({garden,models:models.length,responded,jumped});
