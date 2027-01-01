/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
const clamp = (x, low = 0, high = 1) => Math.min(high, Math.max(low, x));
const families = ['portrait', 'ensemble', 'celestial', 'spatial', 'cloud', 'peel', 'geometry', 'optics', 'subject', 'object'];
const shares = {portrait:.17, ensemble:.14, celestial:.18, spatial:.18, cloud:.08, peel:.08, geometry:.08, optics:.12,subject:.10,object:.15};
const spans = {portrait:[15,25], ensemble:[30,42], celestial:[31,43], spatial:[12,20], cloud:[21,27], peel:[18,25], geometry:[15,22], optics:[27,38],subject:[23,33],object:[26,38]};
const mix=(a,b,t)=>a+(b-a)*t;
const lanes=['camera','geometry','optics','light','color','texture'];
const laneTargets={portrait:[.85,.34,.53,.80,.85,.56],ensemble:[.42,.18,.25,.78,.74,.35],celestial:[.38,.12,.28,.50,.70,.78],spatial:[.15,0,.06,.38,.23,.10],cloud:[.36,.14,.25,.62,.63,.68],peel:[.34,.08,.20,.75,.60,.34],geometry:[.50,.72,.24,.55,.52,.32],optics:[.48,.24,1,.52,.65,.40],subject:[.75,.10,.34,.75,.90,.42],object:[.75,.20,.72,.75,.95,.62],rest:[.70,.10,.08,.46,.60,.20]};
// Only the selected visual lane receives full-scale structural emphasis.
const eventFamily={drop:['geometry','spatial','ensemble','optics'],buildup:['celestial','ensemble','geometry'],resolution:['portrait','cloud','celestial','peel'],section:['spatial','ensemble','celestial'],rise:['geometry','ensemble','celestial'],harmony:['celestial','portrait','peel'],'instrument-in':['ensemble','geometry','optics'],'instrument-out':['portrait','cloud'],'layer-in':['geometry','optics'],'layer-out':['portrait','cloud'],fall:['cloud','portrait']};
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
 const target={head:.12,room:.54,ball:.075,can:.075,cheese:.04,sponge:.04,abstract:.11};
 return Object.fromEntries(allowed.map(k=>[k,fit[k]*Math.exp(clamp((target[k]-(exposure[k]||0)/total)*5,-2,2))*(recent[0]===k?.20:recent[1]===k?.60:1)]));
}
export function chooseOpeningSubject(random=Math.random){return weighted(primarySubjects,k=>({head:1.6,room:1.2,ball:1,can:1,cheese:0,sponge:0,abstract:.8})[k],random);}
// A nearby structural cue may nudge the next landmark, never seek along
// the route. Camera speed limits and geometry readiness still apply.
export function passageMusicPace(plan,age,time,cue,base=1){
 if(plan.variant==='pulse'||!Number.isFinite(time)||!Number.isFinite(cue?.t)||!(cue.strength>=.65)||
    !['drop','rise','section','resolution','harmony'].includes(cue.type))return base;
 const ahead=cue.t-time;
 if(ahead<.4||ahead>16)return base;
 const marks=plan.marks;
 const next=Math.min(...[marks.pupilEnter,marks.earCenter,marks.windowCenter,marks.roomCross,marks.exit,marks.roomExpanded]
   .filter(t=>Number.isFinite(t)&&t>age));
 const target=(next-age)/ahead;
 return target>=.85&&target<=1.15?clamp(target,.90,1.10):base;
}

// The midpoint of the existing scene path is the shared portrait. Place
// that moment (or the unrolled sheet) on an upcoming musical landmark.
// Choose once, so changing predictions never reverse an in-flight transition.
export function scoreTransition(plan,input){
 if(!plan||plan.material||plan.studyTreatment||plan.opening||input.jump||input.busy||
    input.festivalLease||!Number.isFinite(input.time))return plan;
 const peel=plan.family==='peel',layout=plan.family==='subject'||plan.family==='object'&&plan.target!==input.scene||
   plan.family==='spatial'&&['head','portrait','interior','room'].includes(plan.variant);
 if(!peel&&!layout)return plan;
 const phase=peel&&plan.variant==='detach'?.70:.50;
 const low=peel?18:12,high=peel?25:28;
 const target=peel?plan.length:24-8*clamp(input.story?.energy||0);
 const types=peel?['harmony','resolution','section','drop','rise']:['section','drop','resolution','rise','fall'];
 let best=null,score=-Infinity;
 for(const e of input.sceneEvents?.()||[]){
  const duration=(e.t-input.time)/phase;
  if(!types.includes(e.type)||!(e.strength>=.62)||!Number.isFinite(duration)||
     duration<low||duration>high||Number.isFinite(e.confidence)&&e.confidence<.45)continue;
  const weight=e.strength-.018*Math.abs(duration-target);
  if(weight>score){best=e;score=weight;}
 }
 const g=input.grid;
 let duration;
 if(best){
  duration=(best.t-input.time)/phase;
  plan.transitionEvent={type:best.type,t:best.t,phase};
 }else if(g&&!g.held&&g.confidence>.6&&g.meterConfidence>.55&&Number.isInteger(g.meter)&&
    g.meter>=2&&g.meter<=12&&g.period>.2&&g.period<2){
  const bar=g.period*g.meter;
  const offset=g.beatInBar>=1&&g.beatInBar<=g.meter&&g.phase>=0&&g.phase<1?(g.beatInBar-1+g.phase)*g.period:0;
  const bars=Math.round((target*phase+offset)/bar);
  duration=(bars*bar-offset)/phase;
 }
 if(duration>=low&&duration<=high){
  if(peel)plan.length=duration;
  else plan.transitionSeconds=duration;
 }
 return plan;
}

// Shared phase metadata. A plan may keep its geometry after the nominal exit
// while a crossing is busy; no other primary subject can then acquire the lease.
// Bind a single complete study to already analysed music. Only inspect
// the forecast when a study has actually been admitted. Keep the existing
// bar-rounded plan if the transport has no reliable structural evidence.
export function scoreStudy(plan,input){
 if(input.jump||input.busy||input.festivalLease||!Number.isFinite(input.time)||!input.sceneEvents)return plan;
 const events=input.sceneEvents().filter(e=>Number.isFinite(e.t)&&e.t>input.time&&e.strength>=.58);
 const end=events.filter(e=>e.type==='section'&&e.t-input.time>=24&&e.t-input.time<=44)
  .sort((a,b)=>Math.abs(a.t-input.time-plan.length)-Math.abs(b.t-input.time-plan.length)+8*(b.strength-a.strength))[0];
 if(end)plan.length=end.t-input.time;
 const feature=events.filter(e=>['rise','fall','section','layer-in','instrument-in','drop'].includes(e.type)&&e.t-input.time>=plan.length*.32&&e.t-input.time<=plan.length*.68)
  .sort((a,b)=>b.strength-a.strength)[0];
 if(end||feature)plan.musicScene={start:input.time,end:end?.t??null,accent:feature?.t??null,kind:feature?.type??'section'};
 return plan;
}
// Move the composition's central pose to a real musical feature without
// changing the entry and exit fades or reversing the camera motion.
export function studyProgress(u,plan,admitAge=0){
 const score=plan?.musicScene;if(!Number.isFinite(score?.accent))return u;
 const q=clamp((score.accent-score.start-admitAge)/Math.max(.001,plan.length-admitAge),.32,.68);
 return clamp(u+(.5-q)*u*(1-u)/(q*(1-q)));
}
export function compositionEnvelope(plan){
 if(!plan)return {phase:'recovery',amount:0,hold:0,attack:0,establish:0,release:0};
 const length=Math.max(.01,plan.length||0),age=clamp(plan.age||0,0,length);
 const attack=Math.min(5,length*.18),establish=Math.min(3,length*.13),release=Math.min(6,length*.23);
 const end=length-release,phase=age<attack?'enter':age<attack+establish?'establish':age<end?'hold':'exit';
 return {phase,amount:ease(age/attack)*ease((length-age)/release),hold:Math.max(0,end-attack-establish),attack,establish,release};
}
function weighted(keys, weight, random) {
  const values = keys.map(weight);
  let cursor = random() * values.reduce((a,b) => a+b,0);
  for (let i=0;i<keys.length;i++) if ((cursor-=values[i]) < 0) return keys[i];
  return keys[keys.length-1];
}

// Typed source ownership for a counted tapestry handoff. No material label,
 // requested subject, or visible count alone is sufficient; this is called
 // only after a successful current frame presentation in the renderer.
export function tapestryVisualSource(plan,source={}){
 if(plan?.material!=='tapestry'||!source.current||source.changing||!Number.isSafeInteger(source.epoch)||source.epoch<0||!Number.isSafeInteger(source.seq)||source.seq<0)return null;
 if(plan.bridge==='room-knit'&&plan.bridgeSource==='room')return source.scene==='room'&&source.mix?.[1]>.98&&source.roomReady&&source.roomCount>0?{kind:'room',epoch:source.epoch,seq:source.seq,planId:plan.id}:null;
 if(plan.bridge!=='object-knit'||plan.bridgeSource!=='ball'||plan.family!=='object'||plan.subject!=='ball'||plan.variant!=='portrait'||source.scene!=='head'||!(source.mix?.[1]<.1&&source.mix?.[3]>.75)||!(source.fade>=.95)||!Number.isFinite(source.budget))return null;
 const threshold=Math.max(1,Math.min(1800,Math.floor(source.budget*.018)));
 const found=source.slots?.filter((slot,i)=>slot.solo===1&&slot.group===11&&slot.opacity>=.95&&slot.cloud<=.12&&Number.isSafeInteger(slot.poseId)&&source.counts?.[i]>=threshold&&source.groups?.[i]===11&&source.props?.[slot.slot]===11&&source.propPoses?.[slot.slot]===slot.poseId)||[];
 if(found.length!==1)return null;
 const slot=found[0];return {kind:'ball',group:11,slot:slot.slot,poseId:slot.poseId,epoch:source.epoch,seq:source.seq,planId:plan.id};
}
// Immutable treatment choice per actual model lease. It never changes the
// renderer's identity, geometry ownership, elapsed clock, or eligible source.
// Only combinations already supported by the source-masked study pass enter.
const treatmentSources=Object.freeze({
 panel:['textile','oxide'],telegraph:['signal','acid'],orchid:['organic','lichen'],chair:['structure','cobalt'],vase:['ceramic','plum'],shell:['organic','acid'],
 coral:['organic','plum'],fossil:['print','lichen'],refrigerator:['signal','cobalt'],mansion:['structure','oxide'],
 berlin:['structure','cyan'],headlamp:['signal','oxide'],church:['structure','cobalt'],jar:['ceramic','lichen'],
 interior:['structure','cyan'],hammer:['signal','plum'],wall:['print','plum'],stump:['organic','lichen'],tower:['structure','cyan'],coat:['textile','oxide']
});
const treatmentPalettes={textile:['oxide','plum','lichen'],signal:['acid','cobalt','oxide'],organic:['lichen','plum','acid'],ceramic:['plum','lichen','oxide'],print:['lichen','plum','cobalt'],structure:['cyan','cobalt','oxide']};
const treatmentRecipes=Object.freeze({
 impression:[1.22,.55,.52,.72,1.15],
 rank:[.78,1.25,.66,.62,1.08],
 glyphPrint:[1.05,.72,1.25,.48,.78],
 fiber:[.88,.55,.48,1.25,1.10]
});
const treatmentHash=s=>{let n=2166136261;for(const c of s)n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;};
export const studyInteriorFor=(name,treatment)=>['berlin','mansion','tower'].includes(name)&&treatment?.view===1&&treatment?.scale===1;
const studyLayoutBase=Object.freeze({panel:'single',telegraph:'register',orchid:'single',chair:'single',vase:'single',shell:'single',coral:'single',fossil:'macro',refrigerator:'register',mansion:'offset',berlin:'passage',headlamp:'lens-plate',church:'orbit',jar:'ceramic-arc',interior:'interior',hammer:'press-plate',wall:'masonry-plate',stump:'growth-ring',tower:'passage',coat:'textile-plate'});
export const studyLayoutFor=(name,treatment)=>studyInteriorFor(name,treatment)?'interior':studyLayoutBase[name]||null;
const studyVisualHolds=Object.freeze({telegraph:['telegraph/impression/acid/-0.045/1/0/1.16/2'],refrigerator:['refrigerator/glyphPrint/acid/-0.045/1.25/0/1.16/2'],fossil:['fossil/rank/plum/0.045/1/1/1/1']});
const heldLayout=(name,signature)=>{const a=signature.split('/');return studyLayoutFor(name,{scale:Number(a[6]),view:Number(a[7])});};

export function createStudyTreatmentSelector(){
 const past=new Map(),last=new Map(),counts=new Map(),layoutUsed=new Map();
 const domain=name=>{
  const pair=treatmentSources[name];if(!pair)return null;
  const [family,basePalette]=pair,church=name==='church',palettes=church?[basePalette]:[...new Set([basePalette,...treatmentPalettes[family]])],
   recipes=['textile','organic','ceramic'].includes(family)?Object.keys(treatmentRecipes):['impression','rank','glyphPrint'];
  return {palettes,recipes,scales:church?[1]:[.86,1,1.16],views:church?[1]:[0,1,2]};
 };
 const options=name=>{
  const d=domain(name);if(!d)return [];
  const {palettes,recipes,scales,views}=d,rows=[];
  // Even church can acquire unique finishing rhythms and glyph size without
  // changing its accepted 360° camera, composition scale or cobalt palette.
  for(const recipe of recipes)for(const palette of palettes)for(const phase of [-.045,0,.045])for(const gauge of [.85,1,1.25])for(const flip of [false,true])for(const scale of scales)for(const view of views){
   const signature=[name,recipe,palette,phase,gauge,+flip,scale,view].join('/');
   if(!past.get(name)?.has(signature)&&!studyVisualHolds[name]?.includes(signature))rows.push({recipe,palette,phase,gauge,flip,scale,view,signature});
  }
  return rows;
 };
 function hasAvailable(name){
  const d=domain(name);if(!d)return false;
  // Every Cartesian tuple has a unique signature; there is no need to
  // allocate the entire remaining bag merely to test whether it is empty.
  return (past.get(name)?.size||0)<d.palettes.length*d.recipes.length*3*3*2*d.scales.length*d.views.length-(studyVisualHolds[name]?.length||0);
 }
 function hasLayoutAlternative(name,avoid){
  const d=domain(name);if(!d)return false;if(!avoid)return hasAvailable(name);
  const n=d.palettes.length*d.recipes.length*3*3*2,used=layoutUsed.get(name);let total=0;
  for(const scale of d.scales)for(const view of d.views)if(studyLayoutFor(name,{scale,view})!==avoid)total+=n;
  for(const h of studyVisualHolds[name]||[])if(heldLayout(name,h)!==avoid)total--;
  if(used)for(const [layout,count] of used)if(layout!==avoid)total-=count;
  return total>0;
 }
 function select(name,lease,story={},profile={},avoidLayout=null){
  const available=options(name);if(!available.length)return null;
  const contrast=avoidLayout?available.filter(row=>studyLayoutFor(name,row)!==avoidLayout):available,all=contrast.length?contrast:available,previous=last.get(name);
  const energy=clamp(Number(story.energy)||0),pressure=clamp(Number(story.pressure)||0),harmonic=clamp((Number(story.harmony)||0)+(Number(profile.acoustic)||0)),texture=clamp((Number(story.texture)||0)+(Number(story.textureCue)||0)),mechanical=clamp((Number(profile.mechanical)||0)+(Number(story.impact)||0)),withdraw=clamp(Number(story.withdraw)||0);
  const affinity={impression:1+3*harmonic+withdraw,rank:1+3*mechanical+energy,glyphPrint:1+2*pressure+2*energy,fiber:1+3*texture+harmonic};
  // Avoid previous treatment family on consecutive visits when possible.
  const varied=previous?all.filter(x=>x.recipe!==previous.recipe&&x.palette!==previous.palette):all;
  const pool=varied.length?varied:all.filter(x=>!previous||x.recipe!==previous.recipe);
  const eligible=pool.length?pool:all;
  const weights=eligible.map(row=>affinity[row.recipe]*(row.scale>1?1+energy:row.scale<1?1+withdraw:1.2)*(row.gauge>1?1+pressure:1.1)/(1+(counts.get(row.recipe)||0)*.015));
  const seed=treatmentHash(name+':'+lease.id+':'+lease.length+':'+lease.side),sum=weights.reduce((a,b)=>a+b,0);
  let v=(seed+.5)/4294967296*sum,pick=eligible.at(-1);for(let i=0;i<eligible.length;i++){v-=weights[i];if(v<=0){pick=eligible[i];break;}}
  if(!past.has(name))past.set(name,new Set());past.get(name).add(pick.signature);last.set(name,pick);counts.set(pick.recipe,(counts.get(pick.recipe)||0)+1);if(!layoutUsed.has(name))layoutUsed.set(name,new Map());const byLayout=layoutUsed.get(name),layout=studyLayoutFor(name,pick);byLayout.set(layout,(byLayout.get(layout)||0)+1);
  const factors=treatmentRecipes[pick.recipe].map(x=>name==='church'?1+(x-1)*.30:x);
  return Object.freeze({...pick,weights:Object.freeze(factors),seed});
 }
 return {select,hasAvailable,hasLayoutAlternative,used:name=>past.get(name)?.size||0};
}

// Only an accepted live/rehearsal festival frame may reserve ordinary
// director choices. No seasonal clock is generated here.
export function normalFestivalLease(value){
 if(!value||value.normalOwns!==true||!Number.isSafeInteger(value.id)||value.id<1||!Number.isFinite(value.elapsed)||!Number.isFinite(value.remaining))return null;
 if(value.phase==='prelude'&&value.elapsed>=0&&value.elapsed<=60&&value.remaining>=0&&value.remaining<=60&&Math.abs(value.elapsed+value.remaining-60)<.01)return value;
 if(value.phase==='recovery'&&value.elapsed>=0&&value.elapsed<=2&&value.remaining>=0&&value.remaining<=2&&Math.abs(value.elapsed+value.remaining-2)<.01)return value;
 return null;
}
export function createCompositionDirector(random = Math.random) {
  const modelTreatments=createStudyTreatmentSelector();
  let lastMaterial=-Infinity,lastChoice=null,lastModel=-Infinity,round=0,lastBridgeSource=null,lastGardenSeed=null,lastBridgeAt=-Infinity,festivalOwner=null,festivalRoom=false,festivalOptics=false;
  // A nomination may fail to load. Only a visible, current-source receipt
  // earns coverage; attempted names are merely a retry spread for this cycle.
  const introduced=new Set(),attemptedModels=new Set();
  let lastPresentedModel=null,lastPresentedModelId=null,lastPresentedLayout=null,lastPresentedLayoutId=null;
  function observeModel(receipt,currentSource){
    if(currentSource!==true||!current?.studyTreatment||receipt?.planId!==current.id||receipt.material!==current.material||
       receipt.treatment!==current.studyTreatment.signature||!Number.isFinite(receipt.opacity)||receipt.opacity<.5||receipt.opacity>1)return false;
    const expected=studyLayoutFor(current.material,current.studyTreatment),actual=receipt.studyLayout??null;
    if(actual!==null&&actual!==expected&&!(actual==='orbit'&&['passage','interior'].includes(expected)))return false;
    if(actual!==null&&current.id!==lastPresentedLayoutId){lastPresentedLayout=actual;lastPresentedLayoutId=current.id;}
    if(current.id===lastPresentedModelId)return false;
    introduced.add(current.material);lastPresentedModel=current.material;lastPresentedModelId=current.id;return true;
  }
  function clothPhrase(plan, name, grid, story={}){
    const bar=grid?.confidence>.55&&!grid.held&&grid.meterConfidence>.55&&grid.meter>0?grid.period*grid.meter:0;
    const dwell=[32,38,44,48];
    const duration=name==='tapestry'?weighted(dwell,v=>1+3*(v<=38?clamp(story.energy||0):clamp((story.harmony||0)+(story.withdraw||0))),random):plan.length;
    if(bar>.45&&bar<5)plan.length=Math.max(1,Math.round(duration/bar))*bar;
    else plan.length=duration;
    plan.material=name;
    if(name==='tapestry'){plan.bridge=plan.subject==='ball'?'object-knit':'room-knit';plan.bridgeSource=plan.subject;lastBridgeSource=plan.subject;lastBridgeAt=clock;let seed=Math.floor(random()*2147483647);if(seed===lastGardenSeed)seed=(seed+1)%2147483647;plan.gardenSeed=seed;lastGardenSeed=seed;plan.gardenDwell=plan.length;}
    plan.gardenCycle=name==='tapestry'?round++:0;
    plan.entry=bar>.45&&bar<5?Math.min(bar,plan.length*.16):Math.min(2.6,plan.length*.14);
    plan.pressure=plan.thread=plan.warmth=0;
    lastMaterial=clock;lastChoice=name;
    return plan;
  }
  function chooseModel(names,profile,story){
    const all=names.filter(k=>k!=='coat'&&modelTreatments.hasAvailable(k));
    if(!all.length)return null;
    if(all.every(k=>introduced.has(k))){introduced.clear();attemptedModels.clear();}
    const pool=all.filter(k=>!introduced.has(k)&&k!==lastChoice&&k!==lastPresentedModel);
    if(!pool.length)return null;
    if(pool.every(k=>attemptedModels.has(k)))attemptedModels.clear();
    const acoustic=clamp((profile.acoustic||0)+(profile.strings||0)+(story.harmony||0)),
          crisp=clamp((profile.drum||0)+(profile.mechanical||0)+(story.impact||0)),
          spacious=clamp((profile.atmospheric||0)+(story.withdraw||0));
    const eligible=pool.filter(k=>!attemptedModels.has(k)),contrast=eligible.filter(k=>modelTreatments.hasLayoutAlternative(k,lastPresentedLayout));const name=weighted(contrast.length?contrast:eligible,k=>1+3*(
      ['orchid','panel','chair','vase'].includes(k)?acoustic:
      ['telegraph','fossil','refrigerator'].includes(k)?crisp:spacious),random);
    attemptedModels.add(name);lastModel=clock;return name;
  }
  const debt = register(families), deferred = register(families);
  const motifs=new Map(), actual=register(families), selections=register(families);let pendingMotif=null;
  let laneMix=laneTargets.rest.slice(), clock=0, track=null, cue=null, cueKey=null, lastStart=-Infinity, lastSpatial=-Infinity, lastScene=null, sceneAge=0, settling=false, settleAge=0, scheduled=null, cueDeferralDeadline=null, rejected=0;
  const keyFor=input=>input.motif==null?null:String(input.track??'')+':'+String(input.motif);
  function rememberCue(input){
    const t=input.time,story=input.story||{};if(!Number.isFinite(t))return;
    const event=story.major||story.planned;
    const eligible=event&&event.strength>=.58&&eventFamily[event.type]&&Number.isFinite(event.t)&&event.t>=t-.5&&event.t<=t+8;
    const hit=story.drop?{t,type:'drop',strength:Math.max(.7,story.impact||0),families:[impactFamily[story.impactLane]||'geometry']}:eligible?{t:event.t,type:event.type,strength:event.strength,families:eventFamily[event.type]}:null;
    if(hit){const key=hit.type+':'+Math.round(hit.t*2);if(key!==cueKey&&(!cue||hit.type==='drop'||hit.strength>=cue.strength||cue.t<t-1)){cue={...hit,key};cueKey=key;}}
    if(cue&&t>cue.t+1.6)cue=null;
  }
  const occupancy = register(['portrait','architecture','layered','abstract']);
  let opticalTurn=0,lastOrdinarySky=null;
  const choices = new Map(), subjectExposure=register(primarySubjects), subjectSelections=register(primarySubjects);let subjectRecent=[];
  let openRoom=false,roomAge=0,awayAge=0,objectSkyShown=false;
  let number=0, current=null, rest=0, recent=[], lastSide=1, sideRun=0,lastAuxiliary=-Infinity,baseShotDue=false;
  let fullWait=0,firstFullDue=5+Math.floor(random()*4),shownSerpent=false;
  let openingDue={ensemble:3+Math.floor(random()*3),celestial:3+Math.floor(random()*3),peel:3};
  // Shuffle without replacement within each eligible family. A rare variant
  // earns its turn even with a steady track. A changed scene has its own pool.
  function variant(pool, tag, affinity = () => 1, highlight=null, priority=false) {
    const previous = choices.get(tag) || {used:[], last:null, featured:false};
    let eligible = pool.filter(x => !previous.used.includes(x));
    if (!eligible.length) { previous.used=[]; eligible=pool.filter(x=>x!==previous.last); }
    // The head/room pools share the visible sky motif history. A context switch
    // must not immediately repeat the last sky merely because its local bag is new.
    const ordinarySky=(tag==='head sky'||tag==='room sky');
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
  function pick(input,allowCue=true) {
    pendingMotif=null;const {scene='head',maxCopies=0,story={},profile={},grid}=input;
    const head=scene==='head', portrait=scene==='portrait', room=scene==='room';
    const visibleHead=!room, pileReady=head&&(input.pileReady??maxCopies>=4), canEnsemble=(head||portrait)&&maxCopies>=1||pileReady;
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
    // Count visible architecture, excluding full-screen model and textile studies.
    // A requested crossing still has to wait for the existing plan to settle.
    const navigation=!input.soloSubject&&!input.unsettled&&input.canNavigate!==false;
    const openingRoom=openRoom&&navigation;
    if(navigation)openRoom=false;
    const totalExposure=Object.values(subjectExposure).reduce((n,v)=>n+v,0);
    const roomShare=subjectExposure.room/Math.max(1,totalExposure);
    const roomDue=navigation&&!room&&(openingRoom||!baseShotDue&&(awayAge>=80||awayAge>=40&&roomShare<.47));
    const stayRoom=room&&navigation&&(roomAge<44||roomShare<.48&&roomAge<80);
    const retainBase=(head||room)&&baseShotDue&&!input.unsettled;
    const allowedSubjects=input.soloSubject?[input.soloSubject]:input.unsettled?[room?'room':'head']:retainBase||stayRoom||room&&sceneAge<30?[scene]:input.canNavigate===false?(room?['room','abstract']:head?['head','ball','can','cheese','sponge','abstract']:['head','abstract']):primarySubjects;
    const sw=subjectWeights({profile,story,grid,exposure:subjectExposure,recent:subjectRecent,allowed:allowedSubjects});if(cueNow?.type==='drop'&&cueNow.families.includes('spatial')){const target=head?'room':'head';if(sw[target])sw[target]*=1.6;}
    // A harmonic turn can carry a visible portrait into a reveal. Keep the
    // live subject for that phrase instead of replacing it with a prop.
    const reveal=!roomDue&&head&&cueNow?.families.includes('peel')&&cueNow.strength>=.72&&
      !input.unsettled&&!input.soloSubject&&recent[0]!=='peel'&&deferred.peel>=1;
    // A study used to replace nearly every sky or prop nomination. Rotate
    // eligible room features without replacement and use the music for order.
    const hasStudies=input.materialsReady&&input.materialObjects?.length;
    const roomTurn=navigation&&room&&!stayRoom&&!retainBase&&!input.busy;
    const features=['object','abstract'];
    if(hasStudies&&clock-lastMaterial>=50&&clock-lastModel>=95)features.push('study');
    if(candidates.includes('spatial'))features.push('spatial');
    if(clock-lastMaterial>=72&&input.materialsReady&&lastChoice!=='tapestry')features.push('tapestry');
    const fixedGarden=!navigation&&room&&!input.unsettled&&!input.busy&&!input.soloSubject&&
      input.materialsReady&&sceneAge>=30&&lastChoice!=='tapestry'&&clock-lastMaterial>=72;
    const feature=fixedGarden?'tapestry':roomTurn?variant(features,'room features',k=>k==='abstract'?1+harmony:k==='spatial'?1+energy:k==='study'?1+texture:1,'object',true):null;
    const props=['ball','can','cheese','sponge'];
    const subject=feature==='object'?variant(props,'room props',k=>sw[k],null):feature==='abstract'?'abstract':feature?'room':roomDue?'room':reveal?'head':weighted(allowedSubjects,k=>sw[k],random);
    subjectRecent=[subject,...subjectRecent].slice(0,4);subjectSelections[subject]++;baseShotDue=false;
    // A model study can replace an ordinary object slot, never a protected crossing.
    if(input.materialsReady&&input.materialObjects?.length&&!input.soloSubject&&!input.unsettled&&!input.busy&&
       !retainBase&&!reveal&&!roomDue&&!stayRoom&&clock>=24&&clock-lastMaterial>=50&&clock-lastModel>=58&&
       (feature==='study'||!navigation&&!fixedGarden&&(props.includes(subject)||subject==='abstract'||clock-lastModel>=90))&&(head||room)){
      const name=chooseModel(input.materialObjects,profile,story);
      if(name){
        // The underlying camera stays in place and returns to its actual source.
        subjectSelections[subject]--;subjectSelections[scene]++;subjectRecent[0]=scene;
        const p=directPlan(scene,'portrait','portrait',story,grid);p.length=30+8*random();
        p.studyTreatment=modelTreatments.select(name,p,story,profile,lastPresentedLayout);
        if(!p.studyTreatment)throw Error('Exhausted treatment selected');
        p.studyInterior=studyInteriorFor(name,p.studyTreatment);
        if(!p.studyInterior&&introduced.size%2===0)p.studySky=variant([0,3,5,2],'study skies',()=>1,0,true);
        return scoreStudy(clothPhrase(p,name,grid,story),input)
      }
    }
    if(!input.soloSubject&&props.includes(subject)){
      const firstSky=!objectSkyShown;
      const unusual=!firstSky&&subject!=='cheese'&&subject!=='sponge'&&input.canNavigate!==false&&
        (room||random()<.18)&&random()<(.30+.14*energy+.10*(profile.mechanical||0));
      const v=unusual?variant(['surreal','multiples'],'room object '+subject,v=>v==='surreal'?1.5+energy:1+texture):variant(['portrait','cloud'],'object '+subject,v=>v==='cloud'?2:1,'cloud',firstSky);const p=directPlan(subject,'object',v,story,grid);
      if(v==='cloud'){
        objectSkyShown=true;
        p.skyMode=variant([0,3,5,4,2],'object skies',m=>m===4?1+harmony:1+energy,0,true);
      }
      if(unusual)p.target='room';if(p.variant==='portrait')p.effect=variant(input.effectIds||Array.from({length:43},(_,i)=>i),'optics',v=>opticalAffinity(input,v));
      // First measured object bridge is the independently authenticated Ball.
      // Keep its actual object lease, rather than replacing the requested subject.
      if(head&&lastChoice!=='tapestry'&&subject==='ball'&&v==='portrait'&&input.materialsReady&&!input.unsettled&&!input.busy&&clock-lastMaterial>=72&&(lastBridgeSource!=='ball'||clock-lastBridgeAt>=360)&&random()<.27+.18*harmony)return clothPhrase(p,'tapestry',grid,story);return p;}
    if(!input.unsettled&&input.canNavigate!==false&&(subject==='head'&&!head||subject==='room'&&!room))return directPlan(subject,'subject',subject,story,grid);
    if(input.soloSubject){candidates=candidates.filter(k=>(input.soloSubject==='head'?['portrait','ensemble','cloud','celestial','peel','geometry','optics']:['portrait','cloud','optics']).includes(k));}
    else if(subject==='abstract'){candidates=candidates.filter(k=>k==='celestial'||k==='cloud');}
    else candidates=candidates.filter(k=>!['celestial','cloud'].includes(k));
    if(input.canNavigate===false||retainBase||stayRoom)candidates=candidates.filter(k=>k!=='spatial');
    if(input.unsettled)candidates=candidates.filter(k=>['portrait','optics'].includes(k));
    if(!candidates.length)candidates=['portrait'];
    for(const k of candidates){debt[k]+=shares[k];deferred[k]++;}
    const overdue=candidates.filter(k=>deferred[k]>=(openingDue[k]??Math.ceil(1.55/shares[k])));
    // A long room visit can hide full-size formations. If the device can fit
    // one, use the next eligible return to give that composition a turn.
    fullWait++;
    const seekFull=!shownSerpent&&input.largeEnsembles!==false&&fullWait>=firstFullDue;
    const priority=feature==='spatial'?'spatial':feature==='tapestry'?'portrait':reveal?'peel':seekFull&&subject==='head'&&head&&maxCopies>=4?'ensemble':null;
    const permittedPriority=candidates.includes(priority)?priority:candidates.includes('peel')&&deferred.peel>=(openingDue.peel??12)?'peel':null;
    const k=weighted(permittedPriority?[permittedPriority]:overdue.length?overdue:candidates, id=>{
      const recurrence=id===recent[0] ? .035 : id===recent[1] ? .45 : 1;
      const remembered=motif?.family===id?2.15:1;
      const matching=cueNow?.families.includes(id)?1+2.6*cueNow.strength:1;
      const residence=id==='spatial'&&room?clamp((sceneAge-20)/35,.15,1):id==='spatial'&&head?1.55:1;
      return recurrence*remembered*matching*residence*Math.exp(clamp(debt[id]*2.55+fit[id],-2,5))*(overdue.length?deferred[id]:1);
    },random);
    delete openingDue[k];debt[k]=Math.max(-1,debt[k]-1);deferred[k]=0;recent=[k,...recent].slice(0,4);
    const [lo,hi]=spans[k];let length=lo+(hi-lo)*random();
    if(grid?.confidence>.6&&!grid.held&&grid.period>.2&&grid.meterConfidence>.55&&grid.meter){
      const bar=grid.period*grid.meter;length=Math.max(lo-1,Math.round(length/bar)*bar);
    }
    let choice=null, role='lighting', count=0;
    if(k==='ensemble'){
      const cap=Math.min(8,maxCopies,portrait?2:8);
      choice=cap>=4?variant(pileReady?['snake','row','echo','merge','braid','budding','pile']:['snake','row','echo','merge','braid','budding'],'full formations',v=>(v==='snake'?2.8:v==='pile'?(.45+2*energy+1.8*(story.impact||0)):.9)*(motif?.variant===v?1.5:1),'snake',seekFull):
        variant([...(cap>=2?['row','echo','snake','merge','budding']:cap===1?['row','echo','merge','budding']:[]),...(pileReady?['pile']:[])],'small formations '+cap+' '+pileReady);
      count=choice==='pile'?0:cap<=1?cap:variant(Array.from({length:cap},(_,i)=>i+1),'size-'+cap,n=>.5+n/cap+energy*n/cap);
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
    } else if(k==='peel'){choice=variant(['curl','detach','slices','strata','embers'],'peels',()=>1,'detach');role='under-surface';}
    else if(k==='geometry'){choice=variant(visibleHead?[0,1,2,3,4,5,6,7,9,10,11,12,20,21,22]:[0,1,2,3,4,5,6,11,12,13,14,15,16,17,18,19],visibleHead?'face shapes':'room shapes');role='material';}
    else if(k==='cloud'){choice=variant(['cloud','ring','ribbon'],'clouds',v=>v==='cloud'?4:1);role='rhythm';}
    else if(k==='optics'){const readable=readablePortraitOptics(input,subject);choice=variant(input.effectIds||Array.from({length:43},(_,i)=>i),'optics',v=>opticalAffinity(input,v)*(motif?.variant===v?1.4:1)*(readable?(portraitRisk[v]??1):1));role='color';}
    let side=random()<.5?-1:1;if(side===lastSide&&sideRun>=2)side=-side;
    sideRun=side===lastSide?sideRun+1:1;lastSide=side;
    if(mk&&!motifs.has(mk))pendingMotif={id:number+1,key:mk,value:{family:k,variant:choice}};
    if(cueNow)cue=null;selections[k]++;lastStart=clock;if(k==='spatial')lastSpatial=clock;
    // An embellishment belongs to an established portrait/room lease, not a
    // second independent subject selector. Keep the original modes reachable.
    let auxiliary=null;
    if(feature!=='tapestry'&&!input.soloSubject&&k==='portrait'&&clock>=45&&length>=18&&!input.unsettled&&!input.busy&&clock-lastAuxiliary>=65&&(head&&subject==='head'||room&&subject==='room')&&random()<.48){
      const pool=room?['ball-room','can-room','both-room']:['ball-eyes','ball-orbit','can-orbit'];
      auxiliary=variant(pool,'auxiliary '+scene);length=Math.max(22,length);lastAuxiliary=clock;
    }
    // An eligible portrait or optics phrase owns one material for its existing musical span.
    let material=null;
    if(input.materialsReady&&!input.soloSubject&&!input.unsettled&&!input.busy&&!auxiliary&&
       !stayRoom&&(!retainBase||fixedGarden||head&&clock-lastMaterial>=150)&&clock-lastMaterial>=72&&(k==='optics'||k==='portrait')&&(subject==='head'||subject==='room')){
      // Hand remains available only as an explicit standalone study.
      const next=head?'stitch':'tapestry';
      if(next!==lastChoice)material=next;

    }
    const plan={id:++number,subject,material,family:k,variant:choice,side,count,length,age:0,progress:0,cue:cueNow?.type||'evolution',motif:mk,dominance:0,auxiliary,
      support:role,target:head||k==='geometry'&&choice>=20||k==='celestial'&&choice===1?'head':room?'room':random()<.58?'head':'room',full:k==='peel'||choice!=='curl',
      sign:random()<.5?-1:1,region:variant([0,1,2,3,6,7,8],'regions'),axis:Math.floor(random()*3)};
    return material?clothPhrase(plan,material,grid,story):plan;
  }
  function directPlan(subject,family,variant,story={},grid={}){
    const [lo,hi]=spans[family];let length=lo+(hi-lo)*random();const pace=grid?.confidence>.55&&!grid.held&&Number.isFinite(grid.bpm)?clamp((grid.bpm-100)/80,-.4,.6):0;length*=1-.22*pace;
    selections[family]++;lastStart=clock;
    return {id:++number,subject,family,variant,side:random()<.5?-1:1,count:0,length,age:0,progress:0,dominance:0,cue:'subject evolution',support:'color',target:subject==='room'?'room':'head',sign:1,region:0,axis:0};
  }
  function beginOpening(subject,roomFirst=false){openRoom=roomFirst&&subject==='head';subjectRecent=[subject];subjectSelections[subject]++;baseShotDue=subject==='head';if(subject==='ball'||subject==='can'||subject==='cheese'||subject==='sponge')current=directPlan(subject,'object','portrait');
    else if(subject==='abstract'){
      // The opening's authored variant and readiness proof are unchanged.
      // Count that visible candidate in both ordinary sky histories.
      current=directPlan(subject,'celestial',4);lastOrdinarySky=4;
      for(const tag of ['head sky','room sky'])choices.set(tag,{used:[4],last:4,featured:true});
    }
    else if(subject==='room')current=directPlan(subject,'subject','room');
    if(current){current.opening=true;current.phase='enter';}return current;}
  function reset(){openRoom=false;roomAge=awayAge=0;objectSkyShown=false;festivalOwner=null;festivalRoom=festivalOptics=false;lastModel=-Infinity;round=0;lastBridgeSource=null;lastGardenSeed=null;lastBridgeAt=-Infinity;introduced.clear();attemptedModels.clear();lastPresentedModel=null;lastPresentedModelId=null;lastPresentedLayout=lastPresentedLayoutId=null;lastMaterial=-Infinity;lastChoice=null;current=null;opticalTurn=0;lastOrdinarySky=null;subjectRecent=[];for(const k of primarySubjects)subjectExposure[k]=subjectSelections[k]=0;rest=0;recent=[];choices.clear();motifs.clear();pendingMotif=null;laneMix=laneTargets.rest.slice();clock=0;track=null;cue=cueKey=scheduled=cueDeferralDeadline=null;lastStart=lastSpatial=-Infinity;lastScene=null;sceneAge=0;settling=false;settleAge=0;rejected=0;for(const k of families)actual[k]=selections[k]=0;lastSide=1;sideRun=0;shownSerpent=false;fullWait=0;lastAuxiliary=-Infinity;baseShotDue=false;firstFullDue=5+Math.floor(random()*4);
    openingDue={ensemble:3+Math.floor(random()*3),celestial:3+Math.floor(random()*3),peel:3};
    for(const k of families)debt[k]=deferred[k]=0;
    for(const k in occupancy)occupancy[k]=0;
  }
  function update(dt,input={}){
    dt=clamp(dt,0,.2);
    if(!input.enabled){pendingMotif=null;festivalOwner=null;festivalRoom=festivalOptics=false;current=null;rest=0;settling=false;scheduled=cueDeferralDeadline=null;cue=null;return null;}
    const festive=normalFestivalLease(input.festivalLease);if((festive?.id??null)!==festivalOwner){festivalOwner=festive?.id??null;festivalRoom=festivalOptics=false;}
    // Existing visible material can release for the first six seconds. Never
    // let a concealed material lease survive into countdown or recovery.
    if(festive&&current?.material&&(festive.phase==='recovery'||festive.elapsed>=6)){current=null;rest=0;settling=true;settleAge=0;}
    if(input.track!==undefined&&track!==input.track){track=input.track;motifs.clear();pendingMotif=null;cue=cueKey=scheduled=cueDeferralDeadline=null;}
    if(input.jump){
      cue=cueKey=scheduled=cueDeferralDeadline=null;
      if(current?.material){current=null;rest=1.4}
    }
    clock+=dt;
    // A re-anchored transport sample is not an audible cue. The score may
    // report a same-time major event while initializing its new timeline;
    // never carry it into the next presentable frame as a stale structural
    // nomination. Fresh subsequent events keep their ordinary admission.
    if(!input.jump)rememberCue(input);if(!cue)scheduled=cueDeferralDeadline=null;
    if(lastScene!==input.scene){lastScene=input.scene;sceneAge=0;}else sceneAge+=dt;
    const seen=input.abstract>.30?'abstract':input.layers>.25||['portrait','interior'].includes(input.scene)?'layered':input.scene==='room'?'architecture':'portrait';
    // Use rolling exposure, not lifetime totals. Long previous tracks cannot starve new compositions.
    const decay=Math.exp(-dt/480);for(const k in occupancy)occupancy[k]*=decay;occupancy[seen]+=dt;
    for(const k of families)actual[k]*=decay;
    const supplied=input.subjectVisibility||{head:input.scene==='head'?1:0,room:input.scene==='room'?1:0,abstract:input.abstract||0};
    const visibleRoom=clamp(supplied.room||0)*(1-clamp(input.covered||0));
    if(input.scene!=='room')roomAge=0;
    else roomAge+=dt*visibleRoom;
    awayAge=visibleRoom>.6?0:awayAge+dt;
    const exposureTotal=primarySubjects.reduce((sum,k)=>sum+clamp(supplied[k]||0),0);
    for(const k of primarySubjects)subjectExposure[k]=subjectExposure[k]*decay+(exposureTotal>0?dt*(k==='room'?visibleRoom:clamp(supplied[k]||0))/exposureTotal:0);
    if(current){
      const previousAge=current.age;
      // The crossing to a standalone prop can take longer than a phrase.
      // Read the forecast only when that prop is ready to begin.
      if(current.family==='object'&&current.variant==='cloud'&&current.age===0&&
         dt>0&&input.available&&!input.busy)scoreStudy(current,input);
      if((current.family==='object'||current.family==='subject')?input.available&&!input.busy:input.available||input.busy)current.age=Math.min(current.length,current.age+dt);
      current.progress=clamp(current.age/current.length);
      if(current.family==='object'&&current.variant==='cloud')
        current.skyProgress=studyProgress(current.progress,current);
      if(current.material&&dt>0){
        const s=input.story||{};
        // All three envelopes decay into silence. Only measured features drive them.
        const inputs={pressure:.5*(s.pressure||0)+.35*(s.downbeat||0)+.15*(s.impact||0),
          thread:.5*(s.strand||0)+.3*(s.textureCue||0)+.2*(s.anticipation||0),
          warmth:.55*(s.harmony||0)+.25*(s.voice||0)+.2*(s.harmonicCue||0)};
        for(const k of Object.keys(inputs)){
          const v=clamp(inputs[k]);
          current[k]=mix(current[k],v,1-Math.exp(-dt/(v>current[k]?.12:.42)));
        }
      }
      const envelope=compositionEnvelope(current);current.dominance=envelope.amount;current.phase=envelope.phase;
      if(input.available)actual[current.family]+=Math.max(0,current.age-previousAge)*current.dominance;
      // A long crossing retains its lease until the arrival completes.
      if(input.busy||current.age<current.length)return current;
      // Give the recovered base subject an established shot before another
      // standalone object, abstract composition, or layout change.
      // A nominated motif must survive its logical lease; a rejected/abandoned route is not a returning motif.
      if(pendingMotif?.id===current.id&&!motifs.has(pendingMotif.key)){if(motifs.size>=64)motifs.delete(motifs.keys().next().value);motifs.set(pendingMotif.key,pendingMotif.value);}pendingMotif=null;
      baseShotDue=!!current.studyTreatment||['subject','object','celestial','cloud','spatial'].includes(current.family);
      rest=(current.family==='cloud'||current.family==='celestial'?3:2)+random()*2;
      settling=true;settleAge=0;current=null;
    }
    if(!input.available||input.busy||input.hardSettled===false)return null;
    if(settling||input.settled===false){settleAge+=dt;if(input.settled===false&&settleAge<8)return null;settling=false;}
    // Never force an exact passage or peel while previous geometry is still releasing.
    if(input.settled===false)input={...input,spatialReady:false,cloudReady:false,maxCopies:0,pileReady:false,unsettled:true};
    if(festive){
      if(festive.phase==='recovery'||festive.accepted===false)return null;
      rest-=dt;if(rest>0||dt===0||input.settled===false||input.unsettled)return null;
      // Preserve the previous actual crossing until it releases, then nominate
      // the same ordinary room subject/camera handoff, not another scheduler.
      if(!festivalRoom&&input.scene!=='room'&&input.canNavigate!==false&&festive.remaining>=32){
        festivalRoom=true;current=directPlan('room','subject','room',input.story,input.grid);current.length=Math.min(festive.remaining-2,Math.max(30,current.length));current.cue='festival approach';current.festivalLease=festive.id;return current;
      }
      // Only compatible existing optical lanes during the remaining visible
      // approach, no new hidden model/tapestry lease or unfinished passage.
      const allowed=(input.effectIds||[7,8,28]).filter(v=>[7,8,28].includes(v));
      if(!festivalOptics&&allowed.length&&festive.remaining>=14){
        festivalOptics=true;const effect=variant(allowed,'festival optics',v=>opticalAffinity(input,v));current=directPlan(input.scene==='room'?'room':'head','optics',effect,input.story,input.grid);current.length=Math.min(festive.remaining-2,Math.max(12,current.length));current.cue='festival optical approach';current.festivalLease=festive.id;return current;
      }
      return null;
    }
    rest-=dt;
    const t=input.time,grid=input.grid, trusted=grid?.confidence>.55&&!grid.held;
    const audibleCue=cue&&Number.isFinite(t)&&cue.t<=t+.025&&cue.t>=t-1.6;
    const beat=trusted&&grid.phase<.16&&(grid.meterConfidence<.55||grid.beatInBar===1);
    // Prepare for an imminent structural cue rather than consuming the next slot one beat early.
    const futureCue=!!(cue&&Number.isFinite(t)&&cue.t>t+.025); if(rest<=0&&futureCue&&cue.t<t+2.5){cueDeferralDeadline??=clock+2.5;if(clock<cueDeferralDeadline){scheduled=cue.t;return null;}}
    // Once the previous geometry has settled, a strong audible boundary
    // can end the last beat of rest. Never skip a release or a crossing.
    if(rest>0&&!(audibleCue&&cue.strength>=.72&&rest<=1.25)||rest> -1.3&&trusted&&!beat&&!audibleCue)return null;
    if(dt===0)return null;
    scheduled=cueDeferralDeadline=null;current=scoreTransition(pick(input,!futureCue),input);settleAge=0;return current;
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
    const support=choices[(current?.id||0)%choices.length];
    // One structural director per lease, with a full hold in which it can
    // advance its own clock rather than opening four competing short windows.
    const supportOpen=stable&&!current?.auxiliary;
    return {...out,family,phase:env.phase,dominance:env.amount,allowPalette:supportOpen&&support==='palette',allowChapter:supportOpen&&support==='chapter',allowMaterial:supportOpen&&support==='material',allowLight:supportOpen&&support==='light',allowOpticalChange:!!current&&!settling&&!current.auxiliary&&env.phase!=='exit'&&(family==='optics'||family==='object'||stable&&p<.70),lead:family==='optics'?current.variant:family==='object'?current.effect??-1:-1};
  }
  function reject(id){if(current?.id!==id)return;pendingMotif=null;if(current.festivalLease===festivalOwner&&festivalOwner!==null){if(current.cue==='festival approach')festivalRoom=false;if(current.cue==='festival optical approach')festivalOptics=false;}const k=current.family;debt[k]+=1;deferred[k]++;selections[k]=Math.max(0,selections[k]-1);current=null;rest=2;settling=true;settleAge=0;rejected++;}
  return {update,reset,beginOpening,controls,reject,observeModel,occupancy:()=>({...occupancy}),diagnostics:()=>({clock,sceneAge,roomAge,awayAge,festivalOwner,festivalRoom,festivalOptics,lastStart:Number.isFinite(lastStart)?lastStart:null,settling,settleAge,scheduled,cue:cue?.type||null,motifs:motifs.size,selections:{...selections},exposure:{...actual},subjectExposure:{...subjectExposure},subjectSelections:{...subjectSelections},rejected,models:{shown:[...introduced],attempted:[...attemptedModels],lastPresented:lastPresentedModel,lastPresentedLayout,lastPresentedLayoutId},lanes:Object.fromEntries(lanes.map((k,i)=>[k,laneMix[i]]))})};
}
