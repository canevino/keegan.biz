import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {historyArbiter,detachedSlit} from './host.mjs';
function pinned(file,sha){
 const src=readFileSync(new URL('../../engine/review-next1-'+file+'.js',import.meta.url),'utf8');
 assert.equal(createHash('sha1').update('blob '+Buffer.byteLength(src)+'\0').update(src).digest('hex'),sha);
 return src;
}
const src=pinned('scene','221bc030cefcd1dc743a7e866d7b6df69b5f433c');
assert(pinned('shaders','6a0637bf393072e4bcc6ef0e2ab79009ba5fa287').includes('outHead=vec4(color.rgb*a*headContribution,a)'));
const start=src.indexOf('function experimentalSourceReady()');
const step={},run={row:{step}},worker={},gl={isContextLost:()=>false};
const ctx={experimentalRun:run,test:true,testRun:run,simpleTestMode:false,solo:null,roomStudy:null,
 activeFace:{id:'j'},testState:{step},ready:true,visible:10,sortedSubjects:{head:10},
 sortRestarting:false,worker,experimentalSortWorker:worker,experimentalSortSeq:7,experimentalEntrySeq:1,
 experimentalSortEpoch:1,sceneEpoch:1,guidedSubjectPresented:()=>true,paused:false,reduce:false,
 introActive:false,manualMode:false,passage:null,passageRecovery:null,sceneState:{changing:false},
 subjectFx:{active:false},dragging:false,keys:new Set(),testCameraOverride:false,sceneKind:'head',
 sceneMix:[0,0,0,1],ensemble:{strength:0},celestial:{amount:0},geometry:{mode:'still',headShape:0,
 headMatrix:[1,0,0,0,1,0,0,0,1],headField:[0,0],regional:[0,0,0],shift:[0,0,0,0]},
 presentedPeel:0,presentedFade:[0,0],objectFrame:{slots:[]},fxWeights:new Float32Array(43),
 historyValid:false,laneHistoryValid:false,gl,sceneTarget:{tex:{}},headContributionTarget:{tex:{}},
 sortPending:true,sortSeq:8};
vm.runInNewContext(src.slice(start,src.indexOf('\n}',start)+2),ctx);
assert(ctx.experimentalSourceReady()); // old accepted upload, pending newer sort
ctx.sortPending=false;ctx.sortSeq=7;
ctx.sortedSubjects.room=1;assert(!ctx.experimentalSourceReady());ctx.sortedSubjects.room=0;
const arb=historyArbiter();
let seq=-1,f,active=0,peak=0,dropped=0,captures=0,draws=0,signal=true;
const layers=new Map();
const adapter=detachedSlit({
 snapshot:()=>f,current:x=>x===f,allocate:p=>{
  assert.equal(active,0);active=p.bytes;peak=Math.max(peak,active);
  return {...p,texture:{}};
 },free(){active=0;layers.clear()},
 captureAndFence(x,r,l){assert(l>=0&&l<8);captures++;return {l,time:x.time}},
 pollZero:s=>{if(signal)layers.set(s.l,s.time);return signal},
 drop(){dropped++},
 display(x,r,p,amount){
  assert(amount>0&&p.count<=8&&p.count>=2);
  p.layers.forEach((l,i)=>assert(Math.abs(x.time-layers.get(l)-p.ages[i])<1e-8));
  draws++;return true;
 }
},arb);
function frame(p={}){
 seq++;
 f={seq,gl,run,step,worker,scene:1,track:1,recipe:step,source:ctx.sceneTarget.tex,coverage:ctx.headContributionTarget.tex,
 targetGeneration:1,audioGeneration:1,cameraGeneration:1,w:1920,h:1080,age:seq/24,time:seq/24,
 eligible:ctx.experimentalSourceReady(),nativeQualified:true,face:'j',historyIdle:true,sortPending:ctx.sortPending,
 uploadSeq:ctx.experimentalSortSeq,sortSeq:ctx.sortSeq,sourceSeq:seq,coverageSeq:seq,coverageCleared:true,discontinuity:false,...p};
 return adapter.present();
}
for(let n=0;n<864;n++)frame();
assert.equal(peak,512*288*8*4);assert.equal(captures,264);assert.equal(draws,719);assert.equal(dropped,captures);
console.log({mockFrames:864,draws,captures,peak});
const rival=arb.claim();assert(rival);assert.equal(frame({age:10}),null);assert.equal(active,0);rival.release();
for(const defect of [{nativeQualified:false},{sortPending:true},{sortSeq:8},{coverageSeq:1},{coverageCleared:false},
 {historyIdle:false},{discontinuity:true},{sourceSeq:4},{face:'k'},{coverage:ctx.sceneTarget.tex},
 {worker:{}},{cameraGeneration:2},{audioGeneration:2},{track:3},{targetGeneration:2},{gl:{isContextLost:()=>true}}]){
 frame({age:10});assert(active);assert.equal(arb.claim(),null);
 assert.equal(frame({age:10,...defect}),null);assert.equal(active,0);
}
frame({age:10});signal=false;assert.equal(frame({age:10}),null);assert.equal(active,0);signal=true;
frame({age:10});adapter.reset();assert(!active);frame({age:10});adapter.dispose();assert(!active);assert.equal(frame({age:10}),null);
assert.equal(captures,dropped);assert.equal(draws,719);
console.log('PASS actual host predicate boundary and detached mock lifecycle');
