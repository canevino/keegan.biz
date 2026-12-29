import {overlay,caller,renderer} from './guided.mjs';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {spawnSync} from 'node:child_process';
const read=p=>readFileSync(new URL('../../'+p,import.meta.url),'utf8');
const scene=read(caller),effects=read(renderer),visual=read('engine/review-next1-visual-test.js');
const original=overlay(scene,effects),review=overlay(scene,effects,true);
assert.deepEqual(original,{[caller]:scene,[renderer]:effects});
assert.throws(()=>overlay(scene+' ',effects,true));
const harness=readFileSync(new URL('test.mjs',import.meta.url),'utf8');
const mock=harness.slice(harness.indexOf('function fixture()'),harness.indexOf(' const seed='));
for(const [name,map] of Object.entries({original,review})){
 const src=map[caller];
 const syntax=spawnSync(process.execPath,['--input-type=module','--check'],{input:src});
 assert.equal(syntax.status,0,String(syntax.stderr));
 const code=map[renderer].replace('const {glyphs,glyphSdf}=atlas(gl),blueNoise=makeNoise(gl);','const glyphs={},glyphSdf={},blueNoise={};');
 const {createEffects}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
 const {fx,gl,calls,live}=Function('assert','createEffects',mock+'return {fx,gl,calls,live}};return fixture()')(assert,createEffects);
 const step={clean:true,scene:'head',codecStudy:48,inspect:true};
 const ctx={Uint32Array,test:true,testRun:{},testState:{step,age:7},solo:null,simpleTestMode:false,roomStudy:null,
  experimentalRun:null,cueLeaseTrace:null,worker:{},idBuffer:{},sceneEpoch:1,sortSeq:1,sortPending:false,sortDiscard:false,
  sortRestarting:false,visible:10,ready:true,failed:false,sceneKind:'head',sceneState:{changing:false},sceneMix:[0,0,0,1],
  sortedSubjects:{head:10},subjectFx:{active:false},fxWeights:new Float32Array(43),paused:false,reduce:false,introActive:false,
  manualMode:false,passage:null,ensemble:{strength:0},geometry:{headShape:0},celestial:{amount:0},objectFrame:{slots:[]},
  presentedFade:[0],activeFace:{id:'j'},phase:1,sceneTarget:{fb:{},tex:{}},cv:{width:33,height:17},
  window:{roomMusic:{codecSourceEpoch:'1:1',source:'idle'}},historyValid:false,laneHistoryValid:false,
  glyphPostOwner:false,paperPostOwner:false,codecPostOwner:false,glyphStudyFrame:()=>null,paperStudyFrame:()=>null,
  simpleObjectGroup:()=>0,gl,effects:fx,$:()=>({}),sortDirty:false};
 for(const id of scene.split('\n')[6].match(/\b\w+Id\b/g))ctx[id]=-2;
 const results=[],fn=fx.renderCodecStudy;
 fx.renderCodecStudy=(...args)=>{const r=fn(...args);results.push(r);return r};
 gl.blitFramebuffer=()=>results.push('clean');
 const extract=(s,k)=>{const start=s.indexOf('function '+k+'(');assert(start>=0,k);
  const end=s.indexOf('\n}',start);return s.slice(start,end+2)};
 const inline=k=>src.split('\n').find(l=>l.trim().startsWith('function '+k+'('));
 const chunks=[visual.match(/export const codecStudyId=48;/)[0].slice(7),extract(visual,'codecStudyFrame'),
  ...['guidedSubjectPresented','reconstructionId','reconstructionFrame','sourceReconstructionEligible','experimentalSourceFallback'].map(k=>extract(src,k)),
  inline('codecFrame'),src.slice(src.indexOf('function post(now,'),src.indexOf('function shader(type,source)'))];
 if(name==='review')chunks.push(src.slice(src.indexOf('let motionUpload='),src.indexOf('function retireSort()')),inline('retireSort'));
 vm.createContext(ctx);vm.runInContext(chunks.join('\n'),ctx);
 function upload(){ctx.captureMotionUpload?.({ids:new Uint32Array(10),visible:10,seq:ctx.sortSeq})}
 let t=0;
 function draw(){
  if(name==='review')vm.runInContext('motionFrame++',ctx);
  ctx.post(1000+(++t)*20,{});return results.at(-1);
 }
 upload();assert.equal(draw(),'seed');assert.equal(draw(),'history-pass');assert.equal(draw(),'history-pass');
 if(name==='original'){assert.equal(live.size,0);assert.deepEqual(calls,[]);continue;}
 assert.deepEqual(calls,[0,1]);
 ctx.sortPending=true;assert.equal(draw(),'clean');assert(!live.size);
 ctx.sortPending=false;ctx.sortSeq++;assert.equal(draw(),'clean');upload();assert.equal(draw(),'seed');
 assert.equal(draw(),'history-pass');ctx.window.roomMusic.codecSourceEpoch='2:1';assert.equal(draw(),'seed');
 ctx.window.roomMusic.trackEvent={serial:3};assert.equal(draw(),'seed');
 ctx.retireSort();assert.equal(draw(),'clean');upload();assert.equal(draw(),'seed');
 for(const k of ['paused','reduce','sortDiscard','sortRestarting','simpleTestMode']){
  ctx[k]=true;assert.equal(draw(),'clean');ctx[k]=false;assert.equal(draw(),'seed');
 }
 ctx.fxWeights[17]=1;assert.equal(draw(),'clean');ctx.fxWeights[17]=0;
 ctx.testState.age=31;assert.equal(draw(),'clean');ctx.testState.age=8;assert.equal(draw(),'seed');
 ctx.idBuffer={};assert.equal(draw(),'clean');upload();assert.equal(draw(),'seed');
 fx.disposeMotion();
}
console.log('PASS pinned original and opt-in guided post, real codec envelope and renderer, mocked GL and scene state');
