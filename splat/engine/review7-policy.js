/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis.
 * Modified 2026-12-08 (V80). SPDX-License-Identifier: AGPL-3.0-only
 * See LICENSE.txt and source.html. No warranty. */
// Foreground clocks share elapsed time; bounded integration prevents large camera jumps.
export function frameSteps(elapsed){const seconds=Math.max(0,Number.isFinite(elapsed)?elapsed:0)/1000;const step=Math.min(seconds,.20);return {camera:step,composition:step};}
// Profiles in mixer order. [maximum, attack seconds, release seconds, evolution period,
// relative GPU cost, family, visual salience]. Manual mixer bypasses automatic constraints.
export const effectProfiles=[
 ['monochrome',.64,5,7,19,.05,'tone',.45],['channel shift',.84,4,6,17,.05,'tone',.55],['color folding',.85,4,6,21,.05,'tone',.52],['negative',.90,5,7,26,.05,'tone',.90],
 ['pixelation',.88,5,7,18,.10,'raster',.88],['image folding',.90,5,8,24,.18,'optics',.92],['misregistration',.90,3,5,15,.12,'print',.55],['dithering',.86,4,7,22,.60,'print',.66],['glyph reconstruction',.94,6,7,29,.75,'raster',1],
 ['wave displacement',.92,4,6,20,.15,'optics',.75],['split image',.85,4,7,18,.13,'fracture',.86],['threshold',.65,5,8,24,.12,'tone',.85],['feedback warp',.80,5,7,23,.22,'temporal',.76],['recursive optical folds',.96,6,8,28,.27,'optics',1],['fractal refraction',.92,5,8,26,.60,'optics',.93],['material textures',.72,5,7,23,.18,'print',.58],
 ['temporal mosaic',.72,5,7,20,.26,'temporal',.88],['datamosh',.82,5,8,28,1.40,'temporal',1],['pixel sorting',.94,5,7,23,1.50,'raster',1],['jpeg corruption',.86,4,7,17,.22,'fracture',.81],['rgb splitting',.92,3,5,16,.20,'print',.69],['shader glitch',.87,4,7,19,.18,'optics',.83],['fragmentation',.92,5,8,23,.50,'fracture',.96],['misalignment',.87,4,7,20,.20,'fracture',.83],
 ['linewarp',.78,4,6,18,.15,'fracture',.66],['posterize',.88,5,7,25,.10,'tone',.74],['gaussian blur',.62,6,8,26,.65,'soft',.48],['halftone',.72,5,7,23,.23,'print',.71],['stochastic dithering',.79,4,7,21,.22,'print',.63],['bloom / ink bleed',.90,5,8,27,.55,'soft',.63],['contour outlines',.82,4,7,21,.25,'print',.73],['sharpen',.66,5,7,20,.25,'print',.43],
 ['vhs smear',.79,4,6,18,.20,'fracture',.65],['scanlines',.75,4,6,19,.10,'print',.42],['kaleidoscope',.95,6,9,30,.40,'optics',1],['emboss',.45,5,8,24,.26,'tone',.65],['displacement field',.94,5,7,25,.28,'optics',.90],['tile mosaic',.90,5,8,25,.20,'raster',.90],['solarize',.82,5,8,24,.10,'tone',.86],['duotone',.91,5,7,27,.10,'tone',.82],['lens distortion',.92,5,8,28,.12,'optics',.86],['chromatic aberration',.85,4,6,18,.18,'print',.66],['motion blur',.65,5,7,22,.50,'soft',.54]
].map(([name,max,attack,release,period,cost,family,salience])=>({name,max,attack,release,period,cost,family,salience,holdMin:period*.65,holdMax:period*1.5}));
const conflicts=[[5,13,.30],[13,40,.32],[13,14,.38],[9,21,.40],[14,40,.38],[5,40,.40],[0,35,.32],[0,11,.35],[11,35,.25],[11,38,.45],[7,27,.35],[7,28,.35],[8,27,.26],[8,37,.43],[4,37,.35],[13,34,.50],[26,31,.30],[26,42,.40],[16,17,.44],[17,18,.48],[12,17,.55],[3,38,.55]];
export function compatibility(k,active){return conflicts.reduce((w,[a,b,f])=>w*((k===a&&active.includes(b)||k===b&&active.includes(a))?f:1),1);}
export function limitAutomaticEffects(values,frameMs,opening=false){
 for(let i=0;i<43;i++)values[i]=Math.min(effectProfiles[i].max,Math.max(0,Number.isFinite(values[i])?values[i]:0));
 const caps=opening?{0:.28,8:.45,11:.32,15:.38,16:.35,17:.38,26:.30,27:.35,35:.20,38:.50}:{};
 for(const [k,v] of Object.entries(caps))values[k]=Math.min(values[k],v);
 // Soft interaction rules: neither member is forbidden, even in rare full-stack recipes.
 for(const [a,b,f] of conflicts){const low=Math.min(values[a],values[b]),q=Math.max(0,Math.min(1,(low-.09)/.50));const share=values[a]/Math.max(.001,values[a]+values[b]);values[a]*=1-(1-f)*q*(1-share);values[b]*=1-(1-f)*q*share;}
 const suppressors=[[0,.65],[11,1],[15,.35],[26,.60],[27,.55],[35,1],[38,.35]];
 const collapse=suppressors.reduce((sum,[k,c])=>sum+values[k]*c,0),collapseCap=opening?.58:.91;
 if(collapse>collapseCap)for(const [k] of suppressors)values[k]*=collapseCap/collapse;
 const cap=renderCostCap(frameMs);
 const sum=effectProfiles.reduce((n,p,k)=>n+values[k]*p.cost,0);if(sum>cap){const f=cap/sum;for(let k=0;k<43;k++)values[k]*=1-(1-f)*Math.min(1,effectProfiles[k].cost/.45);}
 // The weighted cost must stay within budget even with many cheap layers.
 capRenderedCost(values,frameMs);
 return values;
}

function renderCostCap(frameMs){return 3.2-1.25*Math.max(0,Math.min(1,(frameMs-26)/22))-.55*Math.max(0,Math.min(1,(frameMs-48)/22));}
// A bounded bass-only contribution to the existing grade, independent of optical family.
export function bassGrade(level,accent,response,allowed){const c=x=>Math.max(0,Math.min(1,Number.isFinite(x)?x:0));return allowed?c(response)*Math.max(.14*c(level),.65*c(accent)):0;}
export function capRenderedCost(values,frameMs){const cap=renderCostCap(frameMs),cost=effectProfiles.reduce((n,p,k)=>n+values[k]*p.cost,0);if(cost>cap)for(let k=0;k<43;k++)values[k]*=cap/cost;return values;}

// Frame pacing follows a deadline, avoiding systematic under-rate on 75/90/144 Hz displays.
export function createFramePacer(){let next=null,lastRate=0;return (now,rate)=>{const interval=1000/rate;if(next===null||lastRate!==rate||now-next>interval*2){next=now;lastRate=rate;}if(now+0.7<next)return false;next+=interval;if(next<now-interval)next=now+interval;return true;};}

// Track actual visible effect exposure, not recipe nominations. Rare effects can lead
// occasionally; musical fit changes their weight, never makes an effect unavailable.
export function createEffectRotation(random=Math.random){
 const exposure=new Float64Array(effectProfiles.length),last=new Float64Array(effectProfiles.length).fill(-1e6);
 let clock=0;
 return {
   observe(values,dt){dt=Math.max(0,Math.min(.2,Number.isFinite(dt)?dt:0));clock+=dt;const decay=Math.exp(-dt/420);for(let k=0;k<exposure.length;k++){const v=Number.isFinite(values[k])?values[k]:0;exposure[k]=exposure[k]*decay+Math.max(0,v-.045)*dt;if(v>=Math.min(.18,effectProfiles[k].max*.40))last[k]=clock;}},
   choose(affinity=()=>1,preferred=[]){
     const avg=exposure.reduce((a,b)=>a+b,0)/exposure.length;
     const weights=effectProfiles.map((p,k)=>{const age=Math.max(0,clock-last[k]);return (.25+Math.min(4,(avg+2)/(exposure[k]+2)))*(.20+.80*Math.min(1,age/70))*(.35+Math.min(2.5,Math.max(0,affinity(k))))*(preferred.includes(k)?1.25:1);});
     let v=random()*weights.reduce((a,b)=>a+b,0);const k=weights.findIndex(w=>(v-=w)<0);return k<0?weights.length-1:k;
   },
   snapshot(){return Array.from(exposure);},reset(){exposure.fill(0);last.fill(-1e6);clock=0;}
 };
}

// Continuous dominance: no rank-index swaps when two candidate effects cross in weight.
// This operates on targets before attack/release, leaving manual and guided tests untouched.
export function createEffectBalance(){
 const support=new Float64Array(effectProfiles.length).fill(1);
 const optical=[5,9,13,14,21,34,36,40],heavy=[8,14,17,18,26,29,42];
 return {reset(){support.fill(1);},update(values,dt,{lead=-1,frameMs=17,drama=.4,deform=0,passage=false}={}){
  dt=Math.max(0,Math.min(.2,dt));const target=new Float64Array(values.length).fill(1),positive=k=>Math.max(0,values[k]||0);
  for(const group of [optical,heavy]){
   const ranks=group.map(k=>positive(k)*(k===lead?1.45:1)),total=ranks.reduce((a,b)=>a+b,0),max=Math.max(...ranks,.001);
   const capacity=group===heavy?(frameMs>34?.66:1.08):.85+.40*drama;
   const pressure=Math.max(0,Math.min(1,(total-capacity)/Math.max(.25,total)));
   group.forEach((k,i)=>{target[k]*=1-pressure*(.25+.62*(1-ranks[i]/max));});
  }
  for(let k=0;k<target.length;k++){
   const p=effectProfiles[k],conflict=conflicts.reduce((a,[x,y,f])=>{const other=x===k?y:y===k?x:-1;return other<0?a:a+(1-f)*positive(other)*(other===lead?1.15:.7);},0);
   target[k]*=1/(1+conflict*.8);target[k]*=1-Math.min(.60,deform*(p.salience>.7?.52:.18));
   if(passage)target[k]*=p.salience>.7?.60:.90;
   support[k]+=(target[k]-support[k])*(1-Math.exp(-dt/(target[k]<support[k]?1.25:2.8)));
   values[k]*=support[k];
  }return values;
 }};
}

// Adapt only on active render windows. Explicit test budgets are never modified.
export function createQualityGovernor(){
 let slow=0,fast=0,lastTarget=0;
 return {reset(){slow=fast=0;lastTarget=0;},update({fps,target,active,changing,scale,budget,ceiling,locked,room,sortMs=0}){
  if(!active||changing||!Number.isFinite(fps)||target<=0){slow=fast=0;return {scale,budget};}
  if(lastTarget!==target){slow=fast=0;lastTarget=target;}
  const sortLimited=sortMs>Math.max(850,1000/target*25);
  if(fps<target*.88||sortLimited){slow++;fast=0;}else if(fps>=target*.96&&sortMs<450){fast++;slow=0;}else slow=fast=0;
  if(slow>=3){slow=0;
   // Reduce point work first if the sorter itself is overloaded. Never increase
   // the budget on a slow window, and preserve manually locked point budgets.
   if(!locked&&(sortLimited||scale<=.630001)){
    const floor=Math.min(ceiling,room?(fps<target*.50||sortLimited?260000:500000):260000);
    if(budget>floor)budget=Math.max(floor,Math.floor(budget*.85));
    else if(scale>.63)scale=Math.max(.63,scale*.90);
   }else if(scale>.63)scale=Math.max(.63,scale*.90);
  }else if(fast>=12){fast=0;
   if(scale<.80)scale=Math.min(.80,scale+.04);else if(!locked)budget=Math.min(ceiling,Math.round(budget*1.05));
  }
  return {scale,budget};
 }};
}
// Bound both dimensions and total target storage, including portrait displays.
export function renderSize(width,height,dpr,scale,maxSize=1600){
 const w=Math.max(1,Number.isFinite(width)?width:1),h=Math.max(1,Number.isFinite(height)?height:1),cap=Math.max(1,Math.min(1600,maxSize||1600));
 const factor=Math.min(Math.max(.1,Math.min(dpr||1,1.25)*scale),cap/w,cap/h,Math.sqrt(1800000/(w*h)));
 return [Math.max(1,Math.round(w*factor)),Math.max(1,Math.round(h*factor))];
}

// One dominant optical idea, with at most two fixed, compatible supports.
// Drain the previous phrase before changing its discrete hash/grid identity.
export function createOpticalPhrasing(){
 let lead=-1,support=[],age=0,missing=0,pending=false,serial=0;
 const reset=()=>{lead=-1;support=[];age=missing=0;pending=false;serial=0;};
 return {reset,active(k){return !pending&&(k===lead||support.includes(k));},diagnostics(){return {lead,support:support.slice(),age,pending,serial};},update(values,visible,dt,{preferred=-1,allowChange=true,drama=.4}={}){
  dt=Math.max(0,Math.min(.2,Number.isFinite(dt)?dt:0));age+=dt;
  const positive=k=>Number.isFinite(values[k])?Math.max(0,values[k]):0;
  const ranked=Array.from({length:43},(_,k)=>k).filter(k=>positive(k)>.018).sort((a,b)=>positive(b)/effectProfiles[b].max-positive(a)/effectProfiles[a].max||a-b);
  const wanted=ranked.includes(preferred)?preferred:(ranked[0]??-1);
  missing=lead>=0&&positive(lead)<.012?missing+dt:0;
  if(allowChange&&lead>=0&&!pending&&((wanted!==lead&&wanted>=0&&age>=14)||(missing>3&&age>=6)))pending=true;
  if(pending){if(allowChange&&Math.max(0,...visible)<.026){lead=-1;support=[];pending=false;age=missing=0;}else{values.fill(0);return values;}}
  if(lead<0&&allowChange&&wanted>=0){lead=wanted;age=missing=0;serial++;
   const candidates=ranked.filter(k=>k!==lead&&effectProfiles[k].family!==effectProfiles[lead].family&&compatibility(k,[lead])>=.70);
   // A quiet phrase can retain tactile grain alongside a restrained selected lead.
   // Prefer only an already nominated, competitive print treatment with no higher estimated support cost.
   if(drama<=.50&&effectProfiles[lead].salience<=.75&&candidates.length){const first=candidates[0],relative=k=>positive(k)/effectProfiles[k].max,cost=k=>Math.min(positive(k),positive(lead)*.42,.24)*effectProfiles[k].cost;
    const tactile=candidates.find(k=>(k===15||k===28)&&relative(k)>=Math.max(.10,.65*relative(first))&&cost(k)<=cost(first));
    if(tactile!==undefined&&tactile!==first){candidates.splice(candidates.indexOf(tactile),1);candidates.unshift(tactile);}}
   support=[];for(const k of candidates){if(support.length>=(drama>.67?2:1))break;if(support.some(j=>effectProfiles[j].family===effectProfiles[k].family)||compatibility(k,support)<.70)continue;support.push(k);}
  }
  const main=lead>=0?positive(lead):0;
  for(let k=0;k<values.length;k++)values[k]=k===lead?main:support.includes(k)?Math.min(positive(k),main*.42,.24):0;
  return values;
 }};
}
