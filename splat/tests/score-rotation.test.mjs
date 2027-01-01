/* SPDX-License-Identifier: AGPL-3.0-only */
import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import vm from 'node:vm';
import grid from '../audible-grid.js';
import {createOpticalPhrasing,effectProfiles} from '../engine/policy.js';
import {createEffectTransition} from '../engine/continuity.js';
import {createCompositionDirector} from '../engine/composition.js';
import {createSceneMix,layouts} from '../engine/scene-mix.js';
import {objectNames} from '../festival/objects.mjs';

// Actual worklet under a 128-sample render clock with quarter-note bass,
// a continuous mid-band tone and four treble attacks per bass transient.
function check(bpm){
 let Processor,sampleRate=48000,rows=[],context={sampleRate,currentTime:0,registerProcessor(_,p){Processor=p},AudioWorkletProcessor:class{port={postMessage(m){if(m.evidence)rows.push(m.evidence.slice())}}}};
 vm.runInNewContext(fs.readFileSync(new URL('../audio-worklet.js',import.meta.url),'utf8'),context);
 const r=new Processor();r.captureEnabled=false;
 const p=60/bpm,hits=[],ticks=22,ref=Array.from({length:ticks},(_,i)=>.4+p*i);
 for(let n=0;n<(ticks*p+.6)*sampleRate;n+=128){
  context.currentTime=n/sampleRate;
  const ch=Float32Array.from({length:128},(_,j)=>{
   const t=(n+j)/sampleRate,age=(t-.4)%p;
   if(t<.4||t>ref.at(-1)+.23)return 0;
   const kick=.31*Math.exp(-age*33)*Math.sin(377*age),hat=.092*Math.exp(-(age%(p/4))*190)*Math.sin(28300*t),mid=.065*Math.sin(3100*t);
   return kick+hat+mid;
  });r.process([[ch]]);
 }
 for(let band=0;band<3;band++){let last=-1;for(const group of rows){
  const h=group[band];if(h&&h.t>last){hits.push({...h,band});last=h.t;}
 }}
 hits.sort((a,b)=>a.t-b.t);
 const bass=hits.filter(h=>!h.band);
 const errors=ref.map(t=>Math.min(...bass.map(h=>Math.abs(h.t-t))));
 const matched=ref.slice(2,-2).filter(t=>{const v=grid.bufferedPulse(hits,t+.035);return v&&Math.abs(v.nominalPeriod-p)<.025&&Math.abs(v.beatTime-t)<.025});
 assert.equal(bass.length,ref.length);
 assert(Math.max(...errors)<.012,'Worklet edge error at '+bpm);
 assert.equal(matched.length,ticks-4);
}
test('buffered multiband input follows measured bass at eight tempos',()=>{
 for(const bpm of [80,90,108,120,128,140,156,172])check(bpm);
});

test('a missing kick and silence never get a visual beat',()=>{
 const list=Array.from({length:16},(_,i)=>({t:i*.5,strength:1,band:0})).filter(h=>h.t!==3);
 const pulse=grid.bufferedPulse(list,4.12);
 assert.equal(pulse.beatTime,4);
 assert.equal(pulse.nextBeatTime,4.5);
 assert.equal(grid.bufferedPulse(list,3.01),null);
 assert.equal(grid.bufferedPulse([],1),null);
 const estimated={period:.5,beatTime:3,nextBeatTime:3.5,confidence:.85};
 assert.equal(grid.gate(estimated,3.05,list).held,true);
 assert.equal(grid.gate({...estimated,beatTime:4,held:true},4.01,list).rhythmicEvidence,false);
 assert.equal(grid.gate(estimated,2.98,[{t:3,strength:1}]).rhythmicEvidence,false);
 assert.equal(grid.preferBufferedPulse({...estimated,held:true},pulse,4.12).pulseDerived,true);
});

test('automatic optics release and hand off all 43 leads with live accents',()=>{
 const phrase=createOpticalPhrasing(),transition=createEffectTransition();
 let visible=new Float32Array(43);
 for(let i=0;i<43;i++){
  const k=(i+7)%43;
  let peak=0;
  for(let f=0;f<260;f++){
   const targets=new Float32Array(43);
   targets[k]=effectProfiles[k].max*.8;
   phrase.update(targets,visible,.1,{preferred:k});
   const pending=phrase.diagnostics().pending;
   const hit=phrase.accent(9,0);
   if(pending)assert.equal(hit,-1);
   visible=Float32Array.from(transition.update(targets,.1,effectProfiles,pending));
   if(f%5===0&&hit!==-1)visible[hit]+=.05;
   peak=Math.max(peak,visible[k]);
  }
  assert(peak>effectProfiles[k].max*.5,'Weak effect '+k);
  assert.equal(phrase.accent(9,0),k);
 }
 assert.equal(phrase.diagnostics().serial,43);
});

test('full automatic rotation favors visible room time and includes all families',()=>{
const stats={};let total=0,models={},star={},firsts=[];
for(let seed=1;seed<=8;seed++){
 let state=seed;const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 const d=createCompositionDirector(random),mix=createSceneMix('auto',random);d.beginOpening('head',true);
 let scene=mix.update(0),id=0,covered=0,seen=0,first=0;
 for(let i=0;i<18000;i++){
  const t=i*.2,p=d.update(.2,{enabled:true,available:true,settled:!scene.changing,busy:scene.changing,hardSettled:!scene.changing,scene:scene.kind,canNavigate:true,maxCopies:6,materialsReady:true,materialObjects:objectNames,time:t,story:{energy:.45,pressure:.55,texture:.4,harmony:.4},grid:{period:.5,bpm:120,meter:4,meterConfidence:1,confidence:1,phase:(t%.5)*2,beatInBar:Math.floor(t*2)%4+1},covered,subjectVisibility:{room:scene.values[1],head:scene.values[3]}});
  if(p?.studyTreatment&&p.progress>.25)d.observeModel({planId:p.id,material:p.material,opacity:1,treatment:p.studyTreatment.signature},true);
  if(p&&id!==p.id){
   id=p.id;
   if(p.family==='subject')mix.request(p.subject);else if(p.family==='object')mix.request(p.target);else if(p.family==='spatial')mix.request(layouts[p.variant]?p.variant:['tv','table','windowWall','rearFurniture','floor'].includes(p.variant)?'room':scene.kind==='room'?'head':'room');
   if(p.family==='object'&&p.variant==='cloud'){star[p.subject]=(star[p.subject]||0)+1;if(!first)first=t;}
   if(p.studyTreatment)models[p.material]=(models[p.material]||0)+1;
   const name=p.studyTreatment?'study':p.material||p.family;stats[name]=(stats[name]||0)+1;
  }
  scene=mix.update(.2,{directed:true,allow:false,advance:true});
  covered=p?.material?p.dominance:0;
  seen+=scene.values[1]*(1-covered)*(1-(['celestial','cloud'].includes(p?.family)?p.dominance:0));
 }

 total+=seen;firsts.push(first);
}
 const share=total/(18000*8);
 console.log('Simulated room share',share,stats);
 assert(share>.50);
 assert(firsts.every(t=>t>0&&t<125));
 assert.equal(Object.keys(star).length,4);
 assert.equal(Object.keys(models).length,19);
 for(const key of ['portrait','ensemble','celestial','spatial','cloud','peel','geometry','optics','object','subject','tapestry','stitch'])
  assert(stats[key]>0,'Starved '+key);
});
