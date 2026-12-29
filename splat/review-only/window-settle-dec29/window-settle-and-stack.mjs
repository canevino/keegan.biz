/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Detached exact-anchor source adapter; do not import into production.
export const routePins=Object.freeze({
 'splat/engine/routes.js':{blob:'1ed30a3e565caf9d1edae4fc7a46273bf072d85e',chars:28927},
 'splat/engine/review-next1-routes.js':{blob:'e623b86db6117a72fa586fbeaa13f5bd7e6daf47',chars:40106}
});
export const before="append('Turn / reveal room and window',11,reveal,unit(sub(focus,reveal)),{scene:ROOM,kind:'room',angle:63,endVelocity:[0,0,0]});";
export const after="append('Turn / reveal room and window',11,reveal,[0,1,0],{scene:ROOM,kind:'room',angle:63,endVelocity:[0,0,0]});";
export function patchWindowSettlement(source,path,blob){
 const pin=routePins[path];if(!pin||pin.blob!==blob||typeof source!=='string'||pin.chars!==source.length)throw Error('Unpinned route source');
 if(source.split(before).length!==2||source.includes(after))throw Error('Expected unique untouched look-back anchor');
 const output=source.replace(before,after);if(output.replace(after,before)!==source)throw Error('Unexpected source change');return output;
}
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*x*(10+x*(-15+6*x));};
// Existing policy IDs, conservative subset only. No new passes or reconstruction
// route. 8 is legacy glyph reconstruction, NOT dedicated advanced ASCII study.
const leadChoices=Object.freeze([[7,1.2,.42],[8,1.0,.34],[6,.9,.30],[15,.65,.28],[27,.7,.30],[28,.8,.36],[30,.9,.28]]);
const supportChoices=Object.freeze([[0,.8,.15],[1,.9,.14],[2,.8,.14],[25,.75,.15],[26,.55,.12],[31,.8,.18],[33,.9,.18],[41,.65,.13]]);
function weighted(rows,random){let pick=random()*rows.reduce((n,r)=>n+r[1],0);return rows.find(r=>(pick-=r[1])<0)||rows.at(-1);}
export function planNaturalCrossingStack({automatic,variant,plannedScore,guided,roomStudy,random,profiles,compatibility}){
 if(!automatic||variant!=='window'||plannedScore||guided||roomStudy||random()>=.55)return null;
 const [id,,gain]=weighted(leadChoices,random),p=profiles[id];
 const candidates=supportChoices.filter(([k])=>profiles[k].family!==p.family&&compatibility(k,[id])>=.70);
 const row=candidates.length&&random()<.75?weighted(candidates,random):null;
 return Object.freeze({lead:id,leadGain:gain,support:row?row[0]:null,supportGain:row?row[2]:0});
}
// The crossing owner supplies fresh destination evidence and the actual route
// clock, NEVER wall time. This produces targets only; existing FX lease/attack/
// release/cost governors and guided overrides are still required in integration.
export function crossingStackTargets(plan,{age,marks,duration,ready,paused,reduced,settling,frameMs,profiles}){
 const out=new Float64Array(43);
 if(!plan||!ready||paused||reduced||settling||!Number.isFinite(age)||!Number.isFinite(frameMs)||frameMs>48)return out;
 const start=marks.roomCross+2,end=duration-1;
 if(!Number.isFinite(start)||!Number.isFinite(end)||end-start<12)return out;
 const envelope=ease((age-start)/5)*ease((end-age)/6);
 if(envelope<=0)return out;
 const perf=Math.max(0,Math.min(1,(48-frameMs)/14));
 out[plan.lead]=Math.min(profiles[plan.lead].max,plan.leadGain*envelope*perf);
 if(plan.support!=null)out[plan.support]=Math.min(profiles[plan.support].max,plan.supportGain*envelope*perf);
 const cost=out.reduce((n,x,i)=>n+x*profiles[i].cost,0);
 if(cost>.35)for(let i=0;i<out.length;i++)out[i]*=.35/cost;return out;
}
export function verifyWindowSettlement(sources,factory,policy){
 let checks=0;const check=(v,name)=>{if(!v)throw Error(name);checks++;};
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),strip=x=>{let {forward,aim,...rest}=x;return rest;};
 const angle=(a,b)=>Math.acos(Math.max(-1,Math.min(1,a.reduce((sum,x,i)=>sum+x*b[i],0))))*180/Math.PI;
 const starts=[{eye:[-.65,-3.55,1.65],forward:[0,1,0]},{eye:[-.45,.2,1.7],forward:[0,-1,0]}];
 const identity=[1,0,0,0,1,0,0,0,1];
 const report=[];
 for(const [path,pin] of Object.entries(routePins)){
  const source=sources[path],next=patchWindowSettlement(source,path,pin.blob);
  check(next.replace(after,before)===source,'exact reversible patch');
  let failed=false;try{patchWindowSettlement(next,path,pin.blob);}catch{failed=true;}check(failed,'already patched refused');
  const old=factory(source),updated=factory(next);
  for(const side of [-1,1])for(const seed of starts){
   const start={...seed,velocity:[0,0,0],pose:{rotation:identity,offset:[0,0,0]},mix:[1,0,1,1],fov:48};
   for(const variant of ['window','windowReverse','ear','earReverse','eyes','return','nested','direct','pulse']){
    const a=old(variant,side,start),b=updated(variant,side,start);
    check(a.duration===b.duration&&eq(a.marks,b.marks)&&eq(a.finalLayout,b.finalLayout)&&a.prewarm===b.prewarm&&a.prewarmHead===b.prewarmHead,'timing/marks/gates unchanged');
    for(let i=0;i<=Math.ceil(a.duration*20);i++){
     const t=Math.min(a.duration,i/20),x=a.sample(t),y=b.sample(t);
     if(variant!=='window'||t<=a.marks.roomExpanded){check(eq(x,y),'unmodified route/crossing/reverse');continue;}
     check(eq(strip(x),strip(y)),'geometry/position/scale/fov/metadata unchanged');
     check(angle(y.forward,[0,1,0])<.00001,'settled forward gaze');
    }
    if(variant==='window'){
     const beforeAngle=angle(a.sample(a.marks.roomExpanded).forward,a.sample(a.duration).forward);
     const afterAngle=angle(b.sample(b.marks.roomExpanded).forward,b.sample(b.duration).forward);
     check(beforeAngle>150&&afterAngle<.00001,'removes final nonessential look-back');
     report.push({path,side,beforeAngle,afterAngle});
    }
   }
  }
 }
 const {effectProfiles:profiles,compatibility}=policy;
 const opts={automatic:true,variant:'window',profiles,compatibility};
 let selected=0;
 for(let i=0;i<1000;i++){
  let state=i+123;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  random();random();const plan=planNaturalCrossingStack({...opts,random});
  if(plan){
   selected++;check(leadChoices.some(r=>r[0]===plan.lead),'bounded lead');
   if(plan.support!=null)check(profiles[plan.lead].family!==profiles[plan.support].family&&compatibility(plan.support,[plan.lead])>=.7,'compatible support');
   for(let age=0;age<52;age+=.5){
    const input={age,marks:{roomCross:25},duration:51,ready:true,frameMs:34,profiles};
    const out=crossingStackTargets(plan,input),sum=out.reduce((n,v,j)=>n+v*profiles[j].cost,0);
    check(sum<=.350000001&&out.filter(x=>x>0).length<=2,'low cost and bounded layers');
    check(out.every((v,j)=>v>=0&&v<=profiles[j].max),'profile max');
    if(age<=27||age>=50)check(!out.some(v=>v>0),'no pupil/window gate; source recovery');
    for(const disabled of [{ready:false},{paused:true},{reduced:true},{settling:true},{frameMs:49}])check(!crossingStackTargets(plan,{...input,...disabled}).some(v=>v>0),'hold/recovery/perf suppresses stack');
   }
  }
 }
 check(selected>400&&selected<700,'some routes intentionally clean');
 for(const disabled of [{automatic:false},{guided:true},{roomStudy:true},{plannedScore:true},{variant:'ear'}])check(planNaturalCrossingStack({...opts,random:()=>0,...disabled})===null,'restricted route no stack');
 return {checks,selected,report};
}
