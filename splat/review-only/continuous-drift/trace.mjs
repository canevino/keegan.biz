// SPDX-License-Identifier: AGPL-3.0-only
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {spawnSync} from 'node:child_process';
import {overlay,createDrift} from './drift.mjs';
import {createOpticalPhrasing,effectProfiles,limitAutomaticEffects,capRenderedCost,compatibility} from '../../engine/review7-policy.js';
import {createEffectTransition} from '../../engine/continuity.js';
import {createCompositionDirector,createVisualTransport} from '../../engine/review-next1-auto1-composition-cuelease2.js';
const read=name=>fs.readFileSync(new URL('../../engine/'+name+'.js',import.meta.url),'utf8');
const scene=read('review-next1-scene');
for(const src of [scene,read('review-next1-scene-palette1')]){
 assert.equal(overlay(src),src);assert.throws(()=>overlay(src+' ',true));
 const code=overlay(src,true);
 const parse=spawnSync(process.execPath,['--input-type=module','--check'],{input:code});
 assert.equal(parse.status,0,String(parse.stderr));
 assert(code.includes('colorDrift:driftUniform()'));
}
const code=overlay(scene,true);
const hook=code.slice(code.indexOf('function createDrift()'),code.indexOf('function loop(now){'));
const all=[];
const probe=createDrift();
for(let i=0;i<100;i++)probe.advance({dt:1/24,source:'watch',allowed:true,connected:true});
for(const [base,limit,strength] of [[0,.24,.75],[.004,.24,1],[.24,.24,.75],[.03,0,.75],[.03,.24,0]])
 assert.equal(probe.uniform(base,limit,strength),base);
assert(probe.uniform(.03,.108,.75)<=.108);
const driftExpr=s=>s.match(/aspect:cv.width\/cv.height,colorDrift:(.*?),drive:/)[1];
const upload=scene.match(/for\(const \[k,v\] of Object.entries\(values\)\)gl.uniform1f\(u\(postProgram,k\),v\);/)[0];
const expression=new vm.Script('(()=>{const values={colorDrift:'+driftExpr(code)+'};'+upload+'return '+driftExpr(scene)+'})()');
for(const mode of ['quiet','silent','low','cross','reconnect','protections','director']){
 const natural=mode==='director';
 let seed=705,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const director=createCompositionDirector(rand),readClock=createVisualTransport();
 const lease=createOpticalPhrasing(),fade=createEffectTransition(),weights=new Float32Array(43);
 const controls={glitchAmount:.75,colorDrift:.24,glitchStyle:'auto',autoPhases:true,gentle:false};
 const c={opticalPhrasing:lease,masterAuto:true,ready:true,failed:false,paused:false,reduce:false,manualMode:false,
  test:false,testState:null,testRun:null,experimentalRun:null,studyPreview:null,roomStudy:null,simpleTestMode:true,
  plannedScoreMode:false,solo:null,passage:null,passageRecovery:null,sceneState:{changing:false},sourceWaiting:false,
  subjectFx:{active:false},introActive:false,visual:{name:'Portrait'},document:{hidden:false},blankRecoveryUntil:0,
  cloudGuard:{status:()=>''},$:id=>({value:controls[id],checked:controls[id]}),fxValue:id=>controls[id],
  openingBuild:()=>1,sourceReady:()=>!c.sourceWaiting,silent:mode==='silent',glitchColorDrift:.0108};
 vm.createContext(c);vm.runInContext(hook,c);
 const dt=1/24,ms=mode==='low'?72:16;
 let hits=0,eligible=0,run=0,max=0,drain=0,previous=.0108,excluded=0;
 let submitted;
 Object.assign(c,{gl:{uniform1f:(k,v)=>{assert.equal(k,'colorDrift');submitted=v}},postProgram:{},u:(_,k)=>k});
 const rows=[];
 for(let i=0;i<7200;i++){
  const t=i*dt,now=t*1000,q=t%60;
  const crossing=(mode==='cross'||natural)&&q>=28&&q<33;
  c.sceneState.changing=crossing;c.passage=mode==='cross'&&q>=42&&q<44;
  c.sourceWaiting=mode==='reconnect'&&q>=20&&q<23;
  if(mode==='protections'){
   c.paused=q<4;c.reduce=q>=4&&q<8;c.manualMode=q>=8&&q<12;
   controls.glitchStyle=q>=12&&q<16?'none':'auto';controls.glitchAmount=q>=16&&q<20?0:.75;
   c.testState=q>=20&&q<24?{step:{scene:'auto'}}:null;c.ready=!(q>=24&&q<27);
   c.passageRecovery=q>=27&&q<29;c.subjectFx.active=q>=29&&q<32;
   controls.colorDrift=q>=32&&q<35?0:.24;c.blankRecoveryUntil=q>=35&&q<37?now+1:0;
  }
  const measured=c.silent||c.sourceWaiting?null:{source:'local',time:t,serial:mode==='reconnect'?Math.floor((t+37)/60):1};
  const clock=c.audibleFrame=readClock(dt,measured,!c.paused&&!c.sourceWaiting);
  const available=c.ready&&!c.passageRecovery;
  const input={enabled:true,available,busy:crossing,settled:true,hardSettled:true,spatialReady:true,
    scene:'head',subjectVisibility:{head:1},canNavigate:true,maxCopies:2,story:{energy:.12},profile:{},
    track:'fixture',musicPresent:!c.silent,time:clock.time,jump:clock.jump,cloudReady:true};
  c.masterPlan=natural?director.update(clock.dt,input):{id:1};
  c.masterMix=natural?director.controls(clock.dt):{allowOpticalChange:true,lead:-1};
  const want=c.masterMix.lead>=0?c.masterMix.lead:mode==='cross'&&q>=26&&q<52?1:6;
  const targets=new Float32Array(43);targets[want]=.19;targets[0]=.06;
  if(mode==='low')for(let k=0;k<43;k++)if(k!==want)targets[k]=.12;
  limitAutomaticEffects(targets,ms);
  lease.update(targets,weights,clock.dt,{preferred:want,allowChange:!crossing&&!c.passage&&!c.paused&&!c.reduce&&c.masterMix.allowOpticalChange,drama:.3});
  const d=lease.diagnostics();
  if(d.pending){assert(targets.every(v=>v===0));drain++;}
  if(d.support.length)assert(compatibility(d.support[0],[d.lead])>=.70);
  weights.set(fade.update(targets,clock.dt,effectProfiles,!!c.passage));capRenderedCost(weights,ms);
  const prior=weights.slice();
  const allowed=!!c.masterPlan&&c.masterMix.allowOpticalChange&&!d.pending&&d.lead>=0&&
    (c.masterMix.lead<0||c.masterMix.lead===d.lead)&&!crossing&&!c.passage&&!clock.jump&&!c.sourceWaiting&&
    (mode!=='protections'||q>=37);
  c.advanceRegistration(now,available,clock.dt,measured);
  const base=expression.runInContext(c),out=submitted;
  assert(weights.reduce((sum,w,k)=>sum+w*effectProfiles[k].cost,0)<=(ms===72?1.4:3.2)+1e-5);
  assert.deepEqual(weights,prior);assert(out>=base&&out<=.24);
  if(!allowed){assert.equal(out,base,mode+' '+t);run=0;excluded++;}
  if(i%6===0){
   rows.push([allowed?1:0,out]);
   if(allowed){
    eligible++;
    if(Math.abs(out-previous)>=.0005){hits++;run=0;}else run+=.25;
    max=Math.max(max,run);
   }
   previous=out;
  }
 }
 const report={mode,eligible,hits,max,drain,excluded};
 assert(eligible>0&&hits/eligible>=.95&&max<=2);
 if(mode==='cross')assert(drain>0);
 console.error(mode,eligible,hits,max,drain,excluded);
 all.push({mode,rows,report});
}
console.log(JSON.stringify(all));
