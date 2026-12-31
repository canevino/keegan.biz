import test from 'node:test';
import assert from 'node:assert/strict';
import {ballFov} from '../festival/tapestry-rehearsal.mjs?v=solstice35';
import {ballZoom} from '../festival/materials.mjs?v=solstice35';
import {rootFallbackURL,graphicsFallbackError} from '../engine/root-fallback-policy.mjs?v=solstice35';
import {createPassagePlan} from '../engine/routes.js?v=solstice35';

test('narrow Ball projection reserves a margin without changing landscape',()=>{
 for(const [w,h] of [[320,740],[390,844],[400,700],[800,800],[860,480]]){
  const projected=.56*h*Math.tan(50*Math.PI/360)/Math.tan(ballFov(w,h)*Math.PI/360);
  assert.ok(projected<=w*.801);
  if(w>=h)assert.ok(Math.abs(ballFov(w,h)-50)<1e-8);
  assert.equal(ballZoom(0,w,h),1);
  assert.ok(ballZoom(.5,w,h)<ballZoom(1,w,h));
 }
});
test('graphics failures switch once, preserving load and test boundaries',()=>{
 const url='https://keegan.biz/splat/?renderLoad=reduced';
 for(const msg of ['WebGL shader compilation failed','WebGL program link failed','Unsafe upload state'])assert.ok(graphicsFallbackError(Error(msg)));
 assert.equal(graphicsFallbackError(Error('Scan check failed')),false);
 const next=rootFallbackURL(url);
 assert.equal(next,url+'&safe=1');assert.equal(rootFallbackURL(next),null);
 assert.equal(rootFallbackURL(url+'&test'),null);
 assert.equal(rootFallbackURL('https://keegan.biz/splat/check.html'),null);
});
test('the reverse camera finishes turning at the pane without a position or gaze jump',()=>{
 for(const side of [-1,1])for(const nearWindowStudy of [true,false]){
  const p=createPassagePlan('windowReverse',side,{eye:[-.65,0,1.52],forward:[0,1,0],nearWindowStudy});
  const t=p.marks.windowCenter,mid=p.sample(t);
  assert.ok(mid.forward[1]>.99999);
  for(const dt of [-.01,.01]){
   const f=p.sample(t+dt);
   assert.ok(Math.hypot(...f.forward.map((x,i)=>x-mid.forward[i]))<1e-5);
   assert.ok(Math.hypot(...f.eye.map((x,i)=>x-mid.eye[i]))<.001);
  }
 }
});
