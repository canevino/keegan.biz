// Run with node tools/studies.mjs [optional shader output directory]
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {vs,fs,subjectFS,postVS} from '../engine/shaders.js';
import {preview} from '../engine/studies.js';
const gl={getParameter:()=>256};
assert.equal(preview(gl,null,vs,subjectFS),null);
for(const name of ['bleed','etch','branch']){
  assert.equal(preview({getParameter:()=>1},name,vs,subjectFS),null);
  const p=preview(gl,name,vs,subjectFS);
  assert.equal(p.step(null,false),null);
  const global=new Float32Array(43);
  let peak=0, quiet=0;
  for(let i=0;i<140;i++){
    const state=p.step({id:1,progress:i/100},true,global);
    if(!state){quiet++;continue;}
    assert.equal(state.global,global);
    assert.equal(state.temporal,name==='bleed');
    assert(state.amount>=0 && state.amount<=1);
    peak=Math.max(peak,state.amount);
  }
  assert(peak>.999 && quiet>=49);
  assert.equal(p.step({id:2,progress:.3},false,global),null);
  assert.equal(p.step({id:2,progress:.4},true,global),null);
  assert(p.step({id:3,progress:.3},true,global));
  if(process.argv[2]){
    const base=process.argv[2]+'/'+name;
    writeFileSync(base+'.vert',name==='bleed'?postVS:p.vs);
    writeFileSync(base+'.frag',name==='bleed'?p.subjectFS:fs);
  }
  console.log(name,peak,quiet);
}
