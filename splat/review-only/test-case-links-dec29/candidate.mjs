/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
const once=(s,a,b)=>{if(typeof s!=='string'||s.split(a).length!==2)throw Error('Host anchor changed: '+a.slice(0,90));return s.replace(a,b);};
export function makeDeepLinkHost(host){
 let s=once(host,'import {planGuidedSubjectChange}',"import {resolveTestCase,locateTestCase} from './review-next1-test-case.js?v=testcase1';\nimport {planGuidedSubjectChange}");
 const code=`// Test URLs are resolved only after the existing successful unlock and startup.
function testCaseStatus(panelName,message){
 const parent=$(panelName+'Panel'),id='testCaseStatus-'+panelName;
 let node=$(id);
 if(!node){node=document.createElement('p');node.id=id;node.className='test-help';node.setAttribute('role','status');const head=parent.querySelector('.panelhead');if(head)head.after(node);else parent.prepend(node);}
 node.textContent=message;
}
function applyTestCaseAfterStart(){
 if(!test||!params.has('testCase'))return;
 const plan=resolveTestCase(params,{unlocked:test,pathname:location.pathname,solo:!!solo,roomStudy:!!roomStudy,face:activeFace.id},{selectTestSteps,testSubjectChoices});
 if(plan.kind==='none')return;
 if(plan.kind==='blocked'){panel('test');testCaseStatus('test',plan.message);return;}
 if(plan.kind==='selected'&&plan.mode==='audio'){panel('music');testCaseStatus('music',plan.title+' · '+plan.instructions);return;}
 function previewSubject(subject){
  simpleTestMode=true;$('testGuided').open=false;$('testAdvance').checked=false;$('testSequence').value='preview';
  populateTestSubjects();$('testSubject').value=subject;
  if($('testSubject').value!==subject)throw Error('Preview subject unavailable');
  startSimpleEffect('none');
 }
 function neutral(message){
  try{previewSubject('head');}catch(error){testRun=null;testState=null;console.warn('Test-link Preview unavailable',error);try{syncTestControls();}catch{}message='Preview is unavailable. No guided test was started.';}
  panel('test');testCaseStatus('test',message);
 }
 if(plan.kind!=='selected'){neutral(plan.message||'Test link unavailable. Showing Preview.');return;}
 try{
  if(plan.mode==='simple'||plan.mode==='watch'){
   previewSubject(plan.subject);
   const index=locateTestCase(plan,testSteps,'simple');
   if(index<0||testRun?.index!==index){neutral('This exact preview is unavailable. Showing Preview.');return;}
   if(plan.mode==='watch')$('testAdvanced').open=true;
  }else if(plan.mode==='guided'){
   simpleTestMode=false;$('testGuided').open=true;$('testAdvance').checked=plan.autoAdvance===true;
   $('testSequence').value=plan.category;
   if($('testSequence').value!==plan.category)throw Error('Test category unavailable');
   populateTestSubjects();
   const choices=testSubjectChoices(plan.category);
   if(choices.length){$('testSubject').value=plan.subject;if($('testSubject').value!==plan.subject)throw Error('Test subject unavailable');}
   startTestSequence();
   const index=locateTestCase(plan,testSteps,'raw');
   if(index<0){neutral('This exact test is unavailable. Showing Preview.');return;}
   seekTest(index);
   // Select the recipe, but hold its clock until the existing Replay or Play action.
   if(!paused)$('pauseEffects').onclick();
  }else{neutral('Unknown test link. Showing Preview.');return;}
  panel('test');testCaseStatus('test',plan.title+' · '+plan.instructions);
 }catch(error){console.warn('Test link unavailable',error);neutral('This test could not be selected. Showing Preview.');}
}
`;
 s=once(s,'function changeGuidedTestSubject(){',code+'function changeGuidedTestSubject(){');
 s=once(s,"gateControls(!sourceReady());panel(test?'test':silent?null:'music'); requestAnimationFrame(loop);","gateControls(!sourceReady());panel(test?'test':silent?null:'music'); if(test)applyTestCaseAfterStart(); requestAnimationFrame(loop);");
 return s;
}
