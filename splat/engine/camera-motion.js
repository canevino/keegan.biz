/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// One pose writer. Shot planners provide targets; calibrated routes provide exact
// authored samples so their camera and transformed geometry cannot drift apart.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const angle=(x)=>Math.atan2(Math.sin(x),Math.cos(x));
const norm=v=>Math.hypot(...v);
const limit=(v,max)=>{const n=norm(v);return n>max?v.map(x=>x*max/n):v;};
const minus=(a,b)=>a.map((x,i)=>x-b[i]);
const plus=(a,b)=>a.map((x,i)=>x+b[i]);
const mul=(a,s)=>a.map(x=>x*s);
const zero=()=>[0,0,0];
const profiles={portrait:[.48,.28,1.25,.46,.56],room:[.42,.26,1.25,.34,.46],object:[.52,.30,1.25,.44,.55],handoff:[.85,.34,1.35,.42,.58],ensemble:[1.35,.55,.95,.50,.70],celestial:[1.35,.55,.95,.50,.70],recovery:[1.15,.75,1.6,.78,1.35],manual:[1.6,2.4,3.8,2.3,6],station:[1.8,1.8,2.5,1.4,3],hold:[.40,.55,2.0,.45,1.0]};
// Angular channel velocities are in rad/s, except FOV (degrees/s).
export function createCameraMotion(){
 let owner='initial',angular=[0,0,0,0],last=null,accel=zero(),count=0;
 function reset(){owner='initial';angular=[0,0,0,0];last=null;accel=zero();}
 function step(camera,{kind='portrait',eye=camera.target,yaw=camera.wantYaw,pitch=camera.wantPitch,fov=camera.wantFov,roll=0,exact=false,feed=null,dt=0}={}){
  dt=clamp(Number.isFinite(dt)?dt:0,0,.065);
  if(![...eye,yaw,pitch,fov,roll,...camera.eye,camera.yaw,camera.pitch,camera.fov,camera.roll].every(Number.isFinite))return false;
  if(last&&norm(minus(camera.eye,last.eye))>1e-5){angular=[0,0,0,0];accel=zero();owner='initial';}
  if(kind!==owner){count++;owner=kind;}
  if(dt<=0)return true;
  const old=camera.eye.slice(),before=[camera.yaw,camera.pitch,camera.fov,camera.roll];
  if(exact){
   camera.eye=eye.slice();camera.velocity=mul(minus(eye,old),1/dt);
   camera.yaw+=angle(yaw-camera.yaw);camera.pitch=pitch;camera.fov=fov;
   angular[0]=angle(camera.yaw-before[0])/dt;angular[1]=(pitch-before[1])/dt;angular[2]=(fov-before[2])/dt;
   accel=zero();
  }else{
   const [speed,aMax,gain]=profiles[kind]||profiles.portrait;
   // Fixed short substeps make the servo insensitive to irregular display frames.
   const n=Math.ceil(dt*120),h=dt/n;
   for(let i=0;i<n;i++){
    const delta=minus(eye,camera.eye),dist=norm(delta);
    const wanted=limit(plus(mul(delta,gain),feed?limit(feed,speed*.75):zero()),speed);
    const desiredA=limit(mul(minus(wanted,camera.velocity),gain*2.4),aMax);
    // Smooth acceleration, then hard-limit it; velocity survives owner changes.
    accel=limit(plus(accel,mul(minus(desiredA,accel),1-Math.exp(-h*12))),aMax);
    const previous=camera.velocity.slice();camera.velocity=plus(previous,mul(accel,h));
    // Do not clip inherited velocity at an owner change; brake continuously.
    const move=mul(plus(previous,camera.velocity),h*.5);
    camera.eye=plus(camera.eye,move);
   }
  }
  const [, , ,turnRate,turnAccel]=profiles[kind]||profiles.portrait;
  const goals=[yaw,pitch,fov,roll],keys=['yaw','pitch','fov','roll'];
  for(let i=exact?3:0;i<4;i++){
   const rate=i===2?turnRate*24:i===3?turnRate*.40:turnRate;
   const aMax=i===2?turnAccel*24:i===3?turnAccel*.40:turnAccel;
   const v=camera[keys[i]],d=i===0||i===3?angle(goals[i]-v):goals[i]-v;
   const want=clamp(d*(kind==='manual'?5:2),-rate,rate),dv=clamp(want-angular[i],-aMax*dt,aMax*dt);
   const previous=angular[i];angular[i]+=dv;camera[keys[i]]=v+(previous+angular[i])*.5*dt;
  }
  last={eye:camera.eye.slice()};return true;
 }
 return {step,reset,diagnostics:()=>({owner,changes:count,acceleration:norm(accel),angular:angular.slice()})};
}
// Progress is a display-clock trajectory, not a packet-clock jump. Braking is
// performed in route time, so camera, geometry, opacity and scale stay together.
export function passageStep(age,rate,dt,{ready=true,hold=Infinity,duration=Infinity,pace=1}={}){
 dt=clamp(dt,0,.065);const remaining=Math.max(0,Math.min(duration,ready?duration:hold)-age);
 const target=Math.min(pace,Math.sqrt(2*.45*remaining));
 const next=rate+clamp(target-rate,-.60*dt,.45*dt);
 const advance=Math.min(remaining,Math.max(0,(rate+next)*.5*dt));
 return {age:age+advance,rate:remaining<=advance+1e-8?0:next,waiting:!ready&&remaining<=advance+1e-8};
}
export function frameVisibility(bytes){let lit=0,peak=0,sum=0;const n=bytes.length/4;for(let i=0;i<bytes.length;i+=4){const v=Math.max(bytes[i],bytes[i+1],bytes[i+2]);sum+=v;if(v>9)lit++;peak=Math.max(peak,v);}return {fraction:lit/Math.max(1,n),mean:sum/Math.max(1,n),peak,blank:lit<Math.max(2,n*.002)&&sum/Math.max(1,n)<1.6};}
export function createVisibilityWatch(){let since=null,count=0,last=null;return {reset(){since=null;count=0;last=null;},sample(now,value,allowed){last=value;if(!allowed||!value.blank){since=null;count=0;return false;}since??=now;count++;return count>=3&&now-since>=4000;},diagnostics:()=>({samples:count,frame:last})};}
