// SPDX-License-Identifier: AGPL-3.0-only
// Use as an in-memory source map on the guided review origin only.
import {createHash} from 'node:crypto';
import {candidate} from './candidate.mjs';
export const caller='engine/review-next1-scene.js';
export const renderer='engine/review-next1-ui2-effects-measured1.js';
const blob=s=>createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');

function captureMotionUpload(m){
 motionUpload=null;
 if(!test||!testRun||solo||roomStudy||simpleTestMode||cueLeaseTrace?.active||
    testState?.step?.codecStudy!==codecStudyId)return;
 if(sortPending||sortRestarting||sortDiscard||!worker||!idBuffer||
    !(m.ids instanceof Uint32Array)||m.ids.length!==visible||m.visible!==visible||
    !visible||m.seq!==sortSeq||gl.isContextLost()||gl.getError()!==gl.NO_ERROR)return;
 motionUpload={worker,sceneEpoch,idBuffer,visible,sortSeq,run:testRun,step:testState.step,face:activeFace.id};
}
function motionTicket(){
 const u=motionUpload;
 const eligible=!!(test&&testRun&&!simpleTestMode&&!solo&&!roomStudy&&!cueLeaseTrace?.active&&
   u&&u.worker===worker&&u.sceneEpoch===sceneEpoch&&u.idBuffer===idBuffer&&u.visible===visible&&
   u.sortSeq===sortSeq&&u.run===testRun&&u.step===testState?.step&&u.face===activeFace.id&&
   ready&&visible>0&&!failed&&!sortDiscard&&!sortRestarting&&!sortPending&&
   !subjectFx.active&&!fxWeights[17]&&!gl.isContextLost());
 return {eligible,frame:motionFrame,sortEpoch:motionEpoch,sortPending};
}
export function overlay(scene,effects,enabled=false){
 if(enabled!==true)return {[caller]:scene,[renderer]:effects};
 if(blob(scene)!=='221bc030cefcd1dc743a7e866d7b6df69b5f433c')throw Error('unexpected guided caller');
 const one=(a,b)=>{
  if(scene.split(a).length!==2)throw Error('ambiguous patch '+a);
  scene=scene.replace(a,()=>b);
 };
 one('function retireSort(){',`let motionUpload=null,motionEpoch=0,motionFrame=0;
${captureMotionUpload}
${motionTicket}
function retireSort(){motionUpload=null;motionEpoch++;`);
 one('if(cueLeaseTrace?.active)acceptCueLeaseUpload(m);',
     'captureMotionUpload(m);if(cueLeaseTrace?.active)acceptCueLeaseUpload(m);');
 one('function draw(now,b,bands,travelPulse){','function draw(now,b,bands,travelPulse){motionFrame++;');
 one('if(codecRequested&&codec?.amount>0){',`if(codecRequested&&codec?.amount>0){
 const ticket=motionTicket();
 if(!ticket.eligible){effects.reset();experimentalSourceFallback();return;}`);
 one('music?.trackEvent?.serial??null]);}finally','music?.trackEvent?.serial??null],ticket);}finally');
 one("'Predictive datamosh unavailable on this graphics context.';}if(reconId===",
     "'Predictive datamosh unavailable on this graphics context.';}if(codecRequested){effects.reset();experimentalSourceFallback();return;}if(reconId===");
 one("cv.addEventListener('webglcontextlost',e=>{",`window.addEventListener('pagehide',e=>{
  motionUpload=null;motionEpoch++;
  if(e.persisted)effects?.reset();else effects?.disposeMotion();
 });
 cv.addEventListener('webglcontextlost',e=>{effects?.disposeMotion();`);
 return {[caller]:scene,[renderer]:candidate(effects,true)};
}
