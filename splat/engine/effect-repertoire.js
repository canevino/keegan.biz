// SPDX-License-Identifier: AGPL-3.0-only
// Nominate one lead for the existing optical phrase. Only a presented frame
// can spend its hold time. A request or a history priming pass doesn't count.
import {effectProfiles} from './policy.js?v=optics2';

const sort=18, mosh=17;
const experimental=new Set([4,5,8,10,12,13,14,16,17,18,19,21,22,23,32,34,36,37,38]);
const all=effectProfiles.map((_,k)=>k);
const unit=v=>Number.isFinite(v)?Math.min(1,Math.max(0,v)):0;

export function canFeature(plan){
 return !plan?.material&&!plan?.studyTreatment&&!plan?.auxiliary&&
   !['peel','celestial','spatial','cloud'].includes(plan?.family)&&
   !(plan?.family==='object'&&plan.variant==='cloud');
}

export function createEffectRepertoire(random=Math.random){
 let remaining,current,previous,count,turn,cycle,again,until,elapsed;
 const retry=new Map();
 function reset(){
  remaining=new Set(all);current=null;previous=-1;count=turn=cycle=elapsed=0;
  again=sort;until=6;retry.clear();
 }
 reset();

 function select({preferred,affinity,story}){
  turn++;
  if(!remaining.size){remaining=new Set(all);cycle++;}
  const available=k=>k!==previous&&(retry.get(k)||0)<=turn;
  // Open with the two history/raster signatures. Bring one back between
  // groups of other leads without consuming a slot from the unseen set.
  for(const k of [sort,mosh])if(remaining.has(k)&&available(k))return k;
  if(count>=until&&available(again)){
   const k=again;again=k===sort?mosh:sort;until=count+5;return k;
  }
  let pool=[...remaining].filter(available);
  if(!pool.length)pool=all.filter(available);
  if(!pool.length)return -1;
  if(pool.includes(preferred))return preferred;
  const strange=pool.filter(k=>experimental.has(k));
  if(strange.length&&(!experimental.has(previous)||count<4))pool=strange;
  const weights=pool.map(k=>{
   const family=effectProfiles[k].family;
   const motion=['temporal','fracture'].includes(family);
   const fit=motion?unit(story.impactOptics)+unit(story.pressure):
     family==='optics'?unit(story.space)+unit(story.harmony):unit(story.texture);
   const variety=family===effectProfiles[previous]?.family ? .28 : 1;
   return variety*(.4+Math.max(0,Math.min(3,affinity?.(k)||0))+fit);
  });
  let n=random()*weights.reduce((s,w)=>s+w,0);
  return pool[weights.findIndex(w=>(n-=w)<0)]??pool[0];
 }

 function update(dt,{enabled,strength,preferred=-1,story={},grid,affinity,jump=false,openingPortrait=false},targets){
  dt=Math.min(.2,unit(dt));
  if(jump){current=null;elapsed=0;return null;}
  if(!enabled||!(strength>.06)){
   elapsed=0;
   // Finish a substantial hold on the outgoing cut. Retry interrupted
   // attacks after the next clean arrival, with no credit for the gap.
   if(current&&current.visible>=current.hold)complete();
   if(current)current.visible=0;
   return null;
  }
  if(current){
   const downbeat=grid?.confidence>.60&&!grid.held&&grid.meterConfidence>.50&&
     grid.beatInBar===1&&grid.phase<.25;
   if(current.visible>=current.hold&&(downbeat||story.major||current.visible>=current.hold+1.4))complete();
   else if(current.idle>14){
    // A missing history owner or persistently slow GPU must not block
    // unrelated effects. The missed lead remains owed.
    retry.set(current.lead,turn+5);current=null;
   }
  }
  if(!current){
   // One developing plate over the settled portrait. Do not prime the
   // motion history while the camera is about to leave the face.
   if(openingPortrait&&(count>0||retry.has(sort)))return null;
   const lead=select({preferred,affinity,story});
   if(lead<0)return null;
   current={lead,visible:0,idle:0,hold:4.2+1.8*(1-unit(story.pace))};
   elapsed=0;
  }
  current.idle+=dt;
  elapsed=Math.min(.2,elapsed+dt);
  const k=current.lead;
  const level=effectProfiles[k].max*strength;
  current.threshold=level*.52;
  // Keep quiet supporting detail from the music recipe. Never run a
  // second heavy history/sort pass against the featured image.
  for(let i=0;i<targets.length;i++){
   if(i===k)targets[i]=level*(.87+.12*unit(story.impactOptics));
   else if(i===sort||i===mosh||effectProfiles[i].salience>.75)targets[i]=0;
   else targets[i]=Math.min(targets[i]*.5,level*.24);
  }
  return current;
 }
 function complete(){
  previous=current.lead;remaining.delete(previous);retry.delete(previous);
  count++;current=null;
 }
 function present(weight,passes){
  const dt=elapsed;elapsed=0;
  if(!current||!passes||!(weight>=current.threshold))return;
  const k=current.lead;
  if(k===mosh&&!passes.flowed||k===sort&&!passes.sorted||k===8&&!(passes.glyph>=.65)||
    (k===12||k===16)&&!passes.history)return;
  current.visible+=dt;current.idle=0;
 }
 function diagnostics(){
  return {cycle,count,remaining:remaining.size,lead:current?.lead??-1,visible:current?.visible??0,previous};
 }
 return {reset,update,present,diagnostics};
}
