// SPDX-License-Identifier: AGPL-3.0-only
// Detached contract only. Never construct from page flags or an exported debug receipt.
import {createSlitHistoryController,slitHistoryProfile,slitEnvelope} from '../slit-history-dec29/slit-study.mjs';

// The renderer must own this single arbiter across ALL temporal passes.
// An outstanding lease cannot be preempted while the ring is in use.
export function historyArbiter(){
 let live=null;
 return Object.freeze({claim(){
  if(live)return null;
  const id=live={};
  return Object.freeze({owns:()=>live===id,release(){if(live===id)live=null;}});
 }});
}

export function detachedSlit(host,arbiter){
 const ctl=createSlitHistoryController();
 let lease,ring,key,owner,pending,last=-1,lastTime=0,lastAge=-1,dead=false,busy=false;
 function reset(){
  const old=ring,p=pending,l=lease;
  ring=pending=lease=key=owner=null;lastAge=-1;ctl.reset();
  try{if(p)host.drop(p.sync);}
  finally{try{if(old)host.free(old);}finally{l?.release();}}
  return null;
 }
 function present(){
  if(dead||busy)return null;
  busy=true;
  try{
   // Internal, freshly latched renderer state. Host authenticates G6, upload
   // identity, camera continuity, current MRT clear/write and resource limits.
   const f=host.snapshot();
   if(!f||!Number.isSafeInteger(f.seq)||f.seq<0||f.seq<=last)return reset();
   const gap=last>=0&&f.seq!==last+1;last=f.seq;
   const profile=slitHistoryProfile(f.w,f.h);
   const stamp=[f.gl,f.run,f.step,f.worker,f.scene,f.track,f.recipe,f.source,
    f.coverage,f.targetGeneration,f.audioGeneration,f.cameraGeneration,f.w,f.h];
   if(gap||!profile||!Number.isFinite(f.time)||f.time<0||stamp.some(x=>x==null)||!f.source||!f.coverage||f.source===f.coverage||
      f.face!=='j'||f.eligible!==true||f.nativeQualified!==true||f.sortPending!==false||
      f.discontinuity!==false||f.uploadSeq!==f.sortSeq||!Number.isSafeInteger(f.sortSeq)||f.sortSeq<0||
      f.sourceSeq!==f.seq||f.coverageSeq!==f.seq||f.coverageCleared!==true||
      f.historyIdle!==true||!Number.isFinite(f.age)||f.age<0||f.age>=33||f.age<lastAge||
      !host.current(f)||f.gl.isContextLost())return reset();
   if(key&&!stamp.every((v,i)=>Object.is(v,key[i])))return reset();
   lastAge=f.age;
   if(!lease){
    lease=arbiter.claim();if(!lease)return reset();
    ring=host.allocate(profile);
    if(!ring||ring.width!==profile.width||ring.height!==profile.height||ring.texture===f.source||ring.texture===f.coverage||!ring.texture||
       ring.bytes!==profile.bytes||ring.layers!==8)return reset();
    owner={};key=stamp;ctl.begin(owner);
   }
   const valid=()=>lease?.owns()&&host.current(f)&&!f.gl.isContextLost();
   if(!valid())return reset();
   if(pending){
    // Never wait or reuse a layer after an uncertain copy.
    if(pending.owner!==owner||host.pollZero(pending.sync)!==true||!valid())return reset();
    const p=pending;pending=null;host.drop(p.sync);
    if(!ctl.commit(p.ticket,true))return reset();
   }
   // Freeze committed layers before offer. Display before capture in the
   // same ordered context, with ages rebased to this actual frame.
   const previous=ctl.plan(owner);
   const offer=ctl.offer({owner,seq:f.seq,time:f.time,verified:true,discontinuity:false});
   if(offer.kind==='hold')return reset();
   const amount=slitEnvelope(f.age);
   let displayed=false;
   if(previous&&amount){
    const entries=previous.layers.map((layer,i)=>[layer,previous.ages[i]+f.time-lastTime])
     .filter(([,age])=>age>=.02&&age<=1);
    if(entries.length>=2){
     const plan={count:entries.length,layers:entries.map(x=>x[0]),ages:entries.map(x=>x[1])};
     if(!valid()||host.display(f,ring,plan,amount)!==true||!valid())return reset();
     displayed=true;
    }
   }
   lastTime=f.time;
   if(offer.kind==='capture'){
    const sync=host.captureAndFence(f,ring,offer.ticket.layer);
    if(!sync)return reset();
    pending={owner,sync,ticket:offer.ticket};
    if(!valid())return reset();
   }
   return displayed?'display':null;
  }catch{dead=true;return reset();}
  finally{busy=false;}
 }
 return Object.freeze({present,reset,dispose(){dead=true;reset();}});
}
