// Independent of GL, the sort worker and the main scene's memory allocations.
import {install} from './player.mjs?v=solstice33';
import {loadObject,objectNames} from './objects.mjs?v=solstice33';
import {createStudyTreatmentSelector,studyInteriorFor} from '../engine/composition.js?v=solstice33';
const interiors=new Set(['mansion','berlin','church','interior','tower']);
// Lightweight mode has no authenticated audio controls. Honor the same
// treatment selector and fair, source-presented bag, without fake music.
export function createCompatibleBag(names,random=Math.random){
 const seen=new Set(),failed=new Set();let previous=null,pending=null;
 function nominate(available=()=>true){
  if(pending)return null;
  const all=names.filter(available);if(!all.length)return null;
  if(all.every(n=>seen.has(n))){seen.clear();failed.clear();}
  let pool=all.filter(n=>!seen.has(n)&&!failed.has(n)&&n!==previous);
  if(!pool.length){failed.clear();pool=all.filter(n=>!seen.has(n)&&n!==previous);}
  if(!pool.length)return null;
  const weights=pool.map(n=>previous!==null&&interiors.has(n)!==interiors.has(previous)?2.4:1),sum=weights.reduce((a,b)=>a+b,0);
  let u=Math.min(.999999,Math.max(0,random()))*sum;pending=pool.at(-1);
  for(let i=0;i<pool.length;i++){u-=weights[i];if(u<=0){pending=pool[i];break;}}
  return pending;
 }
 function accept(name){if(name!==pending)return false;seen.add(name);previous=name;pending=null;return true;}
 function reject(name){if(name!==pending)return false;failed.add(name);pending=null;return true;}
 return {nominate,accept,reject,coverage:()=>[...seen]};
}
export function start(){
 const by=id=>document.getElementById(id);
 document.body.classList.add('compatible');
 const player=install(),bar=document.createElement('aside');
 bar.id='compatibleControls';bar.append(by('rehearse'));
 const label=document.createElement('span');label.textContent='Lightweight · visuals only';bar.append(label);
 const link=document.createElement('a');link.href='./';link.textContent='Full player';bar.append(link);document.body.append(bar);
 const c=by('view'),g=c.getContext('2d',{alpha:false}),hold=document.createElement('canvas'),hg=hold.getContext('2d');
 const treatment=createStudyTreatmentSelector(),bag=createCompatibleBag(objectNames);
 let active=null,pending=null,nextId=0,last=-Infinity,retryAt=0;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 function prepare(now){
  if(pending||now<retryAt)return;
  const name=bag.nominate(n=>treatment.hasAvailable(n));if(!name)return;
  const p={name,id:++nextId,length:22+13*Math.random(),side:Math.random()<.5?-1:1};
  p.studyTreatment=treatment.select(name,p);if(!p.studyTreatment){bag.reject(name);return;}
  p.studyInterior=studyInteriorFor(name,p.studyTreatment);
  const token={plan:p,draw:null};pending=token;
  loadObject(name,{interiorPassage:p.studyInterior===true}).then(draw=>{if(pending!==token)return draw.dispose();token.draw=draw}).catch(error=>{
   if(pending===token){pending=null;bag.reject(name);retryAt=performance.now()+1500;}console.warn(name,error);
  });
 }
 function frame(now){
  requestAnimationFrame(frame);
  if(document.hidden){last=now;return;}
  if(now-last<62)return;
  const dt=Number.isFinite(last)?Math.min(.2,Math.max(0,(now-last)/1000)):0;last=now;
  if(player.intercept(performance.now(),!reduce.matches,active?.credited===true))return;
  if(!active||(!reduce.matches&&active.age>=active.plan.length))prepare(now);
  if(pending?.draw){
   const p=pending.plan;
   // New visual debt is only paid by an actual successful first draw.
   try{
    const first=pending.draw(reduce.matches?4:0,innerWidth,innerHeight,null,p);
    if(!first?.width||!first.height)throw Error('No new study image');
    hold.width=c.width;hold.height=c.height;hg.drawImage(c,0,0);
    active?.draw.dispose();
    active={plan:p,draw:pending.draw,age:0,fade:hold.width>0&&hold.height>0,credited:false};pending=null;
    if(c.width!==first.width||c.height!==first.height){c.width=first.width;c.height=first.height;}
    if(!active.fade||reduce.matches)g.drawImage(first,0,0);
   }catch(error){pending?.draw?.dispose();bag.reject(p.name);pending=null;retryAt=now+1500;console.warn(p.name,error);}
  }
  if(!active)return;
  if(!reduce.matches)active.age=Math.min(active.plan.length,active.age+dt);
  const t=reduce.matches?4:26*active.age/active.plan.length;
  try{
   const image=active.draw(t,innerWidth,innerHeight,null,active.plan);
   if(c.width!==image.width||c.height!==image.height){c.width=image.width;c.height=image.height}
   if(active.fade&&!reduce.matches&&active.age<1.4){
    const u=active.age/1.4;g.drawImage(hold,0,0,c.width,c.height);g.globalAlpha=u*u*(3-2*u);g.drawImage(image,0,0);g.globalAlpha=1;
   }else{active.fade=false;g.drawImage(image,0,0)}
   if(!active.credited&&(reduce.matches||!active.fade||active.age>=.7)){if(!bag.accept(active.plan.name))throw Error('Stale compatible material');active.credited=true;c.dataset.compatibleMaterial=active.plan.name;c.dataset.compatibleTreatment=active.plan.studyTreatment.signature;}
  }catch(error){if(!active.credited)bag.reject(active.plan.name);active.draw.dispose();active=null;retryAt=now+1500;console.warn(error);}
 }
 requestAnimationFrame(frame)
}
