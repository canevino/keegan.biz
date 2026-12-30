// Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only
// Admission is separate from nomination. A reservation never proves source
// ownership and cannot invent a can variant or turn on another effect.
const originals={
 ball:{group:11,kind:1,file:'soccer-ball.spz',count:198265,sha:'560ee57b2f72fe5732efe127ed5f260d118197ec5298ea027cbbf5e4beeeade1'},
 gira:{group:12,kind:2,file:'gira-can.spz',count:134403,sha:'d5a95c1f904f77d0090c5c0d87a5b3d13e81040f186232f75d5694abc84b5532'},
 cheese:{group:13,kind:3,file:'cheese-v4.spz',count:62082,sha:'8d7c5d61dd759c49575c1f805a3f12e676d7c52fe030f5fac640622b89f8deb3'},
 sponge:{group:14,kind:4,file:'sponge-v13.spz',count:71038,sha:'775cf33855760ae5def7afc5553a17e78df48b772f404316ececac445dc4c0b1'},
 guinness:{group:12,kind:6,file:'guinness-v02.spz',count:74582,sha:'b68003750930151d1d63ae70d3f1b9afafb1fa9966f09216b02e0e60d73076a1'},
 gansett:{group:12,kind:7,file:'gansett-v10.spz',count:110790,sha:'36805b20e160eb4bb4e47eacf02dbd3821636bdd042ebabc58c4af5ec4719f2b'}
};
const int=n=>Number.isSafeInteger(n)&&n>=0,unit=n=>Number.isFinite(n)&&n>=0&&n<=1;
export function jerseyObjectStamp(frame){
 const slots=frame?.slots;
 if(!Array.isArray(slots)||slots.length!==4||!slots.every(s=>unit(s?.opacity)))return null;
 const active=slots.map((s,i)=>({s,i})).filter(({s})=>s.opacity>.002);
 if(active.length!==1)return null;
 const {s,i}=active[0];
 if(!int(s.poseId)||s.slot!==i+9||!int(s.group)||s.solo!==1||s.opacity<.95||!unit(s.cloud)||s.cloud>.06||s.room!==0||s.eye!==0)return null;
 return Object.freeze({slot:s.slot,index:i,pose:s.poseId,group:s.group,id:s.slotId??null});
}
export function jerseyObjectSource({plan,frame,sorted,ticket,identity,budget,fade,scene,mix}={}){
 if(plan?.family!=='object'||plan.variant!=='portrait'||plan.materialStudy!=='counted-jersey'||plan.auxiliary||scene!=='head'||!Array.isArray(mix)||mix.length!==4||!mix.every(unit)||mix[1]>=.003||mix[3]<.95||!unit(fade)||fade<.985||!int(budget)||budget<1)return null;
 const stamp=jerseyObjectStamp(frame);
 if(!stamp||!ticket?.jerseyObject||Object.keys(stamp).some(k=>stamp[k]!==ticket.jerseyObject[k])||ticket.props?.[stamp.slot]!==stamp.group||!Array.isArray(identity?.rows))return null;
 const id=plan.subject==='can'?stamp.id:plan.subject;
 if(!Object.hasOwn(originals,id)||plan.subject!=='can'&&stamp.id!==null||plan.subject==='can'&&!['gira','guinness','gansett'].includes(id))return null;
 const orig=originals[id],rows=identity.rows.filter(r=>r?.group===stamp.group&&!r.head);
 if(orig.group!==stamp.group||rows.length!==1||rows[0].file!==orig.file||rows[0].count!==orig.count||rows[0].sha256!==orig.sha)return null;
 if(!sorted||sorted.room!==0||sorted.copies!==0||!Array.isArray(sorted.objectSlots)||sorted.objectSlots.length!==4||!Array.isArray(sorted.objectSlotGroups)||sorted.objectSlotGroups.length!==4||!sorted.objectSlots.every(int))return null;
 const threshold=Math.max(1,Math.min(1800,Math.floor(budget*.018)));
 if(sorted.objectSlots[stamp.index]<threshold||sorted.objectSlotGroups[stamp.index]!==orig.group||sorted.objectSlots.some((n,i)=>i!==stamp.index&&(n!==0||sorted.objectSlotGroups[i]!==0)))return null;
 return Object.freeze({kind:orig.kind,key:'object/'+id+'/'+stamp.slot+'/'+stamp.pose+'/'+orig.sha});
}
