import assert from 'node:assert/strict';
import {createCompositionDirector} from '../engine/composition.js?v=solstice36';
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
 assert.notEqual(p.material,"hand");
 if(id===p.id){
  if(p.pressure>0&&p.thread>0&&p.warmth>0)responded=true;
  if(!jumped&&p.age>2){assert.equal(director.update(0,{...input,time:t,jump:true}),null);jumped=true}
  continue;
 }
 assert.ok(t-start>=49.8);id=p.id;start=t;
 assert.equal(p.length%2,0);
 if(p.material==='tapestry'){assert.equal(p.bridge,'object-knit');assert.equal(p.bridgeSource,'ball');assert.equal(p.subject,'ball');assert.ok([32,38,44,48].includes(p.length));assert.ok(Number.isSafeInteger(p.gardenSeed));assert.equal(p.gardenCycle,garden++)}
 if(materialObjects.includes(p.material)){assert.ok(t-modelStart>=57.8);modelStart=t;models.push(p.material)}
}
assert.ok(responded&&jumped&&garden>=0);
assert.equal(new Set(models.slice(0,10)).size,10);
console.log({garden,models:models.length,responded,jumped});

// Room and authenticated Ball object leases are supported; ordinary head portraits never nominate an unrelated garden.
let roomSeed=41;const roomDirector=createCompositionDirector(()=>((roomSeed=(Math.imul(roomSeed,1664525)+1013904223)>>>0)/4294967296));let roomGarden=0,roomId=-1;
for(let i=0;i<54000;i++){const p=roomDirector.update(.2,{...input,scene:'room',time:i*.2});if(p?.material==='tapestry'&&p.id!==roomId){assert.equal(p.bridge,'room-knit');assert.ok([32,38,44,48].includes(p.length));assert.ok(Number.isSafeInteger(p.gardenSeed));assert.equal(p.bridgeSource,'room');assert.equal(p.gardenCycle,roomGarden++);roomId=p.id;}}
assert.ok(roomGarden>=3);console.log({roomGarden});
