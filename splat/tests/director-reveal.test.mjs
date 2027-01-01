/* SPDX-License-Identifier: AGPL-3.0-only */
import test from 'node:test';
import assert from 'node:assert/strict';
import {scoreTransition,createCompositionDirector,passageMusicPace} from '../engine/composition.js';
import {peelEnvelope} from '../engine/geometry-director.js';
import {createSceneMix,headView,center} from '../engine/scene-mix.js';

test('the shared portrait reaches a measured section at the midpoint of a crossing',()=>{
 const sceneEvents=()=>[{type:'rise',strength:.9,confidence:.2,t:108},{type:'section',strength:.82,t:110}];
 const plan=scoreTransition({family:'subject',subject:'room'},{time:100,sceneEvents});
 assert.equal(plan.transitionSeconds,20);
 const mixer=createSceneMix();mixer.request('room',plan.transitionSeconds);
 const sample=()=>mixer.update(.1,{allow:false,advance:true,directed:true});
 for(let i=0;i<99;i++)sample();
 const half=sample();
 assert.ok(Math.abs(half.progress-.5)<.001);
 assert.ok(half.values[1]>.99&&half.values[3]>.99&&half.values[2]<.15);
 for(let i=0;i<101;i++)sample();
 assert.equal(sample().kind,'room');
});
test('the sheet opens on a forecast harmony while seeks, quiet inputs and held beats keep the original timing',()=>{
 const plan={family:'peel',variant:'detach',length:23};
 const input={time:50,sceneEvents:()=>[{type:'harmony',strength:.91,t:64}]};
 const result=scoreTransition({...plan},input);
 assert.equal(result.length,20);assert.equal(result.transitionEvent.phase,.7);
 for(const change of [{jump:true},{busy:true},{festivalLease:{}},{sceneEvents:()=>[]},{sceneEvents:()=>[{type:'drop',t:64,strength:.3}]}])
  assert.deepEqual(scoreTransition({...plan},{...input,...change}),plan);
 const grid={meter:4,period:.5,phase:0,beatInBar:1,confidence:.92,meterConfidence:.9};
 const crossing=()=>scoreTransition({family:'subject'},{time:10,grid,story:{energy:1}});
 assert.equal(crossing().transitionSeconds,16);
 grid.held=true;assert.equal(crossing().transitionSeconds,undefined);
});
test('peel camera reaches the front from an orbit without passing through the face',()=>{
 const route={shot:{angle:Math.PI,radius:3.25,height:.5,focus:0,fov:50}};
 let first,last;
 for(let i=0;i<=100;i++){
  const view=headView(0,'head',1,.5,undefined,null,{...route,peelProgress:i/100});
  first??=view;last=view;
  assert.ok(Math.hypot(...view.eye.map((x,k)=>x-center[k]))>3);
  if(i===50)assert.ok(view.eye[1]<center[1]-3);
 }
 assert.deepEqual(first,last);
});
test('a long portrait can follow music beyond the old 24 second forced room cut',()=>{
 const d=createCompositionDirector(()=>0);
 const input={enabled:true,available:true,settled:true,scene:'head',canNavigate:true,story:{}};
 d.beginOpening('head');
 let next;
 for(let i=0;i<300;i++){
  const plan=d.update(.2,{...input,available:i>130});
  if(plan){next=plan;break}
 }
 assert.equal(next.subject,'head');
});

test('every directed sheet clears the new face and reseals without a residual fade',()=>{
 for(const style of [0,1,2,3,4]){
  const peak=peelEnvelope(style===2?.72:.55,true,style,true);
  assert.equal(peak.peelFade,1);
  assert.equal(peak.peel,2);
  for(const t of [0,1]){
   const p=peelEnvelope(t,true,style,true);
   assert.deepEqual([p.peel,p.peelRelease,p.peelFade],[0,0,0]);
  }
 }
});

test('only nearby, reliable cues adjust the speed of a passage',()=>{
 const plan={variant:'window',marks:{pupilEnter:12,windowCenter:25}};
 const cue={type:'section',strength:.86,t:110};
 assert.equal(passageMusicPace(plan,1,100,cue),1.10);
 assert.equal(passageMusicPace(plan,3,100,cue),.90);
 assert.equal(passageMusicPace(plan,4,100,cue),1);
 assert.equal(passageMusicPace(plan,1,100,{...cue,strength:.3}),1);
 assert.equal(passageMusicPace({...plan,variant:'pulse'},1,100,cue),1);
 assert.equal(passageMusicPace(plan,1,115,cue),1);
});
