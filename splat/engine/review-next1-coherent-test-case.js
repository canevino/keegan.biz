/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Explicit links to existing recipes. No URL-provided index, path, audio source or arbitrary command.
const row=(name,scene,duration,more)=>({name,scene,duration,...more});
const preview=(name,object)=>row(name,'head',30,{inspect:true,...(object?{object}:{}),clean:true,fixedView:true,sourceInspection:false});
const light=(name,roomLight)=>row(name,'room',25,{roomLight,lightOnly:true,clean:true,inspect:true});
const firstLights=[light('Room / Low practical / bookshelf',0),light('Room / Window wash',1),light('Room / Side lamps',2),light('Room / Window silhouette',3)];
const cases=Object.freeze({
 'fine-jersey':{mode:'guided',category:'effects',subject:'head',expected:row('Knit reconstruction','head',32,{inspect:true,stitchEffect:44,clean:true,fixedView:true}),autoAdvance:false,title:'Fine counted Jersey',instructions:'32 seconds. Replay or Play. Look for the face rebuilt with small counted knit loops in four to six yarn colors, then clean recovery.'},
 'serpent-facing':{mode:'guided',category:'geometry',subject:'head',expected:row('Serpent / five to nine heads / recovery','head',56,{ensemble:'serpentStudy',clean:true,inspect:true}),autoAdvance:false,title:'Forward-facing serpent',instructions:'56 seconds. Replay or Play. The faces should follow the curve in its forward direction, not turn backward.'},
 'paper-peel':{mode:'guided',category:'geometry',subject:'head',expected:row('Detached drifting facial sheet','head',36,{mode:8,fullPeel:true,peelStyle:2,vanishPeel:true}),autoAdvance:false,title:'Facial mask removal',instructions:'36 seconds. Replay or Play. Look for one face-shaped mask lifting away, the matte face beneath, and a clean return.'},
 'particle-recovery':{mode:'guided',category:'abstraction',subject:'head',expected:row('Cloud / full recovery','head',28,{cloud:true}),autoAdvance:false,title:'Particle recovery',instructions:'28 seconds. Replay or Play. Face should disperse once, hold, then recover once without a reverse jump.'},
 'coherent-datamosh':{mode:'guided',category:'effects',subject:'head',expected:row('datamosh','head',22,{inspect:true,fx:17,clean:true,fixedView:true}),autoAdvance:false,title:'Coherent motion study',instructions:'22 seconds. Replay or Play. Gently drag the face sideways; compare stale motion along the moving face with the clean edges. Pause or stop to reset.'},
 'datamosh':{mode:'guided',category:'effects',subject:'head',expected:row('Datamosh / predictive macroblock loss','head',36,{inspect:true,codecStudy:48,clean:true,fixedView:false}),autoAdvance:false,title:'Datamosh / predictive macroblock loss',instructions:'36 seconds. Replay or Play to start. Expect moving stale rectangular blocks, then clean recovery.'},
 'pupil-window':{mode:'guided',category:'crossings',subject:'head',expected:row('Left pupil / left window / room only','head',110,{passage:'window',side:-1,clean:true}),autoAdvance:false,title:'Left pupil / left window / room only',instructions:'110 seconds. Replay or Play to start. Expect one coherent crossing into a stable room.'},
 'window-pupil':{mode:'guided',category:'crossings',subject:'head',expected:row('Left window / left pupil / FACE J','room',120,{passage:'windowReverse',side:-1,clean:true}),autoAdvance:false,title:'Left window / left pupil / FACE J',instructions:'120 seconds. Replay or Play to start. Expect one coherent reverse crossing to the face.'},
 'lighting-room':{mode:'guided',category:'lighting',subject:'room',expected:firstLights[0],nextExpected:firstLights,autoAdvance:true,title:'Room lighting sequence',instructions:'Replay or Play to start. Observe 90 seconds across practical, window and side lights; auto advance is on.'},
 'watch-auto':{mode:'watch',category:'preview',subject:'head',expected:preview('FACE J'),autoAdvance:false,title:'Automatic playback',instructions:'Stop test to resume automatic playback, then pause and play. Check that playback resumes without a reset.'},
 'audio':{mode:'audio',title:'Local audio test',instructions:'Choose files to select your own recording. Listen for 30–60 seconds, then pause/restart and use Watch without audio. No file was selected automatically.'},
 'face-j':{mode:'simple',category:'preview',subject:'head',expected:preview('FACE J'),autoAdvance:false,title:'FACE J preview',instructions:'The unmodified face preview is selected.'},
 'ball':{mode:'simple',category:'preview',subject:'ball',expected:preview('Soccer ball','ball-portrait'),autoAdvance:false,title:'Soccer ball preview',instructions:'The soccer ball preview is selected. Wait for the object, not the face.'},
 'gira':{mode:'simple',category:'preview',subject:'can',expected:preview('Gira can','can-portrait'),autoAdvance:false,title:'Gira can preview',instructions:'The Gira can preview is selected. Wait for the object, not the face.'}
});
const rootPaths=new Set(['/splat/review-next1/','/splat/review-next1/index.html','/splat/review-next1/palette/','/splat/review-next1/palette/index.html']);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const forbidden=['roomStudy','roomMotion','roomSignal','feather','study','audioTrace','cueLeaseTrace','scoreSeed'];
export const testCaseKeys=Object.freeze(Object.keys(cases));
function sameRow(a,b,mode){
 if(!a||!b||typeof a!=='object'||Array.isArray(a))return false;
 const keys=Object.keys(a);
 // Simple-object presentation marker is added by existing renderer after raw registry selection.
 if(mode==='simple'){
  if(b.object&&a.simpleObject!==true)return false;
  if(!b.object&&own(a,'simpleObject'))return false;
  if(own(a,'simplePreview'))return false;
 }
 const clean=Object.fromEntries(keys.filter(k=>!(mode==='simple'&&k==='simpleObject')).sort().map(k=>[k,a[k]]));
 const expect=Object.fromEntries(Object.keys(b).sort().map(k=>[k,b[k]]));
 return JSON.stringify(clean)===JSON.stringify(expect);
}
function matchUnique(rows,spec,mode='raw'){
 if(!Array.isArray(rows))return -1;
 const hits=[];for(let i=0;i<rows.length;i++)if(sameRow(rows[i],spec.expected,mode))hits.push(i);
 if(hits.length!==1)return -1;
 const index=hits[0];
 if(spec.nextExpected&&!spec.nextExpected.every((r,i)=>sameRow(rows[index+i],r,mode)))return -1;
 return index;
}
export function locateTestCase(plan,rows,mode='raw'){
 if(!plan||plan.kind!=='selected'||!own(cases,plan.key)||plan.mode==='audio')return -1;
 return matchUnique(rows,cases[plan.key],mode);
}
export function resolveTestCase(params,scope,registry){
 if(!params||typeof params.getAll!=='function'||typeof params.has!=='function')return {kind:'none'};
 const values=params.getAll('testCase');if(!values.length)return {kind:'none'};
 const blocked=message=>({kind:'blocked',message}),neutral=message=>({kind:'neutral',message});
 if(!scope||scope.unlocked!==true)return blocked('Testing must be unlocked first.');
 if(!rootPaths.has(scope.pathname)||scope.solo||scope.roomStudy)return blocked('This test link is for the regular Advanced testing page. The current route is unchanged.');
 if(forbidden.some(k=>params.has(k)))return neutral('This test link cannot be combined with the special study or trace. Showing Preview.');
 if(values.length!==1||!own(cases,values[0]))return neutral('Unknown test link. Showing Preview.');
 const key=values[0],spec=cases[key];
 if(key==='coherent-datamosh'&&(params.getAll('coherentMoshStudy').length!==1||params.get('coherentMoshStudy')!=='1'||!['/splat/review-next1/','/splat/review-next1/index.html'].includes(scope.pathname)||Array.from(params.keys()).some(k=>!['test','testCase','coherentMoshStudy'].includes(k))))return neutral('Coherent motion study requires its explicit Advanced link. Showing Preview.');
 if(key==='fine-jersey'&&(params.getAll('fineJerseyStudy').length!==1||params.get('fineJerseyStudy')!=='1'||!['/splat/review-next1/','/splat/review-next1/index.html'].includes(scope.pathname)))return neutral('Fine Jersey study requires its explicit Advanced link. Showing Preview.');
 if(key==='serpent-facing'&&(params.getAll('serpentFacing').length!==1||params.get('serpentFacing')!=='1'||!['/splat/review-next1/','/splat/review-next1/index.html'].includes(scope.pathname)))return neutral('Serpent facing study requires its explicit Advanced link. Showing Preview.');
 if(key==='paper-peel'&&(params.getAll('paperPeelStudy').length!==1||params.get('paperPeelStudy')!=='1'||!['/splat/review-next1/','/splat/review-next1/index.html'].includes(scope.pathname)))return neutral('Wallpaper study requires its explicit Advanced link. Showing Preview.');
 if(scope.face!=='j')return neutral('This test link requires FACE J. Showing Preview.');
 if(spec.mode!=='audio'){
  try{
   const choices=registry.testSubjectChoices(spec.category);
   if(!Array.isArray(choices)||choices.length&& !choices.some(r=>r[0]===spec.subject))return neutral('This test subject is unavailable. Showing Preview.');
   if(matchUnique(registry.selectTestSteps(spec.category,spec.subject),spec)<0)return neutral('This exact test is unavailable in this build. Showing Preview.');
  }catch{return neutral('This exact test is unavailable in this build. Showing Preview.');}
 }
 return Object.freeze({kind:'selected',key,mode:spec.mode,category:spec.category,subject:spec.subject,autoAdvance:!!spec.autoAdvance,title:spec.title,instructions:spec.instructions});
}
