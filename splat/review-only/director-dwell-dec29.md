# Splat director dwell, source-only review
Base Git commit e320e5fa8f00165aea0fa0af89fb8b5f409bb389; exact existing Advanced module `splat/engine/review-next1-auto1-composition-cuelease2.js` Git blob d3e7f6f8c742a39514141d5748df894ea712897d, SHA256 32211aeae12df5afc7c191187825e0859dd2cec21ffb5ebcbcb428777c0d056c. Exact isolated candidate SHA256 606059867db466e935fdb3b0512698f5504cd426e7f57cb531bd5731bc925bfb. Seven anchor-specific source changes only. No runtime import, route, archive, gate, shader, audio, published file, or held effect registration changed.

## Evidence and reason
Ordinary live normal uses `engine/composition.js` (blob f69e5b126afd394642ac50c239c0ce36e72044c7), ordinary Advanced uses `engine/review-next1-auto1-composition-cuelease2.js`; only named 180-second guided Planned musical score uses seeded planned mode. Exact assumed-ready silent fixtures: 100 seeds × 3600 frames each, normal 517 rotations with 223 <65s, Advanced ordinary 513 rotations with 212 <65s, planned Advanced 338 rotations with zero <65s; min 41.5s ordinary versus 65.5s planned. These are structural lease selections rather than presented scan changes.

In the dedicated 200-scenario ordinary/opt-in/planned comparison (100 silent + 100 synthetic cue/grid profiles), 3,600,000 total source frame updates: 2,348 ordinary lease outputs exact; 2,506 planned lease outputs exact; 144,000 sampled control snapshots exact; ordinary 1,029 structural rotations (437 <65s) vs optional 65s guard 734 rotations (0 <65s, minimum 65.2s). Zero support-window exclusivity errors. No native graphics or listening proof. No protected recording was fetched or rendered.

The optional input `minSubjectResidence: 65` is not wired into anything. Undefined default remains exact; existing planned policy retains its 65s guard regardless of optional value. This policy guard counts selection clock, not render/residency proof. Native verification must measure actual presented subject transitions and release/failure handling before any rollout. Do not activate normal or clean-can routes. Rollback of future opt-in experiment: remove `minSubjectResidence` or retain previous module; no scene state migration required. Current runtime already remains untouched.

## Reproduce locally
Use an isolated directory with `source/engine/review-next1-auto1-composition-cuelease2.js` fetched from the exact pinned public Git commit, preserving bytes. Save the following diff as `dwell.patch`; apply it to a copy of the pinned module, not the existing working file. Save as `director-dwell-review/review-next1-auto1-composition-dwell-review.js` and verify the candidate SHA256 above. Save test code below verbatim as `director-dwell-review/test.mjs` (SHA256 c6fd8d9779300fdebd16d317073f1915c0543d1f409159cce35f02fb025c46d2); `node director-dwell-review/test.mjs` runs the same test. All source-only, no Internet I/O during the test.

## Exact patch
```diff
--- base/review-next1-auto1-composition-cuelease2.js
+++ candidate/review-next1-auto1-composition-dwell-review.js
@@ -181,6 +181,9 @@
   }
   function pick(input) {
     plannedPick=input.planned===true;plannedMood=input.plannedMood||'steady';const recovering=plannedPick&&plannedRecoveryDue;if(recovering)plannedRecoveryDue=false;
+    // Review-only opt-in. Undefined ordinary policy leaves legacy behavior exact.
+    const minResidence=plannedPick?65:Number.isFinite(input.minSubjectResidence)?clamp(input.minSubjectResidence,0,120):0;
+    const residenceActive=minResidence>0&&clock-plannedLastSubjectStart<minResidence;
     const {scene='head',maxCopies=0,story={},profile={},grid}=input;
     const head=scene==='head', portrait=scene==='portrait', room=scene==='room';
     const visibleHead=!room, pileReady=!plannedPick&&head&&(input.pileReady??maxCopies>=4), canEnsemble=(head||portrait)&&maxCopies>=1||pileReady;
@@ -196,19 +199,21 @@
     // Fixed camera and unfinished geometry cannot safely start a layout change.
     const retainBase=(head||room)&&baseShotDue&&!input.unsettled;
     let allowedSubjects=input.soloSubject?[input.soloSubject]:input.unsettled?[room?'room':'head']:retainBase||room&&sceneAge<30?[scene]:input.canNavigate===false?(room?['room','abstract']:head?['head','ball','can','cheese','sponge','abstract']:['head','abstract']):primarySubjects;
-    if(plannedPick){const base=room?'room':'head';const residence=clock-plannedLastSubjectStart<65;const permitted=recovering||plannedMood==='quiet'||input.unsettled||input.spatialReady===false&&room?[base]:residence||input.spatialReady===false?[base,'abstract']:plannedScoreRegistry.subjects;allowedSubjects=allowedSubjects.filter(k=>permitted.includes(k));if(!allowedSubjects.length)allowedSubjects=[input.soloSubject||base];}
+    if(plannedPick){const base=room?'room':'head';const residence=residenceActive;const permitted=recovering||plannedMood==='quiet'||input.unsettled||input.spatialReady===false&&room?[base]:residence||input.spatialReady===false?[base,'abstract']:plannedScoreRegistry.subjects;allowedSubjects=allowedSubjects.filter(k=>permitted.includes(k));if(!allowedSubjects.length)allowedSubjects=[input.soloSubject||base];}
+    if(!plannedPick&&residenceActive&&!input.soloSubject){const base=room?'room':'head';allowedSubjects=allowedSubjects.filter(k=>k===base||k==='abstract');if(!allowedSubjects.length)allowedSubjects=[base];}
     const sw=subjectWeights({profile,story,grid,exposure:subjectExposure,recent:subjectRecent,allowed:allowedSubjects});if(cueNow?.type==='drop'&&cueNow.families.includes('spatial')){const target=head?'room':'head';if(sw[target])sw[target]*=1.6;}
     if(plannedPick){const base=room?'room':'head';if(sw[base])sw[base]*=2.2;if(sw.abstract)sw.abstract*=plannedMood==='peak'?1.65:.80;for(const s of ['ball','can','cheese','sponge'])if(sw[s])sw[s]*=.52;}
     const subject=weighted(allowedSubjects,k=>sw[k],random);
     subjectRecent=[subject,...subjectRecent].slice(0,4);subjectSelections[subject]++;baseShotDue=false;
     if(!input.soloSubject&&(subject==='ball'||subject==='can'||subject==='cheese'||subject==='sponge')){const unusual=!plannedPick&&subject!=='cheese'&&subject!=='sponge'&&input.canNavigate!==false&&(room||random()<.18)&&random()<(.26+.14*energy+.10*(profile.mechanical||0));const v=unusual?variant(['surreal','multiples'],'room object '+subject,v=>v==='surreal'?1.5+energy:1+texture):objectForm(subject);const p=directPlan(subject,'object',v,story,grid);if(unusual)p.target='room';if(p.variant==='portrait'&&(!plannedPick||input.effectIds?.length))p.effect=variant(input.effectIds||Array.from({length:43},(_,i)=>i),'optics',v=>opticalAffinity(input,v));p.cueEvidence=cueEvidence(cueNow,input,'object',true);return p;}
-    if(!input.unsettled&&input.canNavigate!==false&&(!plannedPick||clock-plannedLastSubjectStart>=65)&&(subject==='head'&&!head||subject==='room'&&!room)){const p=directPlan(subject,'subject',subject,story,grid);p.cueEvidence=cueEvidence(cueNow,input,'subject',true);return p;}
+    if(!input.unsettled&&input.canNavigate!==false&&!residenceActive&&(subject==='head'&&!head||subject==='room'&&!room)){const p=directPlan(subject,'subject',subject,story,grid);p.cueEvidence=cueEvidence(cueNow,input,'subject',true);return p;}
     if(input.soloSubject){candidates=candidates.filter(k=>(input.soloSubject==='head'?['portrait','ensemble','cloud','celestial','peel','geometry','optics']:['portrait','cloud','optics']).includes(k));}
     else if(subject==='abstract'){candidates=candidates.filter(k=>k==='celestial'||k==='cloud');}
     else candidates=candidates.filter(k=>!['celestial','cloud'].includes(k));
     if(input.canNavigate===false||retainBase)candidates=candidates.filter(k=>k!=='spatial');
     if(input.unsettled)candidates=candidates.filter(k=>['portrait','optics'].includes(k));
-    if(plannedPick){const permitted=recovering?['portrait']:plannedMood==='quiet'?['portrait','optics']:['portrait','ensemble','celestial','spatial','cloud','geometry','optics'];candidates=candidates.filter(k=>permitted.includes(k));if(!input.effectIds?.length)candidates=candidates.filter(k=>k!=='optics');if(clock-plannedLastSubjectStart<65)candidates=candidates.filter(k=>k!=='spatial');}
+    if(plannedPick){const permitted=recovering?['portrait']:plannedMood==='quiet'?['portrait','optics']:['portrait','ensemble','celestial','spatial','cloud','geometry','optics'];candidates=candidates.filter(k=>permitted.includes(k));if(!input.effectIds?.length)candidates=candidates.filter(k=>k!=='optics');if(residenceActive)candidates=candidates.filter(k=>k!=='spatial');}
+    if(!plannedPick&&residenceActive)candidates=candidates.filter(k=>k!=='spatial');
     if(!candidates.length)candidates=['portrait'];
     for(const k of candidates){debt[k]+=shares[k];deferred[k]++;}
     const overdue=candidates.filter(k=>deferred[k]>=(openingDue[k]??Math.ceil(1.55/shares[k])));
@@ -262,7 +267,7 @@
     let side=random()<.5?-1:1;if(side===lastSide&&sideRun>=2)side=-side;
     sideRun=side===lastSide?sideRun+1:1;lastSide=side;
     if(mk&&!motifs.has(mk)){if(motifs.size>=64)motifs.delete(motifs.keys().next().value);motifs.set(mk,{family:k,variant:choice});}
-    if(cueNow)cue=null;selections[k]++;lastStart=clock;if(k==='spatial'){lastSpatial=clock;if(plannedPick)plannedLastSubjectStart=clock;}
+    if(cueNow)cue=null;selections[k]++;lastStart=clock;if(k==='spatial'){lastSpatial=clock;plannedLastSubjectStart=clock;}
     // An embellishment belongs to an established portrait/room lease, not a
     // second independent subject selector. Keep the original modes reachable.
     let auxiliary=null;
@@ -275,7 +280,7 @@
       sign:random()<.5?-1:1,region:variant([0,1,2,3,6,7,8],'regions'),axis:Math.floor(random()*3)};
   }
   function directPlan(subject,family,variant,story={},grid={}){
-    if(plannedPick&&['subject','object'].includes(family))plannedLastSubjectStart=clock;
+    if(['subject','object'].includes(family))plannedLastSubjectStart=clock;
     const [lo,hi]=spans[family];let length=lo+(hi-lo)*random();const pace=grid?.confidence>.55&&!grid.held&&Number.isFinite(grid.bpm)?clamp((grid.bpm-100)/80,-.4,.6):0;length*=1-.22*pace;if(plannedPick)length=Math.max(28,length);
     selections[family]++;lastStart=clock;
     return {id:++number,subject,family,variant,side:random()<.5?-1:1,count:0,length,age:0,progress:0,dominance:0,cue:'subject evolution',support:'color',target:subject==='room'?'room':'head',sign:1,region:0,axis:0};
```

## Exact test
```js
import fs from 'node:fs';
import assert from 'node:assert/strict';
const load=p=>import('data:text/javascript;base64,'+fs.readFileSync(new URL(p,import.meta.url)).toString('base64'));
const old=await load('../source/engine/review-next1-auto1-composition-cuelease2.js'),candidate=await load('./review-next1-auto1-composition-dwell-review.js');
function rng(seed){let state=seed>>>0;return ()=>{state=(state+0x6D2B79F5)>>>0;let t=state;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;}}
function run(d,seed,audible,minimum){
 let scene='head',lastId=null,lastRotation=null,rows=[],samples=[],violations=0,min=Infinity,rotations=0,supportErrors=0;
 for(let frame=0;frame<3600;frame++){
  const t=frame*.1,dt=.1,energy=audible?[.12,.45,.82,.52][Math.floor(t/28+seed)%4]:.42,ring=t%24,major=audible&&Math.abs(ring)<.02?{type:'section',strength:.75,t}:null,upcoming=audible?{type:'resolution',strength:.68,t:Math.floor(t/24+1)*24}:null;
  const input={enabled:true,available:true,hardSettled:true,settled:true,busy:false,spatialReady:true,scene,maxCopies:4,largeEnsembles:true,canNavigate:true,musicPresent:audible,time:audible?t:null,track:audible?'synthetic-fixture':'silent-example',story:{energy,major,planned:upcoming},grid:audible?{confidence:.8,held:false,rhythmicEvidence:true,period:.5,bpm:120,meter:4,meterConfidence:.8,phase:(t%.5)/.5,beatInBar:Math.floor(t/.5)%4+1}:null,cloudReady:true};
  if(minimum!==undefined)input.minSubjectResidence=minimum;
  const p=d.update(dt,input),mix=d.controls(dt);
  const count=['allowPalette','allowChapter','allowMaterial','allowLight'].filter(k=>mix[k]).length;
  if(count>1||(count&&mix.phase!=='hold'))supportErrors++;
  if(frame%10===0)samples.push(JSON.stringify([p,mix]));
  if(!p||p.id===lastId)continue;lastId=p.id;rows.push(JSON.stringify(p));
  if(['subject','object','spatial'].includes(p.family)){rotations++;const clock=d.diagnostics().clock;if(lastRotation!=null){const interval=clock-lastRotation;min=Math.min(min,interval);if(interval<64.9999)violations++;}lastRotation=clock}
  if(p.family==='subject')scene=p.subject;else if(p.family==='spatial')scene=p.variant==='window'?'room':p.variant==='windowReverse'?'head':scene;else if(p.family==='object')scene=p.target==='room'?'room':'head';
 }
 return {rows,samples,rotations,violations,min,supportErrors};
}
let summary={ordinaryExact:0,plannedExact:0,controlSamplesExact:0,baselineRotations:0,baselineBelow65:0,candidateRotations:0,candidateBelow65:0,candidateMin:Infinity,supportErrors:0};
for(const audible of [false,true])for(let seed=0;seed<100;seed++){
 const a=run(old.createCompositionDirector(rng(seed)),seed,audible),b=run(candidate.createCompositionDirector(rng(seed)),seed,audible);
 assert.deepEqual(a.rows,b.rows);assert.deepEqual(a.samples,b.samples);summary.ordinaryExact+=a.rows.length;summary.controlSamplesExact+=a.samples.length;
 const p=run(old.createPlannedCompositionDirector(seed),seed,audible),q=run(candidate.createPlannedCompositionDirector(seed),seed,audible,5);
 assert.deepEqual(p.rows,q.rows);assert.deepEqual(p.samples,q.samples);summary.plannedExact+=p.rows.length;summary.controlSamplesExact+=p.samples.length;
 const opt=run(candidate.createCompositionDirector(rng(seed)),seed,audible,65);
 assert.equal(opt.violations,0);assert.equal(opt.supportErrors,0);
 summary.baselineRotations+=a.rotations;summary.baselineBelow65+=a.violations;summary.candidateRotations+=opt.rotations;summary.candidateBelow65+=opt.violations;summary.candidateMin=Math.min(summary.candidateMin,opt.min);summary.supportErrors+=opt.supportErrors;
}
console.log(JSON.stringify({...summary,syntheticOnly:true,frames:3600*200*5},null,2));
```

## Next bounded palette and material lookahead proposal
The existing director already accepts trusted musical cues eight seconds ahead and can hold a free lease for an imminent cue under 2.5 seconds. It already has enter/establish/hold/exit envelopes, motif recurrence and exactly one support window per hold. The following is a proposal, not implementation or whole-track forecast:

- At entry to a stable planned lease, choose one eligible support intent for that lease with a seeded weighted draw; don't re-sample per frame. Reuse existing candidate family rules and accepted material/palette registries only. Spatial, auxiliary, unsettled and unavailable leases allow no new support. Quiet portrait remains light-only. No new effect registrations.
- A valid observed cue within the existing eight-second horizon may adjust weights: harmony can modestly favor palette evolution, resolution light, buildup established material; otherwise use family/mood weights. An unsupported, expired, weak, or too-distant cue offers no influence. Never predict unobserved audio or override a currently settled scene.
- Prefer a different compatible palette/material after a recent change, gently lean towards the existing motif's color family, and plan a fade back to recognizable form. Keep the already published isolated Palette1 one-move-per-eligible-lease cap. A support intent is permission, not permission to bypass its own director/readiness; if the intended support is not safe, retain current values rather than choose an unrelated effect.
- First test pure selection with synthetic cue profiles and frozen actual capability/compatibility tables, verifying seeded repeatability, single support choice, zero overlapping windows, bounds for future cue timestamps and no influence from weak/expired/held/unsupported cues. Then integrate only into a distinct Advanced guided fixture; compare actual transition frames and source recovery before automatic enrollment.

This proposal does not alter the source module. Registry evidence: 30 experimental enrollment records, all unbound and ineligible; do not enroll Stitch, ASCII, predictive datamosh, mixed-media, or other held studies before native/source-specific artistic acceptance.
