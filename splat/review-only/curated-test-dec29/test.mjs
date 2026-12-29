import {readFileSync} from 'node:fs';
import {overlay} from './candidate.mjs';
const read=p=>readFileSync(new URL('../../engine/'+p,import.meta.url),'utf8');
const module=readFileSync(new URL('./review-next1-curated.js',import.meta.url),'utf8');
const clean=s=>s.replace(/^import.*$/gm,'').replace(/export /g,'');
const registryCode=['review7-policy.js','lighting.js','review-next1-visual-test.js'].map(p=>clean(read(p))).join('\n');
function verifyCurated(registry,cv,plan,report){
 let n=0;const a=(x,msg)=>{n++;if(!x)throw Error(msg)};
 const p=(...entries)=>({getAll:k=>entries.filter(e=>e[0]===k).map(e=>e[1]),has:k=>entries.some(e=>e[0]===k)});
 const scope={unlocked:true,pathname:'/splat/review-next1/',solo:false,roomStudy:false,face:'j'},query=p(['testCase','curated']);
 const actual=plan(query,scope,registry);a(actual.kind==='selected','selected');a(actual.chapters.length===19&&actual.total===711,'19 / 711s');
 a(plan(query,{...scope,pathname:'/splat/review-next1/palette/'},registry).kind==='selected','palette');a(plan(p(),scope,registry).kind==='none','normal');a(plan(p(['testCase','ball']),scope,registry).kind==='none','other test');
 for(const patch of [{unlocked:false},{solo:true},{roomStudy:true},{pathname:'/splat/review-next1/gansett-v10/'}])a(plan(query,{...scope,...patch},registry).kind==='blocked','route guard');
 a(plan(query,{...scope,face:'i'},registry).kind==='neutral','face');
 a(plan(p(['testCase','curated'],['testCase','ball']),scope,registry).kind==='neutral','duplicate');
 for(const key of ['roomStudy','roomMotion','roomSignal','feather','study','audioTrace','cueLeaseTrace','scoreSeed'])a(plan(p(['testCase','curated'],[key,'1']),scope,registry).kind==='neutral','special mode');
 for(const chapter of actual.chapters){
  const key=chapter.step.name,mut=r=>r.map(x=>x.name===key?{...x,duration:x.duration+1}:x);
  const broken={...registry,visualSteps:mut(registry.visualSteps),selectTestSteps:(c,s)=>c===chapter.category&&s===chapter.subject?mut(registry.selectTestSteps(c,s)):registry.selectTestSteps(c,s)};
  a(plan(query,scope,broken).kind==='neutral','exact mismatch '+chapter.id);
 }
 const reorder={...registry,visualSteps:registry.visualSteps.slice().reverse(),selectTestSteps:(c,s)=>registry.selectTestSteps(c,s).slice().reverse()};
 a(plan(query,scope,reorder).kind==='selected','stable registry reordering');
 a(plan(query,scope,{...registry,asciiStudyStyleRow:()=>NaN}).kind==='neutral','bad style');
 a(plan(query,scope,{...registry,visualSteps:[...registry.visualSteps,registry.visualSteps.find(x=>x.name==='Automatic composition')]}).kind==='neutral','duplicate exact guide');
 const rows=actual.chapters.map(c=>c.step),runner=cv(rows,{autoAdvance:true});let state=runner.update(0);a(state.entry&&state.age===0,'initial entry');
 for(let i=0;i<200;i++)a(runner.update(0).age===0,'paused clock');
 const visits=[0];let loops=0,held=false;
 while(!runner.finished&&loops++<10000){const idx=runner.index;
  state=runner.update(.2,{holdFinish:idx===13&&!held&&state.age>=rows[idx].duration-.2});
  if(idx===13&&!held&&state.age>=rows[idx].duration){a(runner.index===idx,'crossing hold respects gate');held=true;}
  if(state.entry){a(state.index===visits.at(-1)+1,'no hidden chapter skip');a(state.age===0,'new chapter at zero');visits.push(state.index);}
 }
 a(runner.finished&&runner.index===18&&visits.length===19,'complete and no wrap');a(held,'hold test actually happened');
 for(let i=0;i<50;i++)a(runner.update(.2).index===18,'final hold');
 runner.seek(9);a(runner.update(0).index===9,'replay selected');
 a(report(actual.chapters,['1 pass','2 note']).includes('1. Clean face (30s): 1 pass'),'notes report');
 return {checks:n,visits,loops,total:actual.total};
}

function verifyHost(plan,createVisualTest,curatedReport){
 let checks=0;const a=(x,msg)=>{checks++;if(!x)throw Error(msg)};
 class El{constructor(tag){this.tag=tag;this.children=[];this.hidden=false;this.value='';this.textContent='';this.attributes={};}append(...els){this.children.push(...els);}prepend(el){this.children.unshift(el);}setAttribute(k,v){this.attributes[k]=v;}querySelector(){return header;}after(el){this.added=el;}remove(){this.removed=true;}focus(){this.focused=true;}select(){this.selected=true;}}
 const els=new Map(),header=new El('header');const $=name=>{if(!els.has(name))els.set(name,new El(name));return els.get(name)};const document={createElement:tag=>new El(tag)};
 let simpleTestMode=true,testSteps=[],testRun=null,testState=null,paused=false,opened='',resets=0;
 function panel(name){opened=name;}
 function populateTestSubjects(){}
 function populateTestSteps(){}
 function startTestSequence(){closeCurated();testSteps=[plan.chapters[0].step];testRun=createVisualTest(testSteps);paused=false;resets++;}
 function seekTest(i){testRun.seek(i);paused=false;}
 function syncTestControls(){syncCurated();}
 $('pauseEffects').onclick=()=>{paused=!paused;};
 const simpleObjectGroups={'ball-portrait':11,'can-portrait':12,'cheese-portrait':13,'sponge-portrait':14};
function markSimpleSteps(steps){return steps.map(step=>{const object=step.inspect&&simpleObjectGroups[step.object],recon=step.stitchEffect===44||step.asciiStudy===45;return object||recon?{...step,...(object?{simpleObject:true}:{}),...(recon?{simplePreview:true}:{})}:step;});}

 
var curatedSession=null;
function closeCurated(){
 const c=curatedSession;if(!c)return;
 curatedSession=null;c.root.remove();
 for(const [el,hidden] of c.hidden)el.hidden=hidden;
}
function syncCurated(state){
 const c=curatedSession;if(!c)return;
 if(testRun!==c.runner){closeCurated();return;}
 for(const [el] of c.hidden)el.hidden=true;
 const i=testRun.index,chapter=c.plan.chapters[i];if(!chapter)return;
 if(c.index!==i){
  c.index=i;c.title.textContent=(i+1)+' / '+c.plan.chapters.length+' · '+chapter.title;
  c.expect.textContent=chapter.expect;c.note.value=c.notes[i]||'';
 }
 c.play.textContent=testRun.finished?'Replay all':paused?'Play':'Pause';
 c.play.setAttribute('aria-pressed',String(!paused&&!testRun.finished));
 c.prev.disabled=i===0;c.next.disabled=i===c.plan.chapters.length-1;
 const age=state?.index===i?Math.min(chapter.step.duration,Math.floor(state.age)):0;
 const total=c.plan.chapters.slice(0,i).reduce((n,r)=>n+r.step.duration,0)+age;
 const text=(testRun.finished?'Complete · ':paused?'Paused · ':'')+age+' / '+chapter.step.duration+'s · '+Math.floor(total/60)+':'+String(total%60).padStart(2,'0')+' / '+Math.floor(c.plan.total/60)+':'+String(c.plan.total%60).padStart(2,'0');
 if(c.time.textContent!==text)c.time.textContent=text;
 const detail=$('testProgress').textContent;
 if(c.detail.textContent!==detail)c.detail.textContent=detail;
}
function startCurated(plan){
 simpleTestMode=false;$('testGuided').open=true;$('testAdvance').checked=true;$('testSequence').value='combined';populateTestSubjects();
 startTestSequence();
 // Use the exact registered row, adding the existing isolated-object marker
 // only for the standalone object chapters. Keep reconstruction time ramps.
 testSteps=plan.chapters.map(c=>{
   if(!c.step.object)return c.step;
   const marked=markSimpleSteps([c.step])[0];
   if(!marked.simpleObject)throw Error('curated object not isolated');
   const {simplePreview,...step}=marked;return step;
 });
 testRun=createVisualTest(testSteps,{autoAdvance:true});testState=null;populateTestSteps();
 const mk=(tag,text)=>{const el=document.createElement(tag);if(text)el.textContent=text;return el;};
 const root=mk('section');root.id='curatedTest';root.setAttribute('aria-label','Curated visual review');
 const heading=mk('h2','Curated review');const title=mk('p');title.setAttribute('role','status');
 const expect=mk('p');const time=mk('p');const detail=mk('p');detail.className='test-help';
 const controls=mk('div');controls.className='choices';
 const button=(name,fn)=>{const el=mk('button',name);el.type='button';el.onclick=fn;return el;};
 const seek=i=>{if(!curatedSession||i<0||i>=testSteps.length)return;const stayPaused=paused;seekTest(i);if(stayPaused&&!paused)$('pauseEffects').onclick();syncCurated();};
 const play=button('Play',()=>{if(!curatedSession||testRun!==curatedSession.runner)return;if(testRun.finished){seekTest(0);if(paused)$('pauseEffects').onclick();}else $('pauseEffects').onclick();syncCurated();});
 const prev=button('Previous',()=>seek(testRun.index-1)),replay=button('Replay chapter',()=>seek(testRun.index)),next=button('Next / skip',()=>seek(testRun.index+1));controls.append(play,prev,replay,next);
 const noteLabel=mk('label','Notes for this chapter');const note=document.createElement('textarea');note.rows=3;note.placeholder='Pass, fail, or what looks off';noteLabel.append(note);
 const report=document.createElement('textarea');report.rows=8;report.readOnly=true;report.hidden=true;report.setAttribute('aria-label','Copyable review report');
 const notes=Array(plan.chapters.length).fill('');
 note.oninput=()=>{if(curatedSession)notes[curatedSession.index]=note.value;};
 const reportButton=button('Show all notes',()=>{report.value=curatedReport(plan.chapters,notes);report.hidden=false;report.focus();report.select();});
 const exit=button('Individual tests',()=>{closeCurated();$('testSequence').value='preview';populateTestSubjects();startTestSequence();panel('test');});
 root.append(heading,title,time,expect,detail,controls,mk('p','Pause holds the chapter clock; some effects may return to the clean source. Replay to review again. Notes stay here until you leave this page.'),noteLabel,reportButton,report,exit);
 const panelNode=$('testPanel'),head=panelNode.querySelector('.panelhead');if(head)head.after(root);else panelNode.prepend(root);
 const hidden=['testSubjectLabel','testSimple','testGuided','testAdvanced'].map(id=>{const el=$(id);return [el,el.hidden];});
 curatedSession={plan,runner:testRun,root,title,expect,time,detail,play,prev,next,note,notes,index:-1,hidden};
 if(!paused)$('pauseEffects').onclick();
 syncTestControls();syncCurated();panel('test');
}

 startCurated(plan);
 a(curatedSession&&testRun===curatedSession.runner,'exact runner');a(paused&&opened==='test','explicit Play required');a(testSteps.length===19,'rows');
 a(testSteps[1].simpleObject&&testSteps[2].simpleObject&&testSteps[3].simpleObject&&testSteps[6].simpleObject,'isolated props');
 a(!Object.hasOwn(testSteps[6],'simplePreview'),'emoji ramp preserved');
 a(testSteps[6].asciiStudy===45,'emoji exact reconstruction ID');
 a(curatedSession.hidden.every(([e])=>e.hidden),'old controls hidden');
 const c=curatedSession,buttons=c.root.children.find(x=>x.tag==='div').children;
 a(c.play.textContent==='Play','initial Play');a(c.prev.disabled,'first previous disabled');
 c.note.value='first note';c.note.oninput();
 for(let j=0;j<25;j++)syncCurated(testRun.update(paused?0:.2));
 a(testRun.index===0&&c.time.textContent.includes('0 / 30s'),'wait before Play');
 c.play.onclick();a(!paused&&c.play.textContent==='Pause','play');for(let j=0;j<27;j++)syncCurated(testRun.update(.2));
 a(!c.time.textContent.includes('0 / 30s'),'elapsed');
 c.play.onclick();a(paused,'pause');c.next.onclick();a(paused&&testRun.index===1,'paused skip');
 c.note.value='ball note';c.note.oninput();c.prev.onclick();a(c.note.value==='first note','per chapter note restored');
 c.next.onclick();a(c.note.value==='ball note','second note restored');
 buttons[2].onclick();a(testRun.index===1&&paused,'replay paused chapter');
 c.root.children.find(x=>x.textContent==='Show all notes').onclick();const reportArea=c.root.children.find(x=>x.readOnly===true);a(reportArea.value.includes('ball note')&&reportArea.value.includes('first note')&&reportArea.selected,'copyable notes');
 c.play.onclick();a(!paused,'resume');seekTest(18);syncCurated(testRun.update(0));a(c.next.disabled,'last next disabled');
 for(let k=0;k<151;k++)syncCurated(testRun.update(.2));a(testRun.finished&&c.play.textContent==='Replay all','completed');
 c.play.onclick();a(testRun.index===0&&!paused,'explicit restart suite');
 c.root.children.find(x=>x.textContent==='Individual tests').onclick();a(curatedSession===null&&c.root.removed,'exit clean');
 a(c.hidden.every(([e,hidden])=>e.hidden===hidden),'old settings restored');
 a(resets===2&&testSteps.length===1,'ordinary test reset');
 return checks;
}
const args=`{selectTestSteps,visualSteps,asciiStudyStyleRow:x=>['ascii','latin','ukrainian','greek','blocks','braille','symbols','emoji'].indexOf(x)}`;
const setup=registryCode+'\n'+clean(module)+'\n';
const result=new Function(setup+verifyCurated.toString()+'\nreturn verifyCurated('+args+',createVisualTest,curatedPlan,curatedReport)')();
const hostResult=new Function(setup+verifyHost.toString()+'\nconst plan=curatedPlan({getAll:()=>["curated"],has:()=>false},{unlocked:true,pathname:"/splat/review-next1/",face:"j"},'+args+');return verifyHost(plan,createVisualTest,curatedReport)')();
const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
for(const path of ['review-next1-scene.js','review-next1-scene-palette1.js']){
 const original=read(path),next=overlay(original,true);
 if(overlay(original)!==original)throw Error('disabled transform changed bytes');
 new AsyncFunction(clean(next));
 if(!next.includes('if(test)applyTestCaseAfterStart();')||!next.includes('testRun.update(ready&&!paused&&!introActive&&guidedSubjectPresented(testState?.step)?dt:0,{holdFinish})'))throw Error('startup or readiness changed');
}
console.log(JSON.stringify({result,hostResult},null,2));
