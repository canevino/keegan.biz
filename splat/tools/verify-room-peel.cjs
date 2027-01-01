/* SPDX-License-Identifier: AGPL-3.0-only */
// Decode all current room, prop and portrait files in the shipped worker.
// Run from splat with node tools/verify-room-peel.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const base='http://localhost/splat/',read=f=>fs.readFileSync(path.join(__dirname,'..',f));
let receive;
Object.assign(globalThis,{
 location:new URL('r1-worker.js?v=director1',base),onmessage:null,
 postMessage(m){if(['data','error','sort'].includes(m.type))receive(m)},
 fetch:async f=>new Response(read(new URL(f,base).pathname.slice('/splat/'.length))),
 importScripts(...files){for(const f of files)vm.runInThisContext(read(f.split('?')[0]).toString(),{filename:f})}
});
importScripts('r1-worker.js');
async function send(data){
 const result=await new Promise(resolve=>{receive=resolve;onmessage({data})});
 assert.notEqual(result.type,'error',result.error);
 return result;
}
async function run(){
 const {inventory,inspectIds}=await import('../engine/r1-presentation.js');
 const {verifyPeelProof}=await import('../engine/geometry-director.js');
 const {selectRoomManifest,V39,verifiedRoomFiles}=await import('../engine/review-next1-room-ab.js');
 const [room,legacy,props,j,k]=await Promise.all(['manifest-room-v39-main','manifest','object-manifest','head-j-manifest','head-k-manifest'].map(f=>SplatR1.read(f+'.json')));
 const plan=selectRoomManifest(room,{variant:'v39',sha256:V39,optional:[]},legacy);
 const files=verifiedRoomFiles(plan,base);
 for(const [source,head] of [[props,false],[j,true],[k,true]])for(const f of source.files){
  files.push({...f,file:new URL('assets/'+f.file+'?v='+f.sha256.slice(0,12),base).href,head,
   normalFile:f.normal?new URL('assets/'+f.normal.file+'?v='+f.normal.sha256.slice(0,16),base).href:null,
   windowBacking:false,additive:false,layers:[]});
 }
 const identity=SplatR1.identity(files,1,1,'v39',base);
 const data=await send({type:'load',variant:'v39',files,epoch:1,serial:1});
 assert.ok(SplatR1.verifyLoadReceipt(identity,data.receipt));
 const {maps}=inventory(identity);
 assert.equal(maps.length,2);
 const repairs=room.source_layers.filter(l=>l.group===3);
 assert.equal(repairs.length,40);
 const common={type:'sort',eye:[-.65,-4,1.45],right:[1,0,0],forward:[0,1,0],up:[0,0,1],
  tanX:1,tanY:.6,mask:[true,true,true,true,false,false,true,true,true,true],auditLayers:true};
 let seq=0;
 for(const budget of [90000,320000,640000,690000,1200000,2714302]){
  const m=await send({...common,seq:++seq,sceneMix:[1,1,1,0],wideView:true,windowBacking:true,budget});
  inspectIds(m,maps[0],{limit:budget});
  for(const l of room.source_layers){
   assert.ok(m.layerReport[l.id]>0,'Missing '+l.source);
   if(budget===2714302&&l.group===3)assert.equal(m.layerReport[l.id],l.count);
  }
  console.log(budget,'points, 144/144 layers, 40/40 repairs,',m.repairVisible,'backing splats');
 }
 // Face each wall with the foreground camera and frustum culling enabled.
 for(const [x,y] of [[0,-1],[1,0],[0,1],[-1,0]]){
  const m=await send({...common,eye:[-.65,-.65,1.5],forward:[x,y,0],right:[-y,x,0],
    seq:++seq,budget:320000,sceneMix:[1,1,1,0],wideView:false,windowBacking:true});
  inspectIds(m,maps[0],{limit:320000});
  assert.ok(m.repairVisible>10000&&m.roomVisible>100000);
  console.log('Wall direction',x,y,m.repairVisible,'backing splats');
 }
 const {createObjectDirector}=await import('../engine/objects.js');
 for(const [subject,group] of [['ball',11],['can',12],['cheese',13],['sponge',14]]){
  const director=createObjectDirector();
  for(const progress of [.18,.35,.55,.82]){
   const frame=director.update(.1,{plan:{family:'object',subject,id:1,variant:'cloud',progress,skyMode:0},
    allowed:true,prime:true,auto:true,mix:[1,0,1,1],pose:{offset:[0,0,0]}});
   const slot=frame.slots.find(s=>s.opacity>.1);
   assert.equal(slot.group,group);
   assert.equal(slot.sky>0,progress>.19&&progress<.82);
   const m=await send({...common,eye:[-.65,-7.35,1.45],budget:320000,seq:++seq,sceneMix:[1,0,1,1],
    objects:frame.slots,objectHeadFade:frame.headFade});
   inspectIds(m,maps[0],{limit:320000,props:{[slot.slot]:group}});
   assert(m.objectVisible>50000);
  }
 }
 console.log('Four props retained the source group and submitted points through sky expansion and return');
 for(const faceIndex of [0,1])for(const budget of [90000,320000,690000]){
  for(const peel of [.0005,.45,1.3,2,0]){
   const map=maps[faceIndex],p={peel,peelStyle:3,peelRelease:0,peelFade:0};
   const m=await send({...common,seq:++seq,faceIndex,budget,sceneMix:[1,0,1,1],geometry:p});
   const ticket={seq,limit:budget,peelTuple:p,copies:[],props:{}};
   inspectIds(m,map,ticket);
   assert.ok(verifyPeelProof(m,map,ticket),'Rejected reveal '+faceIndex+' / '+budget+' / '+peel);
   assert.ok(m.peelShellVisible>0);
   if(peel===0){assert.equal(m.peelBaseVisible,0);continue;}
   assert.ok(m.peelBaseVisible>0);
   const under=m.ids.findIndex(i=>i>=map.underStart&&i<map.underStart+map.underCount);
   assert.ok(under>=0);
   assert.equal(data.attr[4*m.ids[under]+3]&1024,1024);
   if(peel===2){
    if(budget>=320000)assert.equal(m.peelBaseVisible,maps[1-faceIndex].headCount);
    m.ids[under]=map.baseStart;
    assert.throws(()=>inspectIds(m,map,ticket),/Inactive face/);
    assert.equal(verifyPeelProof(m,map,ticket),false);
   }
  }
 }
 console.log('J → K and K → J lift, reveal, reseal and wrong-face rejection passed');
}
run().catch(e=>{console.error(e);process.exitCode=1});
