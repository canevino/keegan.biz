// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert/strict';
import {coverageGate} from './coverage.mjs';
import {historyArbiter} from './host.mjs';
const a=historyArbiter();
let seq=0,current,upload,proof={},ok=true,poll=true,lost=false,rings=0,draws=0,cancels=0;
const base={gl:{isContextLost:()=>lost},run:{},step:{},scene:1,worker:{},recipe:{},face:'j',source:{},coverage:{},
 fb:{},idBuffer:{},targetGeneration:1,cameraGeneration:1,track:1,audioGeneration:1,w:384,h:216,
 nativeQualified:true,eligible:true,historyIdle:true,discontinuity:false,sortPending:false,sortDiscard:false,
 sortRestarting:false,sortSeq:7,age:9};
const io={
 latch:()=>current,current:s=>ok&&Object.keys(current).every(k=>current[k]===s[k]),
 completedUpload:()=>upload,
 beginCoverage:(s,u)=>({s,u}),cancel:()=>cancels++,
 consumeZero:p=>({...p.s,probe:p,upload:p.u,complete:true,cleanGL:true,alphaSupported:true,cleared:true,drawn:true,...proof}),
 allocate:p=>{assert.equal(++rings,1);return {...p,texture:{}}},free:()=>rings--,
 captureAndFence:()=>({}),drop(){},pollZero:()=>poll,display:()=>{draws++;return true}
};
const gate=coverageGate(io,a);
function start(f={},u={}){
 current={...base,seq:++seq,time:seq/8,...f};
 upload={...current,seq:current.sortSeq,buffer:current.idBuffer,typed:true,complete:true,...u};
 return gate.begin();
}
function clear(){assert.equal(rings,0);const other=a.claim();assert(other);other.release()}
const rival=a.claim();assert.equal(start(),null);rival.release();
function warm(){
 for(let i=0;i<4;i++){
  const token=start();assert(token);assert.equal(a.claim(),null);
  const result=gate.finish(token);
  if(i<2)assert.equal(result,null);
  if(result==='display')break;assert(i<3);
 }
 assert.equal(a.claim(),null);
}
warm();
let cases=0;
for(const f of [{sortPending:true,sortSeq:7},{sortDiscard:true},{sortRestarting:true},{worker:{}},{source:{}},
 {coverage:{}},{targetGeneration:2},{audioGeneration:2},{cameraGeneration:2},{historyIdle:false},
 {nativeQualified:false},{discontinuity:true},{step:{}},{track:2},{w:128},{face:'i'}]){
 assert.equal(start(f),null);clear();cases++;warm();
}
for(const u of [{seq:6},{typed:false},{complete:false},{buffer:{}},{worker:{}},{gl:{}},{scene:0},{run:{}}]){
 assert.equal(start({},u),null);clear();cases++;warm();
}
for(proof of [{probe:{}},{upload:{}},{seq:0},{source:{}},{coverage:{}},{fb:{}},{gl:{}},{h:100},
 {cleared:false},{drawn:false},{complete:false},{alphaSupported:false},{cleanGL:false}]){
 const token=start(),old=draws;assert(token);assert.equal(gate.finish(token),null);assert.equal(draws,old);
 clear();cases++;proof={};warm();
}
let token=start();current.sortPending=true;assert.equal(gate.finish(token),null);clear();
token=start();assert.equal(gate.finish({...token}),null);clear();
token=start();gate.reset();assert.equal(gate.finish(token),null);clear();
warm();poll=false;assert.equal(gate.finish(start()),null);clear();poll=true;
warm();token=start();lost=true;assert.equal(gate.finish(token),null);clear();lost=false;
assert.equal(cancels,4);
assert.equal(start({sortSeq:8,sortPending:true},{seq:7}),null);clear();
assert.equal(start({sortSeq:7}),null);clear();
base.sortSeq=8;warm();gate.dispose();assert.equal(start(),null);clear();
console.log('PASS',cases,'identity/upload/coverage faults plus contention, pending mid-frame, forged handle, reset, timeout, context loss, disposal');
