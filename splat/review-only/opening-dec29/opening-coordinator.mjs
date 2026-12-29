/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Detached review proposal. Never import into live renderer until sort provenance and visual gates pass.
export const openingWeights=Object.freeze({head:.35,room:.30,ball:.12,can:.12,cheese:.055,sponge:.055});
const groups=Object.freeze({ball:11,can:12,cheese:13,sponge:14});
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*x*(10+x*(-15+6*x));};
const finite=x=>Number.isFinite(x)&&x>=0;
export function chooseOpeningDestination(eligible,random=Math.random){
 const keys=Object.keys(openingWeights).filter(k=>eligible?.[k]===true);
 if(!keys.includes('head'))throw Error('Head fallback not eligible');
 const unit=random();if(!(unit>=0&&unit<1))throw Error('Invalid opening RNG');
 let cursor=unit*keys.reduce((sum,k)=>sum+openingWeights[k],0);
 for(const k of keys){cursor-=openingWeights[k];if(cursor<0)return k;}return keys.at(-1);
}
// Exact count gates retained from scene.js destinationReady and objects.js presentedObjectFade.
// Provenance checks must be made at actual sort-request and accepted-result boundaries.
export function readyOpeningReceipt(r,request,{budget,fixturePoints,lighting,backing}){
 if(!r||!request||r.epoch!==request.epoch||r.generation!==request.generation||
 r.subject!==request.subject||r.owner!=='opening'||r.poseKey!==request.poseKey||
 r.seq!==request.seq||r.accepted!==true||!Number.isSafeInteger(r.seq)||!finite(budget)||budget<=0)return false;
 const c=r.counts||{},s=request.subject;
 if(s==='head')return finite(c.head)&&c.head>Math.min(12000,budget*.18);
 if(s==='room')return finite(c.room)&&c.room>=Math.min(30000,budget*.31)&&
       (!lighting||finite(fixturePoints)&&finite(c.lights)&&c.lights>=fixturePoints)&&
       (!backing||finite(c.repair)&&c.repair>Math.min(1000,budget*.008));
 const g=groups[s],i=request.slot;
 return g!=null&&Number.isInteger(i)&&i>=0&&i<4&&c.objectSlotGroups?.[i]===g&&
       finite(c.objectSlots?.[i])&&c.objectSlots[i]>=Math.max(1,Math.min(1800,Math.floor(budget*.018)));
}
export function createOpeningCoordinator({epoch,eligible,random=Math.random,holdSeconds=25,fadeSeconds=9,waitSeconds=12}){
 if(!Number.isSafeInteger(epoch)||!finite(holdSeconds)||!(fadeSeconds>0)||!(waitSeconds>0))throw Error('Invalid opening plan');
 let subject=chooseOpeningDestination(eligible,random),generation=1,receiptSeq=-1,
 lastValidSeq=-1,pending=null,streak=0,cloudAge=0,waitAge=0,blendAge=0,stage='hold',lastReadyAt=null,clock=0;
 function invalidate(){streak=0;lastReadyAt=null;lastValidSeq=-1;}
 const fallback=()=>{subject='head';generation++;receiptSeq=-1;pending=null;invalidate();waitAge=0;blendAge=0;stage='hold';cloudAge=holdSeconds;};
 function issue({seq,poseKey,slot}){
  if(stage==='done'||pending||!Number.isSafeInteger(seq)||seq<=receiptSeq||typeof poseKey!=='string'||!poseKey)return null;
  pending=Object.freeze({epoch,generation,subject,owner:'opening',seq,poseKey,slot});return pending;
 }
 function accept(result,settings){
  const request=pending;
  if(!request||result?.seq!==request.seq||result?.epoch!==epoch||result?.generation!==generation)return false;
  pending=null;receiptSeq=request.seq;const ok=readyOpeningReceipt(result,request,settings);
  if(!ok){invalidate();return false;}
  streak=lastValidSeq===request.seq-1?Math.min(2,streak+1):1;lastValidSeq=request.seq;lastReadyAt=clock;return true;
 }
 function resetEvidence(){// worker restart/route reset/pose invalidation; target intent survives
  if(stage==='done')return;
  generation++;receiptSeq=-1;pending=null;invalidate();
 }
 function step(dt,{active=true}={}){
  if(!finite(dt))throw Error('Invalid opening dt');
  dt=Math.min(dt,.065);if(!active||stage==='done')return state();
  clock+=dt;const ready=streak>=2&&lastReadyAt!==null&&clock-lastReadyAt<=1.25;
  if(stage==='hold'){cloudAge=Math.min(holdSeconds,cloudAge+dt);
    if(cloudAge>=holdSeconds){
      if(ready){stage='reveal';waitAge=0;}
      else if(subject!=='head'){waitAge+=dt;if(waitAge>=waitSeconds)fallback();}
    }
  }else if(stage==='reveal'){
    if(ready){waitAge=0;blendAge=Math.min(fadeSeconds,blendAge+dt);if(blendAge>=fadeSeconds)stage='done';}
    else{waitAge+=dt;if(waitAge>=waitSeconds){stage='retreat';waitAge=0;}}
  }else if(stage==='retreat'){
    // Never jump from partly revealed destination to fallback. Reverse the same blend.
    blendAge=Math.max(0,blendAge-dt);if(blendAge===0){if(subject!=='head')fallback();else{stage='hold';invalidate();}}
  }
  return state();
 }
 function state(){return {epoch,generation,subject,stage,cloudAge,waitAge,blend:smooth(blendAge/fadeSeconds),ready:streak>=2&&lastReadyAt!==null&&clock-lastReadyAt<=1.25,requested:stage!=='done',camera:'opening',handoff:stage==='done'};}
 return {step,issue,accept,resetEvidence,state};
}
// Single uniform expression replacement; preserves exact arrival, manual and light-only behavior.
export function reviewArrivalGrade({introActive,lightOnly,manualMode,reduce,openingAge,introEnd=25}){
 if(lightOnly||manualMode||reduce)return 0;
 if(introActive)return 1;
 const x=Math.min(1,Math.max(0,(openingAge-introEnd-4)/24));
 return .5+.5*Math.cos(Math.PI*x);
}
