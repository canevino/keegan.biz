// Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only
// Calibrated source material only. This helper never changes an emitter,
// additive opacity, source points, palette, or the camera.
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=(lo,hi,x)=>{const t=clamp((x-lo)/(hi-lo));return t*t*(3-2*t);};
const present=x=>x!==undefined&&x!==null&&x!==false;
const fields=new Set(['name','scene','duration','roomLight','lightOnly','clean','inspect','fixedView']);
const looks={0:{name:'Low practical / bookshelf',indices:[1]},1:{name:'Window wash',indices:[3,4]}};
export function capturedRoomLighting(frame,step,{verified=false,lighting=false,roomOnly=false,safe=false,source=false}={}){
 const neutral={frame,paneGrade:0};
 if(!verified||!lighting||!roomOnly||!safe||source||step?.sourceInspection||step?.scene!=='room'||step.lightOnly!==true||step.clean!==true||!Object.hasOwn(looks,step.roomLight)||Object.keys(step).some(k=>!fields.has(k)&&present(step[k])))return neutral;
 const look=looks[step.roomLight],a=frame?.ambient,e=frame?.room;
 if(frame?.roomName!==look.name||!Array.isArray(a)||a.length!==2||!a.every(x=>Number.isFinite(x)&&x>=0)||!Array.isArray(e)||e.length!==32||!e.every(x=>Number.isFinite(x)&&x>=0))return neutral;
 const gains=e.filter((x,i)=>i%4===3),active=look.indices.reduce((n,i)=>n+gains[i],0),total=gains.reduce((n,x)=>n+x,0);
 if(!(active>0)||!(total>0))return neutral;
 // During rig crossfades, retain measured exposure smoothly. A significant
 // competing source or a disabled rig never acquires this guided lease.
 const w=smooth(.05,.75,active)*smooth(.75,.995,active/total);
 if(w<=0)return neutral;
 const ambient=[a[0]+Math.max(0,.060-a[0])*w,a[1]];
 return {frame:{...frame,ambient},paneGrade:step.roomLight===1?w:0};
}

// Daylight conservation is separate from practical/window-night correction.
// The active real rig must have both neutral window emitters dominant; its actual
// crossfade gain smoothed, not inferred from a look name alone.
export function capturedRoomDaylight(frame,step,{verified=false,lighting=false,roomOnly=false,safe=false,source=false,automatic=false,neutral=false}={}){
 if(!verified||!lighting||!roomOnly||!safe||source||step?.sourceInspection||frame?.roomName!=='Overcast daylight')return 0;
 const guided=step?.scene==='room'&&step.roomLight===14&&step.lightOnly===true&&step.clean===true&&!Object.keys(step).some(k=>!fields.has(k)&&present(step[k]));
 if(!guided&&!(automatic&&neutral&&(!step||step.scene==='auto')))return 0;
 const e=frame.room;if(!Array.isArray(e)||e.length!==32||!e.every(x=>Number.isFinite(x)&&x>=0))return 0;
 const a=e[15],b=e[19],active=a+b,total=e.filter((x,i)=>i%4===3).reduce((s,v)=>s+v,0);
 if(!(total>0&&active>0))return 0;
 const chroma=Math.max(...[3,4].map(i=>{const rgb=e.slice(4*i,4*i+3);return Math.max(...rgb)-Math.min(...rgb);}));
 const w=smooth(.25,2,a)*smooth(.25,2,b)*smooth(.85,.995,active/total)*(1-smooth(.13,.22,chroma));
 return .70*w;
}
