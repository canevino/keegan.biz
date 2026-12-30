/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Object lane: four independent slots; room props use calibrated support surfaces,
// eyes use FACE J's pupil coordinates, and standalone views use the portrait center.
const C=[-.65,-.55,1.45], clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const mv=(m,v)=>[0,1,2].map(i=>m[i]*v[0]+m[i+3]*v[1]+m[i+6]*v[2]);
const mm=(a,b)=>[...mv(a,b.slice(0,3)),...mv(a,b.slice(3,6)),...mv(a,b.slice(6,9))];
const rot=(a,b)=>[Math.cos(a),Math.sin(a),0,-Math.sin(a)*Math.cos(b),Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.sin(b),-Math.cos(a)*Math.sin(b),Math.cos(b)];
const empty=(i)=>({group:i===1?12:11,slot:9+i,center:C.slice(),matrix:[1,0,0,0,1,0,0,0,1],size:1,opacity:0,color:0,glow:0,cloud:0,twist:0,room:0,solo:0,eye:0,poseId:0,faceFade:0});
export const objectModes=['ball-room','can-room','both-room','ball-portrait','can-portrait','ball-eyes','ball-cloud','can-cloud','ball-orbit','can-orbit','ball-surreal','can-surreal','ball-multiples','can-multiples','cheese-portrait','cheese-cloud','sponge-portrait','sponge-cloud'];
export function createObjectDirector(random=Math.random){let lastCan=-1,slots=Array.from({length:4},(_,i)=>empty(i)),canIndex=-1,lastPlan=null,mode='',forcedBefore=null,clock=0,signal=0,energy=0,serial=0,arrangement=[.5,.5,.5];
 return {reset(){slots=Array.from({length:4},(_,i)=>empty(i));lastCan=-1;canIndex=-1;lastPlan=null;mode='';forcedBefore=null;clock=signal=energy=serial=0;arrangement=[.5,.5,.5];},update(dt,o){dt=clamp(dt,0,.2);clock+=dt;signal+=(clamp(o.beat||0)-signal)*(1-Math.exp(-dt*3));energy+=(clamp(o.energy||0)-energy)*(1-Math.exp(-dt*.7));const plan=o.plan,forced=o.forced||null;
 if(forced!==forcedBefore){forcedBefore=forced;mode=forced||'';serial++;arrangement=forced?[.42,.68,.26]:[random(),random(),random()];}
 if(!forced&&plan?.id!==lastPlan){lastPlan=plan?.id;mode='';if(o.auto&&plan?.family==='object'){mode=(plan.subject==='sponge'?'sponge':plan.subject==='cheese'?'cheese':plan.subject==='can'?'can':'ball')+'-'+plan.variant;serial++;arrangement=[random(),random(),random()];}else if(o.auto&&plan?.auxiliary&&objectModes.includes(plan.auxiliary)){mode=plan.auxiliary;serial++;arrangement=[random(),random(),random()];}}
 if(!forced&&mode.startsWith('can-')&&serial!==lastCan){lastCan=serial;canIndex=(canIndex+1)%3;}
 const canId=o.slotId||['gira','gansett','guinness'][canIndex]||'gira';
 const canTurn=({gansett:-.45,guinness:.45})[canId]||0;
 const canShow=o.allowed&&(forced||o.auto);const mix=o.mix,roomSafe=1-smooth(((o.roomShape||0)-.04)/.20),headSafe=1-smooth(((o.headShape||0)-.035)/.15);const progress=forced?clamp(o.progress):clamp(plan?.progress??0),auxiliary=!forced&&!!plan?.auxiliary&&mode===plan.auxiliary,openingSolo=!forced&&!!plan?.opening&&plan.family==='object';
 const env=forced?smooth(progress/.13)*smooth((1-progress)/.16):auxiliary?smooth((progress-.26)/.16)*smooth((.88-progress)/.18):openingSolo?(.24+.76*smooth(progress/.18))*smooth((1-progress)/.23):smooth(progress/.18)*smooth((1-progress)/.23),want=Array.from({length:4},(_,i)=>empty(i));
 const put=(i,center,size,room,alpha,angle,tilt,style=0,base=null)=>{const amp=o.inspect||(style===0&&(mode.startsWith('ball')||mode.startsWith('cheese')||mode.startsWith('sponge')))?0:style===1?.20+.44*energy:style===2?.14+.18*signal:.045+.10*energy;const t=clock*.36+i*1.8;const stretch=[1+amp*Math.sin(t),1+amp*Math.sin(t+2.1),1+amp*Math.sin(t+4.2)];const m=rot(angle,tilt).map((x,j)=>x*stretch[Math.floor(j/3)]);want[i]={...empty(i),poseId:serial,center,size,opacity:clamp(alpha),matrix:base?mm(base,m):m,color:o.inspect?0:clamp(.20+.50*(.5+.5*Math.sin(clock*.14+i*2+serial))),glow:o.inspect?0:clamp((.14+.56*signal)*(.55+.45*Math.sin(clock*.20+i*1.7)**2)),cloud:style===1?smooth(progress/.32)*smooth((1-progress)/.32)*(.65+.28*energy):0,twist:!o.inspect&&style===2?(room?.40:1.7)*Math.sin(t*.73)*(0.40+.60*energy):0,room};};
 if(canShow&&mode){const a=env,unusual=mode.endsWith('-surreal')||mode.endsWith('-multiples'),room=mode.endsWith('-room')||unusual,eyes=mode==='ball-eyes';
 if(room&&mix[1]>.10){const s=mix[0],off=o.roomOffset||[0,0,0],world=v=>C.map((x,i)=>x+(v[i]-x)*s+off[i]);const aRoom=a*mix[1]*roomSafe;
 // Open floor scan near (.25,-.65,.325); table support near (-.40,-.55,.775).
 if(unusual){
 const [u,v,w]=arrangement,can=mode.startsWith('can'),multi=mode.endsWith('-multiples'),count=multi?3+Math.floor(w*2):1,sign=u<.5?-1:1,phase=clock*.16,arch= Math.sin(Math.PI*progress)**2;
 // Fixed arrangement per lease. Surreal scale and placements may intersect walls
 // intentionally. The outer copies follow a continuous overlapping arc.
 for(let j=0;j<count;j++){const i=(can?j+1:j)%4,k=j-(count-1)/2, angle=phase+v*2.5+k*.72;
 const size=(multi?(1.20+.58*v)*(1-.10*Math.abs(k)):(2.15+1.25*v))*(.68+.32*arch)*s;
 const c=multi?[-.65+sign*k*(can?.48:.69)+.22*Math.sin(angle),-1.30+.26*Math.abs(k)+.18*Math.cos(angle),1.36+.37*Math.sin(k*.72+phase*.5)]:[-.65+sign*(.52+.36*v)*Math.sin(phase*.57+1),-1.28+.28*Math.cos(phase*.68),1.42+.42*Math.sin(phase*.63+v)];
 put(i,world(c),size,1,aRoom*smooth((progress-.018*j)/.13),sign*clock*(.18+.04*j)+k*.42,.40*Math.sin(phase*.74+j),2);want[i].group=can?12:11;
 }
 }else{
 if(mode!=='can-room')put(0,world([.25,-.65,.325+.115+.08*(.5+.5*Math.sin(clock*.45))]),.22*s,1,aRoom,clock*.40,.35*Math.sin(clock*.21));
 if(mode!=='ball-room')put(1,world([-.40,-.55,.775+.101+.07*(.5+.5*Math.sin(clock*.39+1))]),.19*s,1,aRoom,-clock*.23,.12*Math.sin(clock*.26),2);
 }
 }else if(eyes&&mix[3]>.4&&mix[1]<.1){const s=mix[2],p=o.pose,eyeAlpha=a*mix[3]*headSafe*(1-smooth((o.peel||0)/.20));for(let i=0;i<2;i++){let pupil=o.pupils[i].slice();pupil[1]-=.045;if(o.geometry&&globalThis.SplatGeometry){const g=o.geometry;pupil=globalThis.SplatGeometry.warp(...pupil,g.headMatrix,g.headField,g.region,g.shift,true,false,0,[0,0,0],0,g.regional);}const c=mv(p.rotation,pupil.map(x=>x*s)).map((x,k)=>x+C[k]+p.offset[k]);put(i+2,c,.30*s,0,eyeAlpha,clock*(i?-.64:.48),.34*Math.sin(clock*.29+i),0,p.rotation);want[i+2].eye=1;}}
 else if(!room&&!eyes&&mix[3]>.4&&mix[1]<.1){const i=mode.startsWith('can')?1:0,orbit=mode.endsWith('-orbit'),cloud=mode.endsWith('-cloud'),p=o.pose,s=mix[2],aHead=a*mix[3]*(plan?.family==='object'&&!forced?1:headSafe);const pos=orbit?[C[0]+1.35*Math.sin(clock*.23),C[1]-.22+.55*Math.cos(clock*.23),C[2]+.15+.5*Math.sin(clock*.16)]:C;put(i,pos.map((x,k)=>x+p.offset[k]),(orbit?.70:1.64)*s,0,aHead,o.fixedLight?0:clock*(i?-.33:.45),o.fixedLight?0:.32*Math.sin(clock*.22),cloud?1:0);if(mode.startsWith('sponge')){want[i].group=14;want[i].matrix=rot(mode==='sponge-portrait'&&o.inspect&&!o.fixedLight&&!o.reduced&&Number.isFinite(o.inspectionTurn)?o.inspectionTurn%(Math.PI*2):o.inspect||o.fixedLight?0:clock*.28,0);}if(mode.startsWith('cheese')){want[i].group=13;const front=[1,0,0,0,0,-1,0,1,0];want[i].matrix=o.inspect?front:mm(want[i].matrix,front);}if(!orbit){want[i].solo=1;want[i].faceFade=want[i].opacity;if(!forced&&!cloud&&!o.inspect){want[i].cloud=.58*(1-smooth(progress/.22)*smooth((1-progress)/.25));}}}
 }
 for(const q of want)if(q.group===12&&q.opacity>0){
  q.slotId=canId;
  if(canTurn&&!o.inspect)q.matrix=mm(q.matrix,rot(canTurn*(1+.1*signal),0));
 }
 // Keep last placement through release. New placements enter only after the old
 // slot is nearly invisible, so switching an object never teleports a visible scan.
 for(let i=0;i<4;i++){let p=slots[i],q=want[i];const gap=Math.hypot(...p.center.map((x,k)=>x-q.center[k]));if(q.opacity>.002&&p.opacity>.012&&(gap>.55||Math.abs(p.room-q.room)>.5||p.solo!==q.solo||p.group!==q.group||p.eye!==q.eye||p.poseId!==q.poseId||p.slotId!==q.slotId)){q={...p,opacity:0,faceFade:0};}const k=1-Math.exp(-dt/(q.opacity>p.opacity?.65:.48));if(q.opacity>.002){if(p.opacity<.012){p={...q,opacity:p.opacity,faceFade:p.faceFade};}else{const t=1-Math.exp(-dt/.24);p={...q,center:p.center.map((x,k)=>x+(q.center[k]-x)*t),size:p.size+(q.size-p.size)*t,cloud:p.cloud+(q.cloud-p.cloud)*t,opacity:p.opacity,faceFade:p.faceFade};}}p.faceFade=o.prime?q.faceFade:p.faceFade+(q.faceFade-p.faceFade)*k;p.opacity=o.prime?q.opacity:p.opacity+(q.opacity-p.opacity)*k;slots[i]=p;}
 // Requested face fade; scene renderer verifies the corresponding sorted slots before applying it.
 const headFade=Math.max(...slots.map(s=>s.solo*(s.faceFade??s.opacity)));
 return {mode,slots:slots.map(s=>({...s,opacity:s.opacity<.002?0:s.opacity})),headFade,eyeFade:slots[2].eye&&slots[3].eye?Math.min(slots[2].opacity,slots[3].opacity):0};
 }};
}

// Do not hide the face for an object that has not yet arrived in the sorted buffer.
// A missing eye copy must not erase its pupil. Counts are submission evidence, not pixels.
export function presentedObjectFade(frame,counts,budget,previous,dt,prime=false,groups=null){
 const threshold=Math.max(1,Math.min(1800,Math.floor(budget*.018)));
 const ready=i=>(counts?.[i]||0)>=threshold&&(!groups||groups[i]===frame.slots[i].group);
 const head=Math.max(0,...frame.slots.map((s,i)=>ready(i)?s.solo*(s.faceFade??s.opacity):0));
 const eyes=ready(2)&&ready(3)?frame.eyeFade:0;
 const k=1-Math.exp(-Math.max(0,dt)*3.5);
 return [head,eyes].map((v,i)=>prime||v<previous[i]?v:previous[i]+(v-previous[i])*k);
}
