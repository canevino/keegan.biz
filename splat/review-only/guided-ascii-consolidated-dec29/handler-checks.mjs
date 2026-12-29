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
export {runHandlerChecks};
