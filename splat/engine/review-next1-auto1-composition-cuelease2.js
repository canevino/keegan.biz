/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
const clamp = (x, low = 0, high = 1) => Math.min(high, Math.max(low, x));
const families = ['portrait', 'ensemble', 'celestial', 'spatial', 'cloud', 'peel', 'geometry', 'optics', 'subject', 'object'];
const shares = {portrait:.17, ensemble:.14, celestial:.18, spatial:.18, cloud:.08, peel:.08, geometry:.08, optics:.12,subject:.10,object:.15};
const spans = {portrait:[15,25], ensemble:[30,42], celestial:[31,43], spatial:[12,20], cloud:[21,27], peel:[18,25], geometry:[15,22], optics:[27,38],subject:[23,33],object:[26,38]};
const mix=(a,b,t)=>a+(b-a)*t;
const lanes=['camera','geometry','optics','light','color','texture'];
const laneTargets={portrait:[.85,.34,.53,.80,.85,.56],ensemble:[.42,.18,.25,.78,.74,.35],celestial:[.38,.12,.28,.50,.70,.78],spatial:[.15,0,.06,.38,.23,.10],cloud:[.36,.14,.25,.62,.63,.68],peel:[.34,.08,.20,.75,.60,.34],geometry:[.50,.72,.24,.55,.52,.32],optics:[.48,.24,1,.52,.65,.40],subject:[.75,.10,.34,.75,.90,.42],object:[.75,.20,.72,.75,.95,.62],rest:[.70,.10,.08,.46,.60,.20]};
// Only the selected visual lane receives full-scale structural emphasis.
const eventFamily={drop:['geometry','spatial','ensemble','optics'],buildup:['celestial','ensemble','geometry'],resolution:['portrait','cloud','celestial'],section:['spatial','ensemble','celestial'],rise:['geometry','ensemble','celestial'],harmony:['celestial','portrait','peel'],'instrument-in':['ensemble','geometry','optics'],'instrument-out':['portrait','cloud'],'layer-in':['geometry','optics'],'layer-out':['portrait','cloud'],fall:['cloud','portrait']};
const unusualOptics=new Set([7,8,14,16,17,18,22,27,28,34,37]);
const opticalAffinity=(input,v)=>Math.max(.25,input.effectAffinity?.[v]??1);
// Keep all 43 roles and the original exhaustive no-repeat bag. On a quiet,
// already visible intact head only, prefer more readable nominations before
// destructive folding and intentional color distortion. A measured major
// cue, impact, or different source keeps the original full visual grammar.
const portraitRisk=Object.freeze({1:.65,5:.50,13:.50,34:.50,37:.50,38:.65});
function readablePortraitOptics(input,subject){const x=input.subjectVisibility,s=input.story;if(input.portraitOpticalBias!==true||subject!=='head'||input.scene!=='head'||!x||!s||s.major||s.drop||!['head','room','ball','can','sponge','cheese','abstract'].every(k=>Number.isFinite(x[k]))||!['energy','impact','pressure'].every(k=>Number.isFinite(s[k])))return false;return x.head>=.8&&Math.max(x.room,x.ball,x.can,x.sponge,x.cheese,x.abstract)<=.22&&s.energy<.62&&s.impact<.55&&s.pressure<.65;}

const impactFamily={geometry:'geometry',optics:'optics',space:'spatial',light:'portrait'};
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const register = keys => Object.fromEntries(keys.map(k => [k,0]));

// Sample the audible transport once per RAF. Discontinuities re-anchor the clock
// without replaying skipped cues. Guided playback without a source uses elapsed time.
export function createVisualTransport() {
  let last = null, source = null, serial = null, alignment = null;
  return (elapsed, sample, playing = true) => {
    const t = sample?.time, live = Number.isFinite(t);
    // Visual sync offset is measured on a different clock configuration;
    // a small deliberate slider move is not real elapsed playback.
    const alignmentJump=live&&last!==null&&source===sample.source&&serial===sample.serial&&Number.isFinite(sample.alignment)&&Number.isFinite(alignment)&&sample.alignment!==alignment;
    const jump = live && (alignmentJump || source !== sample.source || serial !== sample.serial ||
      last === null || t < last - .05 || t - last > Math.max(.7, elapsed * 2 + .1));
    const advance = !playing ? 0 : live ? jump ? 0 : clamp(t-last,0,2) : clamp(elapsed,0,2);
    const dt=clamp(advance,0,.2);
    last = live ? t : null;
    source = sample?.source;
    serial = sample?.serial;
    alignment = sample?.alignment;
    const audio=sample&&Array.isArray(sample.rawBands)&&Array.isArray(sample.bands)&&Array.isArray(sample.rhythm)&&Array.isArray(sample.accent)?{rawBands:sample.rawBands.slice(),bands:sample.bands.slice(),rhythm:alignmentJump?[0,0,0,0]:sample.rhythm.slice(),accent:alignmentJump?[0,0,0]:sample.accent.slice()}:null;
    return {dt,elapsed:advance, time:live ? t : null, grid:alignmentJump?null:sample?.grid || null, jump,...(alignmentJump?{alignmentJump:true}:{}),...(audio||{})};
  };
}

export const primarySubjects=['head','room','ball','can','cheese','sponge','abstract'];
export function subjectWeights({profile={},story={},grid={},exposure={},recent=[],allowed=primarySubjects}={}){
 const v=k=>clamp(profile[k]||0), total=Object.values(exposure).reduce((a,b)=>a+b,0)||1;
 const tempo=grid?.confidence>.55&&!grid.held&&Number.isFinite(grid.bpm)?clamp((grid.bpm-85)/85):0;
 const fit={head:1+.50*v('voice')+.22*v('acoustic'),room:1.45+.50*v('acoustic')+.35*v('strings'),ball:1+.65*v('drum')+.55*tempo,can:1+.60*v('mechanical')+.48*v('synth')+.25*tempo,cheese:1,sponge:1,abstract:1+.68*v('atmospheric')+.42*v('strings')+.35*(story.harmony||0)};
 const target={head:.12,room:.38,ball:.14,can:.13,cheese:.05,sponge:.05,abstract:.13};
 return Object.fromEntries(allowed.map(k=>[k,fit[k]*Math.exp(clamp((target[k]-(exposure[k]||0)/total)*5,-2,2))*(recent[0]===k?.20:recent[1]===k?.60:1)]));
}
export function chooseOpeningSubject(random=Math.random){return weighted(primarySubjects,k=>({head:1.6,room:1.2,ball:1,can:1,cheese:0,sponge:0,abstract:.8})[k],random);}
// Shared phase metadata. A plan may keep its geometry after the nominal exit
// while a crossing is busy; no other primary subject can then acquire the lease.
export function compositionEnvelope(plan){
 if(!plan)return {phase:'recovery',amount:0,hold:0,attack:0,establish:0,release:0};
 const length=Math.max(.01,plan.length||0),age=clamp(plan.age||0,0,length);
 const attack=Math.min(5,length*.18),establish=Math.min(3,length*.13),release=Math.min(6,length*.23);
 const end=length-release,phase=age<attack?'enter':age<attack+establish?'establish':age<end?'hold':'exit';
 return {phase,amount:ease(age/attack)*ease((length-age)/release),hold:Math.max(0,end-attack-establish),attack,establish,release};
}
// Cue evidence describes a selected family, never actual rendered alignment.
function cueEvidence(cueNow,input,family,direct=false){
  if(!cueNow)return null;
  return Object.freeze({type:cueNow.type,
    expectedFamilies:Object.freeze(cueNow.families.slice()),
    familyFit:direct?null:cueNow.families.includes(family),
    offsetSeconds:Number.isFinite(input.time)?input.time-cueNow.t:null,
    scope:direct?'direct subject / not classified':'selected structural family',...(input.cueTrace===true?{traceKey:cueNow.key,traceTime:cueNow.t}:{})});
}
function weighted(keys, weight, random) {
  const values = keys.map(weight);
  let cursor = random() * values.reduce((a,b) => a+b,0);
  for (let i=0;i<keys.length;i++) if ((cursor-=values[i]) < 0) return keys[i];
  return keys[keys.length-1];
}

// Explicit opt-in score eligibility. New guided-only IDs require a reviewed adapter and native acceptance.
export const plannedScoreRegistry=Object.freeze({
 subjects:Object.freeze(['head','room','ball','can','cheese','sponge','abstract']),
 effects:Object.freeze({quiet:Object.freeze([0,6,15,31,33,39]),steady:Object.freeze([0,1,2,6,7,15,20,24,25,27,28,29,30,31,33,39,41]),peak:Object.freeze([0,4,6,7,13,15,20,22,24,25,27,28,29,30,33,36,37,38,39,40,41])}),
 variants:Object.freeze({headGeometry:Object.freeze([0,1,2,4,5,7,9,10,11,20,21,22]),roomGeometry:Object.freeze([0,1,2,4,5,11,13,14]),formations:Object.freeze(['row','echo','snake']),headSky:Object.freeze([0,1,4]),roomSky:Object.freeze([0,4]),clouds:Object.freeze(['cloud','ring']),headRoutes:Object.freeze(['window']),roomRoutes:Object.freeze(['windowReverse'])}),
 heldStudies:Object.freeze(['stitch-overlay','knit','ASCII reconstruction','falling glyphs','predictive datamosh','Donetsk embroidery','optical density','calligraphic branches','paired eyes','charcoal','hex glyph tunnel','regional voxel material','room-specific image tear']),
});
export const plannedScoreSeed=raw=>typeof raw==='string'&&/^\d{1,10}$/.test(raw)&&Number(raw)<=0xffffffff?Number(raw):0x53434f52;
function plannedRandom(seed){let state=seed>>>0;return ()=>{state=(state+0x6D2B79F5)>>>0;let t=state;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
const scoreStriking=new Set(['ensemble','celestial','spatial','cloud','peel','geometry','optics','object','subject']);
const scoreCueTypes=new Set(['drop','buildup','resolution','section','rise','fall','harmony']);
function scoreVariantPool(pool,tag,mood){
 const r=plannedScoreRegistry.variants;
 const allowed=tag==='face shapes'?r.headGeometry:tag==='room shapes'?r.roomGeometry:tag==='full formations'||tag.startsWith('small formations ')?r.formations:tag==='head sky'?r.headSky:tag==='room sky'?r.roomSky:tag==='clouds'?r.clouds:tag==='head routes'?r.headRoutes:tag==='room routes'?r.roomRoutes:tag==='optics'?plannedScoreRegistry.effects[mood]:null;
 if(!allowed)return pool;
 return pool.filter(v=>allowed.includes(v)&&(!(tag==='full formations'||tag.startsWith('small formations '))||v!=='snake'||mood==='peak'));
}
export function plannedOpticalTargets(plan,profiles,strength=1,gate=1){
 const out=new Float32Array(43);if(!plan||!Number.isFinite(strength)||!Number.isFinite(gate))return out;
 const k=plan.family==='optics'?plan.variant:plan.family==='object'&&plan.variant==='portrait'?plan.effect:-1;
 const allow=plannedScoreRegistry.effects[plan.scoreMood]||plannedScoreRegistry.effects.steady;
 if(!Number.isInteger(k)||!allow.includes(k)||!profiles[k]||!Number.isFinite(plan.dominance))return out;
 const gain=plan.scoreMood==='quiet'?.48:plan.scoreMood==='peak'?.90:.72;
 out[k]=clamp(strength)*clamp(gate)*clamp(plan.dominance)*profiles[k].max*gain;return out;
}
// One composition director owns every lease; this wrapper changes its seeded policies, not its executors.
function plannedLeaseSummary(plan,clock,previous,lastSwitch){
 const e=compositionEnvelope(plan),recovery=previous&&scoreStriking.has(previous.family)&&plan.family==='portrait',cue=plan.cue;
 const evidence=plan.cueEvidence;
 const reason=recovery?'recovery after '+previous.family:evidence?.familyFit===true?'selected family matches '+evidence.type+' cue':evidence?.familyFit===false?'observed '+evidence.type+' cue / different eligible family':evidence?.familyFit===null?'observed '+evidence.type+' cue / direct subject not classified':plan.scoreMood==='quiet'?'quiet phrase / restrained pool':plan.family==='subject'||plan.family==='object'?'eligible subject rotation':'seeded weighted '+plan.scoreMood+' choice';
 return Object.freeze({id:plan.id,subject:plan.subject,family:plan.family,variant:plan.variant??null,opticalLead:plan.family==='optics'?plan.variant:plan.family==='object'?plan.effect??null:null,theme:plan.scoreTheme,mood:plan.scoreMood,reason,cue,cueEvidence:evidence||null,start:clock,duration:plan.length,phases:Object.freeze({enter:e.attack,establish:e.establish,hold:e.hold,exit:e.release}),subjectSwitchCooldown:Math.max(0,65-(clock-lastSwitch))});
}
export function createPlannedCompositionDirector(seed=0x53434f52){
 const stable=Number.isInteger(seed)&&seed>=0&&seed<=0xffffffff?seed>>>0:0x53434f52;
 let core,mood='steady',last=null,filteredCue=null,plan=null,recent=[],lastSwitch=-Infinity;
 function reset(){core=createCompositionDirector(plannedRandom(stable));mood='steady';last=null;filteredCue=null;plan=null;recent=[];lastSwitch=-Infinity;}
 reset();
 function update(dt,input={}){
  const audible=input.musicPresent===true&&Number.isFinite(input.time)&&!input.jump, energy=clamp(input.story?.energy||0);
  if(dt>0&&!input.jump){if(!audible)mood='steady';else if(mood==='quiet'&&energy>.34)mood='steady';else if(mood==='peak'&&energy<.61)mood='steady';else if(mood==='steady'&&energy<.22)mood='quiet';else if(mood==='steady'&&energy>.75)mood='peak';}
  const original=input.story||{},allowedCue=e=>audible&&e&&scoreCueTypes.has(e.type)?e:null;
  const story={...original,energy:audible?energy:.42,major:allowedCue(original.major),planned:allowedCue(original.planned),drop:audible&&original.drop===true,impact:audible?clamp(original.impact||0):0};
  if(!audible){story.harmony=0;story.texture=.3;}
  const tr=input.grid,grid=audible&&tr?.rhythmicEvidence===true&&tr.confidence>.55&&!tr.held&&Number.isFinite(tr.period)&&tr.period>.2?{...tr,meter:Number.isInteger(tr.meter)&&tr.meter>=2&&tr.meter<=12?tr.meter:0,meterConfidence:Number.isInteger(tr.meter)&&tr.meter>=2&&tr.meter<=12?clamp(tr.meterConfidence||0):0}:null;
  const effectIds=plannedScoreRegistry.effects[mood].filter(k=>!input.effectIds||input.effectIds.includes(k));
  filteredCue=story.major?.type||story.planned?.type||(story.drop?'drop':null);
  plan=core.update(input.jump?0:dt,{...input,story,grid,profile:audible?input.profile||{}:{},effectIds,time:audible?input.time:null,motif:audible?input.motif:null,planned:true,plannedMood:mood});
  if(plan&&plan.id!==last){last=plan.id;plan.scoreMood=mood;plan.scoreTheme=plan.motif??String(input.track??'untimed')+':'+Math.floor((plan.id-1)/3);const clock=core.diagnostics().clock;if(plan.family==='object'||plan.family==='subject'||plan.family==='spatial')lastSwitch=clock;recent.push(plannedLeaseSummary(plan,clock,recent[recent.length-1],lastSwitch));if(recent.length>24)recent.shift();}
  return plan;
 }
 return {update,reset,beginOpening:()=>null,controls:dt=>core.controls(dt),reject:id=>core.reject(id),occupancy:()=>core.occupancy(),diagnostics:(cueTrace=false)=>({...core.diagnostics(cueTrace),planned:{seed:stable,mood,theme:plan?.scoreTheme??null,planId:plan?.id??null,observedCue:filteredCue,recent:recent.slice()}})};
}

// A dry run uses a separate instance of the exact same scheduler. Never call it per RAF,
// never submit geometry/audio or present its assumed-ready fixture as a live forecast.
export function previewPlannedScore({seed=0x53434f52,seconds=180,trace=null}={}){
 const safeSeconds=Number.isFinite(seconds)?clamp(seconds,10,360):180,fixture=!Array.isArray(trace),director=createPlannedCompositionDirector(seed);
 const rows=[],seen=new Set();let scene='head',t=0;
 const n=fixture?Math.ceil(safeSeconds*10):Math.min(trace.length,3600);
 for(let i=0;i<n&&t<safeSeconds;i++){
  const entry=fixture?{dt:.1,input:{enabled:true,available:true,hardSettled:true,settled:true,busy:false,spatialReady:true,scene,maxCopies:4,largeEnsembles:true,canNavigate:true,musicPresent:false,time:null,track:'silent-example',story:{energy:.42},grid:null,cloudReady:true}}:trace[i];
  if(!entry||!Number.isFinite(entry.dt)||entry.dt<0||entry.dt>.2||!entry.input||typeof entry.input!=='object')continue;
  t+=entry.dt;const plan=director.update(entry.dt,entry.input);director.controls(entry.dt);
  if(plan&&!seen.has(plan.id)){seen.add(plan.id);const info=director.diagnostics().planned.recent.at(-1);if(info)rows.push(info);
   if(fixture){if(plan.family==='subject')scene=plan.subject;else if(plan.family==='spatial')scene=plan.variant==='window'?'room':plan.variant==='windowReverse'?'head':scene;else if(plan.family==='object')scene=plan.target==='room'?'room':'head';}
  }
 }
 return Object.freeze({kind:fixture?'assumed-ready silent example':'supplied trace replay',nativeProof:false,seed:director.diagnostics().planned.seed,seconds:t,rows:Object.freeze(rows),note:fixture?'No audio, rendering, or native readiness; scene changes are simplified. Real playback can choose different leases.':'Only supplied input observations were replayed; not a rendered or future-audio forecast.'});
}
export function createCompositionDirector(random = Math.random) {
  const debt = register(families), deferred = register(families);
  const motifs=new Map(), actual=register(families), selections=register(families);
  let laneMix=laneTargets.rest.slice(), clock=0, track=null, cue=null, cueKey=null, lastStart=-Infinity, lastSpatial=-Infinity, lastScene=null, sceneAge=0, settling=false, settleAge=0, scheduled=null, cueDeferralDeadline=null, rejected=0;
  const keyFor=input=>input.motif==null?null:String(input.track??'')+':'+String(input.motif);
  function rememberCue(input){
    const t=input.time,story=input.story||{};if(!Number.isFinite(t))return;
    const event=story.major||story.planned;
    const eligible=event&&event.strength>=.58&&eventFamily[event.type]&&Number.isFinite(event.t)&&event.t>=t-.5&&event.t<=t+8;
    const hit=story.drop?{t,type:'drop',strength:Math.max(.7,story.impact||0),families:[impactFamily[story.impactLane]||'geometry']}:eligible?{t:event.t,type:event.type,strength:event.strength,families:eventFamily[event.type]}:null;
    const cueId=e=>e&&Number.isFinite(e.t)?e.type+':'+Math.round(e.t*2):null;
    const predicted=!!(hit&&!story.drop&&!story.major&&event===story.planned&&event.t>t+.025);
    // A score forecast can be revised, unlike an already-arrived actual cue.
    // Do not hold a transition for a future event that has disappeared from
    // the current score (or was withdrawn during verified silence).
    if(cue?.predicted&&(input.musicSilence===true||cue.t>t+.025&&cueId(story.planned)!==cue.key&&cueId(story.major)!==cue.key)){
      cue=null;cueKey=scheduled=cueDeferralDeadline=null;
    }
    if(hit){
      const key=cueId(hit);
      if(cue?.key===key&&!predicted)cue.predicted=false;
      if(key!==cueKey&&(!cue||hit.type==='drop'||hit.strength>=cue.strength||cue.t<t-1)){cue={...hit,key,predicted};cueKey=key;}
    }
    if(cue&&t>cue.t+1.6)cue=null;
  }
  const occupancy = register(['portrait','architecture','layered','abstract']);
  let opticalTurn=0,lastOrdinarySky=null;
  const choices = new Map(), objectFormBags=new Map(), subjectExposure=register(primarySubjects), subjectSelections=register(primarySubjects);let subjectRecent=[];
  let number=0, current=null, rest=0, recent=[], lastSide=1, sideRun=0,lastAuxiliary=-Infinity,baseShotDue=false;
  let lastCountedJersey=-Infinity;
  let trioTurn=0,fullWait=0,firstFullDue=5+Math.floor(random()*4),shownSerpent=false,plannedPick=false,plannedMood='steady',plannedRecoveryDue=false,plannedLastSubjectStart=-Infinity;
  let openingDue={ensemble:3+Math.floor(random()*3),celestial:3+Math.floor(random()*3),peel:5};
  // Shuffle without replacement within each eligible family. A rare variant
  // earns its turn even with a steady track. A changed scene has its own pool.
  function variant(pool, tag, affinity = () => 1, highlight=null, priority=false) {
    if(plannedPick){pool=scoreVariantPool(pool,tag,plannedMood);if(!pool.length)throw Error('Planned score has no eligible '+tag);}
    const previous = choices.get(tag) || {used:[], last:null, featured:false};
    let eligible = pool.filter(x => !previous.used.includes(x));
    if (!eligible.length) { previous.used=[]; eligible=pool.filter(x=>x!==previous.last); }
    // The head/room pools share the visible sky motif history. A context switch
    // must not immediately repeat the last sky merely because its local bag is new.
    const ordinarySky=!plannedPick&&(tag==='head sky'||tag==='room sky');
    if(ordinarySky&&lastOrdinarySky!==null&&pool.length>1&&eligible.includes(lastOrdinarySky)){
      const other=eligible.filter(x=>x!==lastOrdinarySky);
      // Defer the final remaining bag entry until another motif is shown; do
      // not erase its eligibility or falsify the bag's no-replacement history.
      eligible=other.length?other:pool.filter(x=>x!==lastOrdinarySky);
    }
    if(highlight!==null&&!previous.featured&&(previous.used.length>=1||priority)&&eligible.includes(highlight))eligible=[highlight];
    if(tag==='optics'&&eligible.length&&opticalTurn++%2===0){
      const raster=eligible.filter(k=>[7,8,28].includes(k)), unusual=eligible.filter(k=>unusualOptics.has(k));
      if(raster.length)eligible=raster;else if(unusual.length)eligible=unusual;
    }
    const k = weighted(eligible.length ? eligible : pool, affinity, random);
    if(k===highlight)previous.featured=true;
    if(!ordinarySky||!previous.used.includes(k))previous.used.push(k); previous.last=k; choices.set(tag,previous);
    if(ordinarySky)lastOrdinarySky=k;
    return k;
  }
  // Ordinary object leases keep the authored 4:1 intact-to-cloud ratio.
  // A two-item no-replacement pool otherwise makes every second lease a cloud.
  function objectForm(subject){
    const b=objectFormBags.get(subject)||{remaining:[],last:null};
    if(!b.remaining.length)b.remaining=['portrait','portrait','portrait','portrait','cloud'];
    const eligible=b.remaining.map((v,i)=>({v,i})).filter(({v})=>b.last!=='cloud'||v!=='cloud');
    const choice=eligible[Math.floor(random()*eligible.length)]||eligible[eligible.length-1];
    const v=b.remaining.splice(choice.i,1)[0];b.last=v;objectFormBags.set(subject,b);return v;
  }
  function pick(input,allowCue=true) {
    plannedPick=input.planned===true;plannedMood=input.plannedMood||'steady';const recovering=plannedPick&&plannedRecoveryDue;if(recovering)plannedRecoveryDue=false;
    const {scene='head',maxCopies=0,story={},profile={},grid}=input;
    const head=scene==='head', portrait=scene==='portrait', room=scene==='room';
    const visibleHead=!room, pileReady=!plannedPick&&head&&(input.pileReady??maxCopies>=4), canEnsemble=(head||portrait)&&maxCopies>=1||pileReady;
    let candidates=families.filter(k=> !['subject','object'].includes(k) && (k!=='ensemble'||canEnsemble) && (k!=='peel'||visibleHead) &&
      (k!=='cloud'||input.cloudReady!==false) && (k!=='spatial'||input.spatialReady!==false&&clock-lastSpatial>15&&(!room||sceneAge>=22)));
    const mk=keyFor(input),motif=mk?motifs.get(mk):null, cueNow=allowCue&&cue&&Number.isFinite(input.time)&&Math.abs(cue.t-input.time)<=1.6?cue:null;
    const total=Object.values(occupancy).reduce((a,b)=>a+b,0)||1;
    const owed = k => clamp(({portrait:.18,architecture:.40,layered:.20,abstract:.22}[k]-occupancy[k]/total)*3.6,-.65,1.05);
    const energy=story.energy||0, texture=story.texture||0, harmony=story.harmony||0;
    const fit = {portrait:.5+owed(room?'architecture':'portrait'), ensemble:.5+texture+owed('layered'), celestial:.55+harmony+owed('abstract'),
      spatial:.6+owed(head?'architecture':'portrait')+(head?.85:0)+(story.drop&&story.impactLane==='space'?2:0),
      cloud:.26+texture+owed('abstract'), peel:.35+energy, geometry:.45+energy, optics:.4+(profile.mechanical||0)};
    // Fixed camera and unfinished geometry cannot safely start a layout change.
    const retainBase=(head||room)&&baseShotDue&&!input.unsettled;
    let allowedSubjects=input.soloSubject?[input.soloSubject]:input.unsettled?[room?'room':'head']:retainBase||room&&sceneAge<30?[scene]:input.canNavigate===false?(room?['room','abstract']:head?['head','ball','can','cheese','sponge','abstract']:['head','abstract']):primarySubjects;
    if(plannedPick){const base=room?'room':'head';const residence=clock-plannedLastSubjectStart<65;const permitted=recovering||plannedMood==='quiet'||input.unsettled||input.spatialReady===false&&room?[base]:residence||input.spatialReady===false?[base,'abstract']:plannedScoreRegistry.subjects;allowedSubjects=allowedSubjects.filter(k=>permitted.includes(k));if(!allowedSubjects.length)allowedSubjects=[input.soloSubject||base];}
    const sw=subjectWeights({profile,story,grid,exposure:subjectExposure,recent:subjectRecent,allowed:allowedSubjects});if(cueNow?.type==='drop'&&cueNow.families.includes('spatial')){const target=head?'room':'head';if(sw[target])sw[target]*=1.6;}
    if(plannedPick){const base=room?'room':'head';if(sw[base])sw[base]*=2.2;if(sw.abstract)sw.abstract*=plannedMood==='peak'?1.65:.80;for(const s of ['ball','can','cheese','sponge'])if(sw[s])sw[s]*=.52;}
    const subject=weighted(allowedSubjects,k=>sw[k],random);
    subjectRecent=[subject,...subjectRecent].slice(0,4);subjectSelections[subject]++;baseShotDue=false;
    if(!input.soloSubject&&(subject==='ball'||subject==='can'||subject==='cheese'||subject==='sponge')){const unusual=!plannedPick&&subject!=='cheese'&&subject!=='sponge'&&input.canNavigate!==false&&(room||random()<.18)&&random()<(.26+.14*energy+.10*(profile.mechanical||0));const v=unusual?variant(['surreal','multiples'],'room object '+subject,v=>v==='surreal'?1.5+energy:1+texture):objectForm(subject);const p=directPlan(subject,'object',v,story,grid);if(unusual)p.target='room';if(p.variant==='portrait'&&(!plannedPick||input.effectIds?.length))p.effect=variant(input.effectIds||Array.from({length:43},(_,i)=>i),'optics',v=>opticalAffinity(input,v));
      // A naturally selected intact object may reserve the same six-second
      // Jersey material window; no family, subject or normal effect is forced.
      // Admission later requires the actual matching stable single source.
      if(input.autoJerseyObjectNominate===true&&input.autoJerseyNominate===true&&!plannedPick&&!unusual&&head&&p.variant==='portrait'&&clock>=45&&clock-lastCountedJersey>=120&&!input.unsettled&&!input.busy&&!story.drop&&energy<.70&&(story.impactOptics||0)<.35&&random()<.55+.20*clamp(profile.texture||0)){p.materialStudy='counted-jersey';p.length=Math.max(29,p.length);lastCountedJersey=clock;}
      p.cueEvidence=cueEvidence(cueNow,input,'object',true);return p;}
    if(!input.unsettled&&input.canNavigate!==false&&(!plannedPick||clock-plannedLastSubjectStart>=65)&&(subject==='head'&&!head||subject==='room'&&!room)){const p=directPlan(subject,'subject',subject,story,grid);p.cueEvidence=cueEvidence(cueNow,input,'subject',true);return p;}
    if(input.soloSubject){candidates=candidates.filter(k=>(input.soloSubject==='head'?['portrait','ensemble','cloud','celestial','peel','geometry','optics']:['portrait','cloud','optics']).includes(k));}
    else if(subject==='abstract'){candidates=candidates.filter(k=>k==='celestial'||k==='cloud');}
    else candidates=candidates.filter(k=>!['celestial','cloud'].includes(k));
    if(input.canNavigate===false||retainBase)candidates=candidates.filter(k=>k!=='spatial');
    if(input.unsettled)candidates=candidates.filter(k=>['portrait','optics'].includes(k));
    if(plannedPick){const permitted=recovering?['portrait']:plannedMood==='quiet'?['portrait','optics']:['portrait','ensemble','celestial','spatial','cloud','geometry','optics'];candidates=candidates.filter(k=>permitted.includes(k));if(!input.effectIds?.length)candidates=candidates.filter(k=>k!=='optics');if(clock-plannedLastSubjectStart<65)candidates=candidates.filter(k=>k!=='spatial');}
    if(!candidates.length)candidates=['portrait'];
    for(const k of candidates){debt[k]+=shares[k];deferred[k]++;}
    const overdue=candidates.filter(k=>deferred[k]>=(openingDue[k]??Math.ceil(1.55/shares[k])));
    // A long room visit can hide full-size formations. If the device can fit
    // one, use the next eligible return to give that composition a turn.
    fullWait++;
    const seekFull=(!plannedPick||plannedMood==='peak')&&!shownSerpent&&input.largeEnsembles!==false&&fullWait>=firstFullDue;
    const priority=seekFull&&subject==='head'&&head&&maxCopies>=4?'ensemble':null;
    const permittedPriority=candidates.includes(priority)?priority:candidates.includes('peel')&&deferred.peel>=(openingDue.peel??12)?'peel':null;
    const k=weighted(permittedPriority?[permittedPriority]:overdue.length?overdue:candidates, id=>{
      const recurrence=id===recent[0] ? .035 : id===recent[1] ? .45 : 1;
      const remembered=motif?.family===id?2.15:1;
      const matching=cueNow?.families.includes(id)?1+2.6*cueNow.strength:1;
      const residence=id==='spatial'&&room?clamp((sceneAge-20)/35,.15,1):id==='spatial'&&head?1.55:1;
      const style=plannedPick?(plannedMood==='peak'&&['geometry','ensemble','celestial','optics'].includes(id)?2.1:plannedMood==='steady'&&['portrait','spatial'].includes(id)?1.55:1):1;
      return style*recurrence*remembered*matching*residence*Math.exp(clamp(debt[id]*2.55+fit[id],-2,5))*(overdue.length?deferred[id]:1);
    },random);
    delete openingDue[k];debt[k]=Math.max(-1,debt[k]-1);deferred[k]=0;recent=[k,...recent].slice(0,4);
    const [lo,hi]=spans[k];let length=lo+(hi-lo)*random();
    if(grid?.confidence>.6&&!grid.held&&grid.period>.2&&grid.meterConfidence>.55&&grid.meter){
      const bar=grid.period*grid.meter;length=Math.max(lo-1,Math.round(length/bar)*bar);
    }
    if(plannedPick)length=Math.max(recovering?20:plannedMood==='quiet'?26:22,length);
    let choice=null, role='lighting', count=0;
    if(k==='ensemble'){
      const cap=Math.min(8,maxCopies,portrait?2:8);
      choice=cap>=4?variant(pileReady?['snake','row','echo','merge','braid','budding','pile']:['snake','row','echo','merge','braid','budding'],'full formations',v=>(v==='snake'?2.8:v==='pile'?(.45+2*energy+1.8*(story.impact||0)):.9)*(motif?.variant===v?1.5:1),'snake',seekFull):
        variant([...(cap>=2?['row','echo','snake','merge','budding']:cap===1?['row','echo','merge','budding']:[]),...(pileReady?['pile']:[])],'small formations '+cap+' '+pileReady);
      count=choice==='pile'?0:cap<=1?cap:variant(Array.from({length:cap},(_,i)=>i+1),'size-'+cap,n=>.5+n/cap+energy*n/cap);
      if(!plannedPick&&!input.soloSubject&&head&&cap>=2&&!(seekFull&&cap>=4)&&trioTurn++%4===0){choice='trio';count=2;}
      if(['snake','braid'].includes(choice)&&cap>=4){count=Math.max(4,count);shownSerpent=true;}
      role='individual color';
    } else if(k==='celestial'){
      choice=variant(visibleHead?[0,1,2,3,4,5]:[0,2,3,4,5],visibleHead?'head sky':'room sky',v=>(v===4?3.4+2*(profile.atmospheric||0):v===1?.65:v===3?.45+energy:v===5?1.2+(profile.atmospheric||0):1+harmony)*(motif?.variant===v?1.5:1),4);
      role='star pulse';
    } else if(k==='spatial'){
      if(head){
        const pulse=grid?.confidence>.64&&!grid.held&&grid.meterConfidence>.55&&grid.bpm>=108;
        const routes=['window','nested','ear','earReverse','eyes','return','direct'];
        if(pulse)routes.push('pulse');
        choice=variant(routes,'head routes',v=>v==='window'?3.0:v==='earReverse'?1.0:v==='pulse'?2.6:1);
      } else if(room){
        choice=seekFull?'windowReverse':variant(['windowReverse','tv','floor','table','rearFurniture','windowWall','portrait'],'room routes',
          v=>v==='windowReverse'?1.4+Math.max(0,owed('portrait')):1);
      } else choice=seekFull?'head':variant(scene==='interior'?['room','head','portrait']:['head','room','interior'],'layout '+scene);
      role='destination light';
    } else if(k==='peel'){choice=variant(['curl','detach','slices','strata','embers'],'peels');role='under-surface';}
    else if(k==='geometry'){choice=variant(visibleHead?[0,1,2,3,4,5,6,7,9,10,11,12,20,21,22]:[0,1,2,3,4,5,6,11,12,13,14,15,16,17,18,19],visibleHead?'face shapes':'room shapes');role='material';}
    else if(k==='cloud'){choice=variant(['cloud','ring','ribbon'],'clouds',v=>v==='cloud'?4:1);role='rhythm';}
    else if(k==='optics'){const readable=readablePortraitOptics(input,subject);choice=variant(input.effectIds||Array.from({length:43},(_,i)=>i),'optics',v=>opticalAffinity(input,v)*(motif?.variant===v?1.4:1)*(readable?(portraitRisk[v]??1):1));role='color';}
    let side=random()<.5?-1:1;if(side===lastSide&&sideRun>=2)side=-side;
    sideRun=side===lastSide?sideRun+1:1;lastSide=side;
    if(mk&&!motifs.has(mk)){if(motifs.size>=64)motifs.delete(motifs.keys().next().value);motifs.set(mk,{family:k,variant:choice});}
    if(cueNow)cue=null;selections[k]++;lastStart=clock;if(k==='spatial'){lastSpatial=clock;if(plannedPick)plannedLastSubjectStart=clock;}
    // An embellishment belongs to an established portrait/room lease, not a
    // second independent subject selector. Keep the original modes reachable.
    let auxiliary=null,materialStudy=null;
    if(input.autoJerseyNominate===true&&!plannedPick&&!input.soloSubject&&k==='portrait'&&(head&&subject==='head'||room&&subject==='room')&&clock>=45&&clock-lastCountedJersey>=120&&!input.unsettled&&!input.busy&&!story.drop&&(story.energy||0)<.70&&(story.impactOptics||0)<.35&&random()<.55+.20*clamp(profile.texture||0)){materialStudy='counted-jersey';length=Math.max(29,length);lastCountedJersey=clock;}
    if(!materialStudy&&!plannedPick&&!input.soloSubject&&k==='portrait'&&clock>=45&&length>=18&&!input.unsettled&&!input.busy&&clock-lastAuxiliary>=65&&(head&&subject==='head'||room&&subject==='room')&&random()<.48){
      const pool=room?['ball-room','can-room','both-room']:['ball-eyes','ball-orbit','can-orbit'];
      auxiliary=variant(pool,'auxiliary '+scene);length=Math.max(22,length);lastAuxiliary=clock;
    }
    return {id:++number,subject,family:k,variant:choice,side,count,length,age:0,progress:0,cue:cueNow?.type||'evolution',cueEvidence:cueEvidence(cueNow,input,k),motif:mk,dominance:0,auxiliary,...(materialStudy?{materialStudy}:{}),
      support:role,target:head||k==='geometry'&&choice>=20||k==='celestial'&&choice===1?'head':room?'room':random()<.58?'head':'room',full:choice!=='curl',
      sign:random()<.5?-1:1,region:variant([0,1,2,3,6,7,8],'regions'),axis:Math.floor(random()*3)};
  }
  function directPlan(subject,family,variant,story={},grid={}){
    if(plannedPick&&['subject','object'].includes(family))plannedLastSubjectStart=clock;
    const [lo,hi]=spans[family];let length=lo+(hi-lo)*random();const pace=grid?.confidence>.55&&!grid.held&&Number.isFinite(grid.bpm)?clamp((grid.bpm-100)/80,-.4,.6):0;length*=1-.22*pace;if(plannedPick)length=Math.max(28,length);
    selections[family]++;lastStart=clock;
    return {id:++number,subject,family,variant,side:random()<.5?-1:1,count:0,length,age:0,progress:0,dominance:0,cue:'subject evolution',support:'color',target:subject==='room'?'room':'head',sign:1,region:0,axis:0};
  }
  function beginOpening(subject){subjectRecent=[subject];subjectSelections[subject]++;baseShotDue=subject==='head';if(subject==='ball'||subject==='can'||subject==='cheese'||subject==='sponge')current=directPlan(subject,'object','portrait');
    else if(subject==='abstract'){
      // The opening's authored variant and readiness proof are unchanged.
      // Count that visible candidate in both ordinary sky histories.
      current=directPlan(subject,'celestial',4);lastOrdinarySky=4;
      for(const tag of ['head sky','room sky'])choices.set(tag,{used:[4],last:4,featured:true});
    }
    else if(subject==='room')current=directPlan(subject,'subject','room');
    if(current){current.opening=true;current.phase='enter';}return current;}
  function reset(){trioTurn=0;current=null;opticalTurn=0;lastOrdinarySky=null;subjectRecent=[];for(const k of primarySubjects)subjectExposure[k]=subjectSelections[k]=0;rest=0;recent=[];choices.clear();objectFormBags.clear();motifs.clear();laneMix=laneTargets.rest.slice();clock=0;track=null;cue=cueKey=scheduled=cueDeferralDeadline=null;lastStart=lastSpatial=-Infinity;lastScene=null;sceneAge=0;settling=false;settleAge=0;rejected=0;for(const k of families)actual[k]=selections[k]=0;lastSide=1;sideRun=0;shownSerpent=false;fullWait=0;lastAuxiliary=-Infinity;lastCountedJersey=-Infinity;baseShotDue=false;plannedPick=false;plannedRecoveryDue=false;plannedMood='steady';plannedLastSubjectStart=-Infinity;firstFullDue=5+Math.floor(random()*4);
    openingDue={ensemble:3+Math.floor(random()*3),celestial:3+Math.floor(random()*3),peel:5};
    for(const k of families)debt[k]=deferred[k]=0;
    for(const k in occupancy)occupancy[k]=0;
  }
  function update(dt,input={}){
    dt=clamp(dt,0,.2);
    if(!input.enabled){current=null;rest=0;settling=false;scheduled=cueDeferralDeadline=null;cue=null;return null;}
    if(input.track!==undefined&&track!==input.track){track=input.track;motifs.clear();cue=cueKey=scheduled=cueDeferralDeadline=null;}
    if(input.jump){cue=cueKey=scheduled=cueDeferralDeadline=null;}
    clock+=dt;if(!input.jump)rememberCue(input);if(!cue)scheduled=cueDeferralDeadline=null;
    if(lastScene!==input.scene){lastScene=input.scene;sceneAge=0;}else sceneAge+=dt;
    const seen=input.abstract>.30?'abstract':input.layers>.25||['portrait','interior'].includes(input.scene)?'layered':input.scene==='room'?'architecture':'portrait';
    // Use rolling exposure, not lifetime totals. Long previous tracks cannot starve new compositions.
    const decay=Math.exp(-dt/480);for(const k in occupancy)occupancy[k]*=decay;occupancy[seen]+=dt;
    for(const k of families)actual[k]*=decay;
    const supplied=input.subjectVisibility||{head:input.scene==='head'?1:0,room:input.scene==='room'?1:0,abstract:input.abstract||0};
    const exposureTotal=primarySubjects.reduce((sum,k)=>sum+clamp(supplied[k]||0),0);
    for(const k of primarySubjects)subjectExposure[k]=subjectExposure[k]*decay+(exposureTotal>0?dt*clamp(supplied[k]||0)/exposureTotal:0);
    if(current){
      const previousAge=current.age;
      if((current.family==='object'||current.family==='subject')?input.available&&!input.busy:input.available||input.busy)current.age=Math.min(current.length,current.age+dt);
      current.progress=clamp(current.age/current.length);
      const envelope=compositionEnvelope(current);current.dominance=envelope.amount;current.phase=envelope.phase;
      if(input.available)actual[current.family]+=Math.max(0,current.age-previousAge)*current.dominance;
      // A long crossing retains its lease until the arrival completes.
      if(input.busy||current.age<current.length)return current;
      // Give the recovered base subject an established shot before another
      // standalone object, abstract composition, or layout change.
      baseShotDue=['subject','object','celestial','cloud','spatial'].includes(current.family);if(input.planned)plannedRecoveryDue=scoreStriking.has(current.family);
      rest=(current.family==='cloud'||current.family==='celestial'?3:2)+random()*2;
      settling=true;settleAge=0;current=null;
    }
    if(!input.available||input.busy||input.hardSettled===false)return null;
    if(settling||input.settled===false){settleAge+=dt;if(input.settled===false&&settleAge<8)return null;settling=false;}
    // Never force an exact passage or peel while previous geometry is still releasing.
    if(input.settled===false)input={...input,spatialReady:false,cloudReady:false,maxCopies:0,pileReady:false,unsettled:true};
    rest-=dt;
    const t=input.time,grid=input.grid, trusted=grid?.confidence>.55&&!grid.held;
    const audibleCue=cue&&Number.isFinite(t)&&cue.t<=t+.025&&cue.t>=t-1.6;
    const beat=trusted&&grid.phase<.16&&(grid.meterConfidence<.55||grid.beatInBar===1);
    // Prepare for an imminent structural cue rather than consuming the next slot one beat early.
    const futureCue=!!(cue&&Number.isFinite(t)&&cue.t>t+.025); if(rest<=0&&futureCue&&cue.t<t+2.5){cueDeferralDeadline??=clock+2.5;if(clock<cueDeferralDeadline){scheduled=cue.t;return null;}}
    if(rest>0||rest> -1.3&&trusted&&!beat&&!audibleCue)return null;
    if(dt===0||input.planned&&input.ending)return null;
    scheduled=cueDeferralDeadline=null;current=pick(input,!futureCue);settleAge=0;return current;
  }
  function controls(dt){
    const family=current?.family||'rest',env=compositionEnvelope(current),goal=(laneTargets[family]||laneTargets.rest).slice();
    // Keep camera intent unchanged. Fade the other lanes around the lease;
    // the primary authored geometry/optical envelope still controls its own effect.
    for(let i=1;i<goal.length;i++)goal[i]=mix(laneTargets.rest[i],goal[i],env.amount);
    dt=clamp(dt,0,.2);laneMix=laneMix.map((v,i)=>mix(v,goal[i],1-Math.exp(-dt/(goal[i]<v?1.1:2.4))));
    const out=Object.fromEntries(lanes.map((k,i)=>[k,laneMix[i]]));
    const stable=!!current&&!settling&&env.phase==='hold',p=current?.progress||0;
    // Only one structural support window is open at a time. Pending music
    // cues remain queued by the individual directors rather than forcing a cut.
    const choices=family==='portrait'?['light','chapter','material','palette']:family==='subject'?['light','palette','chapter']:family==='object'?['material','palette','light']:family==='optics'?['chapter','light','palette']:family==='spatial'?[]:['palette','light'];
    const reservedJersey=current?.materialStudy==='counted-jersey',support=reservedJersey?'counted-jersey':current?.scoreMood&&family==='portrait'?(current.scoreMood==='quiet'?'light':current.id%3===0?'palette':'light'):choices[(current?.id||0)%choices.length];
    // One structural director per lease, with a full hold in which it can
    // advance its own clock rather than opening four competing short windows.
    const supportOpen=stable&&!current?.auxiliary;
    return {...out,family,phase:env.phase,dominance:env.amount,allowPalette:supportOpen&&support==='palette',allowChapter:supportOpen&&support==='chapter',allowMaterial:supportOpen&&support==='material',...(reservedJersey?{allowCountedJersey:supportOpen}:{}),allowLight:supportOpen&&support==='light',allowOpticalChange:!!current&&!settling&&!current.auxiliary&&env.phase!=='exit'&&(family==='optics'||family==='object'||stable&&p<.70),lead:family==='optics'?current.variant:family==='object'&&!reservedJersey?current.effect??-1:-1};
  }
  function reject(id){if(current?.id!==id)return;const k=current.family;if(plannedPick&&scoreStriking.has(k))plannedRecoveryDue=true;debt[k]+=1;deferred[k]++;selections[k]=Math.max(0,selections[k]-1);current=null;rest=2;settling=true;rejected++;}
  return {update,reset,beginOpening,controls,reject,occupancy:()=>({...occupancy}),diagnostics:(cueTrace=false)=>({...(cueTrace?{cuePending:cue?{type:cue.type,key:cue.key,t:cue.t,families:cue.families.slice()}:null}:{}),clock,sceneAge,lastStart:Number.isFinite(lastStart)?lastStart:null,settling,settleAge,scheduled,cue:cue?.type||null,motifs:motifs.size,selections:{...selections},exposure:{...actual},subjectExposure:{...subjectExposure},subjectSelections:{...subjectSelections},rejected,lanes:Object.fromEntries(lanes.map((k,i)=>[k,laneMix[i]]))})};
}
