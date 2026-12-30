/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Source model only: no browser pixels or native GPU acceptance.
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const source=readFileSync(join(__dirname,'../../engine/jersey-atlas.js'),'utf8');
const m=new Function(source.replace(/export function/g,'function')+'\nreturn {jerseyGrid,jerseyCell,jerseySample,jerseyComposite,jerseyPalette,makeJerseyAtlas};')();
let placements=0;
for(const w of [320,801,1920])for(const h of [240,653,1080])for(const pitch of [6,7.5,10]){
 const g=m.jerseyGrid(w,h,pitch);
 for(let j=-g.rows;j<=g.rows;j++)for(let i=-g.cols;i<=g.cols;i++){
  const c=m.jerseyCell(w,h,pitch,i,j),k=((j+g.rows)*g.nx+i+g.cols)*4;
  assert.deepEqual(Array.from(g.placement.subarray(k,k+4)),[c.left,c.top,c.variant,1]);placements++;
 }
}
for(const x of [[0,0,0,1],[0,0,0,0],[.1,.1,.1,.25]]){
 const z=m.jerseySample(Array(5).fill(x),[[0,0,0],[.2,.2,.2],[.5,.5,.5],[1,1,1]]);
 assert(x[3]===0?z.role===-1:z.role>=0);
}
const s=[.1,.1,.1,.5],y=[.2,.1,0,.5],bg=[0,1,0];
assert.deepEqual(m.jerseyComposite(s,y,bg,0),[.1,.6,.1,1]);
assert.deepEqual(m.jerseyComposite(s,y,bg,1),[.2,.6,0,1]);
for(const [w,h,p] of [[2**52,2**52,4],[16384,16384,4],[0,240,6],[100,100,Infinity]])assert.throws(()=>m.jerseyGrid(w,h,p));
let operations=0;const gradient={addColorStop(){operations++}};
const canvas=()=>({getContext:()=>new Proxy({},{get(_,p){return p==='createLinearGradient'?()=>gradient:()=>{operations++}},set(){operations++;return true}})});
for(const pitch of [6,7.5,10]){
 const a=m.makeJerseyAtlas(pitch,m.jerseyPalette(0),canvas);
 assert.equal(a.canvas.width,6*a.stride);assert.equal(a.canvas.height,6*a.stride);
}
console.log({placements,operations,allocationNegativeControls:4,native:'HOLD'});
