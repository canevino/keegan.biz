import {createSourceHandoff} from './source-handoff.mjs?v=solstice36';
// Independent of GL, the sort worker and the main scene's memory allocations.
import {isNyeRoute} from '../engine/root-fallback-policy.mjs?v=nye1';
import {loadObject,objectNames} from './objects.mjs?v=solstice42';
import {createStudyTreatmentSelector,studyInteriorFor} from '../engine/composition.js?v=solstice42';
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
  if(!pool.length)pool=all.filter(n=>!seen.has(n));if(!pool.length)return null;
  const weights=pool.map(n=>previous!==null&&interiors.has(n)!==interiors.has(previous)?2.4:1),sum=weights.reduce((a,b)=>a+b,0);
  let u=Math.min(.999999,Math.max(0,random()))*sum;pending=pool.at(-1);
  for(let i=0;i<pool.length;i++){u-=weights[i];if(u<=0){pending=pool[i];break;}}
  return pending;
 }
 function accept(name){if(name!==pending)return false;seen.add(name);previous=name;pending=null;return true;}
 function reject(name){if(name!==pending)return false;failed.add(name);pending=null;return true;}
 return {nominate,accept,reject,coverage:()=>[...seen]};
}
export async function start(){
 const by=id=>document.getElementById(id);
 document.body.classList.add('compatible');
 const bar=document.createElement('aside');
 bar.id='compatibleControls';
 let player=null;
 if(isNyeRoute(location.pathname)&&by('rehearse')){
  try{
   player=(await import('./player.mjs?v=solstice44')).install();
   by('rehearse').disabled=false;
  }catch(e){
   console.warn('New Year show unavailable',e);
   by('nyeTiming').textContent='New Year show unavailable. Reload to retry.';
  }
  bar.append(by('nyeTiming'),by('rehearse'));
 }
 const label=document.createElement('span');label.setAttribute('role','status');label.textContent='Loading lightweight player…';bar.append(label);
 const link=document.createElement('a');const url=new URL(location.href);url.searchParams.delete('safe');link.href=url.href;link.textContent='Full player';bar.append(link);document.body.append(bar);
 const c=by('view'),g=c.getContext('2d',{alpha:false}),hold=document.createElement('canvas'),hg=hold.getContext('2d');
 const treatment=createStudyTreatmentSelector(),bag=createCompatibleBag(objectNames),exchange=createSourceHandoff(),studyOnly=new URLSearchParams(location.search).get('studyOnly')==='1';
 const special=['ball-tapestry','room-tapestry'],specialBag=createCompatibleBag(special);
 const button=(text,click)=>{const b=document.createElement('button');b.textContent=text;b.onclick=click;bar.append(b);return b};
 let paused=false,acceptedCount=0,force=false;
 const pause=button('Pause',()=>{paused=!paused;pause.textContent=paused?'Play':'Pause'});
 button('Next',()=>{force=true;paused=false;pause.textContent='Pause';});
 const loadSpecial=async name=>{
  if(name==='hand'){const h=await (await import('./hand.mjs?v=solstice42')).loadHand();const f=t=>h.draw(t);f.dispose=()=>h.dispose?.();return f;}
  return (await import('./tapestry-rehearsal.mjs?v=solstice42')).createTapestryRehearsal(name==='ball-tapestry'?'ball':'room');
 };
 let active=null,pending=null,nextId=0,last=-Infinity,retryAt=0;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 function prepare(now){
  if(pending||now<retryAt)return;
  const own=!studyOnly&&acceptedCount>0&&acceptedCount%4===0?specialBag:bag;
  const name=own.nominate(n=>special.includes(n)||treatment.hasAvailable(n));if(!name)return;
  const p={name,id:++nextId,length:special.includes(name)?38:22+13*Math.random(),side:Math.random()<.5?-1:1,own};
  if(!special.includes(name)){p.studyTreatment=treatment.select(name,p);if(!p.studyTreatment){own.reject(name);return;}
   p.studyInterior=studyInteriorFor(name,p.studyTreatment);}
  const token={plan:p,draw:null};pending=token;
  const timer=setTimeout(()=>{
   if(pending!==token||token.draw)return;
   pending=null;own.reject(name);if(own===specialBag)acceptedCount++;retryAt=performance.now()+500;
   if(!active)label.textContent='Slow connection. Trying another scan…';
  },15000);
  (special.includes(name)?loadSpecial(name):loadObject(name,{interiorPassage:p.studyInterior===true})).then(draw=>{if(pending!==token)return draw.dispose?.();token.draw=draw}).catch(error=>{
   if(pending===token){if(!active)label.textContent='Scan unavailable. Trying another…';pending=null;own.reject(name);if(own===specialBag)acceptedCount++;retryAt=performance.now()+1500;}console.warn(name,error);
  }).finally(()=>clearTimeout(timer));
 }
 function frame(now){
  requestAnimationFrame(frame);
  if(document.hidden){last=now;return;}
  if(now-last<62)return;
  const dt=Number.isFinite(last)?Math.min(.2,Math.max(0,(now-last)/1000)):0;last=now;
  if(player?.intercept(performance.now(),!reduce.matches,active?.credited===true))return;
  if(paused&&!force&&active)return;
  if(!active||force||(!reduce.matches&&active.age>=active.plan.length-4))prepare(now);
  if(pending?.draw&&(!active||force||active.age>=active.plan.length)){
   const p=pending.plan;
   // New visual debt is only paid by an actual successful first draw.
   try{
    const first=pending.draw(reduce.matches?4:0,innerWidth,innerHeight,null,p);
    if(!first?.width||!first.height)throw Error('No new study image');
    const fade=active?.credited===true&&!reduce.matches;exchange.reset();
    if(fade){hold.width=c.width;hold.height=c.height;hg.drawImage(c,0,0);}
    active?.draw.dispose?.();
    active={plan:p,draw:pending.draw,age:0,fade,credited:false};pending=null;force=false;
    if(c.width!==first.width||c.height!==first.height){c.width=first.width;c.height=first.height;}
    if(!active.fade||reduce.matches)g.drawImage(first,0,0);
   }catch(error){pending?.draw?.dispose?.();p.own.reject(p.name);if(p.own===specialBag)acceptedCount++;pending=null;retryAt=now+1500;console.warn(p.name,error);}
  }
  if(!active)return;
  if(!reduce.matches)active.age=Math.min(active.plan.length,active.age+dt);
  const span=active.plan.name.endsWith('-tapestry')?38:26,t=reduce.matches?4:span*active.age/active.plan.length;
  try{
   const image=active.draw(t,innerWidth,innerHeight,null,active.plan);
   if(c.width!==image.width||c.height!==image.height){c.width=image.width;c.height=image.height}
   if(active.fade&&!reduce.matches&&active.age<2.8){
    const u=active.age/2.8;g.drawImage(exchange.draw(hold,image,c.width,c.height,u*u*(3-2*u),active.plan.id),0,0,c.width,c.height);
   }else{active.fade=false;g.drawImage(image,0,0)}
   if(!active.credited&&(reduce.matches||!active.fade||active.age>=1.6)){if(!active.plan.own.accept(active.plan.name))throw Error('Stale compatible material');label.textContent='Lightweight · '+active.plan.name.replace(/-/g,' ');active.credited=true;acceptedCount++;c.dataset.compatibleMaterial=active.plan.name;c.dataset.compatibleTreatment=active.plan.studyTreatment?.signature??'source';}
  }catch(error){if(!active.credited)active.plan.own.reject(active.plan.name);active.draw.dispose?.();active=null;retryAt=now+1500;console.warn(error);}
 }
 requestAnimationFrame(frame)
}
