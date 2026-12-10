/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
import {activeFace} from './face-library.js?v=84.10';
// Full FACE J v25 height ≈2.036 (1–99%); .14 ≈.285 room units. Room fits within the head at .14.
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
 function choose(next,options={}){if(next===kind&&value.every((v,i)=>Math.abs(v-layouts[next][i])<1e-6))return;from=value.slice();duration=options.passage?8:24;path=options.passage&&next==='room'? [from.slice(),[1,0,.14,.22],[1,1,.14,0],layouts.room.slice()]:makePath(from,layouts[next]);kind=next;elapsed=0;age=0;history.push(next);if(history.length>3)history.shift();}
 return {adopt(next,values=layouts[next],newMode=mode){kind=cameraKind=next;mode=newMode;from=value=values.slice();path=[value.slice(),value.slice()];age=0;elapsed=duration=18;history.push(next);if(history.length>3)history.shift();},setMode(next,options){if(next!=='auto'&&!layouts[next])return;mode=next;if(next!=='auto')choose(next,options);},update(dt,{allow=true,advance=allow||mode!=='auto',cue=false,energy=.4,time=0,motif=null,profile={},intent={},onChoice=null}={}){dt=Math.max(0,Math.min(.2,dt));if(allow)age+=dt;if(mode==='auto'&&allow&&elapsed>=duration&&((age>27&&cue&&time-cueAt>23)||age>78-18*(intent.drama||0))){const pool=Object.keys(layouts).filter(k=>k!==kind),remembered=motif?motifs.get(motif):null,weights=pool.map(k=>(k==='head'?4.8:k==='portrait'?3.3:k==='interior'?1.7:1.3)*(history.includes(k)?.45:1)*(k==='interior'?1+.7*(profile.atmospheric||0):k==='head'?1+.45*(profile.mechanical||0):1)*(remembered===k?2.4:1));let r=random()*weights.reduce((a,b)=>a+b,0);const next=pool[weights.findIndex(v=>(r-=v)<0)]||pool[0];const choice=onChoice?.(next,kind);if(choice===true){age=0;}else if(choice==='defer'){age=Math.max(18,age-8);}else choose(next);cueAt=time;if(motif&&!motifs.has(motif)){if(motifs.size>64)motifs.delete(motifs.keys().next().value);motifs.set(motif,kind);}}if(advance)elapsed=Math.min(duration,elapsed+dt);const u=ease(elapsed/duration);if(path&&path.length>1){const travel=ease(elapsed/duration)*(path.length-1),k=Math.min(path.length-2,Math.floor(travel)),f=ease(travel-k);value=path[k].map((x,i)=>x+(path[k+1][i]-x)*f);}else value=from.map((x,i)=>x+(layouts[kind][i]-x)*u);if(u>=.5&&((kind==='room'&&value[1]>.45)||(kind!=='room'&&value[3]>.45)))cameraKind=kind;if(elapsed>=duration)cameraKind=kind;return {mode,kind:cameraKind,targetKind:kind,values:value.slice(),progress:u,age,changing:elapsed<duration};}};}
// Separate head position and orientation. Matrix is column-major and is shared with shader, sorter and camera.
export function headPose(t,mix,energy=.4,extra=[0,0,0]){const portrait=ease((1-mix[2])/.86)*mix[1]*mix[3];const motion=.70+.30*energy;const sway=.125+.225*portrait;const x=sway*Math.sin(t*.14)*motion,y=(.055+.165*portrait)*Math.sin(t*.151)*motion,z=(.035+.165*portrait)*Math.sin(t*.111)*motion;
 const yaw=(.22+.35*portrait)*Math.sin(t*.104)+extra[2],tilt=(.075+.175*portrait)*Math.sin(t*.061)+extra[0],roll=.09*Math.sin(t*.047)+extra[1];
 return poseFromAngles([x,y,z],yaw,tilt,roll);}
function poseFromAngles(offset,yaw,tilt,roll){const c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(tilt),b=Math.sin(tilt),r=Math.cos(roll),q=Math.sin(roll);
 const rotation=[c*r-s*b*q,s*r+c*b*q,-a*q,-s*a,c*a,b,c*q+s*b*r,s*q-c*b*r,a*r];return {offset,rotation,yaw,tilt,roll};}
export function blendHeadPose(from,to,t){const u=ease(t),angle=(a,b)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*u;return poseFromAngles(from.offset.map((x,i)=>x+(to.offset[i]-x)*u),angle(from.yaw,to.yaw),angle(from.tilt,to.tilt),angle(from.roll,to.roll));}
export function transformHeadPoint(p,scale,pose){const r=pose.rotation,v=p.map((x,i)=>(x-center[i])*scale);return center.map((x,i)=>x+pose.offset[i]+r[i]*v[0]+r[3+i]*v[1]+r[6+i]*v[2]);}
// Continuous portrait camera. All landmark crossings use the explicit passage planner.
export function headView(t,kind,headScale=1,energy=.4,pose=headPose(0,[1,0,1,1]),geometry=null,route=null,roomScale=.14){
 const s=Math.max(.035,headScale),portrait=kind==='portrait',interior=kind==='interior';
 if(interior){const a=t*.075,roomEye=[-.57+.26*Math.sin(a),.05+.18*Math.cos(a),1.62+.08*Math.sin(a*.64)],roomAim=[-.65+.20*Math.sin(a*.6),.65,1.45];return {eye:center.map((v,i)=>v+(roomEye[i]-v)*roomScale),aim:center.map((v,i)=>v+(roomAim[i]-v)*roomScale),fov:61,inside:1,dissolve:0};}
 const orbit=route?.portraitOnly||portrait?0:2*Math.PI*ease(((t%154)-84)/56)*(Math.floor(t/154)%2===1?-1:1);
 // The orbit winds continuously: use a whole-turn offset at each cycle boundary.
 const angle=-Math.PI/2+(route?.direction===-1?-1:1)*((.44+.26*(route?.arc||0))*Math.sin(t*.035)+.045*Math.sin(t*.061))+orbit;
 const extent=geometry?Math.max(1,Math.abs(geometry.headMatrix[0])+Math.abs(geometry.headMatrix[3])+Math.abs(geometry.headMatrix[6]),Math.abs(geometry.headMatrix[1])+Math.abs(geometry.headMatrix[4])+Math.abs(geometry.headMatrix[7]),Math.abs(geometry.headMatrix[2])+Math.abs(geometry.headMatrix[5])+Math.abs(geometry.headMatrix[8])):1;
 const radius=portrait?Math.max(.72,3.1*s)/s:(3.35+.22*(route?.distance||0)*Math.sin(t*.037))*Math.sqrt(extent);
 const outside=[radius*Math.cos(angle),radius*Math.sin(angle),.10+(.24+.19*(route?.height||0))*Math.sin(t*.026)+.16*(route?.height||0)*Math.sin(t*.017)];
 const face=activeFace.aim,warp=v=>geometry?globalThis.SplatGeometry.warp(...v,geometry.headMatrix,geometry.headField,geometry.region,geometry.shift,true,false,0,[0,0,0]):v;
 const aim=transformHeadPoint(center.map((x,i)=>x+warp(face)[i]),s,pose),eye=center.map((x,i)=>x+pose.offset[i]+s*outside[i]);
 return {eye,aim,fov:portrait?48:48+3*(route?.distance||0)*Math.sin(t*.027),inside:0,dissolve:0};
}
