// SPDX-License-Identifier: AGPL-3.0-only
// Detached source transformation. No import, switch or URL in any shipped scene.
import {createHash} from 'node:crypto';
const pins=['9906c2ecd6af12b81e7537f0a98c1c324c470ec6','bb7e3860f315ed59eaadff8b136326df0a2f91be'];

export function createDrift(){
 let age=0,source=null;
 function clear(){age=0;source=null;}
 function advance(s){
  if(!s.allowed||!s.connected||s.jump||!(s.dt>0&&s.dt<=.2)||!s.source){
   clear();return;
  }
  if(source!==s.source){source=s.source;age=0;}
  age+=s.dt;
 }
 function uniform(base,limit,strength){
  if(!age||!(base>.004&&base<limit&&limit<=1&&strength>0&&strength<=1))return base;
  // Existing postFS reads m directly and folds .25*m into its registration.
  // Stay entirely inside the already executing branch and its control range.
  const wave=.5-.5*Math.asin(.96*Math.cos(age*2*Math.PI/7.4))/Math.asin(.96);
  const ramp=Math.min(1,age/1.2);
  return base+Math.min(limit-base,.20)*strength*ramp*ramp*(3-2*ramp)*(.035+.66*wave);
 }
 return {advance,uniform,clear};
}

function advanceRegistration(now,available,compositionDt,measured){
 const lease=opticalPhrasing.diagnostics();
 const allowed=masterAuto&&!!masterPlan&&masterMix.allowOpticalChange===true&&
  available&&ready&&!failed&&!paused&&!reduce&&!manualMode&&!test&&!testState&&!testRun&&
  !experimentActiveForDrift()&&!passage&&!passageRecovery&&!sceneState.changing&&
  !sourceWaiting&&!subjectFx.active&&!introActive&&visual?.name!=='Still'&&
  !document.hidden&&now>=blankRecoveryUntil&&cloudGuard.status()!=='recovery'&&
  $('glitchStyle').value==='auto'&&$('autoPhases').checked&&fxValue('glitchAmount')>0&&
  fxValue('colorDrift')>0&&!lease.pending&&lease.lead>=0&&opticalPhrasing.active(lease.lead)&&
  (masterMix.lead<0||masterMix.lead===lease.lead);
 const live=!silent&&['local','tab','mic','device'].includes(measured?.source)&&Number.isFinite(measured?.time)&&audibleFrame?.dt>0;
 registration.advance({allowed,connected:sourceReady()&&(silent||live),
  source:silent?'watch':measured?.source,dt:compositionDt,jump:!!audibleFrame?.jump});
}
function experimentActiveForDrift(){
 return !!(experimentalRun||studyPreview||roomStudy||plannedScoreMode||solo);
}
function driftUniform(){
 const opening=manualMode?1:openingBuild();
 return registration.uniform(glitchColorDrift*opening,
  fxValue('colorDrift')*($('gentle').checked?.45:1)*opening,fxValue('glitchAmount'));
}
export function overlay(src,optIn=false){
 if(optIn!==true)return src;
 if(!pins.includes(createHash('sha1').update('blob '+Buffer.byteLength(src)+'\0'+src).digest('hex')))throw Error('unexpected scene');
 function one(anchor,body){
  if(src.split(anchor).length!==2)throw Error(anchor);
  src=src.replace(anchor,()=>body);
 }
 one('function loop(now){',[createDrift,experimentActiveForDrift,advanceRegistration,driftUniform].join('\n')+
  '\nconst registration=createDrift();\nfunction loop(now){');
 one(' if(!connected){',' if(!connected){registration.clear();');
 one('if(document.hidden){lastFrame=now;', 'if(document.hidden){registration.clear();lastFrame=now;');
 one("document.addEventListener('visibilitychange',()=>{if(document.hidden){hiddenAt=", "document.addEventListener('visibilitychange',()=>{if(document.hidden){registration.clear();hiddenAt=");
 one('const b=basis(); if(ready) requestSort(now,b);','advanceRegistration(now,available,compositionDt,measured);const b=basis(); if(ready) requestSort(now,b);');
 one('colorDrift:glitchColorDrift*(manualMode?1:openingBuild())','colorDrift:driftUniform()');
 return src;
}
