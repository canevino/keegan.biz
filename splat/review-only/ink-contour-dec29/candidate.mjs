/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
import {contourFSBody} from './contour.mjs';
const once=(s,a,b)=>{if(typeof s!=='string'||s.split(a).length!==2)throw Error('Source anchor changed: '+a.slice(0,100));return s.replace(a,b);};
export function makeContourCandidate(effect,host){
 let e=once(effect,'const inkCutoutFS=header+', 'const inkContourFS=header+'+JSON.stringify(contourFSBody)+';\nconst inkCutoutFS=header+');
 e=once(e,'let inkCutoutFailed=false;','let inkCutoutFailed=false,inkContourFailed=false;');
 e=once(e,'function inkCutoutAvailable(plate=false){return plate?!printPlateFailed:!inkCutoutFailed;}','function inkCutoutAvailable(plate=false,contour=false){return contour?!plate&&!inkContourFailed:plate?!printPlateFailed:!inkCutoutFailed;}');
 e=once(e,'function renderInkCutout(tex,coverage,amount,age,plate=false){',`function renderInkCutout(tex,coverage,amount,age,plate=false,contour=false){
 if(contour){
  if(plate||inkContourFailed||!tex||!coverage||!Number.isFinite(amount)||amount<=0||!Number.isFinite(age))return false;
  if(!programs.inkContour){try{programs.inkContour=link(vs,inkContourFS);}catch(error){inkContourFailed=true;console.warn('Separated contours unavailable',error);return false;}}
  run('inkContour',tex,null,[w,h],{inkAmount:Math.min(1,amount)},{coverageTex:coverage});return true;
 }`);
 const start='import {installAudioTimingTrace}';
 let h=once(host,start,"import {captureContourReceipt,contourReceiptFresh} from './ink-contour.mjs';\nlet contourReceipt=null;\n"+start);
 const policy=`function contourRequested(step=testState?.step){
 const q=params.getAll('inkContour');
 return q.length===1&&q[0]==='1'&&test&&!simpleTestMode&&!solo&&!roomStudy&&!experimentalRun&&location.pathname==='/splat/review-next1/'&&activeFace.id==='j'&&step?.inkCutoutStudy===inkCutoutStudyId&&step.scene==='head'&&step.clean===true&&step.fixedView===true&&step.object==null&&step.printPlate==null;
}
function contourState(){
 return {worker,buffer:idBuffer,step:testState?.step,run:testRun,epoch:sceneEpoch,seq:sortSeq,visible,files:geometryFiles,scene:sceneTarget?.tex,coverage:headContributionTarget?.tex,pending:sortPending,discard:sortDiscard,restarting:sortRestarting,contextLost:!gl||gl.isContextLost(),validTargets:!!(sceneTarget?.tex&&headContributionTarget?.tex)};
}
function contourReady(){
 return contourRequested()&&contourReceiptFresh(contourReceipt,contourState())&&sceneMix[1]<=.003&&sceneMix[3]>.98&&geometry.mode==='still'&&geometry.headShape<.001&&presentedPeel<.001&&presentedFade.every(x=>x<.001)&&!passageRecovery&&!dragging&&!testCameraOverride;
}
`;
 h=once(h,'function sourceReconstructionEligible(id){',policy+'function sourceReconstructionEligible(id){');
 h=once(h,'function retireSort(){','function retireSort(){contourReceipt=null;');
 h=once(h,"if(!testState?.step.eyeStudy)uploadIds(m.ids);if(roomStudy?.signal==='tv')",`if(!testState?.step.eyeStudy)uploadIds(m.ids);contourReceipt=null;if(contourRequested()&&gl.getError()===gl.NO_ERROR&&!gl.isContextLost())contourReceipt=captureContourReceipt(m,geometryFiles,contourState(),true);if(roomStudy?.signal==='tv')`);
 h=once(h,'if(state.entry){\n if(experimentalRun)','if(state.entry){\n contourReceipt=null;if(contourRequested(step))sortDirty=true;\n if(experimentalRun)');
 h=once(h,'effects?.inkCutoutAvailable?.(step.printPlate===true)!==true','effects?.inkCutoutAvailable?.(step.printPlate===true,contourRequested(step))!==true');
 h=once(h,'function inkCutoutFrame(){return !simpleTestMode&&testRun&&sourceReconstructionEligible(inkCutoutStudyId)?','function inkCutoutFrame(){return !simpleTestMode&&testRun&&sourceReconstructionEligible(inkCutoutStudyId)&&(!contourRequested()||contourReady())?');
 h=once(h,"if(reconId===inkCutoutStudyId&&inkFrame?.amount>0&&!simpleTestMode){","if(contourRequested()&&inkFrame?.amount>0&&(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)){contourReceipt=null;inkFrame=null;}if(reconId===inkCutoutStudyId&&inkFrame?.amount>0&&!simpleTestMode){");
 h=once(h,'effects.renderInkCutout(sceneTarget.tex,headContributionTarget.tex,inkFrame.amount,inkFrame.age,testState?.step.printPlate===true)','effects.renderInkCutout(sceneTarget.tex,headContributionTarget.tex,inkFrame.amount,inkFrame.age,testState?.step.printPlate===true,contourRequested())');
 // On failure, the existing non-zero reconstruction owner disables normal FX and blits original scene.
 h=once(h,"if(effects.inkCutoutAvailable(testState?.step.printPlate===true)===false)$('testProgress').textContent=testState?.step.printPlate===true?", "if(effects.inkCutoutAvailable(testState?.step.printPlate===true,contourRequested())===false)$('testProgress').textContent=contourRequested()?'Separated contours unavailable on this graphics context.':testState?.step.printPlate===true?");
 return {effect:e,host:h};
}
