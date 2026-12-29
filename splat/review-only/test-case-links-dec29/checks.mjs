/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
export function runDeepChecks(registry,api,host){
 const {resolveTestCase,locateTestCase,testCaseKeys}=api;
 let checks=0;const check=(x,m='assertion')=>{checks++;if(!x)throw Error(m);};
 const makeParams=o=>({getAll:k=>o[k]||[],has:k=>Object.hasOwn(o,k),get:k=>o[k]?.[0]||null});
 const root={unlocked:true,pathname:'/splat/review-next1/',face:'j',solo:false,roomStudy:false};
 for(const key of testCaseKeys){
  const p=makeParams({testCase:[key]}),plan=resolveTestCase(p,root,registry);
  check(plan.kind==='selected','missing '+key);
  check(resolveTestCase(p,{...root,pathname:'/splat/review-next1/palette/'},registry).kind==='selected','palette missing');
  if(plan.mode==='guided'||plan.mode==='simple'||plan.mode==='watch'){
   const rows=registry.selectTestSteps(plan.category,plan.subject),raw=locateTestCase(plan,rows);
   check(raw>=0);
   check(locateTestCase(plan,[{name:'Inserted row'},...rows])===raw+1,'must not use fixed index');
   check(locateTestCase(plan,[...rows,rows[raw]])===-1,'duplicate semantic key');
   const changed=rows.map((r,i)=>i===raw?{...r,duration:r.duration+1}:r);
   check(locateTestCase(plan,changed)===-1,'changed exact recipe accepted');
   if(plan.key==='lighting-room'){const reordered=[rows[0],rows[2],rows[1],...rows.slice(3)];check(locateTestCase(plan,reordered)===-1,'changed sequence accepted');}
  }
 }
 check(resolveTestCase(makeParams({}),root,registry).kind==='none');
 for(const value of ['','bogus','__proto__','constructor','0','58','Datamosh','datamosh%20','<script>'])check(resolveTestCase(makeParams({testCase:[value]}),root,registry).kind==='neutral');
 check(resolveTestCase(makeParams({testCase:['datamosh','datamosh']}),root,registry).kind==='neutral');
 check(resolveTestCase(makeParams({testCase:['datamosh'],audioTrace:['1']}),root,registry).kind==='neutral');
 for(const bad of [{unlocked:false},{pathname:'/splat/'},{solo:true},{roomStudy:true}])check(resolveTestCase(makeParams({testCase:['datamosh']}),{...root,...bad},registry).kind==='blocked');
 check(resolveTestCase(makeParams({testCase:['datamosh']}),{...root,face:'i'},registry).kind==='neutral');
 const one=name=>{const re=new RegExp('function '+name+'\\([^\\n]*?\\)\\{[^\\n]+');const m=host.match(re);if(!m)throw Error('Missing actual callback '+name);return m[0];};
 const names=['markSimpleSteps','simpleEffectKey','simpleTestOptions','simpleEffectName','guidedTestLabel','populateSimpleEffects','startSimpleEffect','switchTestMode','clearTestSearch','populateTestSteps','syncTestControls','populateTestSubjects','resumeGuided','startTestSequence','seekTest'];
 const actual=names.map(one).join('\n');
 const p0=host.indexOf('function panel(name=null){'),p1=host.indexOf('\n}',$checkIndex(p0))+2;function $checkIndex(x){if(x<0)throw Error('panel');return x;}
 const panelCode=host.slice(p0,p1),pause=host.match(/\$\('pauseEffects'\)\.onclick=\(\)=>\{[^\n]+/)[0];
 const a=host.indexOf('function testCaseStatus('),b=host.indexOf('function changeGuidedTestSubject(',a),newCode=host.slice(a,b);
 check(host.indexOf('const test=await unlockTest(params)')<host.indexOf('function testCaseStatus('),'not gated');
 check(host.includes("await loadScene(sceneKind);\n    if(failed)return;\n    gateControls(!sourceReady());panel(test?'test':silent?null:'music'); if(test)applyTestCaseAfterStart(); requestAnimationFrame(loop);"),'startup anchor changed');
 check(!/\.click\(|requestDevice|getUserMedia|showOpenFilePicker|window\.roomMusic|location\.assign|\.src\s*=/.test(newCode),'media/external action in link resolver');
 const instantiate=(opts={})=>new Function('opts','registry','resolveTestCase','locateTestCase',`
 const {selectTestSteps,testSubjectChoices,createVisualTest}=registry;
 const event=[],els=new Map();function create(){let value='',options=[],id='';return {get id(){return id},set id(x){id=x;els.set(x,this)},get value(){return value},set value(v){value=options.length?options.some(o=>o.value===v)?v:'':String(v)},options,replaceChildren(){options.splice(0);value=''},add(o,i){if(Number.isInteger(i))options.splice(i,0,o);else options.push(o);if(!value)value=o.value},contains(){return false},querySelector(){return {after:n=>event.push(['status',n.id])}},prepend(n){event.push(['status',n.id])},append(n){n.parentElement=this},insertBefore(n){n.parentElement=this},focus(){},setAttribute(k,v){this[k]=v},parentElement:{},hidden:false,disabled:false,checked:false,open:false,textContent:''}}
 const $=k=>{if(!els.has(k)&&k.startsWith('testCaseStatus-'))return null;if(!els.has(k)){const o=create();o.id=k;}return els.get(k)};
 const Option=function(name,value){this.name=name;this.value=value;},document={activeElement:{},body:{classList:{toggle(){}}},createElement:create};
 for(const cat of ['preview','effects','crossings','lighting','material-score'])$('testSequence').add(new Option(cat,cat));
 $('testSequence').value='preview';
 const test=opts.test!==false,solo=opts.solo??null,roomStudy=opts.roomStudy??null,activeFace={id:opts.face??'j'},location={pathname:opts.path??'/splat/review-next1/'},params={has:k=>k==='testCase'&&opts.key!==undefined,getAll:k=>k==='testCase'?(opts.key===undefined?[]:Array.isArray(opts.key)?opts.key:[opts.key]):[],get:()=>null};
 let simpleTestMode=true,rememberedSimpleEffect='none',rememberedTestSubject='head';
 const simpleObjectGroups={'ball-portrait':11,'can-portrait':12,'cheese-portrait':13,'sponge-portrait':14};
 const selectScopedTests=(c='preview',s='head')=>selectTestSteps(c,s);
 let testSteps=markSimpleSteps(selectScopedTests()),testRun=createVisualTest(testSteps,{autoAdvance:false}),testState=null,paused=false,frameDirty=false,sortDirty=false,manualMode=false,editor=true,testCameraOverride=false,experimentalRun=null,experimentalReceipt=null,experimentalEntrySeq=0,experimentalSortSeq=0,experimentalSortEpoch=0,sortSeq=0,lastManual=0,orbitAnchor=null,orbitMix=0;
 const retireSort=()=>event.push(['retire']),cancelPassage=()=>{},setManual=()=>{throw Error('manual side effect')},createExperimentalMaterialRunner=()=>{throw Error('unexpected experimental')},plannedScoreSeed=()=>0;
 const asciiGraphicsUnavailable=()=>false,syncAsciiStylePicker=()=>{},roam={leg:null},camera={eye:[0,0,0],yaw:0,pitch:0,fov:60},cameraMotion={reset(){}};
 const console={warn:()=>event.push(['warn'])};
 ${actual}
 ${panelCode}
 ${pause}
 ${newCode}
 populateTestSubjects();populateSimpleEffects();populateTestSteps();syncTestControls();
 panel('test');const prior=testRun;applyTestCaseAfterStart();const beforeToggle=testRun;switchTestMode();
 return {row:testSteps[testRun?.index??0],rows:testSteps,index:testRun?.index,paused,category:$('testSequence').value,subject:$('testSubject').value,opened:$('testGuided').open,advanced:$('testAdvanced').open,advance:$('testAdvance').checked,watchHidden:$('testExit').hidden,play:$('playToggle').textContent,panel:$('musicPanel').hidden?'test':'music',status:els.get('testCaseStatus-test')?.textContent||els.get('testCaseStatus-music')?.textContent||'',priorSame:prior===testRun,toggleSame:beforeToggle===testRun,events:event,run:testRun,replay:()=>{seekTest(testRun.index);return {paused,index:testRun.index};}};
 `)(opts,registry,resolveTestCase,locateTestCase);
 for(const key of testCaseKeys){
  const r=instantiate({key}),plan=resolveTestCase(makeParams({testCase:[key]}),root,registry);
  check(r.status.includes(plan.title),'missing visible status '+key);
  check(r.toggleSame,'disclosure asynchronously reset selection');
  if(plan.mode==='audio'){check(r.panel==='music'&&r.priorSame,'audio opened or started wrong action');continue;}
  check(r.panel==='test');
  check(locateTestCase(plan,r.rows,plan.mode==='guided'?'raw':'simple')===r.index,'actual selected row mismatch '+key);
  if(plan.mode==='guided'){
   check(r.paused&&r.play==='play'&&r.advance===plan.autoAdvance&&r.opened,'guided should be ready/paused');
   const state=r.run.update(0);check(state.age===0,'guided starts too early');
   const replay=r.replay();check(!replay.paused&&replay.index===r.index,'existing replay does not start');
   if(key==='lighting-room'){
    let s;for(let i=0;i<454;i++)s=r.run.update(.2);
    check(s.step.roomLight===3,'90s guided lighting did not reach fourth look');
   }
  }else{check(!r.paused&&!r.opened&&r.category==='preview','direct preview not ordinary preview');if(key==='ball'||key==='gira')check(r.row.simpleObject===true,'object not isolated');if(key==='watch-auto')check(r.advanced&&!r.watchHidden,'Watch automatically not exposed');}
 }
 for(const key of ['bad','58',['datamosh','pupil-window']]){const r=instantiate({key});check(r.row.name==='FACE J'&&/Showing Preview/.test(r.status),'unknown fallback not visible/neutral');}
 check(instantiate({key:'datamosh',face:'i'}).status.includes('requires FACE J'));
 check(instantiate({key:'datamosh',test:false}).status==='','locked route applied query');
 check(instantiate({key:'datamosh',solo:{subject:'ball',label:'Soccer ball'}}).status.includes('current route is unchanged'));
 const no=instantiate({});check(no.priorSame&&no.status==='','ordinary startup changed');
 return {checks,keys:testCaseKeys.length,proof:'real registry/runner and extracted actual init callbacks with mocked controls/GL startup; no browser or playback'};
}
