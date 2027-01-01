/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Audit 1: actual SPZ decoder/sorter in Node, no renderer. Run from splat with node tools/verify-production.cjs.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=process.argv[2]||path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),json=f=>JSON.parse(read('assets/'+f));
const room=json('manifest.json'),head=json('head-manifest.json'),obj=json('object-manifest.json');
const files=[...room.files,...obj.files,...head.files.map(f=>({...f,head:true}))].map(f=>({...f,layers:room.source_layers.map((l,i)=>({...l,id:i+1})).filter(l=>f.file===`v33-part-${l.part}-${l.group}.spz`).map(({id,count})=>({id,count})),normalFile:f.head?'maverick-head-normals.bin':null,windowBacking:f.synthetic==='window-light-backing',additive:f.group===3}));
let out=null,resolveLoad;
// Test-only execution adapter: same actual classic worker scripts and assertions,
// but avoid the VM global-proxy cost for millions of production points.
const c=globalThis;Object.assign(c,{fetch:async f=>new Response(fs.readFileSync(path.join(root,'assets',f))),postMessage:m=>{if(m.type==='progress')return;if(m.type==='data'||m.type==='error')resolveLoad(m);else out=m;}});
c.importScripts=(...files)=>files.forEach(f=>vm.runInThisContext(read(f.split('?')[0]),{filename:f}));vm.runInThisContext(read('worker.js'),{filename:'worker.js'});
const mask=[true,true,true,true,false,false,true,true,true,true];
const C=[-.65,-.55,1.45],unit=v=>{const d=Math.hypot(...v)||1;return v.map(x=>x/d);},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function view(radius,angle=0){const away=unit([Math.sin(angle),-Math.cos(angle),.10]),eye=C.map((x,i)=>x+radius*away[i]),forward=away.map(x=>-x),right=unit(cross(forward,[0,0,1])),up=unit(cross(right,forward));return {eye,forward,right,up,tanX:Math.tan(50*Math.PI/360)*16/9,tanY:Math.tan(50*Math.PI/360)};}
async function go(){const data=await new Promise(resolve=>{resolveLoad=resolve;c.onmessage({data:{type:'load',files}})});assert.equal(data.type,'data',data.error);assert.equal(data.n,files.reduce((n,f)=>n+f.count*(f.head?2:1),0));for(const a of ['positions','attr','sh'])assert.equal(data[a].length,data.n*4);console.log('Production decoder:',data.n,'points; all arrays match');let seq=0;
function sort(label,budget,sceneMix,geometry={},extra={}){out=null;const m={type:'sort',seq:++seq,...view(10.5),budget,mask,wideView:true,sceneMix,geometry,auditLayers:true,windowBacking:true,...extra};c.onmessage({data:m});assert.equal(out.type,'sort',out.error);assert.equal(out.seq,seq);assert.equal(out.visible,out.ids.length);assert(out.visible>0&&out.visible<=budget);assert(out.ids.every(id=>(id>>>31)?(id&131071)<116112:(id&0xffffff)<data.n));const slots=new Set(Array.from(out.ids).filter(id=>id>>>31).map(id=>(id>>>17)&2047));console.log(label,budget,'points',out.visible,'room',out.roomVisible,'head',out.headVisible,'objects',out.objectVisible,'repair',out.repairVisible,'lights',out.lightVisible,'pile slots',slots.size);return {result:out,slots};}
for(const budget of (process.env.PRODUCTION_BUDGET?[Number(process.env.PRODUCTION_BUDGET)]:[90000,240000,600000,1200000])){
 const backing=r=>Array.from(r.result.ids).filter(id=>!(id>>>31)&&(data.attr[(id&0xffffff)*4+3]&2048)!==0).length;
 const roomMix=[1,1,1,0],headMix=[1,0,1,1];
 const normal=sort('room',budget,roomMix);assert(normal.result.repairVisible>0);assert.equal(normal.result.lightVisible,8250);
 const dissolve=sort('room dissolve',budget,roomMix,{roomShape:1});assert.equal(dissolve.result.repairVisible,0);assert.equal(dissolve.result.lightVisible,0);
 const nebula=sort('room nebula',budget,roomMix,{},{celestial:[0,1,0,0]});assert.equal(nebula.result.repairVisible,0);assert.equal(nebula.result.lightVisible,0);
 const restored=sort('room restored',budget,roomMix);assert.equal(restored.result.lightVisible,8250);assert.deepEqual(restored.result.ids,normal.result.ids);assert(backing(normal)>0);assert.equal(backing(dissolve),0);assert.equal(backing(nebula),0);assert.equal(backing(restored),backing(normal));console.log('Window backing normal / dissolve / nebula / restored',budget,backing(normal),backing(dissolve),backing(nebula),backing(restored));
 sort('head',budget,headMix);sort('peel',budget,headMix,{peel:1.2,peelTarget:1.2,peelStyle:3});sort('portrait',budget,[1,1,.14,1],{roomShape:.2,headShape:0});
 const object=sort('object',budget,headMix,{},{objects:[{group:11,slot:9,opacity:1,matrix:[1,0,0,0,1,0,0,0,1],center:C,size:1}],objectHeadFade:1});assert(object.result.objectVisible>0);
 for(const angle of [0,Math.PI]){const cheese=sort('cheese '+angle,budget,headMix,{},{...view(3.35,angle),objects:[{group:13,slot:9,opacity:1,matrix:[1,0,0,0,1,0,0,0,1],center:C,size:1.64}],objectHeadFade:1});assert(cheese.result.objectVisible>0);assert.equal(cheese.result.objectSlotGroups[0],13);if(budget>=90000)assert.equal(cheese.result.objectVisible,62082);}
 // Real front-facing formation framing: same 10.5 unit radius and tilted front axis as formationView at full strength.
 const full=sort('pile full',budget,headMix,{},{...view(10.5),wideView:false,pile:1,pileFill:1});const target={90000:0,240000:1290,600000:2048,1200000:2048}[budget];assert.equal(full.slots.size,target);
 const partial=sort('pile building',budget,headMix,{},{...view(7.2,.30),wideView:false,pile:.60,pileFill:.22});assert(partial.slots.size<=target);if(target>0)assert(partial.slots.size>0&&partial.slots.size<target);
 const spread=sort('pile dispersal',budget,headMix,{},{...view(12.3,-.30),wideView:false,pile:.80,pileFill:.60,pileSpread:.85});assert(spread.slots.size<=target);if(target>0)assert(spread.slots.size>=partial.slots.size);
 const retired=sort('pile retired',budget,headMix,{},{...view(3.4),wideView:false,pile:.001,pileFill:0});assert.equal(retired.slots.size,0);
 const mixed=sort('pile room gate',budget,[1,.004,1,1],{},{pile:1,pileFill:1});assert.equal(mixed.slots.size,0);
}
console.log('Production fixture sorts:',seq,'PASS');}
go().catch(e=>{console.error(e);process.exitCode=1;});
