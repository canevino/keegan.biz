/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// One immutable passage plan owns camera, subject scales, opacity, and gaze. No portal renderer.
import {activeFace} from './face-library.js?v=84.10';
export const center=[-.65,-.55,1.45];
export const passageKinds=['direct','window','eyes','return','nested','ear'];
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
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
 const t=clamp((age-hold)/Math.max(.001,end-hold)),u=smooth(t),s=Math.max(.035,scale),r=lerp(6.4,2.85,u)*s;
 // A single inward dolly. Radius never reverses; the next portrait path starts here.
 const eye=add(center,[.14*s*Math.sin(Math.PI*u)**2,-r,.10*s*u+.24*s*(1-u)]);
 const aim=add(center,mul(activeFace.aim,s));return {eye,aim,forward:unit(sub(aim,eye)),fov:lerp(64,48,u),progress:u};
}
export function createPassagePlan(variant,side,start){
 if(!passageKinds.includes(variant))variant='direct';
 const k=side<0?0:1,j=1-k,sign=k===0?-1:1;
 const eyes=activeFace.pupils,ear=activeFace.ears[k],pupil=eyes[k],other=eyes[j];
 const R=(start.pose?.rotation||identity).slice(),offset=(start.pose?.offset||[0,0,0]).slice(),startScale=start.mix?.[2]||1;
 const startMix=(start.mix||HEAD).slice();const world=(p,s=startScale)=>add(add(center,offset),rotate(mul(p,s),R));
 const local=p=>mul(unrotate(sub(sub(p,center),offset),R),1/startScale);
 const into=rotate([0,1,0],R),out=mul(into,-1),across=rotate([sign,0,0],R);
 const segments=[],marks={};let time=0,eye=start.eye.slice(),gaze=unit(start.forward||into),velocity=(start.velocity||[0,0,0]).slice(),layout=startMix.slice(),fov=start.fov||48,headShape=start.geometry?.headShape||0,roomShape=start.geometry?.roomShape||0;
 function append(name,duration,p,look,{endVelocity=[0,0,0],controls=null,scene=layout,head=0,room=0,kind='head',angle=58,curve=null}={}){
   const startEye=eye.slice(),startVelocity=velocity.slice(),startGaze=gaze.slice(),startLayout=layout.slice(),startFov=fov,startHead=headShape,startRoom=roomShape;
   const b=controls?.[0]||add(startEye,mul(startVelocity,duration/3)),c=controls?.[1]||sub(p,mul(endVelocity,duration/3));
   segments.push({name,t0:time,t1:time+duration,kind,sample(u){const q=smooth(u),v=curve?curve(u,q):bezier(startEye,b,c,p,u),dir=mixGaze(startGaze,look,q);return {eye:v,forward:dir,aim:add(v,mul(dir,2)),values:mix(startLayout,scene,q),headShape:lerp(startHead,head,q),roomShape:lerp(startRoom,room,q),fov:lerp(startFov,angle,q),kind,stage:name};}});
   time+=duration;eye=p.slice();gaze=look.slice();velocity=endVelocity.slice();layout=scene.slice();fov=angle;headShape=head;roomShape=room;marks[name]=time;
 }
 // Begin from the actual rendered pose. Approach from the front without crossing a cheek or skull.
 // Align before reaching the pupil; then maintain one viewing axis throughout the entire crossing.
 const front=[pupil[0],pupil[1]-1.05,pupil[2]],inner=[pupil[0],pupil[1]+.43,pupil[2]];
 const entry=world(front),inside=world(inner),v=mul(sub(inside,entry),1/6.4);
 const current=local(eye);const routeScene=variant==='direct'||variant==='window'||variant==='nested'?[.14,0,startScale,1]:[1,0,startScale,1];
 // If arriving from behind or too close, arc outside the silhouette first.
 if(current[1]>-1.15){const flank=world([sign*2.2,-1.3,.20]);append('Outside alignment',6,flank,unit(sub(entry,flank)),{scene:routeScene,angle:51,endVelocity:mul(unit(sub(entry,flank)),.10)});}
 const d=Math.hypot(...sub(entry,eye));const duration=Math.max(5.5,Math.min(11,d/.26+2));
 append('Align with pupil',duration,entry,into,{scene:routeScene,angle:53,endVelocity:v});
 marks.pupilEnter=time+6.4*(1.05/1.48);
 append('Through pupil',6.4,inside,into,{scene:routeScene,angle:57,endVelocity:v,controls:[add(entry,mul(sub(inside,entry),1/3)),add(entry,mul(sub(inside,entry),2/3))]});
 marks.inside=time;
 if(variant==='ear'){
   const innerEar=world([ear[0]*.48,ear[1],ear[2]]),outside=world([ear[0]*1.95,ear[1],ear[2]]),earVel=mul(sub(outside,innerEar),1/6);
   append('Turn within head',5,innerEar,across,{endVelocity:earVel,angle:61});
   append('Through ear',6,outside,across,{endVelocity:earVel,controls:[add(innerEar,mul(sub(outside,innerEar),1/3)),add(innerEar,mul(sub(outside,innerEar),2/3))],angle:57});
   const portrait=world([sign*.85,-2.7,.18]);const sideFront=world([sign*2.2,-1.35,.18]);
   append('Outside ear / curve to front',7,sideFront,unit(sub(world(activeFace.aim),sideFront)),{endVelocity:mul(unit(sub(portrait,sideFront)),.17),angle:50});
   append('Return to portrait',7,portrait,unit(sub(world(activeFace.aim),portrait)),{scene:HEAD,kind:'head',angle:48});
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
 }else{
   const window=variant==='window',nested=variant==='nested';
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
   const a=roomAt(through,finalScale),b=roomAt(destination,finalScale),focus=roomAt([-.65,.65,1.45],finalScale);
   append('Arrive in room',8,b,unit(sub(focus,b)),{scene:finalLayout,kind:nested?'interior':'room',angle:61,endVelocity:mul(unit(sub(b,a)),.022*finalScale)});
   const drift=roomAt(add(destination,[.10,.16,.035]),finalScale);
   append('Room interior / drift',7,drift,unit(sub(focus,drift)),{scene:finalLayout,kind:nested?'interior':'room',angle:60,endVelocity:mul(unit(sub(drift,b)),.022*finalScale)});
 }
 const kind=variant==='ear'?'head':variant==='nested'?'interior':variant==='eyes'||variant==='return'?'portrait':'room';
 return {variant,side,segments,marks,duration:time,kind,finalLayout:layout.slice(),pose:{rotation:R,offset},startScale,prewarm:variant!=='ear',sample(age){const t=Math.max(0,Math.min(time,age)),seg=segments.find(s=>t<s.t1)||segments.at(-1),v=seg.sample(clamp((t-seg.t0)/(seg.t1-seg.t0)));return {...v,age:t,done:t>=time,progress:t/time,headOffset:offset.slice(),headRotation:R.slice(),targetKind:kind};}};
}
