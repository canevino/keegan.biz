/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Actual extracted first target receipt predicate; synthetic current-owner controls only.
const assert=require('node:assert/strict'),{readFileSync}=require('node:fs'),{join}=require('node:path');
let count=0;
for(const file of ['scene.js','review-next1-scene.js','review-next1-scene-palette1.js']){
 const s=readFileSync(join(__dirname,'../../engine',file),'utf8'),a=s.indexOf('if(starterBridgeAge>0&&!openingBridgeProof&&frameCurrent()'),e=s.indexOf("mode:'submitted'};}",a)+"mode:'submitted'};}".length;
 assert(a>=0&&e>a);const part=s.slice(a,e);
 const f=new Function('ctx','let {starterBridgeAge,openingBridgeProof,now,frameTicket,masterPlan,openingSubject,budget,sceneMix,sortedSubjects,geometry,celestial,presentedFade,objectFrame,sceneEpoch}=ctx;const frameCurrent=()=>ctx.ok;'+part+';return openingBridgeProof;');
 const base={starterBridgeAge:.001,openingBridgeProof:null,now:1000,frameTicket:{at:900,seq:4},masterPlan:{opening:true,subject:'ball'},openingSubject:'ball',budget:100000,sceneMix:[1,0,1,1],sortedSubjects:{headPrimary:5,roomBase:0,objectSlots:[1800],objectSlotGroups:[11]},geometry:{roomShape:0},celestial:{amount:0},presentedFade:[.5],objectFrame:{slots:[{solo:true,group:11,opacity:.5,cloud:.1}]},sceneEpoch:2,ok:true};
 const cases=[[{},true],[{ok:false},false],[{frameTicket:{at:10000,seq:4}},false],[{now:10000},false],[{masterPlan:{opening:true,subject:'can'}},false],[{sortedSubjects:{headPrimary:1,roomBase:0,objectSlots:[2],objectSlotGroups:[11]}},false],[{sortedSubjects:{headPrimary:1,roomBase:0,objectSlots:[1800],objectSlotGroups:[12]}},false],[{presentedFade:[.1]},false],[{objectFrame:{slots:[{solo:true,group:11,opacity:.5,cloud:.5}]}},false],[{openingSubject:'room',masterPlan:{opening:true,subject:'room'},sceneMix:[1,.8,1,0],sortedSubjects:{roomBase:3}},true],[{openingSubject:'room',masterPlan:{opening:true,subject:'room'},sceneMix:[1,.8,1,0],sortedSubjects:{roomBase:0}},false],[{openingSubject:'abstract',masterPlan:{opening:true,subject:'abstract'},celestial:{amount:.4}},true]];
 for(const [p,w]of cases){assert.equal(!!f({...base,...p}),w);count++;}
}
assert.equal(count,36);console.log({controls:count,native:'HOLD'});
