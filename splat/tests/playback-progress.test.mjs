// SPDX-License-Identifier: AGPL-3.0-only
import test from 'node:test';
import assert from 'node:assert/strict';
import {createAudioWatch,createCrossingWatch,createSortHandoff,needsPresentation} from '../engine/playback-progress.mjs';
import {checkedPassageStep} from '../engine/camera-motion.js';
import {createVisualTransport} from '../engine/composition.js';
import {createSceneMix} from '../engine/scene-mix.js';

test('fast geometry replacements cannot starve the next transition tick',()=>{
 const mixer=createSceneMix();
 let state=mixer.update(0),resident={},submitted=null,completed=0;
 const watch=createCrossingWatch();
 for(let i=0;i<16;i++){
  const target=i%2?'head':'room';
  mixer.request(target,12);
  for(let n=0;n<200;n++){
   const ready=resident===submitted;
   assert.equal(watch.update(.2,state,ready),null);
   state=mixer.update(.2,{directed:true,allow:false,advance:ready});
   // Submit after the director tick. A queued sort always completes before
   // the next one, invalidating the current frame as it does in WebGL.
   const requested=!needsPresentation(state.changing,resident,submitted,true);
   submitted=resident;
   if(requested){resident={};submitted=null;}
   if(!state.changing&&state.kind===target){completed++;break;}
  }
 }
 assert.equal(completed,16);
 assert.equal(needsPresentation(true,{},null,false),false);
 assert.equal(needsPresentation(false,{},null,true),false);
});

test('a missing destination releases to the original view after 8 active seconds',()=>{
 const watch=createCrossingWatch();
 const from={kind:'room',targetKind:'head',changing:true};
 for(let i=0;i<15;i++)assert.equal(watch.update(.5,from,false),null);
 for(let i=0;i<600;i++)assert.equal(watch.update(0,from,false),null);
 assert.equal(watch.update(.5,from,true),null);
 for(let i=0;i<15;i++)assert.equal(watch.update(.5,{...from,kind:'head'},false),null);
 assert.equal(watch.update(.5,{...from,kind:'head'},false),'room');
 assert.equal(watch.update(.5,null,false),null);
});

test('stalled timestamps release visual time, suppress repeated accents and re-anchor on return',()=>{
 const watch=createAudioWatch(),transport=createVisualTransport();
 const sample={time:63,source:'device',serial:1,alignment:0,grid:{phase:0},accent:[1,0,0],bands:[],rawBands:[],rhythm:[]};
 const tick=(s,playing=true)=>transport(.125,watch(s,.125,playing),playing);
 assert.ok(tick(sample).jump);
 for(let i=0;i<15;i++)assert.equal(tick(sample).dt,0);
 for(let i=0;i<800;i++){
  const frame=tick(sample);
  assert.equal(frame.dt,.125);
  assert.equal(frame.grid,null);
  assert.equal(frame.accent,undefined);
 }
 assert.ok(tick({...sample,time:165}).jump);
 assert.equal(tick({...sample,time:165.125}).dt,.125);
 for(let i=0;i<50;i++)assert.equal(tick(sample,false).dt,0);
 assert.equal(tick(sample).dt,0);
});

test('a replacement on every frame cannot repeatedly brake a checked camera passage',()=>{
 const queue=createSortHandoff();
 let age=0,rate=0,submitted=true,readyAt=0;
 for(let i=1;i<=240;i++){
  const now=50*i;
  queue.receive(()=>{submitted=false;},true);
  const step=checkedPassageStep(age,rate,.05,{ready:submitted,required:true,acquired:true,
    at:readyAt,now,pace:1,hold:2,duration:9});
  age=step.age;rate=step.rate;
  queue.flush();
  assert.equal(submitted,false);
  submitted=true;readyAt=now;
 }
 assert.equal(age,9);
 queue.receive(()=>assert.fail('retired worker receipt'),true);
 queue.clear();queue.flush();
 let normal=false;
 queue.receive(()=>{normal=true;},false);
 assert.ok(normal);
});
