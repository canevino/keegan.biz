/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Full scan head height ≈2.176 (1–99%); .14 ≈.305 room units. Room fits within the head at .14.
export const layouts={head:[1,0,1,1],room:[1,1,1,0],portrait:[1,1,.14,1],interior:[.14,1,1,.64]};
export const labels={head:'Head',room:'Room',portrait:'Head in room',interior:'Room inside head'};
export const center=[-.65,-.55,1.45];
const clamp=x=>Math.max(0,Math.min(1,x));const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
export function createSceneMix(initial='auto',random=Math.random){let mode=initial,kind=initial==='auto'?'head':initial,from=layouts[kind].slice(),value=from.slice(),age=0,elapsed=18,duration=18,history=[kind],cueAt=-Infinity,motifs=new Map();
 function choose(next){if(next===kind)return;from=value.slice();kind=next;elapsed=0;age=0;history.push(next);if(history.length>3)history.shift();}
 return {setMode(next){if(next!=='auto'&&!layouts[next])return;mode=next;if(next!=='auto')choose(next);},update(dt,{allow=true,cue=false,energy=.4,time=0,motif=null,profile={}}={}){dt=Math.max(0,Math.min(.2,dt));if(allow)age+=dt;if(mode==='auto'&&allow&&elapsed>=duration&&((age>38&&cue&&time-cueAt>32)||age>115)){const pool=Object.keys(layouts).filter(k=>k!==kind),remembered=motif?motifs.get(motif):null,weights=pool.map(k=>(k==='head'?4.8:k==='portrait'?3.3:k==='interior'?1.7:1.3)*(history.includes(k)?.45:1)*(k==='interior'?1+.7*(profile.atmospheric||0):k==='head'?1+.45*(profile.mechanical||0):1)*(remembered===k?2.4:1));let r=random()*weights.reduce((a,b)=>a+b,0);choose(pool[weights.findIndex(v=>(r-=v)<0)]||pool[0]);cueAt=time;if(motif&&!motifs.has(motif)){if(motifs.size>64)motifs.delete(motifs.keys().next().value);motifs.set(motif,kind);}}if(allow||mode!=='auto')elapsed=Math.min(duration,elapsed+dt);const u=ease(elapsed/duration);value=from.map((x,i)=>x+(layouts[kind][i]-x)*u);return {mode,kind,values:value.slice(),progress:u,age,changing:elapsed<duration};}};}
// Separate head position and orientation. Matrix is column-major and is shared with shader, sorter and camera.
export function headPose(t,mix,energy=.4){const portrait=ease((1-mix[2])/.86)*mix[1]*mix[3];const motion=.70+.30*energy;const x=.28*portrait*Math.sin(t*.14)*motion,y=.20*portrait*Math.sin(t*.091+1.2)*motion,z=.20*portrait*Math.sin(t*.111+.4)*motion;const yaw=.45*portrait*Math.sin(t*.074),tilt=.22*portrait*Math.sin(t*.061+.5);const c=Math.cos(yaw),s=Math.sin(yaw),a=Math.cos(tilt),b=Math.sin(tilt);return {offset:[x,y,z],rotation:[c,s,0,-s*a,c*a,b,s*b,-c*b,a],yaw,tilt};}
export function transformHeadPoint(p,scale,pose){const r=pose.rotation,v=p.map((x,i)=>(x-center[i])*scale);return center.map((x,i)=>x+pose.offset[i]+r[i]*v[0]+r[3+i]*v[1]+r[6+i]*v[2]);}
// Face-first route with occasional eye-to-ear traversal. Landmarks are approximate, not reconstructed cavities.
export function headView(t,kind,headScale=1,energy=.4,pose=headPose(0,[1,0,1,1])){
 const s=Math.max(.14,headScale),cycle=t%118,portrait=kind==='portrait',interior=kind==='interior',side=Math.floor(t/118)%2===0?1:-1;
 const orbit=!portrait&&!interior&&Math.floor(t/118)%3===2?2*Math.PI*ease((cycle-6)/42):0;
 const angle=-Math.PI/2+.48*Math.sin(t*.039)+.10*Math.sin(t*.071)+orbit;
 const radius=portrait?Math.max(.82,3.1*s)/s:3.05;
 const outside=[radius*Math.cos(angle),radius*Math.sin(angle),.10+.17*Math.sin(t*.032)],face=[0,-.36,.18];
 let local=outside,aim=face,visit=0;
 if(!portrait&&cycle>=52&&cycle<94){
   const points=[[side*.32,-2.35,.25],[side*.32,-.83,.25],[side*.21,-.27,.18],[side*.50,.10,.08],[side*.90,.16,.04],[side*2.35,-.45,.12]];
   const at=[54,62,68,73,79,88];
   const mix3=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u);
   if(cycle<54){local=mix3(outside,points[0],ease((cycle-52)/2));}
   else if(cycle>=88){local=mix3(points.at(-1),outside,ease((cycle-88)/6));}
   else {let i=at.findIndex(x=>x>cycle)-1;i=Math.max(0,i);local=mix3(points[i],points[i+1],ease((cycle-at[i])/(at[i+1]-at[i])));}
   visit=ease((cycle-56)/9)*(1-ease((cycle-78)/10));
   aim=mix3(face,[side*.96,.18,.06],visit*.82);
 }
 const world=v=>transformHeadPoint(center.map((x,i)=>x+v[i]),s,pose);
 return {eye:world(local),aim:world(aim),fov:portrait?43:48+12*visit,inside:visit,dissolve:0};
}
