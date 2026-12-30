/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
import {activeFace} from './face-library.js?v=84.55.9-sponge1';
// Full FACE J v25 height ≈2.036 (1–99%); .14 ≈.285 room units. Room fits within the head at .14.
export const layouts={head:[1,0,1,1],room:[1,1,1,0],portrait:[1,1,.14,1],interior:[.14,1,1,.64]};
export const labels={head:activeFace.label,room:'Room',portrait:activeFace.label+' in room',interior:'Room inside '+activeFace.label};
export const center=[-.65,-.55,1.45];
const clamp=x=>Math.max(0,Math.min(1,x));const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
export function createSceneMix(initial='auto',random=Math.random){let path=null;let mode=initial,kind=initial==='auto'?'head':initial,cameraKind=kind,from=layouts[kind].slice(),value=from.slice(),age=0,elapsed=18,duration=18,history=[kind],cueAt=-Infinity,motifs=new Map();
 function makePath(a,b){const path=[a.slice()],push=v=>path.push(v.slice());let x=a.slice();
  // Primary subject transitions use a shared, small portrait as a bridge.
  // Never turn both subjects off or enlarge an invisible head at full opacity.
  if(a[0]>.99&&b[0]>.99&&a[1]<.003&&b[3]<.003){push([1,0,.14,1]);push([1,1,.14,1]);push([1,1,.14,0]);push(b);return path;}
  if(a[0]>.99&&b[0]>.99&&a[3]<.003&&b[1]<.003){push([1,1,.14,0]);push([1,1,.14,1]);push([1,0,.14,1]);push(b);return path;}
  // Room-only and a small portrait can blend directly without needlessly hiding the room.
  if(a[1]>.99&&b[1]>.99&&a[0]>.99&&b[0]>.99&&(a[3]<.003||a[2]<=.20)&&(b[3]<.003||b[2]<=.20)){
    if(a[3]<.003){x[2]=b[2];push(x);}x[3]=b[3];x[2]=b[3]>.003?b[2]:x[2];push(x);push(b);return path.filter((v,i)=>i===0||v.some((n,j)=>Math.abs(n-path[i-1][j])>1e-7));}

  if(x[3]<.003){x[2]=Math.min(.14*x[0],.14);x[3]=0;push(x);x[3]=1;push(x);}else if(x[3]<1){x[3]=1;push(x);}
  if(x[1]>.003){x[1]=0;push(x);}
  x[0]=b[0];x[2]=b[3]>.003?b[2]:.14*b[0];push(x);
  if(b[1]>.003){x[1]=b[1];push(x);}
  x[3]=b[3];push(x);push(b);
  return path.filter((v,i)=>i===0||v.some((n,j)=>Math.abs(n-path[i-1][j])>1e-7));
 }
 function choose(next,options={}){if(next===kind&&value.every((v,i)=>Math.abs(v-layouts[next][i])<1e-6))return;from=value.slice();duration=options.passage?12:28;path=options.passage&&next==='room'? [from.slice(),[1,0,.14,.22],[1,1,.14,0],layouts.room.slice()]:makePath(from,layouts[next]);kind=next;elapsed=0;age=0;history.push(next);if(history.length>3)history.shift();}
 return {request(next){if(mode==='auto'&&layouts[next])choose(next);},adopt(next,values=layouts[next],newMode=mode){kind=cameraKind=next;mode=newMode;from=value=values.slice();path=[value.slice(),value.slice()];age=0;elapsed=duration=18;history.push(next);if(history.length>3)history.shift();},setMode(next,options){if(next!=='auto'&&!layouts[next])return;mode=next;if(next!=='auto')choose(next,options);},update(dt,{allow=true,directed=false,advance=allow||mode!=='auto',cue=false,energy=.4,time=0,motif=null,profile={},intent={},onChoice=null}={}){dt=Math.max(0,Math.min(directed?2:.2,dt));if(allow||(directed&&advance))age+=dt;if(mode==='auto'&&allow&&elapsed>=duration&&((age>(kind==='head'?17:23)&&cue&&time-cueAt>17)||age>(kind==='head'?54:70)-18*(intent.drama||0))){const pool=Object.keys(layouts).filter(k=>k!==kind),remembered=motif?motifs.get(motif):null,weights=pool.map(k=>(k==='head'?2.7:k==='portrait'?3.2:k==='interior'?2.0:2.8)*(history.includes(k)?.24:1)*(k==='interior'?1+.7*(profile.atmospheric||0):k==='head'?1+.45*(profile.mechanical||0):1)*(remembered===k?2.4:1));let r=random()*weights.reduce((a,b)=>a+b,0);const next=pool[weights.findIndex(v=>(r-=v)<0)]||pool[0];const choice=onChoice?.(next,kind);if(choice===true){age=0;}else if(choice==='defer'){age=Math.max(18,age-8);}else choose(next);cueAt=time;if(motif&&!motifs.has(motif)){if(motifs.size>64)motifs.delete(motifs.keys().next().value);motifs.set(motif,kind);}}if(advance)elapsed=Math.min(duration,elapsed+dt);const u=ease(elapsed/duration);if(path&&path.length>1){const travel=ease(elapsed/duration)*(path.length-1),k=Math.min(path.length-2,Math.floor(travel)),f=ease(travel-k);value=path[k].map((x,i)=>x+(path[k+1][i]-x)*f);}else value=from.map((x,i)=>x+(layouts[kind][i]-x)*u);if(u>=.5&&((kind==='room'&&value[1]>.45)||(kind!=='room'&&value[3]>.45)))cameraKind=kind;if(elapsed>=duration)cameraKind=kind;return {mode,kind:cameraKind,targetKind:kind,values:value.slice(),progress:u,age,changing:elapsed<duration};}};}
// Separate head position and orientation. Matrix is column-major and is shared with shader, sorter and camera.
export function headPose(t,mix,energy=.4,extra=[0,0,0]){const portrait=ease((1-mix[2])/.86)*mix[1]*mix[3];const motion=.70+.30*energy;const sway=.125+.225*portrait;const x=sway*Math.sin(t*.14)*motion,y=(.055+.165*portrait)*Math.sin(t*.151)*motion,z=(.035+.165*portrait)*Math.sin(t*.111)*motion;
 const yaw=(.22+.35*portrait)*Math.sin(t*.104)+extra[2],tilt=(.075+.175*portrait)*Math.sin(t*.061)+extra[0],roll=.09*Math.sin(t*.047)+extra[1];
 return poseFromAngles([x,y,z],yaw,tilt,roll);}
function poseFromAngles(offset,yaw,tilt,roll){const c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(tilt),b=Math.sin(tilt),r=Math.cos(roll),q=Math.sin(roll);
 const rotation=[c*r-s*b*q,s*r+c*b*q,-a*q,-s*a,c*a,b,c*q+s*b*r,s*q-c*b*r,a*r];return {offset,rotation,yaw,tilt,roll};}
export function blendHeadPose(from,to,t){const u=ease(t),angle=(a,b)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*u;return poseFromAngles(from.offset.map((x,i)=>x+(to.offset[i]-x)*u),angle(from.yaw,to.yaw),angle(from.tilt,to.tilt),angle(from.roll,to.roll));}
export function transformHeadPoint(p,scale,pose){const r=pose.rotation,v=p.map((x,i)=>(x-center[i])*scale);return center.map((x,i)=>x+pose.offset[i]+r[i]*v[0]+r[3+i]*v[1]+r[6+i]*v[2]);}
// Continuous, music-weighted portrait shots. Each endpoint is an exterior view; no
// anatomical crossing is implied. Quintic blending keeps position and acceleration continuous.
export function createPortraitShots(random=Math.random){
 const initial=[0,3.35,.10,48,0],families=['sweep','close','rise','low','wide','orbit','still','diagonal','profile','retreat'];
 const lerp=(a,b,t)=>a+(b-a)*t, q=t=>{t=clamp(t);return t*t*t*(10+t*(-15+6*t));};
 let from=initial.slice(),to=initial.slice(),age=0,duration=0,recent=[],kind='arrival';
 function choose({energy=0,drive=0,atmospheric=0,texture=0,portrait=false,arrival=false}={}){
  const e=clamp(energy),d=clamp(drive),weights=[1+e,1+texture,1+atmospheric,.85+.6*d,.75+atmospheric,.55+1.0*d,.35+1.2*(1-e),1+.8*d,.85+.6*texture,.85+.5*atmospheric].map((w,i)=>w*(recent.includes(families[i])?.20:1)*(portrait&&i===5?.10:1));
  let r=random()*weights.reduce((a,b)=>a+b,0);kind=arrival?'sweep':families[weights.findIndex(w=>(r-=w)<0)]||'sweep';recent.push(kind);if(recent.length>3)recent.shift();
  const sign=random()<.5?-1:1,rand=(a,b)=>lerp(a,b,random()),front=Math.round(from[0]/(2*Math.PI))*2*Math.PI;
  let a=front+sign*rand(.24,.95),rad=rand(3.0,3.8),z=rand(-.12,.38),fov=rand(46,53),focus=0;
  if(kind==='close'){rad=rand(2.30,2.85);a=front+sign*rand(.18,.65);fov=rand(40,48);focus=rand(-.16,.16);}
  if(kind==='rise'){z=rand(.80,1.40);a=front+sign*rand(.35,1.05);rad=rand(3.2,3.8);}
  if(kind==='low'){z=rand(-.95,-.53);rad=rand(3.1,3.8);a=front+sign*rand(.25,.85);}
  if(kind==='wide'){rad=rand(4.1,5.0);fov=rand(55,63);z=rand(.30,1.0);}
  if(kind==='orbit'){a=from[0]+sign*rand(2.5,4.6);rad=rand(3.7,4.3);fov=rand(49,57);}
  if(kind==='still'){a=from[0];rad=from[1];z=from[2];fov=from[3];focus=from[4];}
  if(kind==='diagonal'){a=front+sign*rand(.68,1.2);z=sign*rand(.50,.90);rad=rand(3.0,3.8);}
  if(kind==='profile'){a=front+sign*rand(1.18,1.65);rad=rand(3.0,3.65);z=rand(-.25,.60);fov=rand(43,53);}
  if(kind==='retreat'){a=from[0]+sign*rand(.15,.48);rad=rand(5.2,6.3);z=rand(.30,.95);fov=rand(48,57);}
  if(kind!=='orbit')a=from[0]+Math.atan2(Math.sin(a-from[0]),Math.cos(a-from[0]));
  if(portrait){a=front+Math.max(-.75,Math.min(.75,a-front));rad=Math.max(2.8,Math.min(3.8,rad));z=Math.max(-.35,Math.min(.45,z));}
  if(arrival){a=sign*rand(.30,.56);rad=rand(3.1,3.5);z=rand(.13,.32);fov=rand(47,51);}
  to=[a,rad,z,fov,focus];duration=Math.max(rand(17,30)*(1-.13*e),Math.abs(a-from[0])*16,Math.abs(rad-from[1])*11,Math.abs(z-from[2])*10,arrival?16:12);if(kind==='still')duration=rand(8,23);age=0;
 }
 return {reset(){from=initial.slice();to=initial.slice();age=duration=0;recent=[];kind='arrival';},update(dt,options={}){dt=Math.max(0,Math.min(.2,dt));if(!duration)choose(options);age+=dt;if(age>=duration){age-=duration;from=to.slice();choose({...options,arrival:false});}const u=q(age/duration),v=from.map((x,i)=>lerp(x,to[i],u));return {angle:v[0],radius:v[1],height:v[2],fov:v[3],focus:v[4],kind};}};
}
// Continuous portrait camera. All landmark crossings use the explicit passage planner.
export function headView(t,kind,headScale=1,energy=.4,pose=headPose(0,[1,0,1,1]),geometry=null,route=null,roomScale=.14){
 const s=Math.max(.035,headScale),portrait=kind==='portrait',interior=kind==='interior';
 if(interior){const a=t*.075,roomEye=[-.57+.26*Math.sin(a),.05+.18*Math.cos(a),1.62+.08*Math.sin(a*.64)],roomAim=[-.72+.38*Math.sin(a*.6),-1.93+.28*Math.sin(a*.38),1.43+.11*Math.sin(a*.42)];return {eye:center.map((v,i)=>v+(roomEye[i]-v)*roomScale),aim:center.map((v,i)=>v+(roomAim[i]-v)*roomScale),fov:61,inside:1,dissolve:0};}
 const orbit=route?.portraitOnly||portrait?0:2*Math.PI*ease(((t%154)-84)/56)*(Math.floor(t/154)%2===1?-1:1);
 // The orbit winds continuously: use a whole-turn offset at each cycle boundary.
 const angle=route?.shot?-Math.PI/2+route.shot.angle:-Math.PI/2+(route?.direction===-1?-1:1)*((.44+.26*(route?.arc||0))*Math.sin(t*.035)+.045*Math.sin(t*.061))+orbit;
 const extent=geometry?Math.max(1,Math.abs(geometry.headMatrix[0])+Math.abs(geometry.headMatrix[3])+Math.abs(geometry.headMatrix[6]),Math.abs(geometry.headMatrix[1])+Math.abs(geometry.headMatrix[4])+Math.abs(geometry.headMatrix[7]),Math.abs(geometry.headMatrix[2])+Math.abs(geometry.headMatrix[5])+Math.abs(geometry.headMatrix[8])):1;
 const radius=route?.shot?(portrait?Math.max(.72,route.shot.radius*s)/s:route.shot.radius*Math.sqrt(extent)):portrait?Math.max(.72,3.1*s)/s:(3.35+.22*(route?.distance||0)*Math.sin(t*.037))*Math.sqrt(extent);
 const outside=[radius*Math.cos(angle),radius*Math.sin(angle),route?.shot?route.shot.height:.10+(.24+.19*(route?.height||0))*Math.sin(t*.026)+.16*(route?.height||0)*Math.sin(t*.017)];
 const face=route?.shot?activeFace.aim.map((v,i)=>v+(i===2?route.shot.focus:0)):activeFace.aim,warp=v=>geometry?globalThis.SplatGeometry.warp(...v,geometry.headMatrix,geometry.headField,geometry.region,geometry.shift,true,false,0,[0,0,0]):v;
 const aim=transformHeadPoint(center.map((x,i)=>x+warp(face)[i]),s,pose),eye=center.map((x,i)=>x+pose.offset[i]+s*outside[i]);
 return {eye,aim,fov:route?.shot?route.shot.fov:portrait?48:48+3*(route?.distance||0)*Math.sin(t*.027),inside:0,dissolve:0};
}

// Physical scan instances; each slot is stable until its opacity has reached zero.
export function createHeadEnsemble(random=Math.random){
 let age=0,next=21+random()*23,event=null,lastKind='',serial=0,fast=0;
 const empty=()=>Array.from({length:8},()=>({offset:[0,0,0],scale:1,opacity:0,tint:0,stretchX:1,stretchZ:1,treatment:[0,0,0]}));
 let slots=empty(),pile=0,pileFill=0,pileSpread=0,pulse=0,serpentView=0;
 const choices=['row','snake','echo','merge','braid','budding'];
 return {running(){return !!event;},pending(){return !!event||age>=next;},reset(){age=0;next=21+random()*23;event=null;lastKind='';slots=empty();fast=0;pile=pileFill=pileSpread=pulse=serpentView=0;},update(dt,{allowed=false,headScale=1,room=false,energy=0,texture=0,harmony=0,grid=null,cue=false,forced=null,directed=null,beat=0,maxCopies=8,forcedDuration=40,headRotation=null,serpentCompact=false}={}){
 dt=Math.min(.2,Math.max(0,dt));age+=dt;
 const rhythmic=grid?.confidence>.58&&grid?.bpm>=112?Math.min(1,(grid.bpm-100)/55)*(.5+.5*energy):0;
 fast+=(rhythmic-fast)*(1-Math.exp(-dt/3));pulse+=(clamp(beat)-pulse)*(1-Math.exp(-dt/.50));
 if(directed&&allowed&&event?.directorId!==directed.id){
   event={kind:directed.variant,start:age-directed.age,length:directed.length,sign:directed.sign,
     independent:true,count:Math.min(directed.count,maxCopies),directorId:directed.id};
   serial++;
 }
 if(!directed&&event?.directorId!=null){event=null;next=age+20;}
 if(forced&&allowed&&event?.kind!==forced){event={kind:forced,start:age,length:Math.max(28,forcedDuration),sign:1,independent:true,count:forced==='serpentStudy'?8:Math.min(8,maxCopies)};}
 if(!forced&&!directed&&event&&age-event.start>=event.length){event=null;next=age+20+random()*30;}
 if(!event&&!directed&&allowed&&maxCopies>=1&&slots.every(s=>s.opacity<.003)&&age>=next){const weights=[.9+harmony,1.6+1.9*fast,.65+texture,.85+harmony,maxCopies>=4?1.2:0,.85+texture].map((w,i)=>w*(choices[i]===lastKind?.4:1));if(cue||random()<.65+.25*energy){let r=random()*weights.reduce((a,b)=>a+b,0);const kind=choices[weights.findIndex(w=>(r-=w)<0)]||choices[0];event={kind,start:age,length:26+random()*23,sign:random()<.5?-1:1,independent:random()<.55,count:Math.min(maxCopies,room?2:3+Math.floor(random()*6))};lastKind=kind;serial++;}else next=age+5+random()*9;}
 const u=event?Math.max(0,directed?.id===event.directorId&&directed?directed.age:age-event.start):0;
 const env=event&&allowed?ease(u/4.6)*ease((event.length-u)/5.4):0;
 const progress=event?clamp(u/event.length):1,isPile=event?.kind==='pile'&&allowed&&!room;
 const fill=isPile?ease(progress/.37)*ease((1-progress)/.24):0,spread=isPile?ease((progress-.53)/.23):pileSpread;
 pile+=( (isPile?env:0)-pile)*(1-Math.exp(-dt/1.2));pileFill+=(fill-pileFill)*(1-Math.exp(-dt/.65));pileSpread+=(spread-pileSpread)*(1-Math.exp(-dt/.85));if(pile<.002&&!isPile)pileSpread=0;
 const serpent=event?.kind==='snake'||event?.kind==='serpentStudy';serpentView+=(Number(!!serpent&&allowed)-serpentView)*(1-Math.exp(-dt/1.8));
 const targets=empty();if(event&&event.kind!=='pile'){const s=headScale,sign=event.sign,available=Math.min(event.count,maxCopies,8),count=event.kind==='serpentStudy'?(available>=4?2*Math.floor(available/2):0):available;for(let i=0;i<count;i++){const j=i+1,side=i%2?-1:1,k=Math.ceil(j/2);let x=0,y=0,z=0,scale=1,reveal=1;
 const along=side*k,spread=.80+.20*ease(u/5);
 if(event.kind==='trio'){
   if(i>=2||maxCopies<2)continue;
   const phase=clamp(u/event.length);
   reveal=ease((phase-.045*i)/.16)*ease((1-phase-.045*(1-i))/.17);
   x=side*(1.35+.21*spread+.055*pulse)*s;
   y=.12*s*Math.sin(u*.32+side);z=.15*s*Math.cos(u*.32+side);scale=.74+.035*pulse;
 }else if(event.kind==='row'){
   x=along*1.64*s*spread;y=.15*k*k*s;z=.12*Math.sin(along*1.1)*s;scale=.76;
 }else if(event.kind==='merge'){
   const progress=Math.max(0,Math.min(1,u/event.length)),join=ease((progress-.20)/.25)*ease((.83-progress)/.22),a=j*2.399963+sign*u*.075;
   const r=s*(1.35+.34*k)*(1-.83*join);x=r*Math.cos(a);z=r*Math.sin(a)*.72;y=s*(.25+.18*k)*(1-.55*join);scale=.83-.18*join;
 }else if(event.kind==='snake'||event.kind==='serpentStudy'){
   // The primary head sits at the middle joint of a traveling S curve.
   if(serpentCompact){
     // The primary is the leading head. Copies follow nose-to-tail instead
     // of spreading symmetrically out of its sides. All distances use the
     // existing source-space head scale and the original scan instances.
     const lag=(j-1)*.020,wave=u*.17;
     if(event.kind==='serpentStudy')reveal=ease((progress-lag)/.20)*ease((1-progress-lag)/.16);
     const arch=.30*(1-Math.cos(j*.52)),sway=.05*(Math.sin(j*.56+wave)-Math.sin(wave));
     x=sign*(arch+sway)*s; y=j*.50*s*spread;
     z=(.10*Math.sin(j*.52)+.025*(Math.sin(j*.50-wave)+Math.sin(wave)))*s;
     scale=Math.max(.88,.995-j*.010);
   }else{
     if(event.kind==='serpentStudy')reveal=ease((progress-.045*(k-1))/.20)*ease((1-progress-.055*(k-1))/.16);
     const wave=u*.20, bend=Math.sin(along*.79+wave)-Math.sin(wave),prop=pulse*Math.sin(along*.9-wave*2);
     x=sign*(.08*k+.33*bend+.035*prop)*s;y=-along*.82*s*spread;
     z=(.64*bend+.09*along+.045*prop)*s;scale=Math.max(.72,.99-k*.046+.025*prop);
   }
 }else if(event.kind==='braid'){
   const a=k*.76-u*.19,prop=pulse*Math.sin(a*1.7);x=side*(.72*k+.38)*s*spread;y=(.18*k+side*.58*Math.cos(a))*s;z=(side*.78*Math.sin(a)+.12*k+.08*prop)*s;scale=.88-.068*k+.035*prop;
 }else if(event.kind==='budding'){
   const grow=ease((progress-.055*j)/.23),release=ease((.94-progress)/.18);const a=j*2.399963+u*.055*sign,r=(.70+.37*k)*grow*s;
   x=r*Math.cos(a);y=(.30+.17*k)*grow*s;z=r*Math.sin(a)*.73;scale=.19+(.73-.055*k)*grow;reveal=grow*release;
 }else{
   x=side*k*1.08*s;y=(.64*k+.18*side)*s;z=side*(.56+.36*k)*s;scale=Math.max(.48,.88-k*.10);
 }
 if(room){x*=.75;y*=.50;z*=.52;scale*=.74;}
 if(serpent&&headRotation?.length===9&&Array.from(headRotation).every(Number.isFinite)){const R=headRotation;[x,y,z]=[R[0]*x+R[3]*y+R[6]*z,R[1]*x+R[4]*y+R[7]*z,R[2]*x+R[5]*y+R[8]*z];}
 const independent=event.independent&&!(serpentCompact&&serpent);targets[i]={slotId:event.kind==='trio'?['facek','facei'][i]:undefined,offset:[x,y,z],scale,opacity:env*reveal*(event.kind==='merge'?1-.30*ease((u/event.length-.24)/.22)*ease((.79-u/event.length)/.18):1),tint:independent?(.5+.5*Math.sin(j*2.1+u*.19))*.65:0,stretchX:independent?1+env*.28*Math.sin(j*1.8+u*.29)*( .45+.55*texture):1,stretchZ:independent?1+env*.36*Math.cos(j*1.5+u*.21)*(.45+.55*harmony):1,treatment:independent?[env*(.20+.65*(.5+.5*Math.sin(j*2.4+u*.13))),env*(.15+.65*(.5+.5*Math.cos(j*1.7-u*.19)))*(.45+.55*energy),env*(.12+.72*(.5+.5*Math.sin(j*3.2+u*.11)))*(.45+.55*texture)]:[0,0,0]};}}
 // Fixed slot identity means the sorter and shader agree even during a fade.
 const a=1-Math.exp(-dt/1.15);slots=slots.map((v,i)=>{const next=targets[i],changingIdentity=v.slotId!==next.slotId&&v.opacity>.002&&next.opacity>=.002,t=changingIdentity?{...v,opacity:0}:next,hidden=v.opacity<.003,retiring=t.opacity<.002&&!hidden;
  // The sorter ignores copies at opacity <= .002. Finish the old identity's fade before relabeling a live slot.
  const fade=v.opacity+(t.opacity-v.opacity)*a,opacity=v.slotId!==undefined&&t.opacity<.002&&fade<=.002?0:fade,slotId=opacity>.002?(v.opacity>.002?v.slotId:t.slotId):undefined;
  return {offset:retiring?v.offset.slice():hidden?t.offset.slice():v.offset.map((x,k)=>x+(t.offset[k]-x)*a),scale:retiring?v.scale:hidden?t.scale:v.scale+(t.scale-v.scale)*a,opacity,tint:v.tint+(t.tint-v.tint)*a,stretchX:v.stretchX+(t.stretchX-v.stretchX)*a,stretchZ:v.stretchZ+(t.stretchZ-v.stretchZ)*a,treatment:v.treatment.map((x,k)=>x+(t.treatment[k]-x)*a),slotId};});
 return {slots:slots.map(s=>({...s,offset:s.offset.slice()})),trioPhase:event?.kind==='trio'?progress:-1,kind:event?.kind||'',compactSerpent:!!(serpentCompact&&serpent),...(serpentCompact&&serpent?{compactSerpentPhase:progress,compactSerpentSign:event.sign}:{}),serpentView,strength:Math.max(pile,...slots.map(s=>s.opacity)),extent:Math.max(pile*4,0,...slots.map(s=>Math.hypot(...s.offset)*s.opacity)),pile,pileFill,pileSpread,fast,serial};
 }};
}

// A bounded curved penetration of the abstract particle volume. Only the high-
// abstraction portion may enter the interior; the envelope releases to the normal camera.
export function celestialFlight({progress,amount,mode,origin,center:focus,scale=1,sign=1,style=0}){
 const w=ease((amount-.20)/.44),gate=ease((amount-.71)/.20),t=clamp(progress),dive=ease((t-.23)/.25)*ease((.82-t)/.26)*gate*[1,.72,.36][style%3];
 const d=origin.map((v,i)=>v-focus[i]),a=Math.atan2(d[1],d[0])+sign*[.94,1.52,2.12][style%3]*ease((t-.10)/.72),e=[.15,.38,-.12][style%3]+(.15+.025*mode)*Math.sin(t*Math.PI*2),rad=scale*(6.3-5.55*dive);
 const n=[Math.cos(a)*Math.cos(e),Math.sin(a)*Math.cos(e),Math.sin(e)],side=[-Math.sin(a),Math.cos(a),0],eye=focus.map((v,i)=>v+rad*n[i]+scale*.32*dive*side[i]);
 const aim=focus.map((v,i)=>v-scale*.65*dive*n[i]+scale*.15*dive*side[i]);
 return {eye,aim,fov:54+12*dive,weight:w,dive};
}

// Measured spectral bands and their transient envelopes, never isolated stems.
export function createBandLights(){
 const level=new Float32Array(3),attack=[.14,.11,.085],release=[.63,.48,.36];
 return (dt,b,r,gain)=>{
  const t=Math.min(.1,Math.max(0,dt));
  for(let i=0;i<3;i++){
   const target=Math.min(1,Math.max(0,(.78*b[i]+.60*r[i])*gain||0));
   level[i]+= (target-level[i])*(1-Math.exp(-t/(target>level[i]?attack[i]:release[i])));
  }
  return level;
 };
}
export function trioLights(level,phase,slug){
 const [low,mid,high]=level;
 if(phase==null||phase<0||slug)return [slug==='facei'?low:slug==='facek'?high:mid,0,0];
 // Slot zero is J. K enters on the right, I on the left.
 const together=ease((phase-.66)/.16),mean=(low+mid+high)/3;
 const key=(v,peak)=>v*(.42+.58*ease(1-Math.abs(phase-peak)/.21));
 const blend=ease(phase/.16)*ease((1-phase)/.13);
 return [key(mid,.43),key(high,.61),key(low,.25)].map((v,i)=>
  blend*(v*(1-together)+mean*together)+(i===0?mid*(1-blend):0));
}
