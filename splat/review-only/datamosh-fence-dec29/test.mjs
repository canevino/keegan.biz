import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {candidate} from './candidate.mjs';
const src=readFileSync(new URL('../../engine/review-next1-ui2-effects-measured1.js',import.meta.url),'utf8');
assert.equal(candidate(src),src);
assert.throws(()=>candidate(src+' ',true));
const code=candidate(src,true).replace('const {glyphs,glyphSdf}=atlas(gl),blueNoise=makeNoise(gl);','const glyphs={},glyphSdf={},blueNoise={};');
const {createEffects}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
function fixture(){
 let bound=[],unit,program,fieldPairs=[],status=1, lost=false, error=0, frame=0, sortEpoch=1, live=new Set(), calls=[], ids=0, textures=new Set(), fb=new Set(), syncs=[];
 const gl=new Proxy({
  NO_ERROR:0,ALREADY_SIGNALED:1,CONDITION_SATISFIED:2,TIMEOUT_EXPIRED:3,WAIT_FAILED:4,
  isContextLost:()=>lost,getError:()=>error,
  createTexture(){const t={id:++ids};textures.add(t);return t},
  createFramebuffer(){const t={};fb.add(t);return t},
  deleteFramebuffer(t){assert(fb.delete(t))},deleteTexture(t){assert(textures.delete(t))},
  FRAMEBUFFER_COMPLETE:9,checkFramebufferStatus:()=>9,
  activeTexture(v){unit=v},TEXTURE0:0,bindTexture(k,t){bound[unit]=t},useProgram(p){program=p},getUniformLocation:(p,k)=>k,uniform1i(k,v){if(k==='previousFlow'&&program.includes('previousFlowReady'))fieldPairs.push([bound[7],bound[v]]);if(k==='previousFlowReady')calls.push(v)},
  fenceSync(){assert(!live.size);const s={};live.add(s);syncs.push(s);return s},
  deleteSync(s){assert(live.delete(s))},
  clientWaitSync(s,f,t){assert.equal(f,0);assert.equal(t,0);assert(live.has(s));assert.equal(s,syncs.at(-1));return status},
  finish(){throw Error('blocking')},
 },{get:(o,k)=>o[k]??(()=>{})});
 const fx=createEffects(gl,(_,fs)=>fs,{},null,()=>({value:0}));
 fx.resize(33,17);
 const initial=textures.size;
 const tex={},owner=[{},{},1,{},'j',tex,'1:1','idle',null];
 function draw(opts={},stamp=owner,t=(frame+1)/60){
  return fx.renderCodecStudy(tex,.8,t,t,stamp,{frame:++frame,sortEpoch,sortPending:false,eligible:true,...opts});
 }
 const seed=()=>assert.equal(draw(),'seed');
 const pass=()=>assert.equal(draw(),'history-pass');
 seed();pass();assert.deepEqual(calls,[0]);pass();assert.deepEqual(calls,[0,1]);
 assert(fieldPairs[0][0]);assert.notEqual(fieldPairs[1][0],fieldPairs[1][1]);assert.equal(fieldPairs[1][1],fieldPairs[0][0]);
 assert.equal(textures.size,initial+1);
 return {run(){
  status=2;pass();assert.equal(fieldPairs[2][1],fieldPairs[1][0]);assert.equal(fieldPairs[2][0],fieldPairs[0][0]);frame++;seed();pass();status=3;seed();assert(!live.size);
  status=1;pass();assert.equal(calls.at(-1),0);pass();
  for(const bad of [{frame},{frame:1},{sortPending:true},{eligible:false},{sortEpoch:0}]){
   assert.equal(draw(bad),false);assert(!live.size);seed();pass();
  }
  sortEpoch++;seed();pass();
  for(const [i,x] of [{},{},2,{},'k',{},'1:2','mic',1].entries()){
   const p=owner.slice();p[i]=x;assert.equal(draw({},p),i===5?false:'seed');seed();pass();
  }
  fx.reset();assert(!live.size);seed();pass();pass();
  fx.resize(65,65);assert(!live.size);assert.equal(textures.size,initial);seed();pass();pass();
  for(let i=0;i<60;i++)pass();
  assert.equal(textures.size,initial+1);assert.equal(fb.size,initial+1);
  fx.disposeMotion();fx.disposeMotion();assert(!live.size);assert.equal(textures.size,initial);assert.equal(fb.size,initial);assert.equal(draw(),false);
 },fault(kind){
  if(kind==='alloc'){
   fx.resize(33,17);seed();pass();gl.checkFramebufferStatus=()=>0;
   assert.equal(draw(),false);assert.equal(textures.size,initial);assert.equal(fb.size,initial);return;
  }
  if(kind==='wait')status=4;
  if(kind==='context')lost=true;
  if(kind==='error')error=1282;
  if(kind==='null')gl.fenceSync=()=>null;
  assert.equal(draw(),false);assert.equal(fx.codecAvailable(),false);
  if(!lost)assert(!live.size);
 }};
}
fixture().run();
for(const k of ['alloc','wait','context','error','null'])fixture().fault(k);
console.log('PASS extracted effects lifecycle, ownership, pending, stale frame, reset, disposal, GL faults');
