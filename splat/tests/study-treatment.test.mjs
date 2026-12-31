import assert from 'node:assert/strict';
import {createStudyTreatmentSelector,createCompositionDirector} from '../engine/composition.js?v=solstice38';
import {studyPlan,studyProfiles} from '../festival/study-optics.mjs';
import {compositionPlan} from '../festival/study-composition.mjs?v=solstice38';
const names=Object.keys(studyProfiles).filter(n=>n!=='coat'),selector=createStudyTreatmentSelector(),duplicate=new Set(),reps={};
for(const name of names){let previous;const seen=new Set(),recipes=new Set(),palettes=new Set(),axis=new Set();for(let i=0;i<60;i++){const p=selector.select(name,{id:i+100,length:19.5+i/100,side:i%2?1:-1},{energy:i%3/2,pressure:i%4/3,harmony:i%5/4,texture:i%2,withdraw:i%2},{acoustic:i%2,mechanical:(i+1)%2});if(!p){assert.equal(name,'church');break;}assert(Object.isFrozen(p)&&Object.isFrozen(p.weights));assert(!duplicate.has(p.signature));duplicate.add(p.signature);
 if(previous&&previous.recipe===p.recipe&&name!=='church')throw Error('immediate repeat recipe '+name);
 previous=p;recipes.add(p.recipe);palettes.add(p.palette);axis.add(p.flip);
 const lease={id:i,studyTreatment:p,pressure:.3},vector=[1,6,11,16,22,25].flatMap(t=>Object.values(studyPlan(name,t,lease))).join(':')+':'+compositionPlan(name,12,lease).zoom+':'+compositionPlan(name,12,lease).variant+':'+p.palette+':'+p.gauge+':'+p.flip;
 assert(!seen.has(vector),'render-effective treatment repeated: '+name);seen.add(vector);
 for(const t of [0,26])assert(Object.values(studyPlan(name,t,lease)).every(x=>x===0));
 if(name==='church'){const plain=compositionPlan(name,12,{id:i});assert.equal(compositionPlan(name,12,lease).zoom,plain.zoom);assert.equal(compositionPlan(name,12,lease).variant,plain.variant);assert.equal(p.palette,'cobalt');}
 for(let t=1;t<26;t+=4)assert(Object.values(studyPlan(name,t,lease)).every(x=>x>=0&&x<=1));
 }reps[name]={choices:seen.size,recipes:recipes.size,palettes:palettes.size,axes:axis.size};assert(recipes.size>=3);}
assert.equal(selector.hasAvailable('unknown'),false);
let state=19;const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296),director=createCompositionDirector(rand),ids=new Set(),signatures=new Set(),intro=[],familyCounts={},selected=[];
for(let tick=0;tick<300000&&selected.length<80;tick++){const t=tick*.2,scene=(Math.floor(t/200)%2?'room':'head'),input={enabled:true,available:true,hardSettled:true,settled:true,materialsReady:true,materialObjects:names,canNavigate:false,scene,time:t,story:{energy:(Math.sin(t*.02)+1)/2,pressure:(Math.cos(t*.01)+1)/2,harmony:(Math.sin(t*.03)+1)/2,texture:(Math.sin(t*.04)+1)/2},profile:{acoustic:.2,mechanical:.4},maxCopies:5};const p=director.update(.2,input);if(!p||!p.material||!names.includes(p.material))continue;if(!ids.has(p.id)){assert(p.studyTreatment&&Object.isFrozen(p.studyTreatment));assert(!signatures.has(p.studyTreatment.signature));signatures.add(p.studyTreatment.signature);ids.add(p.id);intro.push(p.material);familyCounts[p.material]=(familyCounts[p.material]||0)+1;selected.push({name:p.material,signature:p.studyTreatment.signature});}else assert(selected.at(-1).signature===p.studyTreatment.signature);}
assert(selected.length>=40,'insufficient real director acquisitions');assert.equal(new Set(intro.slice(0,19)).size,19);
console.log(JSON.stringify({selectorChoices:duplicate.size,reps,directorAcquisitions:selected.length,uniqueModelFirst19:new Set(intro.slice(0,19)).size,counts:familyCounts,first10:selected.slice(0,10)}));
const d2=createCompositionDirector(rand),nominations=[],shown=new Set(),receiptChecks=[];
for(let i=0;i<140000&&shown.size<19;i++){
 const t=i*.2,p=d2.update(.2,{enabled:true,available:true,hardSettled:true,settled:true,materialsReady:true,materialObjects:names,canNavigate:false,scene:'head',time:t,story:{energy:.5},maxCopies:6});
 if(!p?.studyTreatment||nominations.at(-1)?.id===p.id)continue;
 const row={id:p.id,name:p.material};nominations.push(row);
 const receipt={planId:p.id,material:p.material,treatment:p.studyTreatment.signature,opacity:.7};
 for(const [r,owned] of [[{...receipt,planId:p.id-1},true],[{...receipt,treatment:'wrong'},true],[{...receipt,opacity:0},true],[receipt,false]])assert.equal(d2.observeModel(r,owned),false);
 // Failed first load cannot earn shown coverage; it is retried only after the other models.
 if(nominations.length===1){assert(!d2.diagnostics().models.shown.includes(row.name));continue;}
 assert(d2.observeModel(receipt,true));assert(!d2.observeModel(receipt,true));shown.add(row.name);receiptChecks.push(row.name);
}
assert.equal(new Set(nominations.slice(0,19).map(r=>r.name)).size,19);assert.equal(shown.size,19);assert.equal(nominations[19].name,nominations[0].name);
console.log(JSON.stringify({receiptCoverage:shown.size,nominations:nominations.length,failedFirstRetried:nominations[19].name,wrongOrNonVisibleReceiptRejected:receiptChecks.length*4,duplicateReceiptRejected:receiptChecks.length}));
