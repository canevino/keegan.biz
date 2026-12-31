import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {roomLooks,lightFrame} from '../engine/lighting.js';
import {activeFace} from '../engine/face-library.js?v=84.55.9-sponge1';
const local=f=>f.eye.map((x,i)=>{const c=[-.65,-.55,1.45][i];return c+(x-c-f.roomOffset[i])/f.values[0]});
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
for(const source of ['routes','review-next1-routes']){
 const {createPassagePlan,windowPane,center}=await import('../engine/'+source+'.js');
 for(const side of [-1,1])test(source+' pane '+side,()=>{
  for(const yaw of [0,.35,-.35])for(const nearWindowStudy of [true,false])for(const reverse of [true,false]){
   const c=Math.cos(yaw),s=Math.sin(yaw),pose={rotation:[c,s,0,-s,c,0,0,0,1],offset:[0,0,0]};
   const [x,y,z]=activeFace.pupils[side<0?0:1];
   const plan=createPassagePlan(reverse?'windowReverse':'window',side,{eye:[-.65,reverse?0:-4.35,1.52],forward:[0,1,0],pose,nearWindowStudy});
   const {marks:m}=plan,sign=reverse?-1:1;
   const pupil=plan.sample(m.pupilEnter),pane=plan.sample(m.windowCenter);
   assert.ok(distance(pupil.eye,[center[0]+x*c-y*s,center[1]+x*s+y*c,center[2]+z])<1e-6);
   if(reverse){
     // Both ordinary and guided reverse paths retain the pupil position and
     // interior sightline, then face the genuine portrait before external
     // geometry leaves the field. The latter is the fixed black-frame point.
     const retreat=[-s*sign,c*sign,0],component=pupil.forward.reduce((v,x,i)=>v+x*retreat[i],0);
     // Solstice 34 introduced the interior-facing reversal. Looking in
     // the direction of retreat here would show the unscanned exterior.
     assert.ok(component<-.90,'pupil must retain the interior sightline');
     assert.ok(Math.abs(Math.hypot(...pupil.forward)-1)<1e-6);
     const f=plan.sample(m.pupilEnter+3),[ax,ay,az]=activeFace.aim;
     const face=[center[0]+ax*c-ay*s,center[1]+ax*s+ay*c,center[2]+az],d=face.map((x,i)=>x-f.eye[i]),n=Math.hypot(...d);
     assert.ok(f.forward.reduce((v,x,i)=>v+x*d[i]/n,0)>.995,'gaze must return to source portrait before exterior coverage vanishes');
   }else assert.ok(distance(pupil.forward,[-s*sign,c*sign,0])<1e-6);
   assert.ok(distance(local(pane),windowPane(side))<1e-6);
   assert.ok(distance(pane.forward,[0,1,0])<1e-6);
   let prev=plan.sample(0);
   for(let t=1/30;t<plan.duration;t+=1/30){
    const f=plan.sample(t);
    assert.ok(distance(f.forward,prev.forward)<.05,'gaze discontinuity '+t+' '+f.stage);
    if(t>m.inside+.04&&t<(reverse?m.pupilEnter-1.9:m.roomExpanded))assert.ok(sign*(local(f)[1]-local(prev)[1])>0,'stalled '+t);
    prev=f;
   }
  }
 });
}
test('real backing intersects each path and fades on the interior side',()=>{
 const data=gunzipSync(readFileSync(new URL('../assets/window-light-backing.spz',import.meta.url)));
 for(const [x,z] of [[-1.935,2.05],[.47,2.10]]){
  let count=0;
  for(let i=0;i<data.readUInt32LE(8);i++){
   const [a,b,c]=[0,3,6].map(k=>data.readIntLE(16+9*i+k,3)/2**data[13]);
   if(Math.hypot(a-x,c-z)<.04&&b< -2.89)count++;
  }
  assert.ok(count>0);
 }
 for(const module of ['shaders','review-next1-shaders-stitch6'])assert.match(readFileSync(new URL('../engine/'+module+'.js',import.meta.url),'utf8'),/smoothstep\(-2\.60,-2\.12,roomLightPoint\(eye\).y\)/);
});
test('room light floor preserves blackout and source energies',()=>{
 for(const a of roomLooks){
  const f=lightFrame({room:a.gain,head:Array(7).fill(0),ambient:[a.ambient,0]}, {},{neutral:true});
  assert.ok(a.name==='Blackout'?f.ambient[0]===.003:f.ambient[0]>=.012);
  assert.ok([...f.axes,...f.room].every(Number.isFinite));
  a.gain.forEach((g,i)=>assert.ok(Math.abs(f.room[4*i+3]-g*.58*1.9)<1e-6));
 }
});
