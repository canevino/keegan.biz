/* SPDX-License-Identifier: AGPL-3.0-only */
const test=require('node:test');
const assert=require('node:assert/strict');
const Timeline=require('../audio-timeline.js');
const {choices,pair,plan}=require('../device-audio.js');

test('system audio never plays back into an unverified share',()=>{
 for(const suppressLocalAudioPlayback of [true,false,undefined]){
  for(const restrictOwnAudio of [true,false,undefined]){
   const settings={suppressLocalAudioPlayback,restrictOwnAudio};
   const route=requested=>plan(Timeline.describe('device',requested,settings),requested).route;
   assert.equal(route(true),suppressLocalAudioPlayback&&restrictOwnAudio?'buffer':'replay');
   assert.equal(route(false),suppressLocalAudioPlayback?(restrictOwnAudio?'monitor':'unsafe'):'live');
  }
 }
});

const audio=(kind,label,deviceId,groupId)=>({kind:'audio'+kind,label,deviceId,groupId});
for(const [name,source,destination] of [
 ['macOS','BlackHole 2ch','BlackHole 2ch'],
 ['Windows','CABLE Output (VB-Audio Virtual Cable)','CABLE Input (VB-Audio Virtual Cable)']
]){
 test(name+' needs a specific virtual input and a separate listening device',()=>{
  const cable=audio('input',source,'cable','a'),phones=audio('output','Headphones','phones','b');
  const devices=[cable,phones,audio('input','Built-in mic','mic','b'),audio('output',destination,'loop','a'),
   audio('input',source,'communications','a'),audio('output','System','default','b'),audio('input','','unknown','c')];
  assert.deepEqual(choices(devices),{inputs:[cable],outputs:[phones]});
  assert.deepEqual(pair(devices,'cable','phones'),{inputId:'cable',outputId:'phones'});
  for(const ids of [['cable','loop'],['mic','phones'],['cable','default'],['cable','missing'],['unknown','phones']]){
   assert.throws(()=>pair(devices,...ids));
  }
  assert.throws(()=>pair([cable,{...phones,groupId:'a'}],'cable','phones'));
 });
}

test('a long opening object still gets a base shot before the room',async()=>{
 const {createCompositionDirector}=await import('../engine/composition.js');
 const director=createCompositionDirector(()=>.9);
 const input={enabled:true,available:true,settled:true,canNavigate:true,scene:'head',maxCopies:6,story:{}};
 const opening=director.beginOpening('ball');
 assert.ok(opening.length>24);
 let plan;
 for(let i=0;i<300;i++){
  plan=director.update(.2,input);
  if(plan&&plan.id!==opening.id)break;
 }
 assert.equal(plan.subject,'head');
 assert.notEqual(plan.family,'subject');
});
