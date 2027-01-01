// SPDX-License-Identifier: AGPL-3.0-only
// Reconstruct roles from authenticated file order rather than aggregate worker claims.
export function inventory(load){
 const groups=new Uint8Array(load.total);const ranges=[];let at=0,headStart=-1,headCount=0;
 for(const r of load.rows){
  if(r.head){ranges.push({headStart:at,headCount:r.count,offset:headCount});headCount+=r.count;}
  groups.fill(r.head?20:r.windowBacking?21:r.group,at,at+r.count);at+=r.count;
 }
 if(at+headCount!==load.total)throw Error('Bad source ranges');
 groups.fill(22,at);
 const maps=ranges.map(row=>({groups,...row,baseStart:at+row.offset,paired:ranges.length>1}));
 if(maps.length===2)for(const [i,map] of maps.entries()){
  const other=maps[1-i];
  map.underStart=other.baseStart;map.underCount=other.headCount;
 }
 return {...(maps[0]||{groups,headStart,headCount}),maps};
}
export function inspectIds(m,map,ticket){
 if(!(m.ids instanceof Uint32Array)||m.visible!==m.ids.length||m.visible>ticket.limit||m.visible>map.groups.length)throw Error('Index length mismatch');
 const slots=[0,0,0,0],groups=[0,0,0,0];
 let primary=0,base=0,room=0,head=0,lights=0,repair=0,copies=0,objects=0;
 for(let j=0;j<m.visible;j++){
  const id=m.ids[j],slot=id>>>24,i=id&0xffffff;
  if(slot>=128){
   if((id&0x70000000)||(id&131071)>=map.headCount||!ticket.pile)throw Error('Pile address');
   copies++;head++;continue;
  }
  const g=map.groups[i];
  if(g===20||g===22){
   if(map.paired){
    const revealed=g===22&&ticket.peelTuple?.peel>.0001;
    const start=revealed?map.underStart:g===20?map.headStart:map.baseStart;
    if(i<start||i>=start+(revealed?map.underCount:map.headCount))throw Error('Inactive face range');
   }
   if(slot>8&&!(slot===16&&g===22)||slot>0&&slot<=8&&!ticket.copies[slot-1])throw Error('Head slot');
   head++;if(slot>0&&slot<=8)copies++;else if(slot===0&&g===20)primary++;
  }else if(g>=11&&g<=14){
   if(slot<9||slot>12||ticket.props[slot]!==g)throw Error('Object group');
   groups[slot-9]=g;slots[slot-9]++;objects++;
  }else{
   if(slot||g===undefined)throw Error('Room address');
   room++;if(g<=2)base++;if(g===3)repair++;if(g>=6&&g<=9)lights++;
  }
 }
 if(primary!==m.peelShellVisible||base!==m.baseRoomVisible||head!==m.headVisible||room!==m.roomVisible||lights!==m.lightVisible||repair!==m.repairVisible||copies!==m.copyVisible||objects!==m.objectVisible||
 slots.some((n,i)=>n!==m.objectSlots[i]||groups[i]!==m.objectSlotGroups[i]))throw Error('Sort inventory mismatch');
 return {headPrimary:primary,roomBase:base,head,room,lights,repair};
}
export function sameOwner(t,c){
 return !!t&&!!c.load&&t.load===c.load&&t.load.owner===c.worker&&t.load.epoch===c.epoch&&t.load.serial===c.serial&&
 t.generation===c.generation&&t.route===c.route&&t.plan===c.plan&&t.target===c.target&&t.run===c.run&&t.step===c.step&&t.index===c.index&&t.width===c.width&&t.height===c.height;
}
