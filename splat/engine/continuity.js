/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
import {createLightRig} from "./lighting.js?v=84.55.8-i2a-ball1-visual2";
const clamp=x=>Math.max(0,Math.min(1,x));
export function ease(x){x=clamp(x);return x*x*(3-2*x);}
export function openingProgress(t,hold=2.5,total=15){return ease((t-hold)/(total-hold));}
export function slew(value,target,dt,seconds=5,maxRate=.18){const delta=(target-value)*(1-Math.exp(-Math.max(0,dt)/seconds));return value+Math.max(-maxRate*dt,Math.min(maxRate*dt,delta));}
export function createPaletteTransition(seconds=20){let from=null,target=null,elapsed=seconds;const blend=(a,b,u)=>a.map((c,i)=>paletteBlend(c,b[i],u));return {update(colors,dt,moving=false){if(!target){from=colors.map(c=>c.slice());target=from.map(c=>c.slice());}const current=blend(from,target,ease(elapsed/seconds));if(moving){from=current.map((c,i)=>c.map((v,j)=>slew(v,colors[i][j],dt,5,30)));target=from.map(c=>c.slice());elapsed=seconds;return {colors:from.map(c=>c.slice()),progress:1};}if(colors.some((c,i)=>c.some((v,j)=>v!==target[i][j]))){from=current;target=colors.map(c=>c.slice());elapsed=0;}elapsed=Math.min(seconds,elapsed+Math.max(0,dt));return {colors:blend(from,target,ease(elapsed/seconds)),progress:elapsed/seconds};}};}

// First shot should continue out of the reveal, not pause and then suddenly begin.
// Keep every lane continuous, but let camera, effects, and geometry enter at different rates.
export function portraitArrival(age){const t=Math.max(0,age);return {clock:ease((t-.15)/5.8),camera:ease((t-.35)/11.5),material:ease((t-1.1)/13.5),effects:ease((t-.6)/10.5),geometry:ease((t-4.2)/14.5),scene:ease((t-6.5)/11.5)};}
// Two continuous stages keep a target switch from instantly changing visible velocity.
// Releases are slightly longer than attacks so effect families can hand off without obvious popping.
export function createEffectTransition(count=43){const inner=new Float64Array(count),out=new Float64Array(count);
 // Estimate from the actual unscaled two-stage state; do not advance or reset the renderer clock.
 function drainETA(dt,profiles,quick=false,horizon=8,threshold=.025){
  if(!Number.isFinite(dt)||dt<1/240||dt>.2||!Number.isFinite(horizon)||horizon<=0||horizon>12||!Number.isFinite(threshold)||threshold<=0||profiles?.length!==count)return Infinity;
  const a=inner.slice(),b=out.slice(),active=[];
  for(let k=0;k<count;k++){const p=profiles[k];if(!Number.isFinite(a[k])||!Number.isFinite(b[k])||a[k]<0||b[k]<0||!p||!Number.isFinite(p.release)||!Number.isFinite(p.salience))return Infinity;
   // Do not shorten the tail of a strong treatment, even when the public visible weight is capped by quality.
   if((a[k]>.025||b[k]>.025)&&p.salience>.75)return Infinity;if(a[k]>=threshold||b[k]>=threshold)active.push(k);}
  const settled=()=>active.every(k=>a[k]<threshold&&b[k]<threshold);
  if(settled())return 0;
  for(let t=dt;t<=horizon+1e-9;t+=dt){
   for(const k of active){if(a[k]<threshold&&b[k]<threshold)continue;const seconds=quick?1.35:Math.max(4.8,profiles[k].release*.94);
    a[k]=slew(a[k],0,dt,seconds*.58,quick?.55:.19);b[k]=slew(b[k],a[k],dt,seconds*.52,quick?.50:.16);}
   if(settled())return t;
  }
  return Infinity;
 }
 return {drainETA,reset(values=[]){for(let i=0;i<count;i++)inner[i]=out[i]=values[i]||0;},update(values,dt,profiles,quick=false){dt=Math.max(0,Math.min(.2,dt));for(let i=0;i<count;i++){const target=clamp(values[i]||0),p=profiles[i],rising=target>inner[i],seconds=quick? 1.35 : (rising?Math.max(3.4,p.attack*.88):Math.max(4.8,p.release*.94));inner[i]=slew(inner[i],target,dt,seconds*.58,quick?.55:.19);out[i]=slew(out[i],inner[i],dt,seconds*.52,quick?.50:.16);}return out;}};}

export const celestialNames=['Galactic band','Constellation portrait','Layered star fields','Spiral filaments','Nebula dust','Tidal clusters'];
export function createCelestialDirector(random=Math.random){
 let age=0,next=17+random()*17,event=null,last=-1,amount=0,wave=0,angle=0,tilt=0,mode=0,scope=[0,0],forcedKey=null,tide=0,progress=0;
 const zero=()=>({values:[0,0,mode,tilt],motion:[angle,0,0],amount:0,name:'',mode,progress:0});
 const harmonyHint=s=>clamp(s.harmony||0);
 const ramp=(x)=>{x=clamp(x);return x*x*x*(10+x*(-15+6*x));};
 function reset(){age=0;next=17+random()*17;event=null;last=-1;amount=wave=angle=tilt=mode=tide=progress=0;scope=[0,0];forcedKey=null;}
 return {reset,pending(){return !!event||amount>.002||age>=next;},update(dt,{allowed=false,settled=true,head=1,room=0,story={},profile={},cue=false,forced=null,forcedProgress=0,forcedScope=null,enabled=true}={}){
 dt=Math.max(0,Math.min(.2,dt));if(!enabled){event=null;amount=wave=tide=progress=0;return zero();}age+=dt;
 if(forced!==null){if(forcedKey!==forced&&amount>.002){amount=slew(amount,0,dt,1.1,.33);return {values:[amount*scope[0],amount*scope[1],mode,tilt],motion:[angle,wave,tide],amount,name:celestialNames[mode],mode,progress};}if(forcedKey!==forced){reset();forcedKey=forced;mode=forced;tilt=mode===1?.8:.50;scope=forcedScope||[head>.05?1:0,room>.05?1:0];}progress=clamp(forcedProgress);const target=settled?ramp(forcedProgress/.22)*ramp((1-forcedProgress)/.28):0;amount=slew(amount,target,dt,.8,.45);angle+=dt*.045;}
 else{if(forcedKey!==null){forcedKey=null;event=null;next=age+35;}
 if(event&&(!allowed||age-event.start>=event.length)){event=null;next=age+20+random()*24;}
 if(!event&&amount<.001&&allowed&&settled&&age>=next){const energy=clamp(story.energy||0),air=clamp(profile.atmospheric||0),texture=clamp(story.texture||0),impact=clamp(story.impact||0);if(random()<.68+.12*air+.08*texture+.08*(cue?1:0)+.04*impact){const weights=[.85+air,head>.1?.65:0,.9+texture,.38+.45*energy+.35*impact,2.4+2*air+texture,1.1+air+harmonyHint(story)].map((v,i)=>v*(i===last ? .28 : 1));let pick=random()*weights.reduce((a,b)=>a+b,0);mode=weights.findIndex(v=>(pick-=v)<0);if(mode<0)mode=0;last=mode;tilt=(random()<.5?-1:1)*(.25+random()*.9);angle=random()*Math.PI*2;scope=head>.05&&room>.05?(random()<.55?[1,.0]:[.0,1]):[head>.05?1:0,room>.05?1:0];event={start:age,length:25+random()*19,peak:mode===1?.89:.94+random()*.06,rate:(random()<.5?-1:1)*(.025+.055*energy)};}else next=age+4+random()*7;}
 const t=event?age-event.start:0;if(event)progress=clamp(t/event.length);else if(amount>.001)progress=1;const target=event?event.peak*ramp(t/5)*ramp((event.length-t)/7):0;amount=slew(amount,target,dt,event ? .85 : 1.1,.33);if(event||amount>.001)angle+=dt*(event?.rate||.025);}
 if(amount<.0008&&!event&&forced===null)amount=0;
 const impulse=clamp(Math.max(story.beat||0,(story.impactGeometry||0)*1.2));wave=slew(wave,amount>0?impulse:0,dt,impulse>wave ? .20 : .85,2.8);tide=slew(tide,amount>0?Math.sin(Math.PI*progress)**2:0,dt,.85,.35);
 return {values:[amount*scope[0],amount*scope[1],mode,tilt],motion:[angle,wave,tide],amount,name:amount>.002?celestialNames[mode]:'',mode,progress};
 }};
}

// Subject lanes: the global deck is unchanged. These indices have dedicated
// lightweight optical kernels. Expensive glyph/atlas and full flow/sort variants
// keep their original global pipeline (the local temporal/rank versions differ).
export const subjectEffectIndices=[0,1,2,3,4,5,6,9,10,11,12,14,16,17,18,19,20,21,22,23,24,25,26,29,30,31,32,33,34,35,36,37,38,39,40,41,42];
const subjectEffectSet=new Set(subjectEffectIndices);
const localSupport=[6,9,29,30,39,41,26,0,2,14];
export function createSubjectEffects(random=Math.random){
 let age=0,next=10,until=0,choice=null,gain=0,last='',requestKey='',pending=null;
 const weightsHead=new Float32Array(43),weightsRoom=new Float32Array(43);
 function reset(){age=0;next=10;until=0;choice=pending=null;gain=0;last=requestKey='';weightsHead.fill(0);weightsRoom.fill(0);}
 function choose(scope,variant,key,{head,room,copies,region,slot,paired=false}={}){
   if(!scope||scope==='copy'&&!copies)return null;if(scope==='region'&&!head)return null;if(scope==='additive'&&!room)return null;
   if(scope==='head'&&!head||scope==='room'&&!room)return null;
   const selectedSlot=scope==='copy'?Math.max(1,Math.min(copies,slot||1+Math.floor(random()*copies))):0;
   return {scope,variant,key,slot:selectedSlot,region:region??[0,1,2,3,6,7,8][Math.floor(random()*7)],paired,secondary:localSupport[Math.floor(random()*localSupport.length)],seed:random()*1024,level:0};
 }
 return {reset,update(dt,{allowed=false,weights=[],story={},cue=false,forced='',forcedEffect=null,directed=null,master=false,globalMosh=false,performance=17,head=true,room=true,copies=0,progress=1}={}){
   dt=Math.max(0,Math.min(.2,Number.isFinite(dt)?dt:0));age+=dt;
   const expensive=[12,16,17,18,42].includes(directed?.variant??choice?.variant);const enabled=allowed&&(!master||!!directed||!!forced)&&(performance<(expensive?(gain>.1?58:48):(gain>.1?76:65))||!!forced);
   const available={head,room,copies};let wanted=null;
   if(enabled&&(forced||directed)){
     const key=forced?'guided:'+forced+':'+forcedEffect:'plan:'+directed.id+':'+directed.family+':'+directed.variant;
     if(key!==requestKey||(!pending&&forced==='copy'&&copies>0)){
       requestKey=key;let scope=forced||directed.target;
       if(!forced&&directed.family==='ensemble')scope=copies&&head?'head':'';
       else if(!forced){
         if(head&&room){if(scope==='head'&&random()<.18)scope='region';else if(scope==='room'&&random()<.20)scope='additive';}
         else if(head)scope=random()<.62?'region':'';else if(room)scope=random()<.58?'additive':'';
       }
       if(copies&&head&&['copy','region'].includes(scope))scope='head';
       const variant=forcedEffect??(forced?null:directed.variant);
       pending=globalMosh&&!forced&&variant===17?null:choose(scope,variant,key,{...available,region:directed?.region,paired:!forced&&head&&room&&['head','room'].includes(scope)&&random()<.28});if(pending)pending.kind=forced?'guided':directed.family;
     }
     wanted=pending;until=age+dt;next=age+8;
   }else if(enabled&&!master){
     if(age>=next&&age>=until&&gain<.012){
       const pool=[...(head?['head','region']:[]),...(room?['room','additive']:[]),...(copies&&head?['head']:[])].filter(x=>x!==last);
       if(pool.length&&(cue||random()<.55)){let scope=pool[Math.floor(random()*pool.length)];if(copies&&head&&scope==='region')scope='head';last=scope;pending=choose(scope,null,'free:'+age,available);until=age+12+random()*17;next=until+10+random()*14;}else next=age+5+random()*8;
     }
     if(age<until)wanted=pending;
   }else{requestKey='';pending=null;}
   const same=!!choice&&!!wanted&&choice.key===wanted.key;
   // Fade out the old mask before changing its identity. A copy or region must
   // not inherit another subject's feedback buffer.
   if(!same&&gain<.002){choice=wanted;gain=0;}
   const valid=choice&&(choice.scope==='copy'?head&&copies>=choice.slot:choice.scope==='region'||choice.scope==='head'?head:room);
   const target=enabled&&valid&&wanted?.key===choice.key?1:0;
   gain=slew(gain,target,dt,target>gain?1.35:1.75,.55);
   weightsHead.fill(0);weightsRoom.fill(0);
   const result={head:weightsHead,room:weightsRoom,global:null,scope:choice?.scope||'',key:choice?.key||'',slot:choice?.slot||0,region:choice?.region||0,gain,seed:choice?.seed||0,active:false,temporal:false};
   if(!choice||!valid||gain<.002)return result;
   const lane=choice.scope==='room'?weightsRoom:weightsHead,other=choice.scope==='room'?weightsHead:weightsRoom;
   if(choice.variant!=null&&subjectEffectSet.has(choice.variant)){
     const k=choice.variant;const level=target?(choice.kind==='guided'? .78 : choice.kind==='ensemble'? .58*Math.max(0,Math.sin(Math.PI*progress)) : weights[k]||0):choice.level;choice.level=slew(choice.level,level,dt,.85,.65);lane[k]=clamp(choice.level*gain);
   }else if(choice.kind==='guided'){for(const [k,v] of [[6,.52],[9,.38],[29,.35],[24,.26],[11,.25],[25,.15],[30,.14],[16,.36]])lane[k]=v*gain;}
   else for(const k of subjectEffectIndices)if(!globalMosh||k!==17)lane[k]=clamp((weights[k]||0)*gain);
   if(choice.paired&&lane.some(v=>v>.025))other[choice.secondary]=.22*gain*Math.max(.35,Math.sin(Math.PI*progress));
   if(!lane.some(v=>v>.003))return result;
   const global=Float32Array.from({length:43},(_,k)=>weights[k]||0);
   // A supported isolated lead is removed from the global pass continuously;
   // unsupported effects retain the full-frame implementation.
   for(const k of subjectEffectIndices)if(lane[k]>.003)global[k]*=1-gain;
   if(choice.kind==='guided')global.fill(0);
   result.global=global;result.active=true;result.temporal=[12,16,17,42].some(k=>lane[k]>.003||other[k]>.003);
   return result;
 }};
}

// Perceptual palette interpolation: preserve hue through saturated transitions;
// interpolate through neutral in OKLab when either endpoint is near gray.
const linear=x=>{x=clamp(x/255);return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;};
const gamma=x=>255*(x<=.0031308?12.92*x:1.055*Math.max(0,x)**(1/2.4)-.055);
function lab(c){const [r,g,b]=c.map(linear),l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);return [.2104542553*l+.7936177850*m-.0040720468*s,1.9779984951*l-2.4285922050*m+.4505937099*s,.0259040371*l+.7827717662*m-.8086757660*s];}
function rgbLinear([L,a,b]){const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.2914855480*b)**3;return [4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.7076147010*s];}
export function paletteBlend(a,b,u){u=clamp(u);if(u===0)return a.slice();if(u===1)return b.slice();const A=lab(a),B=lab(b),mix=(x,y)=>x+(y-x)*u,L=mix(A[0],B[0]),ca=Math.hypot(A[1],A[2]),cb=Math.hypot(B[1],B[2]);let x=mix(A[1],B[1]),y=mix(A[2],B[2]);if(Math.min(ca,cb)>.045){const h0=Math.atan2(A[2],A[1]),h1=Math.atan2(B[2],B[1]),h=h0+u*Math.atan2(Math.sin(h1-h0),Math.cos(h1-h0)),c=mix(ca,cb);x=c*Math.cos(h);y=c*Math.sin(h);}let rgb=rgbLinear([L,x,y]);if(rgb.some(v=>v<0||v>1)){let lo=0,hi=1;for(let k=0;k<13;k++){const f=(lo+hi)/2;rgb=rgbLinear([L,x*f,y*f]);if(rgb.every(v=>v>=0&&v<=1))lo=f;else hi=f;}rgb=rgbLinear([L,x*lo,y*lo]);}return rgb.map(v=>gamma(clamp(v)));}

// A sustained lighting composition with a separate, fast musical accent lane.
// Only actual music / guided tests can initiate an eye-light event.
export const lightingLooks=['Low practical','Window wash','Side pools','Silhouette','Full relight'];
export function createLightingDirector(random=Math.random){
 const rig=createLightRig(random);
 const neutral=[1,1,1,0],looks=[[.72,.64,.22,0],[.98,1.45,.62,.08],[1.40,.70,.42,.08],[.58,1.12,.12,.12],[1.40,1.48,1.0,.26]];
 let age=0,chosen=0,next=12+random()*10,history=[],value=neutral.slice(),accent=0,eye=0,eyeUntil=0,eyeNext=15+random()*18,eyeRole=0,role=0,eyeLevel=0;
 function reset(){rig.reset();age=0;chosen=0;next=12+random()*10;history=[];value=neutral.slice();accent=eye=eyeUntil=0;eyeNext=15+random()*18;eyeRole=role=eyeLevel=0;}
 return {reset,update(dt,{enabled=true,active=false,opening=false,locked=false,head=1,story={},profile={},cue=false,forced=null,forceEyes=false,portraitForced=null,roomForced=null,snap=false}={}){dt=Math.max(0,Math.min(.2,dt));age+=dt;const energy=clamp(story.energy||0),impact=clamp(story.impactLight||0),beat=clamp(story.beat||0),air=clamp(profile.atmospheric||0),dark=clamp(profile.darkness||0);if(enabled&&!opening&&!locked&&forced===null&&age>=next&&(cue||age>=next+6)){const weights=[1+dark*2,1+air*1.4,1+energy,1+dark, .55+energy*1.6+impact*2].map((w,k)=>w*(k===chosen?.18:history.includes(k)?.52:1));let r=random()*weights.reduce((a,b)=>a+b,0);const k=weights.findIndex(w=>(r-=w)<0);chosen=k<0?0:k;history.push(chosen);if(history.length>3)history.shift();next=age+12+random()*23;}
 const target=enabled&&!opening?looks[forced===null?chosen:Math.max(0,Math.min(4,forced))]:neutral;value=value.map((v,i)=>slew(v,target[i],dt,3.0,.32));
 const a=enabled&&active&&!opening?clamp(.28*beat+.92*impact):0;accent=slew(accent,a,dt,a>accent?.11:.85,5);
 if(enabled&&active&&!opening&&!locked&&head>.55&&age>=eyeNext&&(cue||impact>.38||energy>.62&&beat>.55)){if(random()<.48+.32*impact){eyeUntil=age+10+random()*18;eyeNext=eyeUntil+54+random()*38;eyeRole=Math.floor(random()*3)/2;eyeLevel=.60+.30*energy;}else eyeNext=age+6+random()*9;}
 const e=enabled&&!opening&&head>.05&&(forceEyes||active&&!locked&&age<eyeUntil)?(forceEyes?.85:eyeLevel):0;eye=slew(eye,e,dt,e>eye?3.2:3.5,.20);role=slew(role,eyeRole,dt,2.2,.28);
 const spatial=rig.update(dt,{enabled,opening,locked,cue,story,profile,roomForced:roomForced??forced,headForced:portraitForced,snap});
 return {spatial,values:[...value.slice(0,3),Math.min(1,value[3]+accent*.72)],eye,eyeRole:role,name:lightingLooks[forced===null?chosen:forced]||lightingLooks[0],accent};}};
}

/* Opt-in counted Jersey material lease. No ordinary mixer index. */
export function createAutoJerseyLease({enabled=false,random=Math.random}={}){
 let lease=null,lastPlan=null,cooldown=0,serial=0,credit=false,frame=null;
 const finiteWeights=w=>w?.length===43&&Array.from(w).every(x=>Number.isFinite(x)&&x>=0);
 const quiet=w=>finiteWeights(w)&&Array.from(w).every(x=>x<=.002);
 const clear=()=>{lease=null;credit=false;frame=null;};
 const snap=()=>Object.freeze({held:!!lease,phase:lease?.phase||'ordinary',attempted:lastPlan,amount:lease?.amount||0,id:lease?.id??null,plan:lease?.plan??null, ...(lease?.subjectKey?{subjectKey:lease.subjectKey}:{})});
 function reset(){clear();lastPlan=null;cooldown=0;}
 function update(dt,s={}){
  frame=null;const d=Math.max(0,Math.min(.2,Number.isFinite(dt)?dt:0));
  if(!enabled)return snap();
  if(!s.safe||!s.owner||!Number.isSafeInteger(s.plan)||!Number.isFinite(s.remaining)||!finiteWeights(s.weights)||!finiteWeights(s.accents)||!Number.isInteger(s.kind)||s.kind<0||s.kind>7){clear();return snap();}
  const subjectKey=s.subjectKey??null;if(subjectKey!==null&&(typeof subjectKey!=='string'||!subjectKey)){clear();return snap();}
  const prior=credit;credit=false;cooldown=Math.max(0,cooldown-d);
  if(lease&&(lease.owner!==s.owner||lease.plan!==s.plan||lease.kind!==s.kind||lease.subjectKey!==subjectKey)){clear();return snap();}
  if(!lease){
   if(d<=0||!s.eligible||lastPlan===s.plan||s.reserved!==true&&cooldown>0||s.remaining<10||s.local||s.weights.some(v=>v>.025)||!finiteWeights(s.accents)||s.accents.some(v=>v>.001))return snap();
   lastPlan=s.plan;
   const p=.24+.24*Math.max(0,Math.min(1,Number.isFinite(s.texture)?s.texture:0));
   if(s.reserved!==true&&random()>=p)return snap();
   lease={id:++serial,plan:s.plan,owner:s.owner,kind:s.kind,subjectKey,phase:'drain',drain:0,age:0,pending:0,amount:0};cooldown=65;
  }
  const l=lease;
  if(l.phase==='drain'){
   l.drain+=d;
   if(s.remaining<6||l.drain>4){clear();return snap();}
   if(!s.local&&quiet(s.weights)&&s.accents.every(v=>v<=.001)){l.phase='material';l.age=0;}
   return snap();
  }
  if(!quiet(s.weights)||s.local||s.accents.some(v=>v>.001)){clear();return snap();}
  // Progress only on a prior accepted final present; deadline uses real director clock.
  l.pending=Math.min(.2,l.pending+d);if(prior){l.age+=l.pending;l.pending=0;}
  // Smooth fixed material envelope, release before known phase deadline.
  const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
  const a=ease(l.age/1.8)*ease(Math.min((6-l.age)/1.8,(s.remaining-.12)/1.8));
  l.amount=a;
  if(l.age>=6||s.remaining<=.12){clear();return snap();}
  return snap();
 }
 function begin(ticket,source,{current,quietWeights,local=false}={}){
  frame=null;if(!lease||lease.phase!=='material'||!ticket||!source||!current||!quietWeights||local)return null;
  frame=Object.freeze({lease:lease.id,plan:lease.plan,ticket,source,kind:lease.kind,...(lease.subjectKey?{subjectKey:lease.subjectKey}:{}),amount:lease.amount});
  return frame;
 }
 function accept(plan,ticket,source,{current,raw,rendered}={}){
  if(!plan||plan!==frame||!lease||plan.lease!==lease.id||plan.plan!==lease.plan||plan.ticket!==ticket||plan.source!==source||!current||!raw||!rendered)return false;
  frame=null;credit=true;return true;
 }
 return {update,reset,abort:clear,begin,accept,snapshot:snap};
}

/* Optional quiet optical handoff. Only accelerate an already chosen outgoing phrase when its
 finite natural drain misses this structural lease, but a modest quick drain can finish in time.
 No new optical recipe, seed, effect weight, or owner is created here. */
export function quietHandoffDrain({eligible=false,plan,mix,phrase,weights,targets,accents,dt,profiles,transition,frameMs}={}){
 if(!eligible||!plan||!mix||!phrase?.pending||mix.phase!=='hold'||mix.allowOpticalChange!==true||!Array.isArray(phrase.support)||
  !['portrait','subject'].includes(plan.family)||plan.materialStudy==='counted-jersey'||plan.auxiliary||plan.opening||
  !Number.isFinite(plan.length)||!Number.isFinite(plan.age)||plan.length<=0||plan.age<0||
  !Number.isFinite(dt)||dt<1/240||dt>.2||!Number.isFinite(frameMs)||frameMs<0||frameMs>=36||
  ![weights,targets,accents].every(a=>a?.length===43&&Array.from(a).every(v=>Number.isFinite(v)&&v>=0))||
  profiles?.length!==43||typeof transition?.drainETA!=='function')return false;
 const remaining=.70*plan.length-plan.age;
 if(remaining<=.20||remaining>8||Math.max(...weights)>.45||targets.some(v=>v!==0)||accents.some(v=>v>.001)||
  weights.some((v,k)=>v>.025&&profiles[k]?.salience>.75)||
  [phrase.lead,...(Array.isArray(phrase.support)?phrase.support:[])].some(k=>!Number.isInteger(k)||k<0||k>=43||!Number.isFinite(profiles[k]?.salience)||profiles[k].salience>.75))return false;
 const fast=transition.drainETA(dt,profiles,true,8,.025);
 return fast+.20<=remaining&&transition.drainETA(dt,profiles,false,8,.025)>remaining;
}
