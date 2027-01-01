// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import {createEffectRepertoire,canFeature} from '../engine/effect-repertoire.js';
import {createOpticalPhrasing,effectProfiles,capRenderedCost} from '../engine/policy.js';
import {createProtectedOpticalHandoff} from '../engine/protected-optical-handoff.js';
import {createEffectTransition} from '../engine/continuity.js';
import {createCompositionDirector} from '../engine/composition.js';
import {createSceneMix,layouts} from '../engine/scene-mix.js';
import {objectNames} from '../festival/objects.mjs';
import {effectAffinity} from '../engine/choreography.js';

const passes={flowed:true,sorted:true,glyph:1,history:true};
const input={enabled:true,strength:.75};
const values=()=>new Float32Array(effectProfiles.length);
test('a skipped, hidden or priming render cannot complete an automatic hold',()=>{
 const r=createEffectRepertoire(),targets=values();
 for(let i=0;i<24;i++){
  const cue=r.update(.2,input,targets);
  assert.equal(cue.lead,18);assert.equal(targets[17],0);
  if(i%2)r.present(targets[18],{...passes,sorted:false});
 }
 assert.equal(r.diagnostics().visible,0);
 r.update(.2,input,targets);r.present(.6,passes);r.present(.6,passes);
 assert.equal(r.diagnostics().visible,.2);
 assert.equal(r.update(.2,{...input,enabled:false},targets),null);
 assert.equal(r.update(.2,{...input,strength:0},targets),null);
 assert.equal(r.diagnostics().visible,0);
 for(let i=0;i<45;i++){
  const cue=r.update(.2,input,targets);
  r.present(targets[cue.lead],{...passes,flowed:false});
 }
 assert.equal(r.diagnostics().lead,17);
 assert.equal(r.diagnostics().visible,0);
 assert.equal(r.diagnostics().remaining,42);
 // On hardware without valid temporal history, move on and retry later.
 const leads=[];
 for(let i=0;i<300;i++){
  const cue=r.update(.2,input,targets);
  if(leads.at(-1)!==cue.lead)leads.push(cue.lead);
  r.present(targets[cue.lead],{...passes,flowed:false});
 }
 assert(leads.length>=6);assert.equal(leads[5],17);
 assert.equal(r.update(.2,{...input,jump:true},targets),null);
 assert.equal(r.diagnostics().visible,0);
});

test('the settled opening portrait admits one plate and reserves motion history for the next scene',()=>{
 const r=createEffectRepertoire(),targets=values();
 for(let i=0;i<110;i++){
  targets.fill(0);
  const cue=r.update(.1,{...input,openingPortrait:true},targets);
  if(cue)assert.equal(cue.lead,18);
  r.present(targets[18],passes);
 }
 assert.equal(r.diagnostics().count,1);
 for(let i=0;i<180;i++)assert.equal(r.update(.1,{...input,enabled:false},targets),null);
 assert.equal(r.update(.1,input,targets).lead,17);
});

test('measured downbeats release a finished hold, with a bounded fallback',()=>{
 for(const beat of [true,false]){
  const r=createEffectRepertoire(),targets=values();
  for(let i=0;i<31;i++){r.update(.2,input,targets);r.present(targets[18],passes);}
  const grid={held:!beat,confidence:.92,meterConfidence:.91,beatInBar:1,phase:.05};
  assert.equal(r.update(.2,{...input,grid},targets).lead,beat?17:18);
  for(let i=0;i<9;i++){
   const cue=r.update(.2,input,targets);r.present(targets[cue.lead],passes);
  }
  assert.equal(r.diagnostics().lead,17);
 }
});

test('the automatic music director completes all 43 leads through room changes and material takeovers',()=>{
 for(const seed of [1,7,42]){
  let state=seed;const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const d=createCompositionDirector(random),mix=createSceneMix('auto',random);d.beginOpening('head',true);
  const r=createEffectRepertoire(random),phrase=createOpticalPhrasing(),transition=createEffectTransition();
  const handoff=createProtectedOpticalHandoff(phrase,effectProfiles);
  let scene=mix.update(0),id=0,covered=0,visible=values(),targets=values(),t=0;
  const completed=[],first=new Map(),strength=seed===7?.75*.45:.75;
  for(let i=0;i<18000&&first.size<43;i++){
   t=i*.2;
   const grid={period:.5,bpm:120,meter:4,meterConfidence:1,confidence:1,phase:(t%.5)*2,beatInBar:Math.floor(t*2)%4+1};
   const story={energy:.45,pressure:.55,texture:.4,harmony:.4,pace:.6,impactOptics:i%5===0?.8:0,major:i%40===0};
   const profile={texture:.5,drive:.6,mechanical:.6,atmospheric:.2};
   const p=d.update(.2,{enabled:true,available:true,settled:!scene.changing,busy:scene.changing,hardSettled:!scene.changing,
    scene:scene.kind,canNavigate:true,maxCopies:6,materialsReady:true,materialObjects:objectNames,time:t,story,grid,profile,
    covered,subjectVisibility:{room:scene.values[1],head:scene.values[3]}});
   if(p?.studyTreatment&&p.progress>.25)d.observeModel({planId:p.id,material:p.material,opacity:1,treatment:p.studyTreatment.signature},true);
   if(p&&id!==p.id){
    id=p.id;
    if(p.family==='subject')mix.request(p.subject);
    else if(p.family==='object')mix.request(p.target);
    else if(p.family==='spatial')mix.request(layouts[p.variant]?p.variant:['tv','table','windowWall','rearFurniture','floor'].includes(p.variant)?'room':scene.kind==='room'?'head':'room');
   }
   scene=mix.update(.2,{directed:true,allow:false,advance:true});covered=p?.material?p.dominance:0;
   const c=d.controls(.2),enabled=canFeature(p)&&!scene.changing&&t>15;
   targets.fill(0);if(c.lead>=0)targets[c.lead]=strength*p.dominance;
   const cue=r.update(.2,{enabled,strength,preferred:c.lead,story,grid,affinity:k=>effectAffinity(k,profile)},targets);
   handoff.update(targets,visible,.2,{preferred:cue?.lead??c.lead,advance:!!cue,allowChange:!scene.changing&&(!!cue||c.allowOpticalChange)});
   const pending=phrase.diagnostics().pending;
   visible=Float32Array.from(transition.update(targets,.2,effectProfiles,!!cue||pending||scene.changing));
   capRenderedCost(visible,seed===7?75:20);
   assert(!(visible[17]>.026&&visible[18]>.026));
   if(cue&&phrase.active(cue.lead)&&i%13!==0)r.present(visible[cue.lead],passes);
   const receipt=r.diagnostics();
   if(receipt.count>completed.length){
    completed.push(receipt.previous);
    if(!first.has(receipt.previous))first.set(receipt.previous,t);
   }
  }
  console.log('Seed',seed,'first pair',first.get(18),first.get(17),'full rotation',first.size,'in',Math.round(t),'s');
  assert.deepEqual(completed.slice(0,2),[18,17]);assert.equal(first.size,effectProfiles.length);
  assert(completed.filter(k=>k===17).length>=3&&completed.filter(k=>k===18).length>=3);
 }
});
