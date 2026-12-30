/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
/* Actual pinned V39 manifest and source-selection checks. Native appearance HOLD. */
const assert=require('node:assert/strict'),{readFileSync}=require('node:fs'),{join}=require('node:path'),{createHash}=require('node:crypto');
const root=join(__dirname,'../..'),bytes=readFileSync(join(root,'assets/manifest-room-v39-main.json'));
const V39='8da1b8c8a18795dbc163ed5d18cedf22618adc0f81e52e8ab08b8c08b505ce64';
assert.equal(createHash('sha256').update(bytes).digest('hex'),V39);
const manifest=JSON.parse(bytes),layers=manifest.source_layers;assert.equal(layers.length,144);assert.equal(manifest.files.length,19);assert.equal(manifest.files.reduce((a,b)=>a+b.count,0),2714302);
const room=readFileSync(join(root,'engine/review-next1-room-ab.js'),'utf8'),scene=readFileSync(join(root,'engine/review-next1-scene.js'),'utf8');
const f=new Function('V39',room.slice(room.indexOf('export function roomCandidateSelection(')).replace('export function','function')+'\nreturn roomCandidateSelection;')(V39);
const baseline='test&testCase=curated&roomCandidate=v39&budget=700000';let n=0;
for(const [x,path,auth,solo,w] of [[baseline,'/splat/review-next1/',true,false,true],[baseline.replace('700000','1200000'),'/splat/review-next1/',true,false,true],[baseline+'&face=j','/splat/review-next1/',true,false,true],[baseline,'/splat/',true,false,false],[baseline,'/splat/review-next1/',false,false,false],[baseline,'/splat/review-next1/',true,true,false],[baseline+'&roomStudy=v39','/splat/review-next1/',true,false,false],[baseline+'&roomCandidate=v39','/splat/review-next1/',true,false,false],[baseline+'&testCase=curated','/splat/review-next1/',true,false,false],[baseline+'&face=k','/splat/review-next1/',true,false,false],[baseline.replace('700000','1000000'),'/splat/review-next1/',true,false,false],[baseline+'&budget=700000','/splat/review-next1/',true,false,false],[baseline+'&test','/splat/review-next1/',true,false,false],[baseline.replace('testCase=curated','testCase=preview'),'/splat/review-next1/',true,false,false],[baseline+'&feather=1','/splat/review-next1/',true,false,false]]){let ok=false;try{ok=f(new URLSearchParams(x),{pathname:path},auth,solo)?.variant==='v39';}catch{}assert.equal(ok,w);n++;}
assert.equal(f(new URLSearchParams('test&testCase=curated'),{pathname:'/splat/review-next1/'},true,false),null);n++;
const l0=scene.indexOf('function candidateLayerCounts('),l1=scene.indexOf('function uploadSort(m)',l0);const audit=new Function(scene.slice(l0,l1)+'\nreturn candidateLayerCounts;')();
const report=new Uint32Array(145);for(const l of layers)report[l.id]=l.count;
const counts={roomBase:layers.filter(l=>l.group<=2).reduce((s,l)=>s+l.count,0),repair:layers.filter(l=>l.group===3).reduce((s,l)=>s+l.count,0)};
assert.deepEqual(counts,{roomBase:2276283,repair:427785});assert(audit(report,layers,counts));assert(audit(new Uint32Array(145),layers,{roomBase:0,repair:0}));
const wrong=new Uint32Array(report);wrong[7]++;assert(!audit(wrong,layers,counts));assert(!audit(report,layers,{...counts,roomBase:counts.roomBase-1}));assert(!audit(report,layers.slice(1),counts));const dup=layers.map(x=>({...x}));dup[1].id=dup[0].id;assert(!audit(report,dup,counts));assert(!audit(new Uint32Array(144),layers,counts));assert(!audit(Array.from(report),layers,counts));const reserved=new Uint32Array(report);reserved[0]=1;assert(!audit(reserved,layers,counts));assert(!audit(report,layers.map((l,i)=>i?l:{...l,group:4}),counts));
console.log({selector:n,layerControls:10,counts,native:'HOLD'});
