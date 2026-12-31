/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Current actual JavaScript grading policy + numerical model of GLSL common gain.
// Does not compile GLSL or certify appearance of scans.
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'),{join}=require('node:path');
const root=process.argv[2]||join(__dirname,'../../engine');
let policies=0,checks=0,max=0;
for(const file of ['scene.js','review-next1-scene.js','review-next1-scene-palette1.js']){
 const s=readFileSync(join(root,file),'utf8');let i=s.indexOf('const step=testState?.step,source=step?.sourceInspection'),j=s.indexOf("gl.uniform1i(u(program,'sourceInspection')",i);assert(i>=0&&j>i);
 const f=new Function('ctx','const {testRun,testState,manualMode,introActive,solo,soloEntryAge,openingAge,INTRO_END}=ctx;const openingGradeClock={value:()=>ctx.clock};const $=id=>({value:id==="roomPalette"?ctx.palette:ctx.sequence});const easeSine=t=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,t)));'+s.slice(i,j)+'return neutralGrade;');
 const base={clock:1,testRun:null,testState:{step:{}},palette:'auto',sequence:'preview',manualMode:false,introActive:false,solo:{group:0},soloEntryAge:0,openingAge:0,INTRO_END:25};
 const cases=[[{testState:{step:{sourceInspection:true}}},0],[{testRun:{},testState:{step:{inspect:true,clean:true}}},1],[{testRun:{},testState:{step:{inspect:true,clean:true,lightOnly:true}}},0],[{testRun:{},palette:'natural'},0],[{introActive:true},1],[{clock:1},1],[{clock:.5},.5],[{clock:0},0],[{manualMode:true},0],[{palette:'amber'},0],[{palette:'natural'},1],[{solo:{group:14},clock:1},1],[{solo:{group:14},clock:0},0]];
 for(const [p,w] of cases){assert(Math.abs(f({...base,...p})-w)<1e-9);policies++;}
}
const pigment=(s,l,on)=>{const g=on?Math.min(1.18,Math.max(.55,Math.sqrt(Math.max(0,.2126*l[0]+.7152*l[1]+.0722*l[2])))):1;return s.map(x=>x*Math.min(g,1/Math.max(.000001,...s)));};
for(const s of [[.887,.43,.496],[1,1,0],[.05,.05,.05],[.2,.8,.3],[0,0,0],[.98,.6,.42],[.3,0,.9],[.9,.2,.05]])
for(const l of [[.1,.3,.5],[1,1,1],[2,.5,.2],[3,3,3],[0,0,0]])for(const on of [true,false]){
 const p=pigment(s,l,on);assert(p.every(x=>x>=0&&x<=1+1e-15));
 for(let i=0;i<3;i++)for(let j=0;j<3;j++){const e=Math.abs(p[i]*s[j]-p[j]*s[i]);max=Math.max(max,e);assert(e<1e-12);checks++;}
 if(!on)assert.deepEqual(p,s);
}
assert.equal(policies,39);assert.equal(checks,720);
console.log({policies,checks,maxHueProductError:max,native:'HOLD'});
