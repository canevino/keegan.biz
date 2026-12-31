/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// One immutable passage plan owns camera, subject scales, opacity, and gaze. No portal renderer.
import {activeFace} from './face-library.js?v=84.55.9-sponge1';
export const center=[-.65,-.55,1.45];
export const passageKinds=['direct','window','eyes','return','nested','ear','earReverse','windowReverse','pulse','tv','floor','table','rearFurniture','windowWall'];
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const soft=x=>{x=clamp(x);return x*x*x*(10+x*(-15+6*x));};
// Upper middle clear sash, calibrated against tools/generate_window_lights.py.
export const windowPane=side=>[side<0?-1.935:.47,-2.89,side<0?2.05:2.10];
const lerp=(a,b,t)=>a+(b-a)*t;
const mix=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
const add=(a,b)=>a.map((v,i)=>v+b[i]);
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const mul=(a,n)=>a.map(v=>v*n);
const unit=a=>mul(a,1/(Math.hypot(...a)||1));
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
const identity=[1,0,0,0,1,0,0,0,1];
const angles=v=>[Math.atan2(-v[0],-v[1]),Math.atan2(v[2],Math.hypot(v[0],v[1]))];
const direction=([yaw,pitch])=>[-Math.sin(yaw)*Math.cos(pitch),-Math.cos(yaw)*Math.cos(pitch),Math.sin(pitch)];
const mixGaze=(a,b,u)=>{const A=angles(a),B=angles(b),delta=Math.atan2(Math.sin(B[0]-A[0]),Math.cos(B[0]-A[0]));return direction([A[0]+delta*u,lerp(A[1],B[1],u)]);};
const rotate=(p,R)=>[R[0]*p[0]+R[3]*p[1]+R[6]*p[2],R[1]*p[0]+R[4]*p[1]+R[7]*p[2],R[2]*p[0]+R[5]*p[1]+R[8]*p[2]];
const unrotate=(p,R)=>[R[0]*p[0]+R[1]*p[1]+R[2]*p[2],R[3]*p[0]+R[4]*p[1]+R[5]*p[2],R[6]*p[0]+R[7]*p[1]+R[8]*p[2]];
const bezier=(a,b,c,d,u)=>a.map((v,i)=>(1-u)**3*v+3*(1-u)**2*u*b[i]+3*(1-u)*u*u*c[i]+u**3*d[i]);
const roomAt=(p,s)=>add(center,mul(sub(p,center),s));
const ROOM=[1,1,1,0],HEAD=[1,0,1,1],PORTRAIT=[1,1,.14,1],INTERIOR=[.14,1,1,.64];
export function openingHeadView(age,hold,end,scale=1){
 const t=clamp((age-hold)/Math.max(.001,end-hold)),u=t*t*t*(10+t*(-15+6*t)),s=Math.max(.035,scale),r=lerp(9.0,3.35,u)*s;
 // A single inward dolly. Radius never reverses; the next portrait path starts here.
 const eye=add(center,[.39*s*(1-u)+.17*s*Math.sin(Math.PI*u)**2,-r,.10*s*u+.32*s*(1-u)]);
 const aim=add(center,mul(activeFace.aim,s));return {eye,aim,forward:unit(sub(aim,eye)),fov:lerp(66,48,u),progress:u};
}
export function createPassagePlan(variant,side,start){
 if(variant==='doorwayArrival')return doorwayArrivalPlan(start);
 if(variant==='miniRoomExpansion')return miniRoomExpansionPlan(start);
 if(variant==='tableArrival')return tableArrivalPlan(start);
 if(variant==='pulse')return rhythmicEyePlan(side,start,start.rhythm);
 if(Object.hasOwn(roomSurfaces,variant))return surfacePlan(variant,start);
 if(!passageKinds.includes(variant))variant='direct';
 if(variant==='windowReverse')return reverseWindow(side,start);
 const k=side<0?0:1,j=1-k,sign=k===0?-1:1;
 const eyes=activeFace.pupils,ear=activeFace.ears[k],pupil=eyes[k],other=eyes[j];
 const R=(start.pose?.rotation||identity).slice(),offset=(start.pose?.offset||[0,0,0]).slice(),startScale=start.mix?.[2]||1;
 const startMix=(start.mix||HEAD).slice();const world=(p,s=startScale)=>add(add(center,offset),rotate(mul(p,s),R));
 const local=p=>mul(unrotate(sub(sub(p,center),offset),R),1/startScale);
 const into=rotate([0,1,0],R),out=mul(into,-1),across=rotate([sign,0,0],R);
 const segments=[],marks={};let time=0,eye=start.eye.slice(),gaze=unit(start.forward||into),velocity=(start.velocity||[0,0,0]).slice(),layout=startMix.slice(),fov=start.fov||48,headShape=start.geometry?.headShape||0,roomShape=start.geometry?.roomShape||0,roomOffset=[0,0,0];
 function append(name,duration,p,look,{endVelocity=[0,0,0],controls=null,scene=layout,head=0,room=0,kind='head',angle=58,curve=null,offsetTo=roomOffset,offsetCurve=null,gazeCurve=null,layoutCurve=null}={}){
   const startEye=eye.slice(),startVelocity=velocity.slice(),startGaze=gaze.slice(),startLayout=layout.slice(),startFov=fov,startHead=headShape,startRoom=roomShape,startOffset=roomOffset.slice();
   const b=controls?.[0]||add(startEye,mul(startVelocity,duration/3)),c=controls?.[1]||sub(p,mul(endVelocity,duration/3));
   segments.push({name,t0:time,t1:time+duration,kind,sample(u){const q=soft(u),v=curve?curve(u,q):bezier(startEye,b,c,p,u),dir=gazeCurve?gazeCurve(u,q,v):mixGaze(startGaze,look,q);return {eye:v,forward:dir,roomOffset:offsetCurve?offsetCurve(u,q):mix(startOffset,offsetTo,q),aim:add(v,mul(dir,2)),values:layoutCurve?layoutCurve(u,q):mix(startLayout,scene,q),headShape:lerp(startHead,head,q),roomShape:lerp(startRoom,room,q),fov:lerp(startFov,angle,q),kind,stage:name};}});
   time+=duration;eye=p.slice();gaze=look.slice();velocity=endVelocity.slice();layout=scene.slice();fov=angle;headShape=head;roomShape=room;roomOffset=offsetTo.slice();marks[name]=time;
 }
 // Begin from the actual rendered pose. Approach from the front without crossing a cheek or skull.
 // Align before reaching the pupil; then maintain one viewing axis throughout the entire crossing.
 const front=[pupil[0],pupil[1]-1.05,pupil[2]],inner=[pupil[0],pupil[1]+.43,pupil[2]];
 const entry=world(front),inside=world(inner),v=mul(sub(inside,entry),1/6.4);
 const current=local(eye);const routeScene=variant==='direct'||variant==='window'||variant==='nested'?[.14,0,startScale,1]:[1,0,startScale,1];
 const pane=windowPane(side),paneEntry=[pane[0],-4.8,pane[2]],paneExit=[pane[0],-2.12,pane[2]],mini=.28;
 const alignedOffset=sub(inside,roomAt(paneEntry,mini));
 if(variant==='earReverse'){
   const face=world(activeFace.aim),outside=world([ear[0]*1.75,ear[1],ear[2]]);
   const mid=world([ear[0]*.46,ear[1],ear[2]]),velocityIn=mul(sub(mid,outside),1/5.6);
   const flank=world([sign*2.24,-1.18,.26]);
   append('Arc outside the face',Math.max(6,Math.min(14,Math.hypot(...sub(flank,eye))/.34)),flank,unit(sub(face,flank)),
     {angle:55,scene:HEAD,endVelocity:mul(unit(sub(outside,flank)),.14)});
   append('Align outside ear',6.4,outside,mul(across,-1),{angle:54,endVelocity:velocityIn});
   marks.readyHold=time;marks.earCenter=time+5.6*(.75/1.29);
   append('Enter through ear',5.6,mid,mul(across,-1),{angle:57,endVelocity:velocityIn,
     controls:[add(outside,mul(sub(mid,outside),1/3)),add(outside,mul(sub(mid,outside),2/3))]});
   marks.inside=time;
   const innerEye=world([pupil[0],pupil[1]+.40,pupil[2]]),outerEye=world([pupil[0],pupil[1]-.82,pupil[2]]);
   const pupilV=mul(sub(outerEye,innerEye),1/5.6);
   append('Turn toward pupil',5.3,innerEye,out,{angle:57,endVelocity:pupilV});
   marks.pupilEnter=time+5.6*(.40/1.22);
   append('Leave through pupil',5.6,outerEye,unit(sub(face,outerEye)),{angle:56,endVelocity:pupilV,
     controls:[add(innerEye,mul(sub(outerEye,innerEye),1/3)),add(innerEye,mul(sub(outerEye,innerEye),2/3))],gazeCurve:(u,q,pos)=>mixGaze(out,unit(sub(face,pos)),smooth(u/.82))});
   marks.exit=time;
   const finish=world([sign*.42,-3.25,.18]);
   append('Turn back to portrait',7.6,finish,unit(sub(face,finish)),{scene:HEAD,angle:49,gazeCurve:(u,q,pos)=>unit(sub(face,pos))});
   return {variant,side,kind:'head',duration:time,segments,marks,pose:{rotation:R,offset},startScale,
     finalLayout:HEAD.slice(),prewarm:false,sample(age){const t=clamp(age/time)*time,seg=segments.find(x=>t<x.t1)||segments.at(-1);
       return {...seg.sample(clamp((t-seg.t0)/(seg.t1-seg.t0))),age:t,done:t>=time,progress:t/time,
         headOffset:offset.slice(),headRotation:R.slice(),targetKind:'head'};}};
 }
 // If arriving from behind or too close, arc outside the silhouette first.
 if(current[1]>-1.15){const flank=world([sign*2.2,-1.3,.20]);append('Outside alignment',6,flank,unit(sub(entry,flank)),{scene:routeScene,angle:51,endVelocity:mul(unit(sub(entry,flank)),.10)});}
 const d=Math.hypot(...sub(entry,eye));const duration=Math.max(5.5,Math.min(11,d/.26+2));
 append('Align with pupil',duration,entry,into,{scene:routeScene,angle:53,endVelocity:v});
 marks.readyHold=time;marks.pupilEnter=time+6.4*(1.05/1.48);
 append('Through pupil',6.4,inside,into,{scene:variant==='window'?[mini,1,startScale,.18]:routeScene,offsetTo:variant==='window'?alignedOffset:roomOffset,offsetCurve:variant==='window'?(u)=>mul(alignedOffset,smooth(u/.42)):null,layoutCurve:variant==='window'?(u,q)=>[lerp(routeScene[0],mini,soft(u/.65)),soft((u-.30)/.55),startScale,1-.82*soft((u-.70)/.30)]:null,angle:57,endVelocity:v,controls:[add(entry,mul(sub(inside,entry),1/3)),add(entry,mul(sub(inside,entry),2/3))]});
 marks.inside=time;
 if(variant==='ear'){
   const innerEar=world([ear[0]*.48,ear[1],ear[2]]),outside=world([ear[0]*1.70,ear[1],ear[2]]),earVel=mul(sub(outside,innerEar),1/5.4);
   append('Turn within head',5,innerEar,across,{endVelocity:earVel,angle:61});
   marks.earCenter=time+5.4*(.52/1.22);
   append('Through ear',5.4,outside,unit(sub(world(activeFace.aim),outside)),{endVelocity:earVel,controls:[add(innerEar,mul(sub(outside,innerEar),1/3)),add(innerEar,mul(sub(outside,innerEar),2/3))],angle:56,gazeCurve:(u,q,pos)=>mixGaze(across,unit(sub(world(activeFace.aim),pos)),smooth(u/.72))});
   marks.exit=time;
   const focus=world(activeFace.aim),portrait=world([sign*.38,-3.0,.18]),sideFront=world([sign*2.15,-1.05,.34]),sideHigh=world([sign*1.72,-2.05,.52]);
   append('Immediate turn back to FACE J',5.2,sideFront,unit(sub(focus,sideFront)),{endVelocity:mul(unit(sub(sideHigh,sideFront)),.13),angle:54,gazeCurve:(u,q,pos)=>unit(sub(focus,pos))});
   append('Composed arc around face',7.2,sideHigh,unit(sub(focus,sideHigh)),{endVelocity:mul(unit(sub(portrait,sideHigh)),.11),angle:51,gazeCurve:(u,q,pos)=>unit(sub(focus,pos))});
   append('Return to portrait',7.8,portrait,unit(sub(focus,portrait)),{scene:HEAD,kind:'head',angle:48,gazeCurve:(u,q,pos)=>unit(sub(focus,pos))});
 }else if(variant==='eyes'||variant==='return'){
   const exit=variant==='eyes'?other:pupil,innerExit=[exit[0],exit[1]+.37,exit[2]],smaller=world(innerExit,.14);
   const outerExit=world([exit[0],exit[1]-1.12,exit[2]],.14),vel=mul(sub(outerExit,smaller),1/6);
   // Scale has zero endpoint derivative; local tangents therefore give exact world velocities.
   const shrinkB=add(inner,mul(unrotate(v,R),7/(3*startScale))),shrinkC=sub(innerExit,mul(unrotate(vel,R),7/(3*.14)));
   // Room appears while still inside. Shrink the head AND camera coordinates together;
   // do not let the camera chase a landmark on a shrinking scan.
   append('Room forms outside head',7,smaller,out,{scene:PORTRAIT,angle:61,endVelocity:vel,curve:(u,q)=>world(bezier(inner,shrinkB,shrinkC,innerExit,u),lerp(startScale,.14,q))});
   marks.roomReady=time;
   append(variant==='eyes'?'Out through opposite pupil':'Out through entry pupil',6,outerExit,out,{scene:PORTRAIT,angle:62,endVelocity:vel,controls:[add(smaller,mul(sub(outerExit,smaller),1/3)),add(smaller,mul(sub(outerExit,smaller),2/3))]});
   marks.exit=time;
   const roomStop=[-.48,-1.60,1.62],roomAim=[-.75,-.45,1.42];
   append('Reveal surrounding room',7,roomStop,unit(sub(roomAim,roomStop)),{scene:PORTRAIT,kind:'portrait',angle:61,endVelocity:[.015,.02,0]});
   append('Room with FACE J / drift',5,[-.40,-1.48,1.64],unit(sub(roomAim,[-.40,-1.48,1.64])),{scene:PORTRAIT,kind:'portrait',angle:60,endVelocity:[.015,.02,0]});
 }else if(variant==='window'){
   // The captured pane lies one short scaled step past the pupil. The room and camera share the same translation and scale.
   const exitVel=[0,.036,0],crossEnd=add(roomAt(paneExit,mini),alignedOffset),paneCenter=add(roomAt(pane,mini),alignedOffset);
   // Align in the exterior approach volume, not while passing the sash. The
   // following straight segment actually intersects the calibrated pane.
   const approachLocal=[pane[0],start.nearWindowStudy===true?-3.29:-3.35,pane[2]],approachPoint=add(roomAt(approachLocal,mini),alignedOffset);
   // Reserve distance for the incoming pupil velocity and spend the remaining
   // time moving through the opening. Keep the combined cue length unchanged.
   const alignTime=Math.min(3.2,.95/Math.hypot(...v)),approachV=[0,start.nearWindowStudy===true?.038:.048,0];
   append('Align outside calibrated window',alignTime,approachPoint,[0,1,0],{scene:[mini,1,startScale,.015],kind:'room',angle:66,endVelocity:approachV,offsetTo:alignedOffset});
   marks.windowEnter=time;
   const throughTime=11.4-alignTime, crossStart=approachPoint.slice();
   // A monotonic collinear cubic crosses the clear pane; calculate its exact
   // intersection time rather than assuming the parameter is arc length.
   const b=add(crossStart,mul(approachV,throughTime/3)),c=sub(crossEnd,mul(exitVel,throughTime/3));
   let lo=0,hi=1;for(let i=0;i<40;i++){const m=(lo+hi)/2;if(bezier(crossStart,b,c,crossEnd,m)[1]<paneCenter[1])lo=m;else hi=m;}
   marks.windowCenter=time+throughTime*(lo+hi)/2;
   append('Cross calibrated window',throughTime,crossEnd,[0,1,0],{scene:[mini,1,startScale,0],kind:'room',angle:61,endVelocity:exitVel,offsetTo:alignedOffset,controls:[b,c]});
   marks.roomCross=time;marks.roomReady=time;
   const destination=[pane[0]*.76,-1.36,1.76],destVel=[0,.025,0],duration=13;
   // Expand the camera and room together. Local y controls are ordered to
   // prevent the previous expansion from moving back toward the window.
   const localB=add(paneExit,mul(exitVel,duration/(3*mini))),localC=sub(destination,mul(destVel,duration/3));
   append('Window opens into full room',duration,destination,[0,1,0],{scene:ROOM,kind:'room',angle:61,endVelocity:destVel,offsetTo:[0,0,0],curve:(u,q)=>add(roomAt(bezier(paneExit,localB,localC,destination,u),lerp(mini,1,q)),mul(alignedOffset,1-q))});
   marks.roomExpanded=time;
   const reveal=[pane[0]*.55,-1.10,1.68],focus=[pane[0],-2.89,2.02];
   append('Turn / reveal room and window',11,reveal,unit(sub(focus,reveal)),{scene:ROOM,kind:'room',angle:63,endVelocity:[0,0,0]});
 }else{
   const window=false,nested=variant==='nested';
   // Centers of clear upper panes in the original room point cloud (world X,Z).
   const wx=side<0?-2.16:.65,wz=side<0?2.06:2.14;
   const entryRoom=window?[wx,-3.48,wz]:[-.75,-1.64,1.55],through=window?[wx,-1.72,wz]:[-.70,-.78,1.59];
   const destination=window?[wx*.36,-.64,1.64]:[-.57,.05,1.62],viewDir=unit(sub(through,entryRoom));
   const miniEntry=roomAt(entryRoom,.14),miniThrough=roomAt(through,.14),miniDest=roomAt(destination,.14);
   // Match-space transform while INSIDE the head. No exit through the entry pupil.
   // The first room view is the miniature capture, not a large head inside the room.
   const innerLayout=[.14,1,startScale,nested?.64:0];
   append(window?'Interior / window emerges':nested?'Interior / miniature room emerges':'Interior / room emerges',7,miniEntry,viewDir,{scene:innerLayout,kind:nested?'interior':'head',head:nested?0:.28,room:0,angle:61,endVelocity:mul(viewDir,.012)});
   marks.roomReady=time;
   const finalScale=nested?.14:1,finalLayout=nested?INTERIOR:ROOM;
   const roomEndVel=mul(viewDir,.10*finalScale),roomB=add(entryRoom,mul(viewDir,.012*9/(3*.14))),roomC=sub(through,mul(roomEndVel,9/(3*finalScale)));
   // Expand the room and camera in lockstep. Relative to the room the path remains
   // forward through the pane/interior even though the world coordinate scale changes.
   append(window?'Cross window into room':'Move deeper into room',9,roomAt(through,finalScale),viewDir,{scene:finalLayout,head:0,room:0,kind:nested?'interior':'room',angle:61,endVelocity:roomEndVel,curve:(u,q)=>roomAt(bezier(entryRoom,roomB,roomC,through,u),lerp(.14,finalScale,q))});
   marks.roomCross=time;
   const a=roomAt(through,finalScale),b=roomAt(destination,finalScale),focus=roomAt([-.74,-2.05,1.48],finalScale);
   append('Arrive in room',8,b,unit(sub(focus,b)),{scene:finalLayout,kind:nested?'interior':'room',angle:61,endVelocity:mul(unit(sub(b,a)),.022*finalScale)});
   const drift=roomAt(add(destination,[.10,.16,.035]),finalScale);
   append('Room interior / drift',7,drift,unit(sub(focus,drift)),{scene:finalLayout,kind:nested?'interior':'room',angle:60,endVelocity:mul(unit(sub(drift,b)),.022*finalScale)});
   if(nested){const bend=roomAt([-.86,.02,1.72],finalScale),back=roomAt([-.78,-.58,1.65],finalScale),aim=roomAt([-.74,-2.05,1.48],finalScale);append('Nested room / lateral layer',8,bend,unit(sub(aim,bend)),{scene:finalLayout,kind:'interior',angle:58,endVelocity:mul(unit(sub(back,bend)),.014*finalScale)});append('Nested room / settle',9,back,unit(sub(aim,back)),{scene:finalLayout,kind:'interior',angle:60});}
 }
 const kind=variant==='ear'?'head':variant==='nested'?'interior':variant==='eyes'||variant==='return'?'portrait':'room';
 return {variant,side,segments,marks,duration:time,kind,finalLayout:layout.slice(),pose:{rotation:R,offset},startScale,prewarm:variant!=='ear',sample(age){const t=Math.max(0,Math.min(time,age)),seg=segments.find(s=>t<s.t1)||segments.at(-1),v=seg.sample(clamp((t-seg.t0)/(seg.t1-seg.t0)));return {...v,age:t,done:t>=time,progress:t/time,headOffset:offset.slice(),headRotation:R.slice(),targetKind:kind};}};
}

function reverseWindow(side,start){
 const pose=start.pose||{rotation:identity,offset:[0,0,0]},front=add(add(center,pose.offset||[0,0,0]),rotate([side*.45,-3.0,.20],pose.rotation||identity));
 const fwd=createPassagePlan('window',side,{eye:front,forward:unit(sub(center,front)),velocity:[0,0,0],pose,mix:HEAD.slice(),fov:48,nearWindowStudy:start.nearWindowStudy});
 // Start the reversal at the full-size window-side room position, not after
 // the forward route has turned to look back. The exact same room transform
 // and anatomical center are used in reverse.
 const end=fwd.marks.roomExpanded,last=fwd.sample(end),bridge=Math.max(9,Math.hypot(...sub(last.eye,start.eye))/.20),turn=6,duration=bridge+end+turn,firstGaze=unit(start.forward||[0,1,0]),startEye=start.eye.slice(),startMix=(start.mix||ROOM).slice(),startVel=start.velocity||[0,0,0];
 const face=add(add(center,pose.offset||[0,0,0]),rotate(activeFace.aim,pose.rotation||identity));
 const reversed=f=>{
   const crossing=fwd.marks.pupilEnter;
   // Preserve the actual window-facing approach. Then turn through the captured
   // interior while retreating, so the pane frames real room geometry rather
   // than the uncaptured exterior. Positions, scale, phase and portrait endpoints
   // remain the original reversed forward plan; only the view axis changes.
   const retreat=mul(f.forward,-1),look=unit(sub(face,f.eye)),yaw=angles(retreat);
   // Finish turning at the pane. The camera backs through the opening
   // looking into the captured room, then follows the original portrait cue.
   const turnStart=fwd.marks.windowCenter+11,turnWeight=soft((turnStart-f.age)/11);
   const backing=direction([yaw[0]+(side<0?-1:1)*Math.PI*turnWeight,yaw[1]*(1-turnWeight)]);
   const forward=mixGaze(backing,look,soft((crossing+3-f.age)/8));
   return {...f,forward,aim:add(f.eye,mul(forward,2)),kind:f.values[3]>.50?'head':'room',targetKind:'head'};
 };
 const revFirst=reversed(last),revLast=reversed(fwd.sample(0)),look=unit(sub(face,front));
 const bridgeEnd=last.eye,reverseVel=mul(sub(last.eye,fwd.sample(end-.001).eye),-1000),segments=[{name:'Room / approach window from inside',t0:0,t1:bridge},...fwd.segments.filter(s=>s.t1<=end+1e-8).reverse().map(s=>({name:'Reverse / '+s.name,t0:bridge+end-s.t1,t1:bridge+end-s.t0})),{name:'Hold FACE J',t0:bridge+end,t1:duration}];
 return {variant:'windowReverse',side,kind:'head',duration,segments,marks:{inside:bridge,readyHold:bridge*.55,windowCenter:bridge+end-fwd.marks.windowCenter,pupilEnter:bridge+end-fwd.marks.pupilEnter,windowEnter:bridge+end-fwd.marks.roomCross},finalLayout:HEAD.slice(),pose,startScale:1,prewarm:false,prewarmHead:true,sample(age){const t=Math.max(0,Math.min(duration,age));let f;if(t<bridge){const u=t/bridge,q=soft(u),eye=bezier(startEye,add(startEye,mul(startVel,bridge/3)),sub(bridgeEnd,mul(reverseVel,bridge/3)),bridgeEnd,u),forward=mixGaze(firstGaze,revFirst.forward,q);f={...last,eye,forward,aim:add(eye,mul(forward,2)),values:mix(startMix,ROOM,q),stage:'Room / approach window from inside',roomOffset:[0,0,0],fov:lerp(start.fov||61,last.fov,q),kind:'room'};}else if(t<bridge+end){f=reversed(fwd.sample(end-(t-bridge)));f.stage='Reverse / '+f.stage;}else{const q=soft((t-bridge-end)/turn),forward=mixGaze(revLast.forward,look,q);f={...revLast,forward,aim:add(front,mul(forward,2)),stage:'Hold FACE J',kind:'head',values:HEAD.slice(),roomOffset:[0,0,0]};}return {...f,age:t,done:t>=duration,progress:t/duration,targetKind:'head'};}};
}

// A rhythmically timed series of physical eye crossings. The same captured room is
// re-registered behind the close foreground scan between cycles, not sampled from a TV.
// Each subsequent head is registered along the actual optical axis of its chosen pupil.
export function rhythmicEyePlan(side,start,{period=.5,meter=4,cycles=2,phase=0}={}){
 period=Math.max(.32,Math.min(.67,Number(period)||.5));meter=[3,4,6].includes(meter)?meter:4;cycles=Math.max(2,Math.min(3,Math.round(cycles)));
 const bar=period*meter,cycle=bar*Math.ceil(7/bar),phaseTime=clamp(phase)*period,prefix=createPassagePlan('window',side,start),end=prefix.marks.roomCross;
 const first=prefix.sample(end),prev=prefix.sample(end-.001),initialV=mul(sub(first.eye,prev.eye),1000),segments=prefix.segments.filter(s=>s.t1<=end+1e-8).slice(),marks={readyHold:prefix.marks.readyHold,inside:end,pupilEnter:prefix.marks.pupilEnter,crossings:[prefix.marks.pupilEnter]};
 let t=end,eye=first.eye.slice(),vel=initialV,look=first.forward.slice(),values=first.values.slice(),headOffset=first.headOffset.slice(),headRotation=first.headRotation.slice(),roomOffset=first.roomOffset.slice(),fov=first.fov;
 const addSegment=(name,duration,to,{endV=[0,0,0],dir=look,layout=values,ho=headOffset,hr=headRotation,ro=roomOffset,angle=fov,kind='portrait',headCurve=null,roomCurve=null,rotationCurve=null,layoutCurve=null}={})=>{
  const A=eye.slice(),B=add(A,mul(vel,duration/3)),D=to.slice(),C=sub(D,mul(endV,duration/3)),g=look.slice(),l=values.slice(),h=headOffset.slice(),r=roomOffset.slice(),rotation=headRotation.slice(),f=fov;
  segments.push({name,t0:t,t1:t+duration,kind,sample(u){const q=smooth(u),pos=bezier(A,B,C,D,u),forward=mixGaze(g,dir,q);return {eye:pos,forward,aim:add(pos,mul(forward,2)),values:layoutCurve?layoutCurve(u,q,l,layout):mix(l,layout,q),headOffset:headCurve?headCurve(u,q,h,ho):mix(h,ho,q),headRotation:rotationCurve?rotationCurve(u,rotation,hr):hr.slice(),roomOffset:roomCurve?roomCurve(u,q,r,ro):mix(r,ro,q),fov:lerp(f,angle,q),headShape:0,roomShape:0,kind,stage:name};}});
  t+=duration;eye=D;vel=endV.slice();look=dir.slice();values=layout.slice();headOffset=ho.slice();headRotation=hr.slice();roomOffset=ro.slice();fov=angle;
 };
 const scale=.62,hs=.145,p=activeFace.pupils[side<0?0:1],axis=[0,1,0],cruise=[0,.105,0];
 // Begin the repeated phrase at an integer bar after the initial approach. The hidden
 // head changes pose only while its opacity is exactly zero.
 let reset=Math.max(2.5,Math.ceil((t+2.5+phaseTime)/bar)*bar-phaseTime-t);
 for(let k=0;k<cycles;k++){
   const resetEnd=add(eye,[0,.18+reset*.065,0]);
   // Position the next pupil on the optical axis just outside the calibrated window.
   // A room reveal retains the same transform all the way through the subsequent pane.
   const pane=windowPane(side),paneEntry=[pane[0],-3.43,pane[2]],paneExit=[pane[0],-2.12,pane[2]];
   const pupilWorld=add(resetEnd,[0,.70,0]),innerWorld=add(pupilWorld,[0,.43*hs,0]);
   const offset=sub(innerWorld,roomAt(paneEntry,scale));
   const ho=sub(sub(pupilWorld,center),mul(p,hs));
   // Keep a small foreground remnant until crossing; remove it before changing its registration.
   const split=reset*.43,mid=add(eye,mul(sub(resetEnd,eye),.43));
   addSegment('Pupil / release foreground '+(k+1),split,mid,{endV:cruise,dir:axis,layout:[scale,.38,values[2],0],ho:headOffset,hr:headRotation,ro:offset,angle:60,kind:'portrait'});
   addSegment('Reveal room and next head '+(k+1),reset-split,resetEnd,{endV:cruise,dir:axis,layout:[scale,1,hs,1],ho,hr:identity,ro:offset,angle:58,kind:'portrait',layoutCurve:(u,q,a,b)=>[scale,lerp(a[1],1,q),hs,q],headCurve:(u,q,a,b)=>b.slice(),rotationCurve:()=>identity.slice()});
   const pupil=add(add(center,ho),mul(p,hs)),inner=add(pupil,[0,.43*hs,0]);
   const near=add(pupil,[0,-.32*hs,0]),through=cycle*.22,travel=cycle-through*(.32/.75),throughV=mul(sub(inner,near),1/through);
   addSegment('Rhythmic zoom / pupil '+(k+1),travel,near,{endV:throughV,dir:axis,layout:[scale,1,hs,1],angle:51});
   marks.crossings.push(t+through*(.32/.75));
   addSegment('Cross pupil '+(k+1),through,inner,{endV:throughV,dir:axis,layout:[scale,1,hs,1],angle:60});
   const windowEnd=add(roomAt(paneExit,scale),offset),windowTime=Math.max(.9,bar),windowVelocity=mul(sub(windowEnd,inner),1/windowTime);
   addSegment('Cross aligned window '+(k+1),windowTime,windowEnd,{endV:windowVelocity,dir:axis,layout:[scale,1,hs,0],angle:60,kind:'room'});
   reset=Math.max(1.6,Math.ceil((t+1.6+phaseTime)/bar)*bar-phaseTime-t);
 }
 // Settle into the original full-scale room without teleporting the camera.
 const settle=Math.max(8,bar*4),dest=[-.65,-.76,1.62],focus=[-.65,.65,1.45];
 addSegment('Open into full room',settle,dest,{endV:[0,.025,0],dir:unit(sub(focus,dest)),layout:ROOM,ho:[0,0,0],hr:identity,ro:[0,0,0],angle:60,kind:'room'});
 marks.roomCross=t;const duration=t;
 return {variant:'pulse',side,kind:'room',duration,segments,marks,finalLayout:ROOM.slice(),pose:start.pose,startScale:start.mix?.[2]||1,prewarm:true,prewarmHead:false,bar,cycles,cycle,sample(age){const a=Math.max(0,Math.min(duration,age));if(a<end){const f=prefix.sample(a);return {...f,age:a,done:false,progress:a/duration,targetKind:'room'};}const seg=segments.find(s=>a<s.t1)||segments.at(-1),f=seg.sample(clamp((a-seg.t0)/(seg.t1-seg.t0)));return {...f,age:a,done:a>=duration,progress:a/duration,targetKind:'room'};}};
}

// Measured from the converted V33 capture: TV black panel near X=-.72, Y=-2.30,
// Z=1.28; rug/floor near Z=.31. Real scan geometry emerges through the plane.
export const roomSurfaces={tv:{point:[-.72,-2.253,1.28],normal:[0,1,0],radius:.26,view:[-.70,-.72,1.54]},floor:{point:[.10,-.85,.325],normal:[0,0,1],radius:.30,view:[.08,.62,1.44]},table:{point:[-.65,-.55,.775],normal:[0,0,1],radius:.19,view:[-.78,.52,1.42]},rearFurniture:{point:[-.65,.85,.95],normal:[0,-1,0],radius:.18,view:[-.65,-.58,1.45]},windowWall:{point:[-2.35,-2.85,2.02],normal:[0,1,0],radius:.18,view:[-1.90,-1.28,1.72]}};
// Private guided comparison pinned to the measured V33 room and V25 head. No recursive surface or asset changes.
export const tableArrivalStart=Object.freeze([-.63,.20,1.52]);
const tableArrivalPins=[["v33-part-1-0.spz",0,400579,"9270f983b957",false],["v33-part-1-1.spz",1,19707,"df3f9b2feb78",false],["v33-part-1-2.spz",2,276809,"5b2fb355f9e8",false],["v33-part-1-3.spz",3,153373,"c9e6560b419f",false],["v33-part-2-0.spz",0,292999,"6d206c4dcbed",false],["v33-part-2-1.spz",1,21600,"1092a10f1adf",false],["v33-part-2-2.spz",2,540264,"4bb40df3aa73",false],["v33-part-2-3.spz",3,27182,"27e92eefe6c4",false],["v33-part-3-0.spz",0,309360,"c06c1170cbd6",false],["v33-part-3-1.spz",1,21908,"718cafc5255b",false],["v33-part-3-2.spz",2,397653,"1024911f04c7",false],["v33-part-3-3.spz",3,153991,"f28027070417",false],["maverick-head.spz",0,116112,"9aa8033da414",true]];
export function tableArrivalGeometryMatches(files){
 if(!Array.isArray(files))return false;
 const observed=files.filter(f=>f?.head===true||f&&f.group>=0&&f.group<=3&&!f.windowBacking);
 if(observed.length!==tableArrivalPins.length)return false;
 try{return tableArrivalPins.every(([name,group,count,version,head])=>observed.filter(f=>{const url=new URL(f.file);return url.pathname.split('/').pop()===name&&url.searchParams.get('v')===version&&f.group===group&&f.count===count&&!!f.head===head;}).length===1);}catch{return false;}
}
// This narrow route is certified only in an unchanged full-scale V33 room, starting inside a 2 cm ball.
// Waypoints were measured against every exact V33 source splat's conservative 3-sigma sphere.
export function tableArrivalPlan(start){
 const eye0=start?.eye,forward0=start?.forward,layout=start?.mix;
 if(!Array.isArray(eye0)||eye0.length!==3||!eye0.every(Number.isFinite)||Math.hypot(...sub(eye0,tableArrivalStart))>.020||
    !Array.isArray(forward0)||forward0.length!==3||!forward0.every(Number.isFinite)||Math.hypot(...forward0)<.9||
    !Array.isArray(layout)||layout.length!==4||!layout.every((v,i)=>Number.isFinite(v)&&Math.abs(v-ROOM[i])<.001))return null;
 const point=roomSurfaces.table.point,clip=[0,0,1,point[2]],hidden=-.28,reach=.44,small=.08,large=.14;
 const a=eye0.slice(),b=[-.78,.40,1.50],c=[-.90,.25,1.52],d=[-.90,.05,1.65],e=[-.86,-.58,1.72],f=[-.48,-1.60,1.62],roomAim=[-.75,-.45,1.42];
 const segments=[{name:'Calibrated table approach',t0:0,t1:8},{name:'Tabletop emergence',t0:8,t1:20},{name:'Floating portrait above table',t0:20,t1:29},{name:'Retire below tabletop',t0:29,t1:39},{name:'Travel deeper into room',t0:39,t1:51},{name:'Reveal deeper room',t0:51,t1:65},{name:'Settle in room',t0:65,t1:70}];
 const gaze0=unit(forward0),gazeD=unit(sub(point,d)),gazeE=unit(sub(f,e)),gazeF=unit(sub(roomAim,f));
 function poseAt(depth,camera){const location=add(point,[0,0,depth]),toward=sub(camera,location),yaw=Math.atan2(toward[0],-toward[1]),tilt=-Math.atan2(toward[2],Math.hypot(toward[0],toward[1])),c=Math.cos(yaw),s=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt);return {rotation:[c,s,0,-s*ct,c*ct,st,s*st,-c*st,ct],offset:sub(location,center),angles:{yaw,tilt,roll:0}};}
 return {variant:'tableArrival',side:0,kind:'room',duration:70,segments,marks:{readyHold:5.5,inside:8,roomReady:8,headClear:20,headRetired:39,roomCross:65},finalLayout:ROOM.slice(),pose:start.pose,prewarm:true,prewarmHead:true,sample(age){const t=Math.max(0,Math.min(70,age)),seg=segments.find(s=>t<s.t1)||segments.at(-1),q=soft((t-seg.t0)/(seg.t1-seg.t0));let eye,look,depth=hidden,scale=small,opacity=0,fov=60;
 if(t<8){eye=mix(a,b,q);look=mixGaze(gaze0,unit(sub(point,eye)),q);fov=lerp(start.fov||60,56,q);}
 else if(t<20){eye=mix(b,c,q);depth=lerp(hidden,reach,q);scale=lerp(small,large,q);opacity=q;look=unit(sub(add(point,[0,0,Math.max(0,depth)]),eye));fov=56;}
 else if(t<29){eye=mix(c,d,q);depth=reach;scale=large;opacity=1;look=unit(sub(add(point,[0,0,depth]),eye));fov=lerp(56,58,q);}
 else if(t<39){eye=d.slice();depth=lerp(reach,hidden,q);scale=lerp(large,small,q);opacity=1-q;look=unit(sub(add(point,[0,0,Math.max(0,depth)]),eye));fov=58;}
 else if(t<51){eye=mix(d,e,q);look=mixGaze(gazeD,gazeE,q);fov=lerp(58,63,q);}
 else if(t<65){eye=mix(e,f,q);look=mixGaze(gazeE,gazeF,q);fov=lerp(63,61,q);}
 else{eye=f.slice();look=gazeF.slice();fov=61;scale=lerp(small,1,q);}
 const pose=poseAt(depth,eye),done=t>=70;return {eye,forward:look,aim:add(eye,mul(look,2)),values:done?ROOM.slice():[1,1,scale,opacity],headOffset:pose.offset,headRotation:pose.rotation,headAngles:pose.angles,roomOffset:[0,0,0],surfaceClip:clip.slice(),screenSpill:0,headShape:0,roomShape:0,fov,kind:'room',stage:seg.name,age:t,done,progress:t/70,targetKind:'room'};}};
}
// One existing source room at changing scale, never recursive. Start in the authored INTERIOR layout.
export const miniRoomExpansionStart=Object.freeze(roomAt(tableArrivalStart,.14));
export const miniRoomExpansionAim=Object.freeze(roomAt([-.74,-2.05,1.48],.14));
export function miniRoomFullEye(eye,values,offset){
 if(!Array.isArray(eye)||eye.length!==3||!eye.every(Number.isFinite)||!Array.isArray(values)||values.length!==4||!values.every(Number.isFinite)||values[0]<.14||values[0]>1||Math.abs(values[1]-1)>.001||values[3]<0||values[3]>.00001||!Array.isArray(offset)||offset.length!==3||!offset.every(Number.isFinite)||Math.hypot(...offset)>.00001)return null;
 return center.map((c,i)=>c+(eye[i]-c)/values[0]);
}
export function miniRoomExpansionPlan(start){
 const eye0=start?.eye,forward0=start?.forward,layout=start?.mix,pose=start?.pose;
 if(!Array.isArray(eye0)||eye0.length!==3||!eye0.every(Number.isFinite)||Math.hypot(...sub(eye0,miniRoomExpansionStart))>.020*.14||
    !Array.isArray(forward0)||forward0.length!==3||!forward0.every(Number.isFinite)||Math.hypot(...forward0)<.9||
    !Array.isArray(layout)||layout.length!==4||!layout.every((v,i)=>Number.isFinite(v)&&Math.abs(v-INTERIOR[i])<.001)||
    !Array.isArray(pose?.rotation)||pose.rotation.length!==9||!pose.rotation.every(Number.isFinite)||!Array.isArray(pose?.offset)||pose.offset.length!==3||!pose.offset.every(Number.isFinite))return null;
 const a=center.map((c,i)=>c+(eye0[i]-c)/.14),b=[-.78,.40,1.50],c=[-.90,.25,1.52],d=[-.90,.05,1.65],e=[-.86,-.58,1.72],f=[-.48,-1.60,1.62],aim=[-.74,-2.05,1.48],roomAim=[-.75,-.45,1.42];
 const segments=[{name:'Hold the miniature room inside FACE J',t0:0,t1:6},{name:'Reveal the room / retire outer head',t0:6,t1:14},{name:'Expand to double scale',t0:14,t1:24},{name:'Expand through intermediate scale',t0:24,t1:34},{name:'Open the full-size room',t0:34,t1:44},{name:'Advance deeper in full room',t0:44,t1:57},{name:'Turn to reveal full room',t0:57,t1:71},{name:'Settle in full room',t0:71,t1:76}];
 const gaze0=unit(forward0),gazeD=unit(sub(aim,d)),gazeE=unit(sub(f,e)),gazeF=unit(sub(roomAim,f));
 return {variant:'miniRoomExpansion',side:0,kind:'room',duration:76,segments,marks:{readyHold:4,inside:6,headRetired:14,intermediate1:24,intermediate2:34,roomExpanded:44,roomCross:71},finalLayout:ROOM.slice(),pose:start.pose,prewarm:true,prewarmHead:true,sample(age){const t=Math.max(0,Math.min(76,age)),seg=segments.find(s=>t<s.t1)||segments.at(-1),q=soft((t-seg.t0)/(seg.t1-seg.t0));let local=a.slice(),scale=.14,headOpacity=.64,look=gaze0,fov=start.fov||61;
 if(t<6){look=mixGaze(gaze0,unit(sub(aim,a)),q);fov=lerp(start.fov||61,61,q);}
 else if(t<14){headOpacity=.64*(1-q);look=unit(sub(aim,a));fov=61;}
 else if(t<24){local=mix(a,b,q);scale=lerp(.14,.28,q);headOpacity=0;look=unit(sub(aim,local));fov=61;}
 else if(t<34){local=mix(b,c,q);scale=lerp(.28,.55,q);headOpacity=0;look=unit(sub(aim,local));fov=61;}
 else if(t<44){local=mix(c,d,q);scale=lerp(.55,1,q);headOpacity=0;look=unit(sub(aim,local));fov=lerp(61,63,q);}
 else if(t<57){local=mix(d,e,q);scale=1;headOpacity=0;look=mixGaze(gazeD,gazeE,q);fov=63;}
 else if(t<71){local=mix(e,f,q);scale=1;headOpacity=0;look=mixGaze(gazeE,gazeF,q);fov=lerp(63,61,q);}
 else{local=f.slice();scale=1;headOpacity=0;look=gazeF.slice();fov=61;}
 const eye=roomAt(local,scale);return {eye,forward:look,aim:add(eye,mul(look,2)),values:[scale,1,1,headOpacity],headOffset:pose.offset.slice(),headRotation:pose.rotation.slice(),headAngles:{yaw:pose.yaw||0,tilt:pose.tilt||0,roll:pose.roll||0},roomOffset:[0,0,0],surfaceClip:[0,0,0,0],screenSpill:0,headShape:0,roomShape:0,fov,kind:t<44?'interior':'room',stage:seg.name,age:t,done:t>=76,progress:t/76,targetKind:'room'};}};
}
// Adjacent captured kitchen -> living room through the measured center of the actual jamb.
// This is not an exterior facade route. Full-scale geometry and camera are retained.
export const doorwayArrivalStart=Object.freeze([-4.24,.43,1.58]);
export const doorwayArrivalAim=Object.freeze([-2.98,0,1.55]);
export function doorwayArrivalPlan(start){
 const a=start?.eye,g=start?.forward,l=start?.mix,pose=start?.pose;
 if(!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite)||Math.hypot(...sub(a,doorwayArrivalStart))>.020||!Array.isArray(g)||g.length!==3||!g.every(Number.isFinite)||Math.hypot(...g)<.9||!Array.isArray(l)||l.length!==4||!l.every((v,i)=>Number.isFinite(v)&&Math.abs(v-ROOM[i])<.001)||!Array.isArray(pose?.rotation)||pose.rotation.length!==9||!pose.rotation.every(Number.isFinite)||!Array.isArray(pose?.offset)||pose.offset.length!==3||!pose.offset.every(Number.isFinite))return null;
 const points=[a.slice(),a.slice(),[-3.45,.165,1.70],[-3.35,.11,1.55],[-3.10,0,1.55],[-2.80,0,1.55],[-2.45,0,1.55],[-1.98,-.04,1.56],[-.90,.05,1.65],tableArrivalStart.slice(),tableArrivalStart.slice()];
 const time=[0,6,18,22,29,36,44,53,68,75,80],names=['Look through kitchen opening','Approach the jamb','Align with measured aperture','Enter the centered corridor','Cross the opening','Clear the jamb','Reveal room from doorway','Turn into living room','Return to room center','Settle in room'];
 const segments=names.map((name,i)=>({name,t0:time[i],t1:time[i+1]})),dir=unit(g),straight=[1,0,0],finishLook=unit(sub([-.65,-1.85,1.35],tableArrivalStart));
 return {variant:'doorwayArrival',side:0,kind:'room',duration:80,segments,marks:{readyHold:4,inside:6,doorEnter:29,doorClear:36,roomCross:53},finalLayout:ROOM.slice(),pose,prewarm:true,prewarmHead:false,sample(age){const t=Math.max(0,Math.min(80,age)),idx=Math.min(names.length-1,Math.max(0,segments.findIndex(s=>t<s.t1))),i=t>=80?names.length-1:idx,seg=segments[i],q=soft((t-seg.t0)/(seg.t1-seg.t0)),eye=mix(points[i],points[i+1],q);let look=straight,fov=60;
 if(t<6){look=mixGaze(dir,straight,q);fov=lerp(start.fov||61,60,q);}
 else if(t>=53&&t<68){look=mixGaze(straight,finishLook,q);fov=lerp(60,63,q);}
 else if(t>=68){look=finishLook;fov=t<75?lerp(63,61,q):61;}
 return {eye,forward:look,aim:add(eye,mul(look,2)),values:ROOM.slice(),headOffset:pose.offset.slice(),headRotation:pose.rotation.slice(),headAngles:{yaw:pose.yaw||0,tilt:pose.tilt||0,roll:pose.roll||0},roomOffset:[0,0,0],surfaceClip:[0,0,0,0],screenSpill:0,headShape:0,roomShape:0,fov,kind:'room',stage:seg.name,age:t,done:t>=80,progress:t/80,targetKind:'room'};}};
}
export function surfacePlan(variant,start){
 const surface=roomSurfaces[variant]||roomSurfaces.tv,{normal,radius,view}=surface;
 const style=start.surfaceStyle||[.5,.5,.5],margin=variant==='table'||variant==='rearFurniture'||variant==='windowWall'?.065:variant==='floor'?.20:.12;
 const point=add(surface.point,[(style[0]-.5)*margin*2,normal[2]?(style[2]-.5)*margin:0,normal[1]?(style[2]-.5)*margin:0]);
 const clip=[...normal,dot(point,normal)],reach=radius*(1.26+.20*style[1]);
 const a=start.eye.slice(),v=start.velocity||[0,0,0],g=unit(start.forward||[0,-1,0]);
 const approach=Math.max(10+style[0]*4,Math.hypot(...sub(view,a))/.18),emerge=10+style[1]*6,hold=7+style[2]*7,retreat=(variant==='rearFurniture'?36:20)+style[0]*4,duration=approach+emerge+hold+retreat;
 const sign=style[2]>.5?1:-1,turnLimit=.12+.16*style[0];
 const emergeView=add(view,[sign*.12,.06,.035]),holdView=add(emergeView,[sign*.11,.055,.03]),finish=[-.63,.20,1.52],finishLook=unit(sub([-.65,-1.85,1.35],finish));
 const segments=[{name:'Approach '+variant,t0:0,t1:approach},{name:'Physical emergence / '+variant,t0:approach,t1:approach+emerge},{name:'Hold / '+variant,t0:approach+emerge,t1:approach+emerge+hold},{name:'Return to room',t0:approach+emerge+hold,t1:duration}];
 const hidden=-radius*1.9,small=radius*(.44+.22*style[1]),large=radius*(.68+.24*style[2]);
 // The captured face points along local -Y. Aim it toward the viewer,
 // with a restrained authored variation rather than a cumulative revolution.
 const poseAt=(depth,turn,eye)=>{const location=add(point,mul(normal,depth)),toward=sub(eye,location),yaw=Math.atan2(toward[0],-toward[1])+turn,tilt=-Math.atan2(toward[2],Math.hypot(toward[0],toward[1])),c=Math.cos(yaw),s=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt);return {rotation:[c,s,0,-s*ct,c*ct,st,s*st,-c*st,ct],offset:sub(location,center),angles:{yaw,tilt,roll:0}};};
 return {variant,side:0,kind:'room',duration,segments,marks:{readyHold:approach*.70,inside:approach},finalLayout:ROOM.slice(),pose:start.pose,prewarm:true,prewarmHead:true,sample(age){const t=Math.max(0,Math.min(duration,age)),seg=segments.find(s=>t<s.t1)||segments.at(-1),u=clamp((t-seg.t0)/(seg.t1-seg.t0)),q=soft(u);let eye,forward,opacity=0,depth=hidden,scale=small,turn=0,fov=55,screenSpill=0;
 if(t<approach){eye=bezier(a,add(a,mul(v,approach/3)),view,view,u);forward=mixGaze(g,unit(sub(point,view)),q);fov=lerp(start.fov||60,55,q);screenSpill=.28*soft((u-.50)/.50);}
 else if(t<approach+emerge){eye=mix(view,emergeView,q);opacity=soft(u);depth=lerp(hidden,reach,q);scale=lerp(small,large,q);turn=sign*turnLimit*q;screenSpill=lerp(.28,1,q);}
 else if(t<approach+emerge+hold){eye=mix(emergeView,holdView,q);opacity=1;depth=reach;scale=large;turn=sign*turnLimit*(1-.55*q);screenSpill=1;}
 else{eye=mix(holdView,finish,q);const exit=soft(u/.65);opacity=1-soft(u/.55);depth=lerp(reach,hidden,exit);scale=lerp(large,small,exit);turn=sign*turnLimit*.45*(1-exit);fov=lerp(55,60,q);screenSpill=1-soft(u/.85);}
 const pose=poseAt(depth,turn,eye);if(t>=approach){const focus=add(add(center,pose.offset),mul(normal,Math.max(0,-depth)));const look=unit(sub(focus,eye));forward=t>=approach+emerge+hold?mixGaze(look,finishLook,soft((u-.65)/.35)):look;}
 return {eye,forward,aim:add(eye,mul(forward,2)),values:t>=duration?ROOM.slice():[1,1,scale,opacity],headOffset:pose.offset,headRotation:pose.rotation,headAngles:pose.angles,roomOffset:[0,0,0],surfaceClip:clip.slice(),screenSpill:variant==='tv'?screenSpill:0,headShape:0,roomShape:0,fov,kind:'room',stage:seg.name,age:t,done:t>=duration,progress:t/duration,targetKind:'room'};}};
}
