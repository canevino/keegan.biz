/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
function lockedSource(name,expected){
 const b=readFileSync(new URL('../../engine/'+name,import.meta.url));
 const sha=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
 if(sha!==expected)throw Error('Registry source changed: '+name);
 return b.toString('utf8');
}
const lighting=lockedSource('lighting.js','8394af55c28e745b71b6cfac870239a9b6a71289');
const policy=lockedSource('review7-policy.js','8762fa1503a9f593faa6bc6e37f1cf40160bbfba');
const source=lockedSource('review-next1-visual-test.js','66cc4ce6d1b2fc4f183f3615cdad41a19bc978ea');
const stripExports=s=>s.replace(/^export /gm,'');
const imports=source.match(/^import .*;$/gm)||[];
if(imports.length!==2 ||
  !imports[0].startsWith('import {roomLooks,portraitLooks}') ||
  !imports[1].startsWith('import {effectProfiles}'))throw Error('Registry imports changed.');
const {roomLooks,portraitLooks}=new Function(stripExports(lighting)+'\nreturn {roomLooks,portraitLooks};')();
const {effectProfiles}=new Function(stripExports(policy)+'\nreturn {effectProfiles};')();
const body=stripExports(source.replace(/^import .*;\n/gm,''));
const api=new Function('roomLooks','portraitLooks','effectProfiles',body+'\nreturn {selectTestSteps,testSubjectChoices,createVisualTest};')(roomLooks,portraitLooks,effectProfiles);
const registry=Object.fromEntries(api.testSubjectChoices('effects').map(([s])=>[s,api.selectTestSteps('effects',s)]));

function runHandlerChecks(api,helper,handler,populate){
const {selectTestSteps,testSubjectChoices,createVisualTest}=api;
const {guidedEffectKey:key,planGuidedSubjectChange}=helper;
const run=new Function('api','planGuidedSubjectChange',`
const {selectTestSteps,testSubjectChoices,createVisualTest}=api;
return (cfg)=>{
 let {simpleTestMode=false,roomStudy=false,solo=null,source,target,category='effects',index=0,withoutRun=false}=cfg;
 let rememberedSimpleEffect='test effect',rememberedTestSubject=source,events=[],testSteps=selectTestSteps(category,source),testRun=withoutRun?null:createVisualTest(testSteps,{autoAdvance:false});
 if(testRun)testRun.seek(index);
 const opts={testSubject:{value:target,replaceChildren(){this.options=[];this.value='';},add(x){if(!this.options.length)this.value=x.value;this.options.push(x);}},testSequence:{value:category},testStep:{value:String(index)}};
 const $=id=>opts[id],Option=function(name,value){this.name=name;this.value=value;};
 const selectScopedTests=selectTestSteps;
 const startSimpleEffect=x=>events.push(['simple',x]);const notice=x=>events.push(['notice',x]);
 function startTestSequence(){events.push(['start',opts.testSequence.value,opts.testSubject.value]);testSteps=selectTestSteps(opts.testSequence.value,opts.testSubject.value);testRun=createVisualTest(testSteps,{autoAdvance:false});}
 function seekTest(i){events.push(['seek',i]);testRun.seek(i);}
 ${populate}
 ${handler}
 changeGuidedTestSubject();
 return {events,category:opts.testSequence.value,subject:opts.testSubject.value,step:testRun?.update(0).step,index:testRun?.index};
}`)(api,planGuidedSubjectChange);
let checked=0,kept=0,neutral=0;function check(x,m){checked++;if(!x)throw Error(m);}
const subjects=api.testSubjectChoices('effects').map(r=>r[0]);
for(const source of subjects)for(const target of subjects){if(source===target)continue;const rows=selectTestSteps('effects',source),next=selectTestSteps('effects',target);for(let index=0;index<rows.length;index++){const k=key(rows[index]),found=next.findIndex(r=>key(r)===k);for(const withoutRun of [false,true]){const actual=run({source,target,index,withoutRun});check(actual.subject===target,'destination changed');check(actual.events.filter(e=>e[0]==='start').length===1,'wrong start count');if(found<0){neutral++;check(actual.category==='preview'&&actual.index===0&&key(actual.step)===null,'not neutral preview');check(actual.events.map(e=>e[0]).join(',')==='start,notice','neutral lifecycle');}else{kept++;check(actual.category==='effects'&&actual.index===found&&key(actual.step)===k,'wrong effect');check(actual.events.map(e=>e[0]).join(',')===(found>0?'start,seek':'start'),'preserve lifecycle');}}}}
for(const cfg of [{source:'head',target:'room',simpleTestMode:true,index:40},{source:'head',target:'room',roomStudy:true,index:40},{source:'head',target:'room',solo:{subject:'room',label:'room'},index:40},{source:'head',target:'room',category:'preview',index:0}]){const a=run(cfg);check(a.events[0][0]===(cfg.simpleTestMode?'simple':'start'),'legacy path');check(a.events.every(e=>e[0]!=='notice'),'unexpected fallback');if(cfg.roomStudy||cfg.solo)check(a.events[1][1]===40,'legacy index');}
return {checked,kept,neutral};
}
const digest=s=>createHash('sha256').update(s).digest('hex');
const read=n=>readFileSync(new URL('../../engine/'+n,import.meta.url),'utf8');
const expected=[["review-next1-scene.js","628f81209076dd332c873a262abcc87e7c0c5dc653e3a76c94efff71dd29167d"],["review-next1-scene-palette1.js","f9d97e95b9d834fe3974ced14dd37940baa1b39f579785530290a7a6534f2e42"],["review-next1-guided-effect-selection.js","3261c4aed61e03abf2b88758f49f28ac4789fb0a08f08a5c1827a03df11c4e3a"]];
for(const [name,hash] of expected)if(digest(read(name))!==hash)throw Error('Runtime source changed: '+name);
const helperCode=read(expected[2][0]).replace(/^export /gm,'');
const helper=new Function(helperCode+'\nreturn {guidedEffectKey,planGuidedSubjectChange}')();
for(const [name] of expected.slice(0,2)){
 const s=read(name);
 const handler=s.slice(s.indexOf('function changeGuidedTestSubject(){'),s.indexOf('function seekTest(i)'));
 const populate=s.match(/function populateTestSubjects\(\)[^\n]+/)[0];
 if(!s.includes("$('testSubject').onchange=changeGuidedTestSubject;"))throw Error('Handler not wired');
 console.log(name,runHandlerChecks(api,helper,handler,populate));
}
