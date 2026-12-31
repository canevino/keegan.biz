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
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const profiles={portrait:[.48,.28,1.25,.46,.56],room:[.42,.26,1.25,.34,.46],object:[.52,.30,1.25,.44,.55],handoff:[.85,.34,1.35,.42,.58],ensemble:[1.35,.55,.95,.50,.70],celestial:[1.35,.55,.95,.50,.70],recovery:[1.15,.75,1.6,.78,1.35],manual:[1.6,2.4,3.8,2.3,6],station:[1.8,1.8,2.5,1.4,3],hold:[.40,.55,2.0,.45,1.0]};
// Angular channel velocities are in rad/s, except FOV (degrees/s).
export function createCameraMotion(){
 let owner='initial',angular=[0,0,0,0],angularA=[0,0,0,0],last=null,accel=zero(),count=0,limits=null,wasExact=false;
 function reset(){owner='initial';angular=[0,0,0,0];angularA=[0,0,0,0];last=null;accel=zero();limits=null;wasExact=false;}
 function step(camera,{kind='portrait',eye=camera.target,yaw=camera.wantYaw,pitch=camera.wantPitch,fov=camera.wantFov,roll=0,exact=false,feed=null,brake=false,dt=0}={}){
  dt=clamp(Number.isFinite(dt)?dt:0,0,.065);
  if(![...eye,yaw,pitch,fov,roll,...camera.eye,...camera.velocity,camera.yaw,camera.pitch,camera.fov,camera.roll].every(Number.isFinite))return false;
  if(last&&norm(minus(camera.eye,last.eye))>1e-5)reset();
  if(kind!==owner){count++;owner=kind;}
  if(dt<=0)return true;
  const old=camera.eye.slice(),before=[camera.yaw,camera.pitch,camera.fov,camera.roll],previousVelocity=camera.velocity.slice(),previousAngular=angular.slice();
  const profile=profiles[kind]||profiles.portrait;
  limits??=profile.slice();
  const n=Math.ceil(dt*120),h=dt/n,goals=[yaw,pitch,fov,roll],keys=['yaw','pitch','fov','roll'];
  // Authored samples remain the sole spatial writer during calibrated crossings.
  // The preceding settling phase and the shared route clock control their entry
  // velocity; never spatially low-pass a camera independently of its geometry.
  if(exact){
   camera.eye=eye.slice();camera.velocity=mul(minus(eye,old),1/dt);
   camera.yaw+=angle(yaw-camera.yaw);camera.pitch=pitch;camera.fov=fov;
   angular[0]=angle(camera.yaw-before[0])/dt;angular[1]=(pitch-before[1])/dt;angular[2]=(fov-before[2])/dt;
   accel=limit(mul(minus(camera.velocity,previousVelocity),1/dt),1.0);
   for(let i=0;i<3;i++)angularA[i]=clamp((angular[i]-previousAngular[i])/dt,-(i===2?24:1.4),i===2?24:1.4);
  }
  // One continuous physical state across owners. Blend profile limits rather
  // than clipping inherited acceleration when a different shot takes ownership.
  for(let j=0;j<n;j++){
   limits=limits.map((v,i)=>v+(profile[i]-v)*(1-Math.exp(-h/1.1)));
   const [speed,aMax,gain,turnRate,turnAccel]=limits;
   if(!exact){
    const delta=minus(eye,camera.eye),dist=norm(delta);
    // Travel waits for gaze acquisition, rather than pulling the camera past
    // a subject while its angular state is still catching up. Manual controls
    // retain independent movement and gaze; exact routes never enter this branch.
    const gazeError=Math.hypot(angle(yaw-camera.yaw)*Math.cos(camera.pitch),pitch-camera.pitch);
    const gazeSpeed=kind==='manual'||kind==='station'?1:1-smooth((gazeError-.14)/.62);
    const wanted=brake?zero():limit(plus(limit(mul(delta,gain),Math.sqrt(2*aMax*dist)),feed?limit(feed,speed*.75):zero()),speed*gazeSpeed);
    const desiredA=limit(mul(minus(wanted,camera.velocity),gain*2.4),aMax);
    // Bound jerk, including when leaving an exact route. Do not silently zero
    // velocity/acceleration or snap an inherited vector to a new owner's limit.
    accel=plus(accel,limit(minus(desiredA,accel),Math.max(.18,aMax*3.0)*h));
    const previous=camera.velocity.slice();camera.velocity=plus(previous,mul(accel,h));
    camera.eye=plus(camera.eye,mul(plus(previous,camera.velocity),h*.5));
   }
   for(let i=exact?3:0;i<4;i++){
    const rate=i===2?turnRate*24:i===3?turnRate*.40:turnRate;
    const aMax=i===2?turnAccel*24:i===3?turnAccel*.40:turnAccel;
    const v=camera[keys[i]],d=i===0||i===3?angle(goals[i]-v):goals[i]-v;
    const want=clamp(d*(kind==='manual'?5:2),-Math.min(rate,Math.sqrt(2*aMax*Math.abs(d))),Math.min(rate,Math.sqrt(2*aMax*Math.abs(d))));
    const desiredA=clamp((want-angular[i])*4,-aMax,aMax);
    angularA[i]+=clamp(desiredA-angularA[i],-aMax*4*h,aMax*4*h);
    const previous=angular[i];angular[i]+=angularA[i]*h;camera[keys[i]]=v+(previous+angular[i])*.5*h;
   }
  }
  // Keep finite-difference observations separate from the exact route itself.
  wasExact=!!exact;last={eye:camera.eye.slice()};return true;
 }
 function settled(camera){return norm(camera.velocity)<.025&&norm(accel)<.055&&Math.hypot(angular[0],angular[1],angular[3])<.025&&Math.abs(angular[2])<.65&&Math.hypot(angularA[0],angularA[1],angularA[3])<.06;}
 return {step,reset,settled,diagnostics:()=>({owner,changes:count,acceleration:norm(accel),angular:angular.slice(),angularAcceleration:angularA.slice(),exact:wasExact})};
}
// Gradual musical influence on camera goals, independent of fast event impulses.
export function openingCameraPose({arrivalView=null,entry,head,seat,center,prop=null}){
 let eye=entry.slice(),forward=null,fov=arrivalView?arrivalView.fov:60;
 if(arrivalView){eye=arrivalView.eye.slice();forward=arrivalView.forward;}
 else if(prop){eye=[prop.center[0],prop.center[1]-Math.max(2.4,prop.size*2.4),prop.center[2]+prop.size*.15];forward=minus(prop.center,eye);fov=49;}
 else if(head)forward=minus(center,eye);
 if(!forward)return {eye,yaw:seat.yaw,pitch:seat.pitch,fov};
 return {eye,yaw:Math.atan2(-forward[0],-forward[1]),pitch:Math.atan2(forward[2],Math.hypot(forward[0],forward[1])),fov};
}
export function createCameraIntent(){let values=null;return {reset(){values=null;},update(dt,input){dt=clamp(dt,0,.065);if(!values)values=Object.fromEntries(Object.keys(input).map(k=>[k,0]));const a=1-Math.exp(-dt/3.2);for(const [k,v] of Object.entries(input)){const target=Number.isFinite(v)?v:0;values[k]=(values[k]||0)+(target-(values[k]||0))*a;}return {...values};}};}
// A slow foreground callback must still service the authenticated route sorter
// and presentation. No hidden, paused, manual or unrelated scene may opt in.
export function windowGapRecovery({elapsed,hidden,passage,ready,visible,paused,reduced,intro,manual,dragging,keys}){
 return Number.isFinite(elapsed)&&elapsed>2000&&hidden===false&&ready===true&&Number.isFinite(visible)&&visible>0&&paused===false&&!reduced&&!intro&&!manual&&!dragging&&!keys&&['window','windowReverse'].includes(passage?.plan?.variant)&&!!(passage.plan.prewarm||passage.plan.prewarmHead);
}
// Ordinary route renewal only; caller owns request, worker and successful draw.
export function windowLeaseRefreshDue({passage,paused,hidden,current,now,sortMs}){
 if(!passage||passage.settle||passage.done||!passage.roomReady||!['window','windowReverse'].includes(passage.plan?.variant)||!(passage.plan.prewarm||passage.plan.prewarmHead)||paused||hidden||!current||!Number.isFinite(now)||!Number.isFinite(passage.readyAt)||now<passage.readyAt)return false;
 const latency=Number.isFinite(sortMs)?Math.max(0,sortMs):0;
 return now-passage.readyAt>=Math.max(1200,4200-1.1*latency);
}
// Only a known expiry is predictable. Never extrapolate through a revoked owner.
export function checkedPassageStep(age,rate,dt,{ready,required,at,now,pace,hold,duration,acquired}){
 if(!required)return passageStep(age,rate,dt,{ready:true,pace,duration});
 const valid=ready&&Number.isFinite(at)&&Number.isFinite(now)&&now>=at&&now-at<=8000;
 if(!valid&&acquired)return {age,rate:0,waiting:true};
 const limit=valid?Math.max(0,.60*((8000-(now-at))/1000-1.85)):pace;
 return passageStep(age,rate,dt,{ready:valid,pace:Math.min(pace,limit),hold,duration});
}
export function protectedAbstraction(step,passage,recovery,bridge,cloud){
 return !!(passage||recovery||bridge>0||step?.cloud||step?.ring||step?.celestial!=null||cloud);
}
// Route-time braking keeps camera, geometry, opacity and scale in lockstep.
export function passageStep(age,rate,dt,{ready=true,hold=Infinity,duration=Infinity,pace=1}={}){
 dt=clamp(dt,0,.065);const remaining=Math.max(0,Math.min(duration,ready?duration:hold)-age);
 const target=Math.min(pace,Math.sqrt(2*.24*remaining));
 const next=rate+clamp(target-rate,-.60*dt,.45*dt);
 const advance=Math.min(remaining,Math.max(0,(rate+next)*.5*dt));
 return {age:age+advance,rate:remaining<=advance+1e-8?0:next,waiting:!ready&&remaining<=advance+1e-8};
}
// Preview gaze rate on the actual authored path. The preview is made only for
// ordinary anatomical passages, not rhythmically authored pulses or surfaces.
export function routePace(plan,age,pace=1){
 if(!plan||['pulse','tv','floor','table','rearFurniture','windowWall'].includes(plan.variant))return pace;
 let maximum=0;for(let i=0;i<8;i++){const a=Math.min(plan.duration,age+i*.25),b=Math.min(plan.duration,a+.25);if(b<=a)break;const A=plan.sample(a).forward,B=plan.sample(b).forward;const theta=Math.acos(clamp(A.reduce((s,v,k)=>s+v*B[k],0),-1,1));maximum=Math.max(maximum,theta/(b-a));}
 return Math.min(pace,Math.max(.22,.45/Math.max(.001,maximum)));
}
export function frameVisibility(bytes){let lit=0,peak=0,sum=0;const n=bytes.length/4;for(let i=0;i<bytes.length;i+=4){const v=Math.max(bytes[i],bytes[i+1],bytes[i+2]);sum+=v;if(v>9)lit++;peak=Math.max(peak,v);}return {fraction:lit/Math.max(1,n),mean:sum/Math.max(1,n),peak,blank:lit<Math.max(2,n*.002)&&sum/Math.max(1,n)<1.6};}
export function createVisibilityWatch(){let since=null,count=0,last=null;return {reset(){since=null;count=0;last=null;},sample(now,value,allowed){last=value;if(!allowed||!value.blank){since=null;count=0;return false;}since??=now;count++;return count>=3&&now-since>=4000;},diagnostics:()=>({samples:count,frame:last})};}
