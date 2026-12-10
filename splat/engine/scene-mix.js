/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
import {activeFace} from './face-library.js?v=84.8';
// Full scan head height ≈2.176 (1–99%); .14 ≈.305 room units. Room fits within the head at .14.
export const layouts={head:[1,0,1,1],room:[1,1,1,0],portrait:[1,1,.14,1],interior:[.14,1,1,.64]};
export const labels={head:activeFace.label,room:'Room',portrait:activeFace.label+' in room',interior:'Room inside '+activeFace.label};
export const center=[-.65,-.55,1.45];
const clamp=x=>Math.max(0,Math.min(1,x));const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
export function createSceneMix(initial='auto',random=Math.random){let path=null;let mode=initial,kind=initial==='auto'?'head':initial,cameraKind=kind,from=layouts[kind].slice(),value=from.slice(),age=0,elapsed=18,duration=18,history=[kind],cueAt=-Infinity,motifs=new Map();
 function makePath(a,b){const path=[a.slice()],push=v=>path.push(v.slice());let x=a.slice();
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
 function choose(next,options={}){if(next===kind)return;from=value.slice();duration=options.passage?8:18;path=options.passage&&next==='room'? [from.slice(),[1,0,.14,.22],[1,1,.14,0],layouts.room.slice()]:makePath(from,layouts[next]);kind=next;elapsed=0;age=0;history.push(next);if(history.length>3)history.shift();}
 return {setMode(next,options){if(next!=='auto'&&!layouts[next])return;mode=next;if(next!=='auto')choose(next,options);},update(dt,{allow=true,advance=allow||mode!=='auto',cue=false,energy=.4,time=0,motif=null,profile={},intent={}}={}){dt=Math.max(0,Math.min(.2,dt));if(allow)age+=dt;if(mode==='auto'&&allow&&elapsed>=duration&&((age>27&&cue&&time-cueAt>23)||age>78-18*(intent.drama||0))){const pool=Object.keys(layouts).filter(k=>k!==kind),remembered=motif?motifs.get(motif):null,weights=pool.map(k=>(k==='head'?4.8:k==='portrait'?3.3:k==='interior'?1.7:1.3)*(history.includes(k)?.45:1)*(k==='interior'?1+.7*(profile.atmospheric||0):k==='head'?1+.45*(profile.mechanical||0):1)*(remembered===k?2.4:1));let r=random()*weights.reduce((a,b)=>a+b,0);choose(pool[weights.findIndex(v=>(r-=v)<0)]||pool[0]);cueAt=time;if(motif&&!motifs.has(motif)){if(motifs.size>64)motifs.delete(motifs.keys().next().value);motifs.set(motif,kind);}}if(advance)elapsed=Math.min(duration,elapsed+dt);const u=ease(elapsed/duration);if(path&&path.length>1){const travel=clamp(elapsed/duration)*(path.length-1),k=Math.min(path.length-2,Math.floor(travel)),f=ease(travel-k);value=path[k].map((x,i)=>x+(path[k+1][i]-x)*f);}else value=from.map((x,i)=>x+(layouts[kind][i]-x)*u);if(u>=.5)cameraKind=kind;return {mode,kind:cameraKind,targetKind:kind,values:value.slice(),progress:u,age,changing:elapsed<duration};}};}
// Separate head position and orientation. Matrix is column-major and is shared with shader, sorter and camera.
export function headPose(t,mix,energy=.4,extra=[0,0,0]){const portrait=ease((1-mix[2])/.86)*mix[1]*mix[3];const motion=.70+.30*energy;const sway=.125+.225*portrait;const x=sway*Math.sin(t*.14)*motion,y=(.055+.165*portrait)*Math.sin(t*.151)*motion,z=(.035+.165*portrait)*Math.sin(t*.111)*motion;
 const yaw=(.22+.35*portrait)*Math.sin(t*.104)+extra[2],tilt=(.075+.175*portrait)*Math.sin(t*.061)+extra[0],roll=.09*Math.sin(t*.047)+extra[1];
 const c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(tilt),b=Math.sin(tilt),r=Math.cos(roll),q=Math.sin(roll);
 const rotation=[c*r-s*b*q,s*r+c*b*q,-a*q,-s*a,c*a,b,c*q+s*b*r,s*q-c*b*r,a*r];return {offset:[x,y,z],rotation,yaw,tilt,roll};}
export function transformHeadPoint(p,scale,pose){const r=pose.rotation,v=p.map((x,i)=>(x-center[i])*scale);return center.map((x,i)=>x+pose.offset[i]+r[i]*v[0]+r[3+i]*v[1]+r[6+i]*v[2]);}
// Face-first route with occasional eye-to-ear traversal. Landmarks are approximate, not reconstructed cavities.
export function headView(t,kind,headScale=1,energy=.4,pose=headPose(0,[1,0,1,1]),geometry=null,route=null){
 const s=Math.max(.035,headScale),cycle=t%88,portrait=kind==='portrait',interior=kind==='interior',side=route?.side??(Math.floor(t/88)%2===0?1:-1),sideIndex=side>0?1:0;
 const orbit=!route?.portraitOnly&&!portrait&&!interior&&Math.floor(t/88)%3===2?2*Math.PI*ease((cycle-6)/42):0;
 const angle=-Math.PI/2+(.40+.20*(route?.arc||0))*Math.sin(t*.043)+.08*Math.sin(t*.083)+orbit;
 const extent=geometry?Math.max(1,Math.abs(geometry.headMatrix[0])+Math.abs(geometry.headMatrix[3])+Math.abs(geometry.headMatrix[6]),Math.abs(geometry.headMatrix[1])+Math.abs(geometry.headMatrix[4])+Math.abs(geometry.headMatrix[7]),Math.abs(geometry.headMatrix[2])+Math.abs(geometry.headMatrix[5])+Math.abs(geometry.headMatrix[8])):1;const radius=portrait?Math.max(.72,3.1*s)/s:(2.85+.42*(route?.distance||0)*Math.sin(t*.037))*Math.sqrt(extent);
 const outside=[radius*Math.cos(angle),radius*Math.sin(angle),.10+(.18+.13*(route?.height||0))*Math.sin(t*.032)+.20*(route?.height||0)*Math.sin(t*.021)],face=activeFace.aim;
 let local=outside,aim=face,visit=0;
 if(!route?.portraitOnly&&!portrait&&cycle>=18&&cycle<80){
   const eyeX=activeFace.eyeX[sideIndex],ez=activeFace.eyeZ,ey=activeFace.eyeY,earX=activeFace.earX[sideIndex],other=activeFace.eyeX[1-sideIndex];
   const viaEye=route?.exitEye??(Math.floor(t/88)%3===1);
   const points=[[eyeX,-2.15,ez],[eyeX,ey-.12,ez],[eyeX,ey+.20,ez],[0,-.10,.02],viaEye?[other,ey+.16,ez]:[earX*.82,activeFace.earY,activeFace.earZ],viaEye?[other,-1.30,ez]:[earX*1.10,activeFace.earY,activeFace.earZ],viaEye?[other,-2.35,ez]:[side*2.45,-.36,.10]];
   const at=[24,34,40,46,53,60,69];
   const mix3=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u);
   if(cycle<24){local=mix3(outside,points[0],ease((cycle-18)/6));aim=mix3(face,points[2],ease((cycle-18)/6));}
   else if(cycle>=69){local=mix3(points.at(-1),outside,ease((cycle-69)/11));aim=mix3(viaEye?[other,-3,ez]:[side*3.1,-.36,.10],face,ease((cycle-69)/11));}
   else {let i=Math.max(0,at.findIndex(x=>x>cycle)-1);const u=ease((cycle-at[i])/(at[i+1]-at[i]));local=mix3(points[i],points[i+1],u);const next=points[Math.min(i+2,points.length-1)];aim=mix3(points[i+1],next,u);if(i===points.length-2)aim=viaEye?[other,-3,ez]:[side*3.1,-.36,.10];}
   visit=ease((cycle-20)/9)*(1-ease((cycle-70)/10));local=local.map((v,i)=>v+.012*Math.sin(t*.55+i*2.1)*visit);
 }

 const warp=v=>geometry?globalThis.SplatGeometry.warp(...v,geometry.headMatrix,geometry.headField,geometry.region,geometry.shift,true,false,0,[0,0,0]):v;
 const world=(v,follow,landmark=false)=>{const warped=warp(v),w=landmark?1:visit*ease((2.2-Math.hypot(...v))/.9),a=v.map((x,i)=>x+(warped[i]-x)*w),rot=transformHeadPoint(center.map((x,i)=>x+a[i]),s,pose),fixed=center.map((x,i)=>x+pose.offset[i]+s*a[i]);return fixed.map((x,i)=>x+(rot[i]-x)*follow);};
 return {eye:world(local,visit),aim:world(aim,1,true),fov:portrait?43:48+12*visit+3*(route?.distance||0)*(1-visit),inside:visit,dissolve:0};
}

// Cinematic match-move: cross an eye (or both eyes), then approach a captured window or room interior.
// This is a continuous camera path across a scene blend, not a physical portal or another renderer.
export function passageView(age,variant,side,startEye,startAim,pose){
 const face=activeFace,k=side>0?1:0,x=face.eyeX[k],other=face.eyeX[1-k],y=face.eyeY,z=face.eyeZ;
 const world=v=>transformHeadPoint(center.map((c,i)=>c+v[i]),1,pose);
 const eyePath=[{t:0,p:startEye,a:startAim},{t:5,p:world([x,-1.8,z]),a:world([x,y+.35,z])},{t:10,p:world([x,y-.12,z]),a:world([x,y+.35,z])},{t:14,p:world([x,y+.26,z]),a:world([0,-.05,z])}];
 if(variant==='eyes'){eyePath.push({t:18,p:world([0,-.05,z]),a:world([other,y,z])},{t:22,p:world([other,y+.12,z]),a:world([other,-1.55,z])},{t:25,p:world([other,-1.35,z]),a:world([other,-2.3,z])});}
 const change=variant==='eyes'?25:14,windowX=side>0?.40:-1.98,windowZ=1.83;
 const entry=variant==='window'?[windowX,-3.62,windowZ]:[-.78,-1.85,1.58];
 const through=variant==='window'?[windowX,-2.83,windowZ]:[-.70,-1.05,1.56];
 const dest=variant==='window'?[windowX*.35,-1.58,1.62]:[-.55,-.40,1.62];
 const focus=[-.72,.28,1.45];
 eyePath.push({t:change+7,p:entry,a:focus},{t:change+11,p:through,a:focus},{t:change+19,p:dest,a:focus},{t:change+23,p:dest.map((v,i)=>v+[.14,.12,.045][i]),a:focus});
 let i=eyePath.findIndex(v=>v.t>age)-1;if(i<0)i=age<=0?0:eyePath.length-2;
 const a=eyePath[i],b=eyePath[i+1],u=ease((age-a.t)/(b.t-a.t)),lerp=(p,q)=>p.map((v,j)=>v+(q[j]-v)*u);
 return {eye:lerp(a.p,b.p),aim:lerp(a.a,b.a),fov:48+10*ease((age-5)/8)-5*ease((age-change-7)/10),change,end:change+23};
}
