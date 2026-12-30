/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Source-level regression test. Does not establish visual or GLSL/native acceptance.
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const {createHash}=require('node:crypto');
const baseline='05f24de6c63ad41ea668684a0d483dc570a57f30';
const root=execFileSync('git',['rev-parse','--show-toplevel'],{encoding:'utf8'}).trim();
const path='splat/engine/geometry-kernel.js';
const old=execFileSync('git',['show',baseline+':'+path],{cwd:root,encoding:'utf8'});
const source=readFileSync(join(root,path),'utf8');
const gitblob=s=>createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
assert.equal(gitblob(old),'c6a5d3ba34816c1b7bcc212452885b1435afaefe');
const get=src=>new Function(src+'\nreturn globalThis.SplatGeometry;')();
const a=get(old),b=get(source),l=[0,0,0],r=[0,0,0];let samples=0,changed=0;
for(let i=0;i<=40;i++)for(let j=0;j<=12;j++)for(let k=0;k<=40;k++)
for(const peel of [0,.3,1.12,2])for(let style=0;style<5;style++){
  const x=-1+i*.05,y=-.9+j*.15,z=-1.4+k*.07;
  a.peelPoint(x,y,z,peel,style,1,l);b.peelPoint(x,y,z,peel,style,1,r);
  const same=l.every((v,i)=>v===r[i]);samples++;
  assert(r.every(Number.isFinite));
  if(!same){changed++;assert(peel>0&&style===0&&a.peelWeight(x,y,z,peel)>0);}
}
assert.equal(samples,437060);assert.equal(changed,14888);
assert(source.includes('if(style==0.&&tail>0.)'));
assert(source.includes('tailStraight*cos(tailAngle)'));
console.log({samples,changed,unchanged:samples-changed,sourceBlob:gitblob(source),native:'HOLD'});
