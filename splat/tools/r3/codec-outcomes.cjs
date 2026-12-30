/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Actual extracted caller outcome gate; mock receipts only, not native rendering.
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const engine=join(__dirname,'../../engine');
const ss=readFileSync(join(engine,'review-next1-visual-test.js'),'utf8');
const a=ss.indexOf('export const codecStudyId=48;'),b=ss.indexOf('// Guided-only replacement',a);
assert(a>=0&&b>a);const envelope=ss.slice(a,b).replace(/\bexport /g,'');
let pass=0;
for(const file of ['review-next1-scene.js','review-next1-scene-palette1.js']){
 const scene=readFileSync(join(engine,file),'utf8');
 const fa=scene.indexOf('if(codecRequested){const planned=codecStudyFrame('),fb=scene.indexOf('if(reconId===',fa);
 const ga=scene.indexOf("if(reconstructionId(testState?.step)===codecStudyId&&!['source','history-pass']"),gb=scene.indexOf('drawLandmarkStudy(b,focal);',ga);
 assert(fa>=0&&fb>fa&&ga>=0&&gb>ga);const fallback=scene.slice(fa,fb),gate=scene.slice(ga,gb);
 const make=new Function(envelope+'\nreturn function(age,sourceOK,available,outcome=null){let testState={age,step:{codecStudy:48}},codecRequested=true,motionPostOutcome=outcome,frameDirty=false;const motionSourceCurrent=()=>sourceOK,reconstructionId=x=>x.codecStudy,$=()=>({}),effects={codecAvailable:()=>available,reset(){}},experimentalSourceFallback=()=>{};const post=()=>{'+fallback+'};const draw=()=>{'+gate+'return true};if(outcome===null)post();return {outcome:motionPostOutcome,advance:draw(),frameDirty,amount:codecStudyFrame(age).amount};};')();
 const cases=[[0,true,true,null,'source',true,false],[3,true,true,null,'source',true,false],[3.01,true,true,null,'blocked',false,true],[13,true,false,null,'blocked',false,false],[13,true,true,'seed','seed',false,true],[13,true,true,'history-hold','history-hold',false,true],[13,true,true,'history-pass','history-pass',true,false],[0,false,true,null,'blocked',false,true],[31,true,true,null,'source',true,false],[36,true,true,null,'source',true,false],[NaN,true,true,null,'blocked',false,true],[-1,true,true,null,'blocked',false,true]];
 for(const [age,src,avail,out,want,advance,dirty] of cases){const got=make(age,src,avail,out);assert.equal(got.outcome,want);assert.equal(got.advance,advance);assert.equal(got.frameDirty,dirty);pass++;}
 let age=3.05;for(const outcome of ['seed','history-hold','history-hold','history-pass']){if(make(age,true,true,outcome).advance)age+=.04;}assert(Math.abs(age-3.09)<1e-9);pass++;
}
assert.equal(pass,26);console.log({pass,native:'HOLD'});
