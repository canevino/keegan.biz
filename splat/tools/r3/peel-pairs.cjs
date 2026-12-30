/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Actual kernel/controller pairing helper, restricted model fixture. No native claim.
const assert=require('node:assert/strict'),{readFileSync}=require('node:fs'),{join}=require('node:path');
const read=n=>readFileSync(join(__dirname,'../../engine',n),'utf8');
const s=read('sorter.js'),d=read('geometry-director.js');
const p0=s.indexOf('function peelPairProof'),p1=s.indexOf('function sort(m)'),q0=d.indexOf('export const peelNeutral='),q1=d.indexOf('export function createPeelMotion',q0);
assert(p0>=0&&p1>p0&&q0>=0&&q1>q0);
const proof=new Function(s.slice(p0,p1)+'\nreturn peelPairProof;')();
const api=new Function(d.slice(q0,q1).replace(/\bexport /g,'')+'\nreturn {peelNeutral,peelRequest,verifyPeelProof};')();
const K=new Function(read('geometry-kernel.js')+'\nreturn globalThis.SplatGeometry;')();
const pos=new Float32Array(11*4),h=Uint32Array.from([2,3,4]),b=Uint32Array.from([8,9,10]),groups=new Uint8Array(11);
groups.fill(20,2,5);groups.fill(22,8);for(let j=0;j<3;j++){pos.set([-.65,-1,1.45+[0,.7,1][j],.02],(j+2)*4);pos.set(pos.slice((j+2)*4,(j+3)*4),(j+8)*4);}
const p={peel:1.8,peelStyle:0,peelRelease:0,peelFade:0},ticket={seq:7,peelTuple:p},map={groups,headCount:3,headStart:2};
const mk=ids=>{const a=Uint32Array.from(ids);return {seq:7,ids:a,peelProof:proof(a,h,b,pos,1.8,K.peelWeight)};};
let n=0;for(const [ids,want] of [[[2,3,4,8,9,10],true],[[2,3,4,8,10],false],[[2,3,4,8,9,9],false],[[2,3,4,8,9,10|(1<<24)],false],[[2,3,4,8,9,10|(16<<24)],false],[[3|(1<<24),9|(1<<24)],false],[[2,3,4,8,9,10,3|(1<<24),9|(1<<24)],true]]){assert.equal(api.verifyPeelProof(mk(ids),map,ticket),want);n++;}
const m=mk([2,3,4,8,9,10]);assert(!api.verifyPeelProof({...m,seq:6},map,ticket));assert(!api.verifyPeelProof(m,map,{seq:7}));assert(!api.verifyPeelProof(m,map,{seq:7,peelTuple:{peel:0,peelStyle:0,peelRelease:0,peelFade:.1}}));n+=3;
let z={peel:1.8,peelStyle:2,peelRelease:1,peelFade:.88},count=0;
while(z.peel&&count<500){z=api.peelRequest(z,{peel:1.8,peelStyle:0,peelRelease:0,peelFade:0},.016);count++;assert.equal(z.peelStyle,2);}
assert.deepEqual([z.peel,z.peelRelease,z.peelFade],[0,0,0]);assert.equal(count,84);assert.equal(api.peelRequest(z,{peel:1.8,peelStyle:0,peelRelease:0,peelFade:0},.016).peel,0.0216);
console.log({controls:n,closeSteps:count,native:'HOLD'});
