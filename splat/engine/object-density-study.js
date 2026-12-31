/* Authenticated existing-source density comparison. SPDX-License-Identifier: AGPL-3.0-only */
export const DENSITY_PINS=Object.freeze({
 ball:Object.freeze({group:11,file:'soccer-ball.spz',count:198265,bytes:3390275,sha256:'560ee57b2f72fe5732efe127ed5f260d118197ec5298ea027cbbf5e4beeeade1'}),
 gira:Object.freeze({group:12,file:'gira-can.spz',count:134403,bytes:2334115,sha256:'d5a95c1f904f77d0090c5c0d87a5b3d13e81040f186232f75d5694abc84b5532'}),
 guinness:Object.freeze({group:12,file:'guinness-v02.spz',count:74582,bytes:1309072,sha256:'b68003750930151d1d63ae70d3f1b9afafb1fa9966f09216b02e0e60d73076a1'}),
 gansett:Object.freeze({group:12,file:'gansett-v10.spz',count:110790,bytes:1974470,sha256:'36805b20e160eb4bb4e47eacf02dbd3821636bdd042ebabc58c4af5ec4719f2b'})
});
const integer=x=>Number.isSafeInteger(x)&&x>=0,unit=x=>Number.isFinite(x)&&x>=0&&x<=1,present=x=>x!==undefined&&x!==null&&x!==false;
const same=(a,b)=>a&&b&&['slot','index','pose','group','id'].every(k=>a[k]===b[k]);
const fields=new Set(['name','scene','duration','inspect','fixedView','clean','sourceInspection','simpleObject','slotId','object']);
export function densityEnabled(params,test){return test===true&&typeof params?.getAll==='function'&&typeof params?.get==='function'&&params.getAll('objectDensityStudy').length===1&&params.get('objectDensityStudy')==='1';}
export function densitySourceId(step,solo){
 if(!step||step.scene!=='head'||step.inspect!==true||step.fixedView!==true||step.clean!==true||
 !['ball-portrait','can-portrait'].includes(step.object)||Object.keys(step).some(k=>!fields.has(k)&&present(step[k])))return null;
 if(solo?.placeholderFor)return null;
 const id=step.object==='ball-portrait'?'ball':solo?.slug||step.slotId||'gira',pin=DENSITY_PINS[id];
 if(!pin||step.object==='ball-portrait'&&step.slotId&&step.slotId!=='ball'||solo&&(solo.slug!==id||solo.file!==pin.file||solo.group!==pin.group)||step.slotId&&step.slotId!==id)return null;
 return id;
}
export function densityStamp(frame,id){
 const pin=DENSITY_PINS[id],slots=frame?.slots;
 if(!pin||!Array.isArray(slots)||slots.length!==4||!slots.every(s=>unit(s?.opacity)))return null;
 const active=slots.map((s,index)=>({s,index})).filter(x=>x.s.opacity>.002);
 if(active.length!==1)return null;
 const {s,index}=active[0];
 // Allow sort submission at nearly settled opacity; drawing needs fully intact.
 if(!integer(s.poseId)||s.slot!==9+index||s.group!==pin.group||s.opacity<.95||s.solo!==1||!unit(s.cloud)||s.cloud>=.002||s.room!==0||s.eye!==0||!Number.isFinite(s.twist)||Math.abs(s.twist)>=.002)return null;
 if(id==='ball'?s.slotId!=null&&s.slotId!=='ball':id==='gira'?s.slotId!=null&&s.slotId!=='gira':s.slotId!==id)return null;
 return Object.freeze({slot:s.slot,index,pose:s.poseId,group:s.group,id});
}
export function exactDensityRow(identity,id){
 const pin=DENSITY_PINS[id],rows=identity?.rows;
 if(!pin||!Array.isArray(rows))return false;
 const list=rows.filter(r=>r?.group===pin.group&&!r.head);
 return list.length===1&&Object.keys(pin).every(k=>list[0][k]===pin[k])&&list[0].head===false&&list[0].additive===false&&list[0].windowBacking===false;
}
export function densityGains({enabled=false,safe=false,step,solo,frame,ticket,identity,sorted,budget,visible,weights=[]}={}){
 const gains=[1,1,1,1],id=densitySourceId(step,solo),stamp=densityStamp(frame,id),pin=DENSITY_PINS[id];
 if(!enabled||!safe||!stamp||!pin||!same(stamp,ticket?.densityObject)||ticket.props?.[stamp.slot]!==stamp.group||!exactDensityRow(identity,id)||
 !integer(budget)||budget<1||!integer(visible)||visible<1||ticket.count!==visible||weights?.length!==43||!Array.from(weights).every(v=>Number.isFinite(v)&&v>=0&&v<=.002))return gains;
 const slot=frame.slots[stamp.index];
 if(slot.opacity<=.998||!unit(slot.color)||slot.color>.002||!unit(slot.glow)||slot.glow>.002)return gains;
 if(!sorted||sorted.head!==0||sorted.room!==0||sorted.copies!==0||!Array.isArray(sorted.objectSlots)||sorted.objectSlots.length!==4||!sorted.objectSlots.every(integer)||
 !Array.isArray(sorted.objectSlotGroups)||sorted.objectSlotGroups.length!==4||sorted.objects!==visible||sorted.objectSlots[stamp.index]!==visible||
 visible>pin.count||visible<Math.max(1,Math.min(1800,Math.floor(budget*.018)))||sorted.objectSlotGroups[stamp.index]!==pin.group||
 sorted.objectSlots.some((n,i)=>i!==stamp.index&&(n!==0||sorted.objectSlotGroups[i]!==0)))return gains;
 gains[stamp.index]=1.25;return gains;
}
// Dedicated legacy routes have a verified single source worker but not the R1
// owner protocol. Validate each submitted packed ID against the exact sole scan.
export function densityDedicatedIds(ids,stamp,id){
 const pin=DENSITY_PINS[id];if(!pin||!stamp||stamp.id!==id||!(ids instanceof Uint32Array)||ids.length<1||ids.length>pin.count)return false;
 const seen=new Uint8Array(pin.count);for(const v of ids){const row=v&0xffffff;if((v>>>24)!==stamp.slot||row>=pin.count||seen[row])return false;seen[row]=1;}
 return true;
}
