/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
import {activeFace} from './face-library.js?v=84.7';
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
 function choose(next){if(next===kind)return;from=value.slice();path=makePath(from,layouts[next]);kind=next;elapsed=0;age=0;history.push(next);if(history.length>3)history.shift();}
 return {setMode(next){if(next!=='auto'&&!layouts[next])return;mode=next;if(next!=='auto')choose(next);},update(dt,{allow=true,advance=allow||mode!=='auto',cue=false,energy=.4,time=0,motif=null,profile={},intent={}}={}){dt=Math.max(0,Math.min(.2,dt));if(allow)age+=dt;if(mode==='auto'&&allow&&elapsed>=duration&&((age>27&&cue&&time-cueAt>23)||age>78-18*(intent.drama||0))){const pool=Object.keys(layouts).filter(k=>k!==kind),remembered=motif?motifs.get(motif):null,weights=pool.map(k=>(k==='head'?4.8:k==='portrait'?3.3:k==='interior'?1.7:1.3)*(history.includes(k)?.45:1)*(k==='interior'?1+.7*(profile.atmospheric||0):k==='head'?1+.45*(profile.mechanical||0):1)*(remembered===k?2.4:1));let r=random()*weights.reduce((a,b)=>a+b,0);choose(pool[weights.findIndex(v=>(r-=v)<0)]||pool[0]);cueAt=time;if(motif&&!motifs.has(motif)){if(motifs.size>64)motifs.delete(motifs.keys().next().value);motifs.set(motif,kind);}}if(advance)elapsed=Math.min(duration,elapsed+dt);const u=ease(elapsed/duration);if(path&&path.length>1){const travel=clamp(elapsed/duration)*(path.length-1),k=Math.min(path.length-2,Math.floor(travel)),f=ease(travel-k);value=path[k].map((x,i)=>x+(path[k+1][i]-x)*f);}else value=from.map((x,i)=>x+(layouts[kind][i]-x)*u);if(u>=.5)cameraKind=kind;return {mode,kind:cameraKind,targetKind:kind,values:value.slice(),progress:u,age,changing:elapsed<duration};}};}
// Separate head position and orientation. Matrix is column-major and is shared with shader, sorter and camera.
export function headPose(t,mix,energy=.4,extra=[0,0,0]){const portrait=ease((1-mix[2])/.86)*mix[1]*mix[3];const motion=.70+.30*energy;const sway=.085+.225*portrait;const x=sway*Math.sin(t*.14)*motion,y=(.055+.165*portrait)*Math.sin(t*.151)*motion,z=(.035+.165*portrait)*Math.sin(t*.111)*motion;
 const yaw=(.14+.35*portrait)*Math.sin(t*.104)+extra[2],tilt=(.045+.175*portrait)*Math.sin(t*.061)+extra[0],roll=.055*Math.sin(t*.047)+extra[1];
 const c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(tilt),b=Math.sin(tilt),r=Math.cos(roll),q=Math.sin(roll);
 const rotation=[c*r-s*b*q,s*r+c*b*q,-a*q,-s*a,c*a,b,c*q+s*b*r,s*q-c*b*r,a*r];return {offset:[x,y,z],rotation,yaw,tilt,roll};}
export function transformHeadPoint(p,scale,pose){const r=pose.rotation,v=p.map((x,i)=>(x-center[i])*scale);return center.map((x,i)=>x+pose.offset[i]+r[i]*v[0]+r[3+i]*v[1]+r[6+i]*v[2]);}
// Face-first route with occasional eye-to-ear traversal. Landmarks are approximate, not reconstructed cavities.
export function headView(t,kind,headScale=1,energy=.4,pose=headPose(0,[1,0,1,1]),geometry=null,route=null){
 const s=Math.max(.035,headScale),cycle=t%88,portrait=kind==='portrait',interior=kind==='interior',side=Math.floor(t/88)%2===0?1:-1;
 const orbit=!route?.portraitOnly&&!portrait&&!interior&&Math.floor(t/88)%3===2?2*Math.PI*ease((cycle-6)/42):0;
 const angle=-Math.PI/2+(.48+.20*(route?.arc||0))*Math.sin(t*.039)+.10*Math.sin(t*.071)+orbit;
 const radius=portrait?Math.max(.82,3.1*s)/s:3.05+.48*(route?.distance||0)*Math.sin(t*.037);
 const outside=[radius*Math.cos(angle),radius*Math.sin(angle),.10+(.17+.13*(route?.height||0))*Math.sin(t*.032)+.26*(route?.height||0)*Math.sin(t*.021)],face=activeFace.aim;
 let local=outside,aim=face,visit=0;
 if(!route?.portraitOnly&&!portrait&&cycle>=22&&cycle<76){
   const eyeX=activeFace.eyeX[side>0?1:0],ez=activeFace.eyeZ,ey=activeFace.eyeY;const points=[[eyeX,-2.35,ez],[eyeX,ey,ez],[eyeX,ey+.43,ez],[side*.50,.0,-.12],[activeFace.earX[side>0?1:0],activeFace.earY,activeFace.earZ],[side*2.35,-.45,.12]];
   const at=[25,37,43,51,60,68];
   const mix3=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u);
   if(cycle<25){local=mix3(outside,points[0],ease((cycle-22)/3));}
   else if(cycle>=68){local=mix3(points.at(-1),outside,ease((cycle-68)/8));}
   else {let i=at.findIndex(x=>x>cycle)-1;i=Math.max(0,i);local=mix3(points[i],points[i+1],ease((cycle-at[i])/(at[i+1]-at[i])));}
   visit=ease((cycle-26)/10)*(1-ease((cycle-63)/10));
   aim=mix3(face,[side*.60,.45,-.12],visit); local=local.map((v,i)=>v+.018*Math.sin(t*.7+i*2.1)*visit);
 }
 const warp=v=>geometry?globalThis.SplatGeometry.warp(...v,geometry.headMatrix,geometry.headField,geometry.region,geometry.shift,true,false,0,[0,0,0]):v;
 const world=(v,follow)=>{const a=warp(v),rot=transformHeadPoint(center.map((x,i)=>x+a[i]),s,pose),fixed=center.map((x,i)=>x+pose.offset[i]+s*a[i]);return fixed.map((x,i)=>x+(rot[i]-x)*follow);};
 return {eye:world(local,visit),aim:world(aim,1),fov:portrait?43:48+12*visit+3*(route?.distance||0)*(1-visit),inside:visit,dissolve:0};
}
