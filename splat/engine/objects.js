/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Object lane: four independent slots; room props use calibrated support surfaces,
// eyes use FACE J's pupil coordinates, and standalone views use the portrait center.
const C=[-.65,-.55,1.45], clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const mv=(m,v)=>[0,1,2].map(i=>m[i]*v[0]+m[i+3]*v[1]+m[i+6]*v[2]);
const mm=(a,b)=>[...mv(a,b.slice(0,3)),...mv(a,b.slice(3,6)),...mv(a,b.slice(6,9))];
const rot=(a,b)=>[Math.cos(a),Math.sin(a),0,-Math.sin(a)*Math.cos(b),Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.sin(b),-Math.cos(a)*Math.sin(b),Math.cos(b)];
const empty=(i)=>({group:i===1?12:11,slot:9+i,center:C.slice(),matrix:[1,0,0,0,1,0,0,0,1],size:1,opacity:0,color:0,glow:0,cloud:0,twist:0,room:0,solo:0});
export const objectModes=['ball-room','can-room','both-room','ball-portrait','can-portrait','ball-eyes','ball-cloud','can-cloud','ball-orbit','can-orbit'];
export function createObjectDirector(random=Math.random){let slots=Array.from({length:4},(_,i)=>empty(i)),lastPlan=null,mode='',forcedBefore=null,clock=0,signal=0,energy=0,serial=0,history=[];
 function choose(pool){const p=pool.filter(x=>!history.slice(-2).includes(x));const v=(p.length?p:pool);const k=v[Math.floor(random()*v.length)];history.push(k);return k;}
 return {reset(){slots=Array.from({length:4},(_,i)=>empty(i));lastPlan=null;mode='';forcedBefore=null;clock=signal=energy=serial=0;history=[];},update(dt,o){dt=clamp(dt,0,.2);clock+=dt;signal+=(clamp(o.beat||0)-signal)*(1-Math.exp(-dt*3));energy+=(clamp(o.energy||0)-energy)*(1-Math.exp(-dt*.7));const plan=o.plan,forced=o.forced||null;
 if(forced!==forcedBefore){forcedBefore=forced;mode=forced||'';serial++;}
 if(!forced&&plan?.id!==lastPlan){lastPlan=plan?.id;mode='';if(o.auto&&plan&&['portrait','optics','geometry'].includes(plan.family)&&random()<.58){const pool=o.mix[1]>.8?objectModes.slice(0,3):['ball-portrait','can-portrait','ball-eyes','ball-cloud','can-cloud','ball-orbit','can-orbit'];mode=choose(pool);serial++;}}
 const canShow=o.allowed&&(forced||o.auto);const mix=o.mix,roomSafe=1-smooth(((o.roomShape||0)-.04)/.20),headSafe=1-smooth(((o.headShape||0)-.035)/.15);const progress=forced?clamp(o.progress):clamp(plan?.progress??0),env=smooth(progress/.13)*smooth((1-progress)/.16),want=Array.from({length:4},(_,i)=>empty(i));
 const put=(i,center,size,room,alpha,angle,tilt,style=0,base=null)=>{const amp=o.inspect?0:style===1?.20+.44*energy:style===2?.14+.18*signal:.045+.10*energy;const t=clock*.36+i*1.8;const stretch=[1+amp*Math.sin(t),1+amp*Math.sin(t+2.1),1+amp*Math.sin(t+4.2)];const m=rot(angle,tilt).map((x,j)=>x*stretch[Math.floor(j/3)]);want[i]={...empty(i),center,size,opacity:clamp(alpha),matrix:base?mm(base,m):m,color:o.inspect?0:clamp(.20+.50*(.5+.5*Math.sin(clock*.14+i*2+serial))),glow:o.inspect?0:clamp((.14+.56*signal)*(.55+.45*Math.sin(clock*.20+i*1.7)**2)),cloud:style===1?smooth(progress/.32)*smooth((1-progress)/.32)*(.65+.28*energy):0,twist:!o.inspect&&style===2?(room?.40:1.7)*Math.sin(t*.73)*(0.40+.60*energy):0,room};};
 if(canShow&&mode){const a=env,room=mode.endsWith('-room'),eyes=mode==='ball-eyes';
 if(room&&mix[1]>.10){const s=mix[0],off=o.roomOffset||[0,0,0],world=v=>C.map((x,i)=>x+(v[i]-x)*s+off[i]);const aRoom=a*mix[1]*roomSafe;
 // Open floor scan near (.25,-.65,.325); table support near (-.40,-.55,.775).
 if(mode!=='can-room')put(0,world([.25,-.65,.325+.115+.08*(.5+.5*Math.sin(clock*.45))]),.22*s,1,aRoom,clock*.40,.35*Math.sin(clock*.21));
 if(mode!=='ball-room')put(1,world([-.40,-.55,.775+.101+.07*(.5+.5*Math.sin(clock*.39+1))]),.19*s,1,aRoom,-clock*.23,.12*Math.sin(clock*.26),2);
 }else if(eyes&&mix[3]>.4&&mix[1]<.1){const s=mix[2],p=o.pose,eyeAlpha=a*mix[3]*headSafe*(1-smooth((o.peel||0)/.20));for(let i=0;i<2;i++){let pupil=o.pupils[i].slice();pupil[1]-=.045;if(o.geometry&&globalThis.SplatGeometry){const g=o.geometry;pupil=globalThis.SplatGeometry.warp(...pupil,g.headMatrix,g.headField,g.region,g.shift,true,false,0,[0,0,0],0,g.regional);}const c=mv(p.rotation,pupil.map(x=>x*s)).map((x,k)=>x+C[k]+p.offset[k]);put(i+2,c,.30*s,0,eyeAlpha,clock*(i?-.64:.48),.34*Math.sin(clock*.29+i),0,p.rotation);}}
 else if(mix[3]>.4&&mix[1]<.1){const i=mode.startsWith('can')?1:0,orbit=mode.endsWith('-orbit'),cloud=mode.endsWith('-cloud'),p=o.pose,s=mix[2],aHead=a*mix[3]*headSafe;const pos=orbit?[C[0]+1.35*Math.sin(clock*.23),C[1]-.22+.55*Math.cos(clock*.23),C[2]+.15+.5*Math.sin(clock*.16)]:C;put(i,pos.map((x,k)=>x+p.offset[k]),(orbit?.70:1.64)*s,0,aHead,o.fixedLight?0:clock*(i?-.33:.45),o.fixedLight?0:.32*Math.sin(clock*.22),cloud?1:2);if(!orbit){want[i].solo=1;}}
 }
 // Keep last placement through release. New placements enter only after the old
 // slot is nearly invisible, so switching an object never teleports a visible scan.
 for(let i=0;i<4;i++){let p=slots[i],q=want[i];const gap=Math.hypot(...p.center.map((x,k)=>x-q.center[k]));if(q.opacity>.002&&p.opacity>.04&&(gap>.55||Math.abs(p.room-q.room)>.5||p.solo!==q.solo)){q={...p,opacity:0};}const k=1-Math.exp(-dt/(q.opacity>p.opacity?.65:.48));if(q.opacity>.002){if(p.opacity<.035){p={...q,opacity:p.opacity};}else{p={...q,opacity:p.opacity};}}p.opacity+=(q.opacity-p.opacity)*k;slots[i]=p;}
 // The original face is only suppressed when the standalone object is actually visible.
 const headFade=Math.max(...slots.map(s=>s.solo*s.opacity));
 return {mode,slots:slots.map(s=>({...s,opacity:s.opacity<.002?0:s.opacity})),headFade,eyeFade:Math.min(slots[2].opacity,slots[3].opacity)};
 }};
}
