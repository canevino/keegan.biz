/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis.
 * Modified 2026-12-08 (V80). SPDX-License-Identifier: AGPL-3.0-only
 * See LICENSE.txt and source.html. No warranty. */
import {createEffects} from './effects.js?v=81.6';
const $=id=>document.getElementById(id), cv=$('view');
$('showFps').onchange=()=>{$('fpsReadout').hidden=!$('showFps').checked;};if(new URLSearchParams(location.search).has('fps')){$('showFps').checked=true;$('fpsReadout').hidden=false;}
// Keep each independent layer value while showing one mixer channel at a time.
const layerLabels = Array.from($('layerControls').querySelectorAll('label'));
for (const [index, label] of layerLabels.entries()) {
  const name = label.firstChild.textContent.trim();
  $('layerPicker').add(new Option(name, String(index)));
  label.style.display = index === 0 ? '' : 'none';
}
$('layerPicker').onchange = () => {
  layerLabels.forEach((label, i) => {
    label.style.display = i === $('layerPicker').selectedIndex ? '' : 'none';
  });
};
const params=new URLSearchParams(location.search);
const test=params.has('test');
let editor=params.has('edit')||test;let manualMode=false;
$('effectsToggle').hidden=!editor;document.body.classList.toggle('editor',editor);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:a));
const mix=(a,b,t)=>a+(b-a)*t;
const mixAngle=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const normalize=v=>{const d=Math.hypot(...v)||1;return v.map(x=>x/d)};
const mix3=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
let gl,worker,ready=false,failed=false,sortPending=false,sortDirty=true,sortSeq=0,sortSnapshot=null;
let program,postProgram,postVao,sceneTarget,historyTargets,historyIndex=0,vao,idBuffer,texWidth=2048,texHeight=0,texs=[],total=0,visible=0,coverage=1;
let sortMs=0,fpsWindowStart=performance.now(),fpsWindowDraws=0,fpsWorstGap=0,lastFpsDraw=0;let lastSort=0,lastDraw=0,lastFrame=performance.now(),lastReport=0,phase=0,frameMean=16.7,resScale=1,budget=700000;
let frameDirty=true,lastVisualKey='',noticeTimer,drawCount=0,reportTime=performance.now();
const ranges=['motion','dissolve','color','glow','speed'];
const presets={ambient:[82,0,86,70,42],club:[100,0,100,90,62],dissolve:[92,100,92,56,40],ghost:[0,0,0,0,50]};
let paused=false; let gpuFrameMs=16.7; let lastActualDraw=0; let historyValid=false; let phaseIndex=0, chapterTime=0, phaseFrom=null, visual=null, manualMorph=0, orbitAngle=0, orbitMix=0, orbitAnchor=null;
const C=[-.65,-.55,1.45];let introActive=!reduce,introTime=0;const INTRO_REVEAL_END=22,INTRO_END=22;const introStart=[-.65,8.85,2.75];
let openingAge=0, musicStarted=false, sourceWaiting=true;
const sourceReady=()=>['local','tab','mic','device'].includes(window.roomMusic?.source);
const initialIntensity=.42+Math.random()*.58;
// Each visit has its own independent, overlapping effect envelopes. No fixed effect order.
const openingEnd=22+Math.random()*20;
const openingSlots=[];
function openingEffects(t){
 const n=43, result=new Float32Array(n);
 const make=(start,initial=false)=>{
  const used=new Set(openingSlots.map(x=>x.k));
  const pool=Array.from({length:n},(_,k)=>k).filter(k=>!used.has(k));
  const k=pool[Math.floor(Math.random()*pool.length)];
  return {k,start,attack:3+Math.random()*7,hold:22+Math.random()*36,release:8+Math.random()*12,level:initial?initialIntensity*(.80+Math.random()*.20):.45+Math.random()*.55,phase:Math.random()*Math.PI*2,rate:.05+Math.random()*.12};
 };
 if(!openingSlots.length){const n=1+Math.floor(Math.random()*3);for(let i=0;i<n;i++)openingSlots.push(make(-11-Math.random()*5,true));if(Math.random()<.65)openingSlots.push(make(2+Math.random()*6));}
 for(let i=openingSlots.length-1;i>=0;i--){const a=openingSlots[i];if(t>a.start+a.attack+a.hold+a.release){openingSlots.splice(i,1);openingSlots.push(make(t+Math.random()*5));}}
 for(const a of openingSlots){const age=t-a.start,env=easeSine(age/a.attack)*(1-easeSine((age-a.attack-a.hold)/a.release));result[a.k]=a.level*env*(.72+.28*Math.sin(t*a.rate+a.phase));}
 return result;
}
const openingColor=()=>easeSine((openingAge-3)/12);
const openingBuild=()=>(.35+.65*easeSine(openingAge/14));
const chapters=[
 {name:'Memory',length:36,shape:0,vanish:0,glitch:0,light:.10,orbit:0,ring:0,ribbon:0,echo:0,colors:[[231,194,143],[175,189,205],[235,226,209]],bg:[4,4,8]},
 {name:'Prism',length:30,shape:0,vanish:0,glitch:.10,light:.93,orbit:0,ring:0,ribbon:0,echo:.22,colors:[[50,115,232],[118,171,231],[230,190,136]],bg:[15,24,37]},
 {name:'Liquid',length:28,shape:.24,vanish:0,glitch:.20,light:.78,orbit:0,ring:0,ribbon:.16,echo:.38,colors:[[183,92,68],[233,151,85],[227,200,164]],bg:[26,15,15]},
 {name:'Suspension',length:28,raw:1,shape:0,vanish:0,glitch:.04,light:.38,orbit:.82,ring:0,ribbon:0,echo:.06,colors:[[158,176,194],[100,139,177],[231,228,215]],bg:[0,0,0]},
 {name:'Departure',length:16,raw:.82,shape:.26,vanish:0,glitch:.15,light:.8,orbit:.92,ring:0,ribbon:0,echo:.26,colors:[[119,173,137],[52,118,100],[222,224,191]],bg:[24,15,8]},
 {name:'Nebula',length:10,shape:.94,vanish:0,glitch:.03,light:.82,orbit:1,ring:0,ribbon:0,echo:.08,colors:[[157,114,204],[94,89,172],[225,201,234]],bg:[10,6,18]},
 {name:'Orbit',length:9,shape:.98,vanish:0,glitch:.08,light:.92,orbit:1,ring:1,ribbon:0,echo:.14,colors:[[220,155,76],[176,91,52],[239,220,170]],bg:[18,10,7]},
 {name:'Filaments',length:9,shape:.84,vanish:0,glitch:.26,light:.72,orbit:.72,ring:0,ribbon:1,echo:.22,colors:[[61,141,195],[105,194,191],[223,233,230]],bg:[7,22,25]},
 {name:'Transmission',length:10,shape:.57,vanish:.10,glitch:.62,light:.84,orbit:.25,ring:.28,ribbon:.55,echo:.44,colors:[[203,78,118],[155,70,113],[238,190,193]],bg:[2,1,4]},
 {name:'Afterimage',length:7,shape:.76,vanish:.06,glitch:.10,light:.2,orbit:.88,ring:0,ribbon:.28,echo:0,colors:[[176,191,210],[112,139,167],[225,224,214]],bg:[0,0,0]},
 {name:'Return',length:22,raw:1,shape:0,vanish:0,glitch:.06,light:.35,orbit:.50,ring:0,ribbon:0,echo:.12,colors:[[189,167,137],[125,154,184],[235,224,210]],bg:[0,0,0]},
 {name:'Reassembly',length:30,shape:0,vanish:0,glitch:.03,light:.18,orbit:0,ring:0,ribbon:0,echo:.12,colors:[[231,194,143],[175,189,205],[235,226,209]],bg:[4,4,8]},
 {name:'Folded room',length:39,shape:0,vanish:0,glitch:.12,light:.90,orbit:0,ring:0,ribbon:0,echo:.25,colors:[[230,54,30],[35,85,205],[218,170,88]],bg:[5,2,7]},
 {name:'Stained room',length:37,shape:0,vanish:0,glitch:.08,light:.93,orbit:0,ring:0,ribbon:0,echo:.13,colors:[[35,180,170],[188,28,95],[230,129,44]],bg:[2,7,6]},
 {name:'Room echoes',length:38,shape:.025,vanish:0,glitch:.18,light:.90,orbit:0,ring:0,ribbon:0,echo:.30,colors:[[65,95,240],[225,91,30],[180,30,145]],bg:[3,4,8]}
];
// bend, surface treatment, local optical repetition, retained room image.
const architecture=[[.10,.48,.12,.62],[.14,.68,.20,.65],[.32,.63,.16,.62],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,.23,.04,.20],[.14,.52,.12,.65],[.86,.58,.72,.78],[.20,.95,.30,.76],[.55,.68,.95,.76]];
const artProfiles=architecture; // existing abstract chapters stay fully abstract
let fullRollStart=-1,nextFullRoll=90;
let autoResumeAt=0,repairSmooth=1,geometryAudio=[0,0,0,0],geometryRhythm=[0,0,0,0];

let chapterScale=1,chapterVisits=Array(chapters.length).fill(0),sceneVariation={flow:.5,orbit:.5,light:.5,palette:.5};
// Weighted chapters, with mandatory recovery after abstract excursions.
const abstractPhase=i=>i>=5&&i<=9;
let recentChapters=[],roomPasses=0,trackPending=null,seenTrackSerial=0,trackThemeKey='',outgoingFx=null,recipeLevels=[],recipeOffsets=[];const sectionThemes=new Map();let lastSectionKey='',sectionPending=null,themeSlot=0,grooveBlend=0,sectionAge=0;const recipeRecent=[],effectUsage=new Float32Array(43),effectLastUsed=new Float64Array(43).fill(-1e6);
// Shared score: one chapter determines lighting, framing, and effect phrasing.
const scoreRoutes=[[0,1,2,3,4,5,10,11],[0,2,1,3,4,7,10,11],[0,1,8,2,3,4,6,10,11],[0,2,3,9,10,1,11]];
let route=scoreRoutes[0],routeAt=0,scoreSerial=0,scoreProgress=0,scoreLength=36,scoreAge=0,scoreRecipe=-1;
const scoreLights=[[.32,.22,.16,.36],[.80,.92,.48,.50],[.70,.42,.62,.54],[.36,.30,.40,.30],[.74,.46,.32,.48],[.65,.46,.86,.70],[.90,.54,.34,.62],[.52,.66,.92,.50],[.82,.88,.62,.72],[.28,.36,.50,.30],[.48,.42,.35,.40],[.40,.28,.20,.36],[.29,.95,.43,.68],[.83,.36,.93,.58],[.38,.82,.75,.85]];
const scoreFamilies=[[6,7,15,9,12,20],[0,1,2,6,7,20,17],[5,6,9,12,14,21,22],[7,14,18,20,23],[6,9,14,20,21,19],[7,13,14,20,17,22],[5,9,13,14,22,23],[7,14,18,21,20],[3,4,10,11,16,17,19,20,22,23],[0,7,12,17,20,23],[6,7,9,14,18,22],[1,2,6,7,20,21],[5,13,14,36,41,29],[25,35,39,6,7,38],[12,17,18,20,23,36]];
function scoreEnvelope(x,a,b){return ease((x-a)/.14)*ease((b-x)/.17);}
function resetScore(){outgoingFx=Float32Array.from(fxWeights);scoreSerial++;scoreRecipe=-1;scoreProgress=0;scoreAge=0;}

function pickChapter(section=audioFrame.section,reason='scheduled'){
 const previous=phaseIndex;chapterVisits[previous]++;recentChapters.push(previous);if(recentChapters.length>5)recentChapters.shift();
 const tension=clamp(section?.tension||0);const quiet=section?.silence,locked=grooveBlend>.64,energy=section?.energy??.42,brightness=section?.brightness??.45;
 let pool=quiet?[0,1,3,9,11,12,13,14]:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14];
 const priorAbstract=abstractPhase(previous);if(priorAbstract)pool=pool.filter(i=>!abstractPhase(i));
 // Prefer intermediate room transformations while preserving exterior and abstract states.
 const weightFor=i=>i>=12?3.8:[0,1,2,11].includes(i)?1.3:abstractPhase(i)?(locked&&energy>.58?1.25:.85):.9;

 // Recall a palette and family for a returning section, but never replay the exact same recipe.
 const themeKey=section?.id?trackThemeKey+':'+section.id:null;const remembered=themeKey&&sectionThemes.get(themeKey);
 if(remembered&&!quiet&&reason==='section'&&pool.includes(remembered.chapter))pool=[remembered.chapter,...pool.filter(x=>x!==remembered.chapter)];
 const weights=pool.map((i,j)=>i===previous?0:weightFor(i)*(remembered&&reason==='section'&&i===remembered.chapter?4:1)*Math.pow(.28,recentChapters.filter(x=>x===i).length)/(1+chapterVisits[i]*.05));
 let total=weights.reduce((a,b)=>a+b,0),r=Math.random()*total;let i=pool[weights.findIndex(v=>(r-=v)<0)]??pool.find(x=>x!==previous)??1;
 if(remembered&&!quiet)sceneVariation={...remembered.variation};else sceneVariation={flow:Math.random(),orbit:Math.random(),light:.30+Math.random()*.70,palette:Math.random(),hue:Math.random()};
 if(themeKey&&!quiet&&!remembered){if(sectionThemes.size>=80)sectionThemes.delete(sectionThemes.keys().next().value);sectionThemes.set(themeKey,{chapter:i,variation:{...sceneVariation}});}
 resetScore();return i;
}
const ease=(v)=>{v=clamp(v,0,1);return v*v*(3-2*v)};
const smoothstep=(a,b,x)=>ease((x-a)/(b-a));
function chapterFrame(dt){
 const auto=$('autoPhases').checked&&!paused&&!reduce&&!manualMode&&!introActive;
 if(auto){
  const sec=audioFrame.section, key=sec&&sec.serial?`${trackThemeKey}:${sec.serial}:${sec.state}:${sec.id}`:'';
  if(key&&key!==lastSectionKey){const hadSection=!!lastSectionKey;lastSectionKey=key;if(hadSection||sec.silence)sectionPending=sec;}
  chapterTime+=dt*(.82+Number($('speed').value)/100*.24);scoreAge+=dt;
  const length=Math.max(88,chapters[phaseIndex].length*2.4)*chapterScale*(musicPresence>.5?1.24:1);scoreLength=length;scoreProgress=clamp(chapterTime/length,0,1);
  const groove=audioFrame.g,moveReady=!passage&&!transition,locked=grooveBlend>.65;
  const cue=sec?.silence||!locked||(groove?.beat%4===0&&groove.phase<.28)||chapterTime>length+2;
  const trackChange=trackPending&&scoreAge>55;const change=sectionPending&&(sectionPending.silence?scoreAge>70:scoreAge>80&&(sec?.age??0)>=4);
  if(moveReady&&(trackChange||(change&&cue)||chapterTime>=length&&cue)){
    const pending=change?sectionPending:null;sectionPending=null;if(trackChange)trackPending=null;chapterTime=0;phaseFrom=visual?{...visual,colors:visual.colors.map(c=>c.slice()),bg:visual.bg.slice()}:null;
    phaseIndex=pickChapter(pending||sec,trackChange?'track':pending?'section':'scheduled');chapterScale=randomBetween(.96,1.12);sortDirty=true;
  }
 }
 const dest=chapters[phaseIndex],src=phaseFrom||chapters[(phaseIndex+chapters.length-1)%chapters.length];
 const u=ease(chapterTime/22);
 const f={name:dest.name,arch:mix3(src.arch||artProfiles[chapters.indexOf(src)]||artProfiles[phaseIndex],artProfiles[phaseIndex],u)}; for(const k of ['shape','vanish','glitch','light','orbit','ring','ribbon','echo'])f[k]=mix(src[k],dest[k],u);
 f.raw=mix(src.raw||0,dest.raw||0,u);f.colors=src.colors.map((c,i)=>mix3(c,dest.colors[i],u));f.bg=mix3(src.bg,dest.bg,u);
 const target=paused||reduce?0:Number($('dissolve').value)/100; manualMorph=mix(manualMorph,target,1-Math.exp(-dt*2.8));
 if(!auto){f.arch=[0,0,0,0];f.raw=0;f.shape=0;f.vanish=0;f.glitch=.34;f.light=.55;f.orbit=0;f.ring=0;f.ribbon=0;f.echo=.18;f.name='Manual';}
 if(paused||reduce||(!$('autoPhases').checked&&Number($('motion').value)===0&&Number($('color').value)===0&&Number($('glow').value)===0&&Number($('dissolve').value)===0&&$('glitchStyle').value==='auto'&&['colorDrift', 'grainLayer', 'motionLayer', 'fxLayer0', 'fxLayer1', 'fxLayer2', 'fxLayer3', 'pixelLayer', 'foldLayer', 'registerLayer', 'ditherLayer', 'asciiLayer', 'warpLayer', 'fxLayer10', 'fxLayer11', 'fxLayer12', 'fxLayer13', 'fractalLayer', 'materialLayer', 'fxLayer16', 'fxLayer17', 'fxLayer18', 'fxLayer19', 'fxLayer20', 'fxLayer21', 'fxLayer22', 'fxLayer23', 'linewarpLayer', 'posterizeLayer', 'blurLayer', 'halftoneLayer', 'noiseDitherLayer', 'bloomLayer', 'contourLayer', 'sharpenLayer', 'vhsLayer', 'scanlineLayer', 'kaleidoLayer', 'embossLayer', 'displaceLayer', 'mosaicLayer', 'solarizeLayer', 'duotoneLayer', 'lensLayer', 'chromaticLayer', 'motionBlurLayer'].every(id=>Number($(id).value)===0))){f.raw=0;f.shape=0;f.vanish=0;f.glitch=0;f.light=0;f.orbit=0;f.ring=0;f.ribbon=0;f.echo=0;f.name='Still';manualMorph=0;}
 if(auto&&dest.name!=='Afterimage'){const cue=scoreEnvelope(scoreProgress,.10,.96);f.light=clamp(f.light*(.68+.46*cue),0,1);const intensity=Number($('motion').value)/100;f.shape=clamp(f.shape+(f.shape>.07?musicArc*.13*(1-f.shape):0)*intensity,0,1);f.light=clamp(f.light*(.78+.44*sceneVariation.light)+phraseEnergy*.10*intensity,0,1);if(phaseIndex===2){f.ribbon*=.4+sceneVariation.flow;f.orbit*=sceneVariation.orbit;}}if(auto){const quiet=audioFrame.section?.silence;f.light=clamp(Math.max(f.light,quiet?.90:.68)+.12*sceneVariation.light,0,1);if(quiet){f.echo=Math.max(f.echo,.24);f.glitch=Math.min(f.glitch,.18);}}f.shape=Math.max(f.shape,manualMorph);f.orbit=$('dissolveView').value==='inside'?0:$('dissolveView').value==='outside'?Math.max(f.orbit,ease((Math.max(f.shape,manualMorph)-.15)/.85)):Math.max(f.orbit,manualMorph>.98&&!auto?1:0); f.vanish=Math.min(.12,f.vanish)*(1-manualMorph); if(manualMorph>.98&&!auto){f.ring=(.5+.5*Math.sin(phase*.12))**3;f.ribbon=(.5+.5*Math.sin(phase*.073+2))**5*(1-f.ring);}
 if(!manualMode&&!introActive&&openingAge<54){const b=openingBuild();f.arch=f.arch.map((v,i)=>v*b*(i===2?b:1));f.echo*=b*b;}
 if(introActive){f.arch=[0,0,0,0];const reveal=easeSine((introTime-5)/17);f.name='Arrival';f.shape=1-reveal;f.raw=1-reveal;f.orbit=0;f.ring=0;f.ribbon=0;f.vanish=0;f.glitch=0;f.echo=0;f.light=.40+.18*reveal;f.bg=[0,0,0];}if($('chapterStatus').textContent!==f.name)$('chapterStatus').textContent=f.name; return f;
}
function jumpChapter(i){resetScore();chapterScale=1;phaseIndex=i;chapterTime=0;phaseFrom=visual?{...visual,colors:visual.colors.map(c=>c.slice()),bg:visual.bg.slice()}:chapters[0];$('autoPhases').checked=true;$('autoMove').checked=true;lastManual=-Infinity;paused=false;$('pauseEffects').textContent='pause effects';$('pauseEffects').setAttribute('aria-pressed','false');$('dissolve').value=0;$('dissolveOut').value=0;$('playToggle').textContent='pause';$('playToggle').setAttribute('aria-pressed','true');sortDirty=true;}
$('nextPhase').onclick=()=>jumpChapter((phaseIndex+1)%chapters.length);

function notice(text){$('notice').textContent=text; clearTimeout(noticeTimer); if(text) noticeTimer=setTimeout(()=>$('notice').textContent='',3500);}
function panel(name=null){
  const music=name==='music', effects=editor&&name==='effects';
  $('musicPanel').hidden=!music; $('effectsPanel').hidden=!effects;
  $('musicToggle').setAttribute('aria-expanded',String(music)); $('effectsToggle').setAttribute('aria-expanded',String(effects));
}
$('musicToggle').onclick=()=>panel($('musicPanel').hidden?'music':null);
$('connectMusic').onclick=()=>panel('music');
function gateControls(waiting){for(const id of ['playToggle','modeToggle'])$(id).disabled=waiting;}
$('effectsToggle').onclick=()=>panel($('effectsPanel').hidden?'effects':null);
function setManual(on){manualMode=on;editor=on||params.has('edit')||test;document.body.classList.toggle('editor',editor);$('effectsToggle').hidden=!editor;$('manualMoveLabel').hidden=!on;$('nextPhase').hidden=on;$('modeToggle').textContent=on?'auto':'manual';$('modeToggle').setAttribute('aria-pressed',String(on));$('autoPhases').checked=!on;$('autoMove').checked=!on;paused=false;introActive=false;stopAuto();if(!on)lastManual=-Infinity;fxRecipe=[];outgoingFx=null;scoreRecipe=-1;glitchUntil=0;nextGlitch=glitchClock+2;$('glitchStyle').value='auto';$('playToggle').textContent='pause';$('playToggle').setAttribute('aria-pressed','true');frameDirty=true;sortDirty=true;panel(on?'effects':null);}
$('modeToggle').onclick=()=>setManual(!manualMode);
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>panel(null));
window.addEventListener('keydown',e=>{if(e.key==='Escape') panel(null)});
window.addEventListener('openmusic',()=>panel('music'));
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen?.();}catch(e){notice(e.message);}};
$('retry').onclick=()=>location.reload();

function preset(name){
  ranges.forEach((k,i)=>{$(k).value=presets[name][i]; $(k+'Out').value=$(k).value;});
  document.querySelectorAll('[data-preset]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.preset===name)));
  $('autoPhases').checked=!manualMode&&(name==='ambient'||name==='club');$('playToggle').textContent=$('autoPhases').checked?'pause':'play';$('playToggle').setAttribute('aria-pressed',String($('autoPhases').checked)); if(name==='ghost'){$('autoMove').checked=false;$('glitchStyle').value='auto';for(const id of ['colorDrift', 'grainLayer', 'motionLayer', 'fxLayer0', 'fxLayer1', 'fxLayer2', 'fxLayer3', 'pixelLayer', 'foldLayer', 'registerLayer', 'ditherLayer', 'asciiLayer', 'warpLayer', 'fxLayer10', 'fxLayer11', 'fxLayer12', 'fxLayer13', 'fractalLayer', 'materialLayer', 'fxLayer16', 'fxLayer17', 'fxLayer18', 'fxLayer19', 'fxLayer20', 'fxLayer21', 'fxLayer22', 'fxLayer23', 'linewarpLayer', 'posterizeLayer', 'blurLayer', 'halftoneLayer', 'noiseDitherLayer', 'bloomLayer', 'contourLayer', 'sharpenLayer', 'vhsLayer', 'scanlineLayer', 'kaleidoLayer', 'embossLayer', 'displaceLayer', 'mosaicLayer', 'solarizeLayer', 'duotoneLayer', 'lensLayer', 'chromaticLayer', 'motionBlurLayer']){$(id).value=0;$(id+'Out').value=0;}} else {$('autoMove').checked=true;if(Number($('colorDrift').value)===0){$('colorDrift').value=24;$('colorDriftOut').value=24;}} if(name==='ambient'||name==='club'){phaseIndex=0;chapterTime=0;phaseFrom=chapters[0];} paused=false; $('pauseEffects').setAttribute('aria-pressed','false'); $('pauseEffects').textContent='pause effects';
}
document.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{preset(b.dataset.preset);lastManual=-Infinity;});
ranges.forEach(k=>$(k).oninput=()=>{frameDirty=true;sortDirty=true;if(!manualMode&&k==='dissolve'&&Number($(k).value)>0){$('autoMove').checked=true;lastManual=-Infinity;} $(k+'Out').value=$(k).value; document.querySelectorAll('[data-preset]').forEach(b=>b.setAttribute('aria-pressed','false'));});
$('pauseEffects').onclick=()=>{paused=!paused;if(paused){orbitAnchor=null;orbitMix=0;roam.leg=null;camera.target=camera.eye.slice();camera.velocity=[0,0,0];camera.wantYaw=camera.yaw;camera.wantPitch=camera.pitch;camera.wantFov=camera.fov;}else{lastManual=-Infinity;roam.leg=null;} $('pauseEffects').setAttribute('aria-pressed',String(paused)); $('pauseEffects').textContent=paused?'resume effects':'pause effects';$('playToggle').textContent=paused?'play':'pause';$('playToggle').setAttribute('aria-pressed',String(!paused));};
$('playToggle').onclick=()=>{if(manualMode){$('pauseEffects').onclick();return;}if(!$('autoPhases').checked){$('autoPhases').checked=true;$('autoMove').checked=true;paused=false;lastManual=-Infinity;roam.leg=null;phaseFrom=visual||chapters[0];chapterTime=0;$('playToggle').textContent='pause';$('playToggle').setAttribute('aria-pressed','true');$('pauseEffects').textContent='pause effects';$('pauseEffects').setAttribute('aria-pressed','false');}else $('pauseEffects').onclick();};$('autoPhases').onchange=()=>{$('autoMove').checked=$('autoPhases').checked;lastManual=-Infinity;roam.leg=null;paused=false;$('playToggle').textContent=$('autoPhases').checked?'pause':'play';$('playToggle').setAttribute('aria-pressed',String($('autoPhases').checked));};
preset('ambient'); phaseFrom=chapters[0]; $('autoMove').checked=!reduce; $('autoPhases').checked=!reduce;

const stations={
  seat:{eye:[-.78,.48,1.35],yaw:0,pitch:-.02,range:[.25,.20,.12]},
  room:{eye:[.69,-.48,1.60],yaw:.65,pitch:-.04,range:[.28,.35,.18]},
  door:{eye:[-1.98,-.04,1.56],yaw:1.42,pitch:-.05,range:[.22,.22,.15]},
  back:{eye:[.92,.58,1.55],yaw:2.72,pitch:-.03,range:[.28,.26,.18]}
};
const camera={eye:(introActive?introStart:stations.seat.eye).slice(),target:(introActive?introStart:stations.seat.eye).slice(),yaw:0,pitch:introActive?-.137:-.02,wantYaw:0,wantPitch:introActive?-.137:-.02,fov:60,wantFov:60,roll:0,velocity:[0,0,0],station:'seat'};
let transition=null,pointers=new Map(),dragging=false,lastPinch=0,keys=new Set(),lastManual=-Infinity;
const roamPoints=[
  {eye:[-.78,.48,1.35],yaw:0,pitch:-.02,hold:13000,move:21000},
  {eye:[-.50,-.14,1.60],yaw:.23,pitch:-.045,hold:0,move:18500},
  {eye:[.69,-.48,1.60],yaw:.65,pitch:-.04,hold:13000,move:20000},
  {eye:[-.42,-.92,1.63],yaw:1.1,pitch:-.05,hold:11500,move:17000},
  {eye:[-1.98,-.04,1.56],yaw:1.42,pitch:-.05,hold:13500,move:20500},
  {eye:[-1.4,.72,1.62],yaw:2.25,pitch:-.02,hold:10000,move:18000},
  {eye:[.92,.58,1.55],yaw:2.72,pitch:-.03,hold:12000,move:22000}
];
// Randomized camera choreography along the existing interior route. No teleporting.
const randomBetween=(a,b)=>a+Math.random()*(b-a);
const easeSine=t=>.5-.5*Math.cos(Math.PI*clamp(t,0,1));
const roam={index:0,previous:-1,leg:null,visits:Array(roamPoints.length).fill(0)};let passage=null,lastPassage=0,nextPassage=72000,lastPortalScore=-1;
function nearestWaypoint(){return roamPoints.reduce((best,p,i)=>Math.hypot(...sub(p.eye,camera.eye))<Math.hypot(...sub(roamPoints[best].eye,camera.eye))?i:best,0);}
const viewAnchors=[[-.75,-2.35,1.45],[.65,-2.45,1.65],[-.8,-2.35,1.43],[-2.20,-1.65,1.48],[-.55,-2.25,1.45],[.45,-1.9,1.48],[-1.6,-2.15,1.48]];
function aimAt(eye,target){const d=sub(target,eye);return {yaw:Math.atan2(-d[0],-d[1]),pitch:clamp(Math.atan2(d[2],Math.hypot(d[0],d[1])),-.32,.30)};}
function randomPose(i){
  const p=roamPoints[i];
  const eye=p.eye.map((v,i)=>v+randomBetween(-1,1)*[.10,.10,.045][i]);const focus=viewAnchors[i].map((v,k)=>v+randomBetween(-1,1)*[.20,.10,.12][k]);return {eye,...aimAt(eye,focus),focus,fov:randomBetween(55,61)};
}
function hermite(a,b,va,vb,t){const t2=t*t,t3=t2*t;return (2*t3-3*t2+1)*a+(t3-2*t2+t)*va+(-2*t3+3*t2)*b+(t3-t2)*vb;}
function routeNext(index,previous){const n=roamPoints.length,options=[(index+n-1)%n,(index+1)%n];const weights=options.map(i=>(i===previous?.035:1)/(1+roam.visits[i]*.12));return Math.random()<weights[0]/(weights[0]+weights[1])?options[0]:options[1];}
function beginRoam(now,rejoin=false){
  const prior=!rejoin&&roam.leg;const from=prior?prior.to:{eye:camera.eye.slice(),yaw:camera.yaw,pitch:camera.pitch,fov:camera.fov};
  if(rejoin){roam.index=nearestWaypoint();roam.previous=-1;}
  const firstRejoin=rejoin&&openingAge<40&&roam.index===0;const next=prior?prior.lookAhead:firstRejoin?1:routeNext(roam.index,roam.previous),lookAhead=routeNext(next,roam.index);
  const to=randomPose(next);to.yaw=mixAngle(from.yaw,to.yaw,1);
  const fromFocus=prior?.to.focus||[from.eye[0]-3*Math.sin(from.yaw)*Math.cos(from.pitch),from.eye[1]-3*Math.cos(from.yaw)*Math.cos(from.pitch),from.eye[2]+3*Math.sin(from.pitch)];
  const delta=sub(to.eye,from.eye),out=sub(roamPoints[lookAhead].eye,to.eye);
  const move=clamp(Math.max(Math.hypot(...delta)/.12,Math.abs(to.yaw-from.yaw)/.10),12,30)*1000*mix(1.18,.84,fxValue('cameraDrift'));
  const tangent=normalize(delta).map((v,i)=>v+normalize(out)[i]);const turnContinuity=Math.max(.20,Math.hypot(...tangent)/2);const endVelocity=normalize(tangent).map(v=>v*.000085*turnContinuity);
  const startVelocity=prior?prior.endVelocity:camera.velocity.map(v=>v/1000);
  const angular=['yaw','pitch','fov'];const endAngular=angular.map(k=>{const d=k==='yaw'?mixAngle(to[k],roamPoints[lookAhead][k],1)-to[k]:k==='fov'?0:roamPoints[lookAhead][k]-to[k];const a=(to[k]-from[k])/move,b=d/Math.max(12000,Math.hypot(...out)/.12*1000);return a*b>0?2*a*b/(a+b):0;});
  const startAngular=prior?prior.endAngular:[0,0,0];
  roam.leg={from,to,fromFocus,next,lookAhead,start:now,hold:0,move,startTangent:startVelocity.map(v=>v*move),endTangent:endVelocity.map(v=>v*move),endVelocity,startAngular,endAngular,rejoin,scan:0,zoom:0};
}

function station(name){introActive=false;
  const s=stations[name]; camera.station=name; orbitAnchor=null;orbitMix=0; camera.target=s.eye.slice(); transition={from:camera.eye.slice(),to:s.eye.slice(),start:performance.now(),duration:reduce?1:1800};
  camera.wantYaw=s.yaw; camera.wantPitch=s.pitch; camera.wantFov=60; lastManual=performance.now(); roam.leg=null;
  Object.keys(stations).forEach(n=>$(n).setAttribute('aria-pressed',String(n===name))); sortDirty=true;
}
Object.keys(stations).forEach(n=>$(n).onclick=()=>station(n)); $('seat').setAttribute('aria-pressed','true'); $('reset').onclick=()=>station('seat'); $('tour').onclick=()=>{$('autoMove').checked=true;lastManual=-Infinity; roam.leg=null; panel(null);};

function basis(){const y=camera.yaw,p=camera.pitch,forward=[-Math.sin(y)*Math.cos(p),-Math.cos(y)*Math.cos(p),Math.sin(p)],right=[-Math.cos(y),Math.sin(y),0],up=cross(right,forward);const c=Math.cos(camera.roll),s=Math.sin(camera.roll);return {forward,right:right.map((v,i)=>v*c+up[i]*s),up:up.map((v,i)=>v*c-right[i]*s)};}
function stopAuto(){introActive=false;orbitAnchor=null;orbitMix=0;lastManual=performance.now();roam.leg=null;transition=null;camera.target=camera.eye.slice();camera.velocity=[0,0,0];camera.wantYaw=camera.yaw;camera.wantPitch=camera.pitch;camera.wantFov=camera.fov;}
cv.addEventListener('pointerdown',e=>{if(!ready) return; cv.focus({preventScroll:true}); pointers.set(e.pointerId,{x:e.clientX,y:e.clientY}); cv.setPointerCapture(e.pointerId); dragging=true; lastPinch=0; stopAuto(); camera.wantYaw=camera.yaw; camera.wantPitch=camera.pitch;});
cv.addEventListener('pointermove',e=>{
  const prev=pointers.get(e.pointerId); if(!prev) return; lastManual=performance.now(); pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size===2){const [a,b]=[...pointers.values()],d=Math.hypot(a.x-b.x,a.y-b.y); if(lastPinch>0) camera.wantFov=clamp(camera.wantFov*lastPinch/d,35,82); lastPinch=d;}
  else if(pointers.size===1){const sensitivity=.0036*camera.fov/60; camera.wantYaw-=(e.clientX-prev.x)*sensitivity; camera.wantPitch=clamp(camera.wantPitch+(e.clientY-prev.y)*sensitivity,-1.05,1.05);} sortDirty=true;
});
function pointerUp(e){pointers.delete(e.pointerId); dragging=pointers.size>0; lastPinch=0; lastManual=performance.now();}
['pointerup','pointercancel','lostpointercapture'].forEach(ev=>cv.addEventListener(ev,pointerUp));
cv.addEventListener('wheel',e=>{if(!ready) return; e.preventDefault(); stopAuto(); camera.wantFov=clamp(camera.wantFov+e.deltaY*.037,20,82); sortDirty=true;},{passive:false});
cv.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','w','a','s','d','Home','+','-'].includes(e.key)) return; e.preventDefault(); stopAuto();
  if(e.key==='Home'){ station('seat'); return; }
  if(e.key.startsWith('Arrow')){ if(e.key==='ArrowLeft') camera.wantYaw-=.13; if(e.key==='ArrowRight') camera.wantYaw+=.13; if(e.key==='ArrowUp') camera.wantPitch=clamp(camera.wantPitch+.1,-1.05,1.05); if(e.key==='ArrowDown') camera.wantPitch=clamp(camera.wantPitch-.1,-1.05,1.05); }
  else if(e.key==='+') camera.wantFov=clamp(camera.wantFov-5,35,82); else if(e.key==='-') camera.wantFov=clamp(camera.wantFov+5,35,82); else {if(!keys.size) camera.manualAnchor=camera.eye.slice();keys.add(e.key);} sortDirty=true;
});
window.addEventListener('keyup',e=>keys.delete(e.key)); cv.addEventListener('blur',()=>keys.clear()); window.addEventListener('blur',()=>{keys.clear(); pointers.clear(); dragging=false;});

function updateRoam(now){
 if(introActive)return 0;
 if(!passage&&now<autoResumeAt)return 0;
 if(passage){
  if(dragging||keys.size||!$('autoMove').checked||paused||orbitMix>.1){passage=null;return 0;}
  const u=clamp((now-passage.start)/passage.duration,0,1),t=u, split=.68;
  const first=u<split,v=first?u/split:(u-split)/(1-split),span=first?split:1-split;
  const p0=first?passage.from:passage.via,p1=first?passage.via:passage.to;
  const v0=first?passage.startVelocity:passage.crossVelocity,v1=first?passage.crossVelocity:passage.endVelocity;
  const seg=passage.duration*span/1000;camera.target=p0.map((x,i)=>hermite(x,p1[i],v0[i]*seg,v1[i]*seg,v));passage.pathVelocity=p0.map((x,i)=>((6*v*v-6*v)*x+(3*v*v-4*v+1)*v0[i]*seg+(-6*v*v+6*v)*p1[i]+(3*v*v-2*v)*v1[i]*seg)/seg);
  camera.wantYaw=mixAngle(passage.yaw,passage.endYaw,easeSine(Math.min(1,u/.85)));
  camera.wantPitch=mix(passage.pitch||0,passage.endPitch||0,ease(u));
  camera.wantFov=mix(passage.fovStart||60,passage.fovEnd||58,ease(u));
  const pulse=passage.pulse;if(t>=1){passage=null;roam.leg=null;autoResumeAt=now;}
  return pulse*(.35+.65*Math.sin(Math.PI*t)**2);
 }
 if(ready&&$('portal').checked&&$('autoMove').checked&&!paused&&!reduce&&!dragging&&!keys.size&&!transition&&orbitMix<.01&&visual.shape<.08&&now-lastManual>8000&&now-lastPassage>nextPassage&&[0,1,10,11].includes(phaseIndex)&&scoreProgress>.12&&scoreProgress<.72&&lastPortalScore!==scoreSerial){
  lastPortalScore=scoreSerial;lastPassage=now;nextPassage=randomBetween(38000,76000);
  const i=Math.random()<.5?0:1;const gate=DOORS[i];sortDirty=true;portalPrepared=null;portalRequest=null;portalPreloadAt=-Infinity;passage={side:i,from:camera.eye.slice(),via:[gate.center[0],gate.center[1],1.53],to:[gate.center[0]+gate.normal[0]*.96,gate.center[1]+gate.normal[1]*.96,1.53],yaw:camera.yaw,endYaw:i===0?Math.PI/2:Math.PI,pitch:camera.pitch,endPitch:0,duration:clamp(Math.hypot(camera.eye[0]-gate.center[0],camera.eye[1]-gate.center[1])/.23+5,10,21)*1000,startVelocity:camera.velocity.slice(),crossVelocity:[gate.normal[0]*.28,gate.normal[1]*.28,0],endVelocity:[gate.normal[0]*.11,gate.normal[1]*.11,0],fovStart:camera.fov,fovEnd:56,fovDip:1.2,pulse:.12,start:now};
  return 0;
 }

  if(!ready||paused||reduce||!$('autoMove').checked||dragging||keys.size||transition||now-lastManual<12000){if(dragging||keys.size) lastManual=now;return 0;}
  // Keep the interior trajectory advancing even while the exterior camera is blended in.
  if(!roam.leg) beginRoam(now,true);
  let l=roam.leg, t=now-l.start;
  if(t>=l.move+l.hold){roam.previous=roam.index;roam.index=l.next;roam.visits[l.next]++;const over=t-l.move-l.hold;beginRoam(now-over);l=roam.leg;t=over;}
  if(t<l.move){
    const u=clamp(t/l.move,0,1), e=u;
    const h00=2*e**3-3*e**2+1,h10=e**3-2*e**2+e,h01=-2*e**3+3*e**2,h11=e**3-e**2;camera.target=l.from.eye.map((v,i)=>h00*v+h10*l.startTangent[i]+h01*l.to.eye[i]+h11*l.endTangent[i]);l.pathVelocity=l.from.eye.map((v,i)=>((6*e*e-6*e)*v+(3*e*e-4*e+1)*l.startTangent[i]+(-6*e*e+6*e)*l.to.eye[i]+(3*e*e-2*e)*l.endTangent[i])*1000/l.move);if(l.rejoin&&openingAge<48&&roam.index===0){const arch=16*e*e*(1-e)*(1-e),slope=32*e*(1-e)*(1-2*e)*1000/l.move;camera.target[2]+=.085*arch;l.pathVelocity[2]+=.085*slope;camera.target[1]-=.045*arch;l.pathVelocity[1]-=.045*slope;}
    const focus=mix3(l.fromFocus,l.to.focus,easeSine(e));const aim=aimAt(camera.eye,focus);camera.wantYaw=aim.yaw;camera.wantPitch=aim.pitch;
    const phraseZoom=(!manualMode&&$('autoPhases').checked)?1.2*(.5+.5*Math.sin(phase*.025)):0;
    camera.wantFov=clamp(hermite(l.from.fov,l.to.fov,l.startAngular[2]*l.move,l.endAngular[2]*l.move,e)-phraseZoom*(manualMode?1:openingBuild())*(l.rejoin?easeSine(e/.25):1),42,68);
    return .18*Math.sin(Math.PI*e)**2;
  }
  return 0;
}

function fail(error){ failed=true; console.error(error); $('loadText').textContent=String(error.message||error); $('loading').hidden=false;$('retry').hidden=false; $('progress').hidden=true;const f=$('fallback');f.src='assets/preview.jpg';f.hidden=false;cv.hidden=true; }
function resize(){ const dpr=Math.min(devicePixelRatio||1,1.25)*resScale, cap=1600;const factor=Math.min(dpr,cap/Math.max(1,innerWidth));const w=Math.max(1,Math.round(innerWidth*factor)),h=Math.max(1,Math.round(innerHeight*factor));if(cv.width===w&&cv.height===h&&sceneTarget)return;cv.width=w;cv.height=h;cv.style.width=innerWidth+'px';cv.style.height=innerHeight+'px';if(gl){gl.viewport(0,0,cv.width,cv.height);if(postProgram)allocateTargets();}frameDirty=true; }
let qualityBudget=480000, slowReports=0,fastReports=0;
function quality(){qualityBudget=2322585;budget=2322585;resScale=.80;if(test){budget=Number(params.get('budget'))||90000;qualityBudget=budget;resScale=.65;}resize();sortDirty=true;}
 ['darkness','recolor','glitchAmount'].forEach(k=>$(k).oninput=()=>{$(k+'Out').value=$(k).value;frameDirty=true;});['roomPalette','dissolveView','glitchStyle'].forEach(k=>$(k).onchange=()=>{frameDirty=true;sortDirty=true;}); $('glitchStyle').onchange=()=>{frameDirty=true;};['colorDrift', 'grainLayer', 'motionLayer', 'cameraDrift', 'cameraRoll', 'fxLayer0', 'fxLayer1', 'fxLayer2', 'fxLayer3', 'pixelLayer', 'foldLayer', 'registerLayer', 'ditherLayer', 'asciiLayer', 'warpLayer', 'fxLayer10', 'fxLayer11', 'fxLayer12', 'fxLayer13', 'fractalLayer', 'materialLayer', 'fxLayer16', 'fxLayer17', 'fxLayer18', 'fxLayer19', 'fxLayer20', 'fxLayer21', 'fxLayer22', 'fxLayer23', 'linewarpLayer', 'posterizeLayer', 'blurLayer', 'halftoneLayer', 'noiseDitherLayer', 'bloomLayer', 'contourLayer', 'sharpenLayer', 'vhsLayer', 'scanlineLayer', 'kaleidoLayer', 'embossLayer', 'displaceLayer', 'mosaicLayer', 'solarizeLayer', 'duotoneLayer', 'lensLayer', 'chromaticLayer', 'motionBlurLayer'].forEach(id=>$(id).oninput=()=>{$(id+'Out').value=$(id).value;frameDirty=true;});window.addEventListener('roompalette',()=>{frameDirty=true;});window.addEventListener('roomtrack',()=>{frameDirty=true;}); window.addEventListener('resize',quality); ['captured','backing','exterior','clean','sh','portal','lighting','trails','gentle'].forEach(k=>$(k).onchange=()=>{sortDirty=true; frameDirty=true;});


for(const id of ['foldZoom','foldDepth','foldSymmetry','glyphSize','glyphMemory','sortLength','sortThreshold','moshHold','moshSmear','moshDecay','blurRadius'])$(id).oninput=()=>{$(id+'Out').value=$(id).value;frameDirty=true;};
for(const id of ['glyphPaper','glyphSet','glyphEdge','ditherMode','sortAxis','sortOrder','sortMetric','blurOrder'])$(id).onchange=()=>{frameDirty=true;};
let paletteState=null,paletteTime=0;function paletteNow(sec,boost=.78){
 const overrides={amber:[[222,146,64],[157,83,38],[238,217,180]],blue:[[65,120,218],[85,160,204],[205,219,231]],rose:[[190,68,113],[118,66,132],[227,193,207]],green:[[70,158,119],[45,106,94],[203,221,191]],silver:[[175,191,211],[127,148,174],[229,230,226]]};
 const selected=$('roomPalette').value;
 const music=window.roomMusic;
 const scenePalettes=[[[34,53,100],[174,72,94],[210,143,75]],[[43,113,114],[130,53,126],[218,187,119]],[[111,29,44],[43,80,125],[201,105,62]],[[34,77,100],[94,121,62],[193,107,157]],[[42,34,80],[185,67,52],[91,155,173]],[[68,82,121],[108,41,58],[216,162,79]]];
 const scene=scenePalettes[Math.floor(clamp(sceneVariation.palette,0,.99999)*scenePalettes.length)];const section=audioFrame.section||{},hi=clamp(section.brightness??.3),energy=clamp(section.energy??.45),bass=clamp(lightAudio[0]);

 const chapter=visual?.colors||chapters[0].colors;
 let autoBase=chapter.map((c,i)=>mix3(c,scene[i],.72));
 // Spectrum affects the actual light palette continuously, independently of beat lock.
 const spectral=lightAudio.slice(0,3).map(v=>clamp(v));const totalSpectral=spectral.reduce((a,b)=>a+b,0)+.0001;const roles=spectral.map(v=>v/totalSpectral);const reactive=musicPresence*clamp(totalSpectral/.65);const accents=[[239,83,35],[92,49,202],[28,176,224]];
 autoBase=autoBase.map((c,i)=>{const other=autoBase[(i+1)%3];const role=i===0?bass*.24:i===1?hi*.32:energy*.23;let mixed=mix3(c,other,role*reactive);const spectralColor=accents[0].map((_,j)=>accents.reduce((v,accent,k)=>v+accent[j]*roles[(k+i)%3],0));mixed=mix3(mixed,spectralColor,reactive*.52);const gray=.2126*mixed[0]+.7152*mixed[1]+.0722*mixed[2];return mixed.map(v=>clamp(gray+(v-gray)*(1.22+.40*hi),12,255));});
 if(section.harmonic>.18&&Number.isFinite(section.root)){const h=section.root*Math.PI/6;const accent=[.5+.5*Math.cos(h),.5+.5*Math.cos(h-2.094),.5+.5*Math.cos(h+2.094)].map(v=>38+v*190);autoBase=autoBase.map((c,i)=>mix3(c,accent,section.harmonic*(i===1?.24:.11)));}const eq=section.eq||[];if(eq.length===12&&musicPresence>.15){const roles=[0,1,2].map(i=>eq.slice(i*4,i*4+4).reduce((a,b)=>a+b,0)/4);const tonal=[[206,78,40],[121,56,200],[39,179,208]];autoBase=autoBase.map((c,i)=>mix3(c,tonal[i],clamp(roles[i]*.32+timbreLift*(timbreBand>=0&&Math.floor(timbreBand/4)===i?.30:0)+dynamicLift*.13)*musicPresence));}const key=section.key;if(key?.confidence>.35&&musicPresence>.15){const angle=key.tonic*Math.PI/6;const harmonicColor=[0,2.094,4.189].map(x=>110+95*Math.cos(angle+x));autoBase=autoBase.map((c,i)=>mix3(c,harmonicColor,key.confidence*musicPresence*.26*(i===1?1:.6)));}let chosen=selected==='auto'?autoBase:selected==='scene'?scene:overrides[selected]||chapter; const base=(!manualMode&&selected==='auto')?chosen.map(c=>mix3([238,238,238],c,openingColor())):chosen;
 const now=performance.now(),dt=clamp((now-paletteTime)/1000,0,.3);paletteTime=now;if(!paletteState||!paletteState.every(c=>c.every(Number.isFinite)))paletteState=base.map(c=>c.slice());else paletteState=paletteState.map((c,i)=>mix3(c,base[i],1-Math.exp(-dt/mix(4.5,2.5,clamp(dynamicLift+timbreLift*.35)))));const [a,b,c]=paletteState.map(v=>v.map(x=>x/255));
 const bgBase=introActive?[0,0,0]:mix3((visual?.bg||chapters[0].bg).map(v=>v*.44),paletteState[0].map(v=>v*.045),.55);
 music?.setVisualPalette?.(paletteState,selected==='auto'?(musicPresence>.15?'audio + scene':'scene'):selected); 
 return {tintA:a,tintB:b,tintC:c,bg:bgBase.map(x=>x/255),strength:boost};
}
const DOORS=[{center:[-2.80,0],normal:[-1,0],half:.43},{center:[.96,1.05],normal:[0,1],half:.40}];
let portalCoverage=[0,0];let idUploadBuffers=[],idUploadIndex=0;function uploadIds(list){portalCoverage=[0,0];for(const id of list){const c=id>>>28;if(c===1||c===2)portalCoverage[c-1]++;}if(!idUploadBuffers.length)idUploadBuffers=[idBuffer,gl.createBuffer()];idUploadIndex=1-idUploadIndex;idBuffer=idUploadBuffers[idUploadIndex];gl.bindBuffer(gl.ARRAY_BUFFER,idBuffer);gl.bufferData(gl.ARRAY_BUFFER,list,gl.STREAM_DRAW);}
let portalPreloadAt=-Infinity;let portalCooldown=0,portalCrossings=0,portalRushUntil=0,portalEpoch=0,drawEpoch=0,lastIds=null,portalPrepared=null,portalRequest=null;
function portalSide(){return basis().forward[0]<-basis().forward[1]?0:1;}
function rawAmount(){const d=Math.max(0,-2.80-camera.eye[0],camera.eye[0]-1.45,-2.80-camera.eye[1],camera.eye[1]-1.10,camera.eye[2]-2.98,.34-camera.eye[2]);return Math.max(ease(d/.85),ease((orbitMix-.10)/.60),visual?.raw||0);}
function repairTarget(){const arrival=1;const e=camera.eye;const outside=Math.max(0,-2.97-e[0],e[0]-2.19,-2.98-e[1],e[1]-1.19,e[2]-2.98,.30-e[2]);return arrival*(1-ease((outside-.45)/2.4))*(1-ease(((visual?.shape||0)-.08)/.52));}
function repairAmount(){return repairSmooth;}
function figureAmount(){return 0;}
function roomDarkness(){
 const baseline=Number($('darkness').value)/100;
 if(manualMode)return baseline;if(openingAge<90)return mix(.94,baseline*(.70+.25*Math.cos((openingAge-25)*.11)),openingColor());
 const stain=visual?.arch?.[1]||0;
 const cue=ease((stain-.60)/.35)*scoreEnvelope(scoreProgress,.12,.92);const lightArc=scoreEnvelope(scoreProgress,.12,.94)*Math.max(0,(visual?.light||0)-.35)*(.45+.25*sceneVariation.light);return clamp(baseline*(1-Math.max(.88*cue,lightArc)),0,1);
}
function mirrorAmount(){if(!$('portal').checked||!visual)return 0;const arrival=introActive?0:1;return arrival*(1-ease((visual.shape-.20)/.65))*(1-ease((orbitMix-.10)/.68));}
function isolateAmount(){return 0;}
function portalMap(v,i){const a=DOORS[i].center,b=DOORS[1-i].center,x=v[0]-a[0],y=v[1]-a[1];return i===0?[b[0]-y,b[1]+x,v[2]]:[b[0]+y,b[1]-x,v[2]];}
function traversePortal(previous,now){if(introActive||!$('portal').checked||now<portalCooldown||orbitMix>.14||visual.shape>.35)return false;for(let i=0;i<2;i++){const a=DOORS[i],dist=v=>(v[0]-a.center[0])*a.normal[0]+(v[1]-a.center[1])*a.normal[1],d0=dist(previous),d1=dist(camera.eye);if(d0<=0&&d1>0){const t=-d0/(d1-d0),hit=mix3(previous,camera.eye,t),side=i===0?hit[1]-a.center[1]:hit[0]-a.center[0];if(Math.abs(side)>a.half||hit[2]<.34||hit[2]>2.62)continue;camera.eye=portalMap(camera.eye,i);camera.target=portalMap(camera.target,i);camera.velocity=i===0?[-camera.velocity[1],camera.velocity[0],camera.velocity[2]]:[camera.velocity[1],-camera.velocity[0],camera.velocity[2]];const turn=i===0?Math.PI/2:-Math.PI/2;camera.yaw-=turn;camera.wantYaw-=turn;camera.manualAnchor=camera.eye.slice();transition=null;if(!passage)roam.leg=null;portalCooldown=now+180;portalCrossings++;portalEpoch++;portalRequest=null;portalRushUntil=now+2500;if(passage){for(const k of ['from','via','to'])passage[k]=portalMap(passage[k],i);for(const k of ['startVelocity','crossVelocity','endVelocity','pathVelocity']){const v=passage[k];if(!v)continue;passage[k]=i===0?[-v[1],v[0],v[2]]:[v[1],-v[0],v[2]];}passage.yaw-=turn;passage.endYaw-=turn;passage.side=null;}if(now-portalPreloadAt<8500&&portalPrepared?.epoch===portalEpoch&&portalPrepared.side===i&&portalPrepared.visible>0&&gl){const m=portalPrepared;lastIds=m.ids;visible=m.visible;coverage=m.coverage||1;uploadIds(lastIds);drawEpoch=portalEpoch;portalPrepared=null;}else if(lastIds&&gl){const next=new Uint32Array(lastIds.length);let n=0;for(const v of lastIds){const code=v>>>28;let depth=code?Math.ceil(code/2):0,side=code?(code-1)%2:0;let c;if(!depth)c=2-i;else if(side===i)c=depth===1?0:i+1+2*(depth-2);else c=side+1+2*depth;if(c>=0&&c<=8)next[n++]=(v&0x0fffffff)|(c<<28);}if(n>0){lastIds=next.subarray(0,n);visible=n;uploadIds(lastIds);drawEpoch=portalEpoch;}
// Otherwise retain the last canvas until a valid destination sort arrives.
}historyValid=false;effects?.reset();nextGlitch=Math.max(nextGlitch,glitchClock+1);sortDirty=true;return true;}}return false;}
let glitchEnvelope=0,glitchClock=0,glitchUntil=0,glitchStart=0,nextGlitch=12,glitchStrength=0,glitchMode=0;
let lightTargets=[0,1,0,0],lightMix=[0,1,0,0],lightCue=0,lightContrast=0;
let autoLayerCount=2;let previousRecipe=-1,fxSeed=Math.random()*100,fxSeedTarget=fxSeed,foldSeed=fxSeed;
let fxWeights=new Float32Array(43),fxTargets=new Float32Array(43),fxRecipe=[],musicArc=0,musicLong=0,musicContrast=0,glitchColorDrift=0;
const fxValue=id=>Number($(id).value)/100;
let visualPulse=[0,0,0],dynamicLift=0,timbreLift=0,timbreBand=-1;let audioFrame={b:[0,0,0,0],r:[0,0,0,0],g:null,section:null},lightAudio=[0,0,0,0],musicPresence=0,phraseEnergy=0,phraseContrast=0,lastPhraseBeat=-1;
function updateMusicArc(dt){
 const music=window.roomMusic,b=music?.sample?.()||[0,0,0,0],r=music?.rhythm||[0,0,0,0],g=music?.groove;
 const active=!!music&&['local','tab','mic','device'].includes(music.source)&&$('react').checked&&Number($('response').value)>0;
 const e=active?clamp(.45*b[0]+.35*b[1]+.20*b[2],0,1):0;
 visualPulse=visualPulse.map((v,i)=>{const a=active?clamp(Math.max(b[i]*.75,r[i]||0)*fxValue('response')):0;return mix(v,a,1-Math.exp(-dt/(a>v?.075:.38)));});
 musicPresence=mix(musicPresence,active?1:0,1-Math.exp(-dt/.45));
 musicArc=mix(musicArc,e,1-Math.exp(-dt/(e>musicArc?.75:2.4)));musicLong=mix(musicLong,e,1-Math.exp(-dt/12));
 musicContrast=mix(musicContrast,active?clamp(.35+(musicArc-musicLong)*3.2,0,1):0,1-Math.exp(-dt/1.4));
 lightAudio=lightAudio.map((v,i)=>{const target=i<3?b[i]:e;return mix(v,target,1-Math.exp(-dt/(target>v?1.8:3.4)));});
 if(!active){lastPhraseBeat=-1;phraseEnergy=mix(phraseEnergy,0,1-Math.exp(-dt/2));phraseContrast=mix(phraseContrast,0,1-Math.exp(-dt/2));}
 else if(g?.confidence>.65){if(g.beat!==lastPhraseBeat&&g.beat%4===0){phraseContrast=clamp(.5+(musicArc-phraseEnergy)*2.5,0,1);phraseEnergy=mix(phraseEnergy,musicArc,.45);}lastPhraseBeat=g.beat;}
 else {phraseEnergy=mix(phraseEnergy,musicArc,1-Math.exp(-dt/3));phraseContrast=mix(phraseContrast,musicContrast,1-Math.exp(-dt/2));lastPhraseBeat=-1;}
 const trackEvent=music?.trackEvent;if(trackEvent?.serial&&trackEvent.serial!==seenTrackSerial){seenTrackSerial=trackEvent.serial;trackThemeKey=trackEvent.key;lastSectionKey='';sectionPending=null;trackPending=trackEvent;lastPhraseBeat=-1;}const section=music?.section||null;if(section?.serial===0&&lastSectionKey){lastSectionKey='';sectionPending=null;}grooveBlend=mix(grooveBlend,active?(section?.lock||0):0,1-Math.exp(-dt/1.6));dynamicLift=mix(dynamicLift,active?(section?.rise||0)*fxValue('response'):0,1-Math.exp(-dt/(active&&(section?.rise||0)>dynamicLift?.35:2.5)));timbreLift=mix(timbreLift,active?(section?.texture||0)*fxValue('response'):0,1-Math.exp(-dt/1.4));if(active&&section?.textureBand>=0)timbreBand=section.textureBand;audioFrame={b,r:r.map((x,i)=>i<3?x*(.65+.35*grooveBlend):x),g,section};return audioFrame;
}
function glitchFrame(dt){
 const {b,r,g}=audioFrame;if(!paused&&!introActive)glitchClock+=dt;lightCue-=dt;
 const inScore=$('autoPhases').checked&&!manualMode&&!paused&&!introActive;
 if(inScore){const base=scoreLights[phaseIndex], rise=scoreEnvelope(scoreProgress,.08,.98);lightTargets=base.map((v,i)=>clamp(v*(.30+.72*rise*(.55+sceneVariation.light*.65))+.42*lightAudio[i%3]+.08*phraseEnergy+.18*dynamicLift+.08*(audioFrame.section?.tension||0)*musicPresence+.12*timbreLift*(timbreBand>=0&&Math.floor(timbreBand/4)===i%3?1:0),0,1.4));}
 else lightTargets=introActive?[0,1,0,0]:[.7,.7,.7,.6];
 if(!manualMode)lightTargets=lightTargets.map((v,i)=>mix(i===1?1:0,v,openingColor()));
 lightMix=lightMix.map((v,i)=>mix(v,lightTargets[i],1-Math.exp(-dt/2.8)));
 const manual=$('glitchStyle').value!=='auto', amount=fxValue('glitchAmount'),soft=$('gentle').checked?.45:1;
 const accent=g?.confidence>.65&&g.beat%4===0;
 const strength=amount*soft;
 const structureReady=introActive?0:1;
 const roomSettled=introActive?0:1;
 glitchColorDrift=fxValue('colorDrift')*soft*(.25+.35*musicArc+.35*b[2])*(inScore?.18+.82*scoreEnvelope(scoreProgress,.10,.96):1)*Math.max(structureReady,.18);
 // Discrete hash-driven variants stay stable while their layers are visible; continuous optical parameters can drift.
 if(!fxWeights.some((x,i)=>[5,7,8,16,17,18,19,22,23,27,37].includes(i)&&x>.045))fxSeed=fxSeedTarget;foldSeed=mix(foldSeed,fxSeedTarget,1-Math.exp(-dt/24));
 fxTargets.fill(0);
 if(manual){glitchMode=Number($('glitchStyle').value);fxTargets[glitchMode]=strength;}
 else if(strength>0&&inScore){
  const family=scoreFamilies[phaseIndex];const cueStart=0;const cueEnd=1.17;const cueId=scoreSerial*2;
  if(family.length&&scoreRecipe!==cueId){
   const recipes=[
    [7,6,19],[4,7,6],[6,2,20],[7,2,19],[0,6,19],[11,2,6],[13,6,14],[14,7,20],[4,7,19],[5,6,12],[12,9,6,20],[10,12,23],[16,4,7],[13,14,12],[5,14,7,19],[16,12,6,21],[3,6,23],[9,2,20],[1,2,20],
    [17,20,22],[18,7,23],[19,23,6],[20,2,7],[21,14,6],[22,6,12],[23,7,6],[17,18,20,22],[20,2,7,19],[3,6,7],[1,7,19],[2,6,20],[5,12,14],[9,12,20],[10,12,23],[11,7,19],[12,20,6],[13,14,7],[16,11,19],[17,19,20,22],[18,19,23,7],[21,14,20,6],[22,23,12,7],
    [17,20,22,6,19],[18,23,7,12],[21,14,20,6,19],[22,23,12,7,6],[17,19,20,22,14],[18,23,7,19,6],[20,21,14,6,12],[13,14,20,22,19],[10,12,23,19],[16,11,19,7,6],[17,20,22,23],[5,12,14,20,23],[6,7,19,20,22],[14,20,21,22],[8,7,19,6],[8,14,20,22], [13,25,29],[13,34,36],[13,26,39],[25,28,39],[24,32,33],[26,29,36],[30,35,38],[31,41,36],[34,13,40],[35,25,39],[36,9,26],[37,25,32],[38,30,39],[39,29,41],[40,13,36],[41,26,32],[42,12,36],[17,32,24],[18,25,30],[27,25,39],[28,25,30],[8,39,30],[15,35,25],[13,39,6,29],[13,25,36,41],[9,35,39,12],[5,29,25,41],[14,39,6,31],[18,39,24],[17,25,32],[36,26,38,6],[13,30,28],[12,34,39,35],[21,25,33,41]
   ];
   const weights=recipes.map((r,i)=>{
     if(i===previousRecipe)return 0;const age=Math.min(...r.map(k=>glitchClock-effectLastUsed[k]));const cooldown=age<40?.012:age<85?.14:age<140?.48:1;const match=family.includes(r[0])?1:r[0]>=24?.82:.32;const recent=recipeRecent.reduce((v,x,j)=>Math.max(v,r.filter(k=>x.includes(k)).length/Math.max(r.length,x.length)*Math.pow(.86,recipeRecent.length-1-j)),0);const usage=r.reduce((v,k)=>v+effectUsage[k],0)/r.length;const grooveHeavy=r.some(k=>[10,11,16,17,20,22,23].includes(k));const calmBias=grooveBlend<.62?(grooveHeavy?.35:1.7):1;
     const breakup=r.some(x=>[10,16,5,22,23].includes(x));
     const texty=r.includes(7)||r.includes(4)||r.includes(14)||r.includes(19);
     const asciiHeavy=r.includes(8);
     const intense=r.some(x=>x>=17||x===14||x===13||x===22||x===23);
     const heavy=intense?2.35:1.45;
     const combo=1+.95*(r.length-1);
     const familyFit=r.every(x=>family.includes(x))?1:.55;
     const styleBase=(r.includes(4)?.62:(breakup?1.95:(texty?1.78:1.66)));
     const asciiPenalty=r.includes(27)?.65:1;
     const eq=audioFrame.section?.eq||[];const bass=eq.slice(0,4).reduce((a,b)=>a+b,0)/4,mid=eq.slice(4,8).reduce((a,b)=>a+b,0)/4,high=eq.slice(8,12).reduce((a,b)=>a+b,0)/4;const affinity=r.some(k=>[9,12,13,14,34,36,40].includes(k))?1+.55*bass:r.some(k=>[6,20,30,31,41].includes(k))?1+.55*high:1+.35*mid;return affinity*styleBase*combo*heavy*familyFit*asciiPenalty*match*Math.pow(1-recent*.92,2)/(1+usage*.65)*calmBias*cooldown;
   });
   let total=weights.reduce((a,b)=>a+b,0),choice=0;
   if(total>0){let pick=Math.random()*total;choice=weights.findIndex(v=>(pick-=v)<0);if(choice<0)choice=0;}
   previousRecipe=choice;scoreRecipe=cueId;fxRecipe=recipes[choice].slice();const densityRoll=Math.random();autoLayerCount=densityRoll<.38?1:densityRoll<.76?2:densityRoll<.84?3:densityRoll<.985?4+Math.floor(Math.random()*5):densityRoll<.998?9+Math.floor(Math.random()*8):43;const candidates=Array.from({length:43},(_,k)=>({k,rank:effectUsage[k]+Math.random()})).filter(x=>!fxRecipe.includes(x.k)).sort((a,b)=>a.rank-b.rank).map(x=>x.k);fxRecipe=fxRecipe.concat(candidates).slice(0,autoLayerCount);recipeRecent.push(fxRecipe.slice());if(recipeRecent.length>8)recipeRecent.shift();for(const k of fxRecipe){effectUsage[k]++;effectLastUsed[k]=glitchClock;}for(let k=0;k<43;k++)effectUsage[k]*=.88;fxSeedTarget=randomBetween(0,100);glitchMode=fxRecipe[0];recipeLevels=fxRecipe.map((_,i)=>i===0?randomBetween(.72,1.0):randomBetween(.26,.78));recipeOffsets=fxRecipe.map(()=>randomBetween(0,Math.PI*2));
   glitchStrength=clamp(randomBetween(.72,.96)+.10*musicContrast,0,1);glitchStart=glitchClock;
  }
  if(family.length&&scoreRecipe===cueId){const env=.70+.30*Math.sin(Math.PI*clamp(scoreProgress));fxRecipe.forEach((v,i)=>{const drift=.72+.28*Math.sin(scoreAge*(.075+i*.019)+recipeOffsets[i]);const beat=.12*b[i%3]+.09*phraseContrast+.12*r[i%3]*grooveBlend;fxTargets[v]=clamp(strength*glitchStrength*env*recipeLevels[i]*(drift+beat),0,.98);});if(fxRecipe.includes(8))fxTargets[7]=Math.max(fxTargets[7],strength*glitchStrength*env*.42);if(fxRecipe.includes(17)){fxTargets[20]=Math.max(fxTargets[20],strength*glitchStrength*env*.78);fxTargets[22]=Math.max(fxTargets[22],strength*glitchStrength*env*.66);fxTargets[19]=Math.max(fxTargets[19],strength*glitchStrength*env*.58);}if(fxRecipe.includes(18)){fxTargets[23]=Math.max(fxTargets[23],strength*glitchStrength*env*.56);fxTargets[7]=Math.max(fxTargets[7],strength*glitchStrength*env*.28);}if(fxRecipe.includes(5)||fxRecipe.includes(13))fxTargets[12]=Math.max(fxTargets[12],strength*glitchStrength*env*.48);if(fxRecipe.some(v=>v>=17&&v<=23)){fxTargets[6]=Math.max(fxTargets[6],strength*glitchStrength*env*.42);fxTargets[15]=Math.max(fxTargets[15],strength*glitchStrength*env*.30);}if(fxRecipe.includes(22))fxTargets[14]=Math.max(fxTargets[14],strength*glitchStrength*env*.30);}
 }
 if(!manual&&strength>0&&inScore){
  const family=scoreFamilies[phaseIndex]||[];const base=scoreEnvelope(scoreProgress,.02,.98)*Math.max(roomSettled,.10);
  if(family.length){
    fxTargets[family[0]]=Math.max(fxTargets[family[0]],strength*(.12+.16*base)*(1-.18*(visual?.shape||0)+.14*musicArc));
    if(family.length>1)fxTargets[family[1]]=Math.max(fxTargets[family[1]],strength*(.10+.18*base)*(.7+.3*musicContrast));
    if(family.length>2)fxTargets[family[2]]=Math.max(fxTargets[family[2]],strength*(.06+.14*base)*smoothstep(.0,.22,scoreProgress));
  }
  const floors=[[15,.13],[6,.14],[12,.17],[25,.16],[36,.12]];
  for(const [idx,baseAmt] of floors)fxTargets[idx]=Math.max(fxTargets[idx],strength*baseAmt*roomSettled*(.8+.4*musicContrast)); if(fxRecipe.includes(15))fxTargets[15]=Math.max(fxTargets[15],strength*scoreEnvelope(scoreProgress,.22,.91)*(.32+.35*musicArc));
 }
 if(inScore&&!manual&&outgoingFx){const u=ease(scoreAge/19);for(let i=0;i<43;i++)fxTargets[i]=mix(outgoingFx[i],fxTargets[i],u);if(u>=1)outgoingFx=null;}


 if(inScore&&!manual){const free=1-grooveBlend;fxTargets[9]=Math.max(fxTargets[9],strength*free*.26);fxTargets[12]=Math.max(fxTargets[12],strength*free*.20);fxTargets[13]=Math.max(fxTargets[13],strength*free*(fxRecipe.includes(13)?.34:.0));for(const k of [10,16,17,20,22,23,24,32])fxTargets[k]*=.25+.75*grooveBlend;if(audioFrame.section?.silence){for(const k of [4,10,11,16,17,18,20,22,23])fxTargets[k]*=.25;fxTargets[15]=Math.max(fxTargets[15],strength*.46);fxTargets[9]=Math.max(fxTargets[9],strength*.28);fxTargets[12]=Math.max(fxTargets[12],strength*.23);}fxTargets[8]*=.96;fxTargets[27]*=.36;}if(inScore&&!manual){if(strength>0){const handoff=outgoingFx?Math.sin(Math.PI*ease(scoreAge/19))**2:0;const bridge=strength*(.26+.13*handoff+.09*Math.sin(scoreAge*.07)**2);fxTargets[12]=Math.max(fxTargets[12],bridge);fxTargets[36]=Math.max(fxTargets[36],bridge*.86);fxTargets[25]=Math.max(fxTargets[25],bridge*.62);}for(const [a,b] of [[7,27],[8,27],[4,37],[13,34],[26,31],[17,18]]){if(Math.min(fxTargets[a],fxTargets[b])>.16){const k=fxTargets[a]<fxTargets[b]?a:b;fxTargets[k]*=.38;}}}if(inScore&&!manual&&strength>0&&musicPresence>.15){const lift=dynamicLift*strength;for(const k of fxRecipe)fxTargets[k]=clamp(fxTargets[k]*(1+.62*lift),0,1);fxTargets[36]=Math.max(fxTargets[36],lift*.84);fxTargets[12]=Math.max(fxTargets[12],lift*.68);fxTargets[13]=Math.max(fxTargets[13],lift*.56);fxTargets[20]=Math.max(fxTargets[20],lift*.48);const text=timbreLift*strength;const family=timbreBand<4?[[9,.74],[36,.66],[12,.52]]:timbreBand<8?[[13,.72],[25,.62],[35,.40]]:[[6,.67],[30,.58],[41,.48]];for(const [k,w] of family)fxTargets[k]=Math.max(fxTargets[k],text*w);glitchColorDrift=Math.max(glitchColorDrift,lift*.44+text*.18);const detail=audioFrame.section||{},tension=clamp((detail.tension||0)+.26*(detail.anticipation||0)+.22*(detail.essentia?.dissonance||0)+.08*(detail.essentia?.inharmonicity||0))*strength*fxValue('response'),rough=clamp(detail.sharpness||0),width=clamp(detail.spread||0);for(const k of fxRecipe)fxTargets[k]=clamp(fxTargets[k]*(1+.25*tension),0,1);fxTargets[36]=Math.max(fxTargets[36],tension*(.18+.25*width));fxTargets[13]=Math.max(fxTargets[13],tension*.30*(1-rough));fxTargets[6]=Math.max(fxTargets[6],tension*.24*rough);glitchColorDrift=Math.max(glitchColorDrift,tension*.23);}
 if(inScore&&!manual){const retain=visual.arch?.[3]||0;for(const k of [3,4,5,8,10,11,13,14,16,17,18,19,20,21,22,23,34,37,38])fxTargets[k]*=1-.30*retain;}
 if(inScore&&!manual&&strength>0&&fxRecipe.length){const allowed=new Set(fxRecipe);for(let k=0;k<43;k++){if(!allowed.has(k))fxTargets[k]=outgoingFx?outgoingFx[k]*(1-ease(scoreAge/19)):0;}for(const [i,k] of fxRecipe.entries()){const floor=strength*(i===0?.36:autoLayerCount>8?.10:.19)*scoreEnvelope(scoreProgress,0,1);fxTargets[k]=Math.max(fxTargets[k],floor);}if(autoLayerCount>8){const atten=Math.sqrt(8/autoLayerCount);for(const k of fxRecipe.slice(1))fxTargets[k]*=atten;} }
 if(!manualMode&&!manual&&$('autoPhases').checked&&openingAge<openingEnd+20){
 const blend=easeSine((openingAge-openingEnd)/20), early=openingEffects(openingAge);
 for(let i=0;i<43;i++)fxTargets[i]=Math.max(fxTargets[i]*blend,strength*early[i]*(1-blend));
 }

 for(const [i,id] of [[0, 'fxLayer0'], [1, 'fxLayer1'], [2, 'fxLayer2'], [3, 'fxLayer3'], [4, 'pixelLayer'], [5, 'foldLayer'], [6, 'registerLayer'], [7, 'ditherLayer'], [8, 'asciiLayer'], [9, 'warpLayer'], [10, 'fxLayer10'], [11, 'fxLayer11'], [12, 'fxLayer12'], [13, 'fxLayer13'], [14, 'fractalLayer'], [15, 'materialLayer'], [16, 'fxLayer16'], [17, 'fxLayer17'], [18, 'fxLayer18'], [19, 'fxLayer19'], [20, 'fxLayer20'], [21, 'fxLayer21'], [22, 'fxLayer22'], [23, 'fxLayer23'], [24, 'linewarpLayer'], [25, 'posterizeLayer'], [26, 'blurLayer'], [27, 'halftoneLayer'], [28, 'noiseDitherLayer'], [29, 'bloomLayer'], [30, 'contourLayer'], [31, 'sharpenLayer'], [32, 'vhsLayer'], [33, 'scanlineLayer'], [34, 'kaleidoLayer'], [35, 'embossLayer'], [36, 'displaceLayer'], [37, 'mosaicLayer'], [38, 'solarizeLayer'], [39, 'duotoneLayer'], [40, 'lensLayer'], [41, 'chromaticLayer'], [42, 'motionBlurLayer']])fxTargets[i]=Math.max(fxTargets[i],fxValue(id)*soft);

 if(!manual&&!manualMode&&musicPresence>.05){for(let k=0;k<43;k++){if(fxTargets[k]>.01){const p=visualPulse[k%3];fxTargets[k]=clamp(fxTargets[k]*(.82+.95*p)+.16*p*strength,0,1);}}glitchColorDrift=clamp(glitchColorDrift+.18*visualPulse[2]*strength);}
 if(inScore&&!manual)fxTargets[11]=Math.min(fxTargets[11],.78);
 if(paused||reduce||visual.name==='Still'){fxTargets.fill(0);glitchColorDrift=0;}
 for(let i=0;i<43;i++)fxWeights[i]=mix(fxWeights[i],fxTargets[i],1-Math.exp(-dt*(manual||manualMode?3.0:(fxTargets[i]>fxWeights[i]?1.25:.58))));if(!manualMode&&!manual&&!paused&&!reduce&&openingAge<.12&&$('autoPhases').checked){for(let i=0;i<43;i++)fxWeights[i]=Math.max(fxWeights[i],fxTargets[i]);}
 if(amount===0&&!manual)glitchEnvelope=0;else glitchEnvelope=Math.max(fxWeights[9],fxWeights[10],fxWeights[11],fxWeights[12],fxWeights[17],fxWeights[18],fxWeights[22],fxWeights[23]);
 return glitchEnvelope;
}

const vs=`#version 300 es
precision highp float; precision highp int; precision highp usampler2D;
layout(location=0) in uint splatId;
uniform sampler2D opticalHistory; uniform float opticalStrength; uniform sampler2D posTex; uniform usampler2D attrTex; uniform usampler2D shTex; uniform int texWidth;
uniform vec3 eye,rightV,upV,forwardV; uniform vec2 focal,viewport;
uniform float phase,motion,dissolution,colorAmount,glowAmount,speedAmount,travelPulse,qualityScale,openingLight;
uniform vec4 bands,rhythm,lightMix,lightAudio; uniform float visualMode,ringMix,ribbonMix,coverage; uniform bool useSh,clean; uniform float cloudSpin,vanish,glitch,chapterLight; uniform vec3 tintA,tintB,tintC,bgColor; uniform float mirrorMix,isolate,roomDark,roomRecolor,rawMix,repairMix,figureMix,portalDir;uniform vec4 roomArt;
out vec2 coord; out vec4 color; flat out vec3 worldPos; flat out float groupId; flat out float copySide; flat out uint grainId;
vec3 bytes(uint x){return vec3(float(x&255u),float((x>>8u)&255u),float((x>>16u)&255u));}
vec3 view(vec3 x){return vec3(dot(x,rightV),dot(x,upV),dot(x,forwardV));}
vec3 rotateQ(vec3 v,vec3 q,float w){return v+2.0*cross(q,cross(q,v)+w*v);} vec2 jac(vec3 a,vec3 p){return focal*(a.xy-p.xy*a.z/p.z)/p.z;}
uint hash32(uint x){x^=x>>16u;x*=0x7feb352du;x^=x>>15u;x*=0x846ca68bu;x^=x>>16u;return x;}
float rnd(uint x){return float(hash32(x)&0x00ffffffu)/16777216.0;}
vec2 portalToWorld(vec2 p,bool kitchen){return kitchen?vec2(-2.80,0.)+vec2(p.y-1.05,-(p.x-.96)):vec2(.96,1.05)+vec2(-p.y,p.x+2.80);}
vec2 portalToLocal(vec2 p,bool kitchen){return portalToWorld(p,!kitchen);}
vec3 cloudTarget(uint id){float z=2.*rnd(id^0x19a2u)-1.;float a=6.283185307*rnd(id^0x94bdu);float u=rnd(id^0xafe2u);float r=2.85*pow(u,.55);float h=sqrt(max(0.,1.-z*z));r*=.77+.19*sin(a*3.+z*4.)+.12*sin(a*7.-z*5.);return vec3(cos(a)*h,sin(a)*h,z)*r;}
vec3 roomWarp(vec3 p,float a,float t){
 float wall=smoothstep(1.5,2.6,abs(p.y))*.7+smoothstep(1.1,2.6,abs(p.x))*.3;
 float floorWeight=1.-smoothstep(.16,.78,p.z);
 float gate1=1.-smoothstep(.55,1.05,length(p.xy-vec2(-2.80,0.)));
 float gate2=1.-smoothstep(.55,1.05,length(p.xy-vec2(.96,1.05)));
 float keep=1.-max(gate1,gate2);float clock=t*.15;
 return p+a*keep*vec3(.13*sin(p.z*2.2+p.y*1.4+clock)*(.35+.65*wall),.12*sin(p.x*2.4-p.z*1.8-clock)*(.4+.6*wall),.10*sin(p.x*2.2+p.y*1.6+clock)*(.45+.55*floorWeight));
}
void main(){
 uint id=splatId&0x0fffffffu;uint copyCode=splatId>>28u;copySide=float(copyCode);ivec2 uv=ivec2(int(id)%texWidth,int(id)/texWidth); vec4 pp=texelFetch(posTex,uv,0); uvec4 a=texelFetch(attrTex,uv,0);bool sourceAdditive=(a.w&256u)!=0u;a.w&=255u;
 vec3 p=pp.xyz; vec3 rgb=clamp(vec3(.5)+(bytes(a.x)/255.0-.5)*(.2820948/.15),0.0,1.0); float alpha=float(a.x>>24u)/255.0;
 vec3 viewEye=eye;bool kitchen=(copyCode&1u)==1u;int portalDepth=int((copyCode+1u)/2u);for(int i=0;i<4;i++){if(i<portalDepth)viewEye.xy=portalToLocal(viewEye.xy,kitchen);}vec3 dir=normalize(p-viewEye); if(useSh&&dissolution<.35){uvec4 sh=texelFetch(shTex,uv,0); if(sh.w!=0u){vec3 x=(bytes(sh.x)-128.0)/128.0,y=(bytes(sh.y)-128.0)/128.0,z=(bytes(sh.z)-128.0)/128.0; rgb=clamp(rgb+.34*.4886025*(1.-smoothstep(.10,.35,dissolution))*(-dir.y*x+dir.z*y-dir.x*z),0.,1.);}}
 vec3 orig=pp.xyz; worldPos=orig;groupId=float(a.w);grainId=id; float structural=a.w==0u?1.0:0.0; float repair=(a.w>=2u&&a.w<=4u)?1.0:0.0;
 float seed=rnd(id),seed2=rnd(id^0x26c1u),seed3=rnd(id^0x71f2u);
 float lum=dot(rgb,vec3(.2126,.7152,.0722));float shape=a.w<2u?clamp(dissolution,0.,1.):0.; float localShape=smoothstep(seed*.48,seed*.48+.52,shape); float cloud=.5+.5*sin(phase*.23+orig.x*.78+orig.z*.4);
 float bassZone=exp(-.4*dot(orig-vec3(-.72,-1.05,.70),orig-vec3(-.72,-1.05,.70)));
 float midZone=exp(-.22*dot(orig-vec3(-.70,-2.05,1.20),orig-vec3(-.70,-2.05,1.20)));
 float highZone=clamp(exp(-.30*dot(orig-vec3(1.10,-1.30,1.64),orig-vec3(1.10,-1.30,1.64)))+exp(-.25*dot(orig-vec3(-2.20,-1.18,1.82),orig-vec3(-2.20,-1.18,1.82))),0.,1.);
 vec3 centerWorld=vec3(-.65,-.55,1.45); vec3 target=shape>.001?cloudTarget(id):vec3(0.);float rho=length(target.xy);vec2 radialXY=target.xy/max(rho,.0001);vec3 torus=vec3(radialXY*(1.65+.46*target.z),.48*(rho-1.3));target=mix(target,torus,ringMix);vec3 ribbon=vec3(radialXY*(.60+.95*abs(target.z)+.15*rho),target.z*1.22);ribbon.xy=mat2(cos(target.z*1.7),sin(target.z*1.7),-sin(target.z*1.7),cos(target.z*1.7))*ribbon.xy;target=mix(target,ribbon,ribbonMix);float cs=cos(cloudSpin),sn=sin(cloudSpin); target.xy=mat2(cs,sn,-sn,cs)*target.xy; target+=centerWorld;
 vec3 anchored=roomWarp(orig,roomArt.x*(1.-smoothstep(.02,.25,shape)),phase);p=mix(anchored,target,localShape); if(copyCode>0u)alpha*=mirrorMix;if(a.w==11u){alpha*=figureMix;p+=vec3(seed-.5,seed2-.5,seed3-.5)*(.36*(1.-figureMix));}
 float keepAway=1.; float field=motion*(.06+.24*bassZone+.12*midZone+.17*highZone)*smoothstep(.035,.24,shape);
 vec3 flow=vec3(sin(phase*.73+orig.y*2.1+orig.z*1.2),cos(phase*.62+orig.x*1.9-orig.z*.8),sin(phase*.48+orig.x*1.3+orig.y*.9));
 float beat=bands.w; float role=.5+.5*sin(phase*.046+orig.y*.72);float pulse=(rhythm.x*shape*.12+bands.x*(.44*shape))*bassZone*(.45+.55*role);
 vec3 radial=p-centerWorld; radial/=max(length(radial),.05);
 p+=(repair>.5?0.:1.)*keepAway*(field*(.006+.10*shape)*flow+radial*pulse*(.05+.15*shape));p+=localShape*vec3(.10*sin(target.z*2.+phase*.7),.10*cos(target.x*2.+phase*.6),.07*sin(target.y*2.+phase*.5));if(a.w<2u||a.w==10u){float curl=motion*((.18+.13*bands.x)*shape)*sin(phase*.32+orig.z*1.4+orig.y*.8);vec2 q=p.xy-centerWorld.xy;p.xy=centerWorld.xy+mat2(cos(curl),sin(curl),-sin(curl),cos(curl))*q;}
 // Spatial tears move continuously; avoid discrete time steps or per-point jumps.
 float slice=floor((orig.z+orig.y*.19)*9.); float line=sin(slice*9.31+phase*.23); float tear=smoothstep(.68,.96,line)*glitch*clamp(.64+.36*rhythm.y,0.,1.)*localShape;
 p.x+=tear*(.5*sin(slice*2.17))*(.06+shape*.42+rhythm.y*.12); p.z+=tear*(seed2-.5)*(.025+.10*shape);

 // Fully separate captured points; inferred architectural backing fades out during abstraction.
 // Original ribbed lamp: x~1.08, y~-2.58, z~1.0..1.86. Backing belongs behind it, not on top.
 float lampRegion=smoothstep(.75,.92,orig.x)*(1.-smoothstep(.18,.38,abs(orig.y+2.58)))*smoothstep(.78,1.02,orig.z)*(1.-smoothstep(1.88,2.16,orig.z));
 if(repair>.5){alpha*=1.-lampRegion*(1.-smoothstep(1.16,1.245,orig.x));
 // Keep inferred backing out of the captured front-wall window openings.
 float windowX=max(1.-smoothstep(.40,.54,abs(orig.x+1.98)),1.-smoothstep(.40,.54,abs(orig.x-.40)));
 float windowZ=smoothstep(1.08,1.21,orig.z)*(1.-smoothstep(2.45,2.58,orig.z));
 float frontWall=1.-smoothstep(.16,.36,abs(orig.y+2.89));
 float sideWindow=(1.-smoothstep(.16,.36,abs(orig.x+2.83)))*smoothstep(-2.75,-2.58,orig.y)*(1.-smoothstep(-1.50,-1.30,orig.y))*windowZ;
 alpha*=1.-max(windowX*windowZ*frontWall,sideWindow);
 if(a.w==3u)alpha*=sourceAdditive?.94:.98;
 }
 float cloudAlpha=.28+.64*seed2; alpha=mix(alpha,cloudAlpha,smoothstep(.01,.52,localShape)); if(a.w==5u)alpha*=1.-smoothstep(.16,.72,dissolution); if(repair>.5)alpha*=repairMix; alpha*=(1.-min(vanish,.76))*(1.-.06*sin(3.14159265*localShape));if(a.w==0u&&(orig.x< -2.91||orig.x>1.55||orig.y< -2.93||orig.y>1.15||orig.z<.12||orig.z>3.08))alpha*=1.-isolate*.22;if(a.w==1u)alpha*=mix(1.,1.28,smoothstep(.03,.72,localShape));if(a.w<2u)alpha*=mix(1.,.88,copyCode>0u?0.:rawMix);
 vec3 cloudP=target-centerWorld;float radius=length(cloudP);float az=atan(cloudP.y,cloudP.x+1e-6);float spiral=.5+.5*cos(az*3.0+radius*2.1-cloudP.z*2.8+phase*.24);float knots=.5+.5*sin(cloudP.z*3.9+az*2.0-phase*.19);float structure=.06+.94*pow(spiral,1.65)*(.16+.84*pow(knots,.8));float density=mix(.60,1.,structure);float densityCut=mix(1.,density,smoothstep(.55,.99,localShape));alpha*=mix(.08,1.,smoothstep(seed3-.055,seed3+.055,densityCut));
 if(copyCode>0u){for(int i=0;i<4;i++){if(i<portalDepth)p.xy=portalToWorld(p.xy,kitchen);}worldPos=p;}vec3 base=p-eye;vec3 v=view(base);if(v.z<.035||v.z>32.||alpha<.002){gl_Position=vec4(2.,2.,2.,1.);coord=vec2(8.);color=vec4(0.);return;}
 vec2 projected=focal*v.xy/v.z;float safeReach=max(20.,2.*min(92.*qualityScale,viewport.y*.24));if(any(greaterThan(abs(projected),viewport*.5+vec2(safeReach)))){gl_Position=vec4(2.,2.,2.,1.);coord=vec2(8.);color=vec4(0.);return;}
 vec3 scale=exp(bytes(a.y)/16.-10.);scale=min(scale,vec3(1.2));if(clean&&a.w<2u&&copyCode==0u){float cleanMix=1.-smoothstep(.45,.78,rawMix);float closeFade=mix(1.,smoothstep(.035,.16,v.z),smoothstep(.25,.70,pp.w));closeFade*=mix(1.,smoothstep(.06,.30,v.z),smoothstep(.55,1.05,pp.w));closeFade=mix(closeFade,1.,smoothstep(.35,.80,localShape));alpha*=mix(1.,closeFade,cleanMix);}
 float grainSize=.0044+.0108*pow(seed2,2.)+.0012*rhythm.z*highZone+.0022*localShape+.0015*(1.-smoothstep(.0,.5,lum));float detach=smoothstep(.0,.10,localShape);scale=mix(scale,vec3(grainSize*(1.+tear*.55),grainSize*.86,grainSize),detach);if(a.w==5u)scale=clamp(scale*.72,vec3(.004),vec3(.026));if(repair>.5)scale*=sourceAdditive?.90:1.06;if(a.w==0u&&copyCode==0u)scale*=mix(1.,.97,rawMix);if(a.w<2u||a.w==10u)scale*=mix(clamp(pow(1./max(coverage,.12),.28),1.,1.45),1.,detach);if(a.w<2u){alpha*=mix(1.,smoothstep(.20,.72,v.z),smoothstep(.04,.32,shape));alpha*=1.-.80*smoothstep(.015,.18,shape)*(1.-detach)*smoothstep(.045,.08,pp.w);}
 vec3 q=bytes(a.z)/127.5-1.; float w=sqrt(max(0.,1.-dot(q,q))); float qn=sqrt(dot(q,q)+w*w); q/=max(.001,qn); w/=max(.001,qn);
 vec3 aq=rotateQ(vec3(scale.x,0.,0.),q,w),bq=rotateQ(vec3(0.,scale.y,0.),q,w),cq=rotateQ(vec3(0.,0.,scale.z),q,w);if(copyCode>0u){float r=kitchen?-1.:1.;for(int i=0;i<4;i++){if(i<portalDepth){aq.xy=vec2(-aq.y,aq.x)*r;bq.xy=vec2(-bq.y,bq.x)*r;cq.xy=vec2(-cq.y,cq.x)*r;}}}vec2 A=jac(view(aq),v);vec2 B=jac(view(bq),v);vec2 C=jac(view(cq),v);
 float xx=A.x*A.x+B.x*B.x+C.x*C.x+.27, yy=A.y*A.y+B.y*B.y+C.y*C.y+.27, xy=A.x*A.y+B.x*B.y+C.x*C.y;
 float mid=(xx+yy)*.5, rad=sqrt(max(0.,(xx-yy)*(xx-yy)*.25+xy*xy)); float l1=max(.27,mid+rad), l2=max(.27,mid-rad); vec2 axis=abs(xy)>.00001?normalize(vec2(l1-yy,xy)):(xx>=yy?vec2(1.,0.):vec2(0.,1.)); vec2 ortho=vec2(-axis.y,axis.x);
 float maxRadius=min(mix(92.,66.,visualMode)*qualityScale,viewport.y*.24);maxRadius=mix(maxRadius,4.5+4.*tear,detach);maxRadius=mix(maxRadius,min(maxRadius,13.),smoothstep(.02,.22,shape));if(a.w==5u)maxRadius=min(maxRadius,22.);if(a.w>=6u&&a.w<=9u)maxRadius=min(65.*qualityScale,viewport.y*.18); if(clean&&localShape<.12&&rawMix<.65)maxRadius=mix(min(maxRadius,48.*qualityScale),maxRadius,smoothstep(.06,.45,v.z)); vec2 e1=axis*min(maxRadius,3.*sqrt(l1)); vec2 e2=ortho*min(maxRadius,3.*sqrt(l2)); vec2 corner=vec2((gl_VertexID&1)==0?-1.:1.,(gl_VertexID&2)==0?-1.:1.); vec2 center=projected;vec2 pixel=center+corner.x*e1+corner.y*e2; gl_Position=vec4(pixel*2./viewport,0.,1.); coord=corner*3.;
 bool side=abs(orig.x+2.83)<.19; bool repairRegion=(side&&((orig.z>2.48&&orig.y> -1.28&&orig.y<1.05)||(orig.y>.41&&orig.y<1.05&&orig.z>.47&&orig.z<2.49)||(orig.y>-.65&&orig.y<-.43&&orig.z>.47&&orig.z<2.49)||(orig.y>-1.53&&orig.y<-1.29&&orig.z>1.25&&orig.z<2.48))); if(clean&&rawMix<.5&&structural>0.5&&(repairRegion||(orig.z>2.86&&orig.z<2.98&&orig.x>-2.96&&orig.x<1.34&&orig.y>-2.85&&orig.y<.93))){float dark=1.0-smoothstep(.05,.18,lum); alpha*=1.-dark*.18;} 
 // Fixture and window sources match the atmospheric volume assets.
 vec3 lp=orig;
 float overhead=.52*exp(-1.35*dot(lp-vec3(-.68,-.74,2.40),lp-vec3(-.68,-.74,2.40)))+.16*exp(-1.0*dot(lp-vec3(-.68,-.74,1.24),lp-vec3(-.68,-.74,1.24)));
 float lamp=1.32*exp(-1.70*dot(lp-vec3(-2.53,-1.73,1.96),lp-vec3(-2.53,-1.73,1.96)));
 float ribbed=1.12*exp(-2.2*dot(lp-vec3(1.08,-2.58,1.66),lp-vec3(1.08,-2.58,1.66)));
 float windows=1.08*exp(-1.28*dot(lp-vec3(.78,-2.30,1.96),lp-vec3(.78,-2.30,1.96)))+1.10*exp(-1.28*dot(lp-vec3(-1.92,-2.26,1.88),lp-vec3(-1.92,-2.26,1.88)));
 float sideBeam=.62*exp(-1.55*dot(lp-vec3(-2.66,-1.60,1.96),lp-vec3(-2.66,-1.60,1.96)))+.46*exp(-1.30*dot(lp-vec3(1.09,-2.58,1.82),lp-vec3(1.09,-2.58,1.82)));
 float rear=.28*exp(-1.12*dot(lp-vec3(-.70,.84,2.24),lp-vec3(-.70,.84,2.24)));
 float crossfade=.5+.5*sin(phase*.037+lightAudio.w*.75);float k=(.35+.48*lightAudio.x)*overhead+(.28+.32*lightAudio.x)*lamp;
 float snare=(.19+.29*lightAudio.y)*(mix(windows,sideBeam,crossfade)+ribbed*.82);float hats=(.11+.15*lightAudio.z)*(mix(sideBeam,windows,crossfade)+rear);
 k*=.55+.65*lightMix.x;snare*=.55+.65*lightMix.y;hats*=.55+.65*lightMix.z;float night=roomDark;vec3 sourceLight=tintA*k+tintB*snare+tintC*hats;
 float ambient=mix(1.,.075,night);
 float wallMask=smoothstep(2.10,2.78,abs(orig.y))+smoothstep(1.95,2.78,abs(orig.x));wallMask=clamp(wallMask,0.,1.);float floorMask=1.-smoothstep(.16,.55,orig.z);
 float pigment=.5+.5*sin(orig.x*3.0+orig.z*2.8+phase*.10);
 float lampPool=clamp(lamp+ribbed,0.,1.);float windowPool=clamp(windows*.66,0.,1.);
 float stain=roomArt.y*(1.-localShape);
vec3 grade=pow(max(rgb,vec3(.0)),vec3(1.10));
 vec3 shadowTint=mix(vec3(1.),mix(tintB,tintA,.38),roomRecolor*.22);
 vec3 surfaceTint=mix(vec3(1.),mix(vec3(.62),tintA*1.28,.82),roomRecolor);
 vec3 illumination=mix(vec3(k+snare+hats),sourceLight,colorAmount);illumination+=night*(tintA*lampPool*(.28+.43*crossfade)+tintB*windowPool*(.14+.36*(1.-crossfade))+tintC*floorMask*.10);float practical=2.6*exp(-2.05*dot(lp-vec3(-2.53,-1.73,1.96),lp-vec3(-2.53,-1.73,1.96)));illumination=mix(vec3(practical+.035),illumination*1.45,openingLight);surfaceTint=mix(surfaceTint,mix(tintB,tintC,pigment)*1.55,stain*(.12+.48*wallMask+.25*floorMask));vec3 toned=grade*surfaceTint*ambient*shadowTint+grade*illumination*(.22+.74*night)*(.40+.60*night)+illumination*.018*glowAmount;toned=max(toned,grade*.021);
 toned+=stain*.06*lampPool*tintA;

 toned=mix(rgb,toned,max(1.-openingLight,max(max(roomDark,roomRecolor),max(chapterLight*colorAmount,max(.28*lightAudio.w,.58*glowAmount)))));
 
 float iridescence=.5+.5*sin(seed*6.28+phase*.36+orig.z*.9);vec3 nebula=mix(mix(tintA,tintB,.5+.5*sin(az*2.+radius*1.8+cloudP.z*2.2+phase*.22)),tintC,pow(knots,7.)*.65);nebula=mix(vec3(dot(nebula,vec3(.2126,.7152,.0722)))*vec3(.86,.92,1.),nebula,.32+.55*structure);toned=mix(toned,rgb,rawMix*.18*(1.-night));rgb=mix(toned,nebula*(.14+1.18*structure+.12*lum+.26*beat),localShape*sqrt(colorAmount));
 rgb=mix(rgb,rgb.brg,tear*.52*colorAmount);rgb+=lightAudio.z*.023*highZone*tintC*(.3+.7*seed);
 
 if(a.w>=6u&&a.w<=9u){
   float lamp=a.w==6u?(.32+.06*sin(phase*.19)+.14*lightAudio.x):a.w==7u?(.23+.05*sin(phase*.17+2.)+.10*lightAudio.y):a.w==8u?(.18+.04*sin(phase*.28+1.)+.07*lightAudio.z):.16+.08*lightAudio.y;
   rgb=a.w==6u?tintA:a.w==7u?tintB:a.w==8u?tintC:mix(tintB,tintC,.65);
   if(a.w==7u)alpha*=1.-lampRegion*(1.-smoothstep(1.15,1.30,orig.x));
   alpha*=mix(.08,1.,openingLight)*lamp*(.44+.56*night)*pow(glowAmount,1.15)*2.2*(1.-smoothstep(.05,.60,dissolution))*(1.-rawMix);
 }
 // Restrict the optical image to captured splats inside each frame.
 if(opticalStrength>.002 && a.w==0u && localShape<.1){
   // Front-wall elevations use the captured window openings and their depth.
   vec2 pane=vec2((orig.x-(orig.x<-.8?-1.98:.40))/.37,(orig.z-1.83)/.62);
   float windowMask=(1.-smoothstep(.91,1.,max(abs(pane.x),abs(pane.y))))*(1.-smoothstep(.10,.19,abs(orig.y+2.89)));
   if(windowMask>.01){
     vec2 facet=abs(fract(pane*.8+.5)*2.-1.);
     vec3 glassLight=textureLod(opticalHistory,.12+.76*facet,0.).rgb;
     rgb=mix(rgb,glassLight*tintC+.12*rgb,windowMask*opticalStrength*.58);
   }

 }
 rgb=clamp(rgb,0.,1.); color=vec4(rgb,alpha);
}`;
const fs=`#version 300 es
precision highp float;precision highp int;in vec2 coord;in vec4 color;flat in vec3 worldPos;flat in float groupId,copySide;flat in highp uint grainId;out vec4 outColor;uniform vec3 eye,rightV,upV,forwardV;uniform vec2 focal,viewport;uniform float mirrorMix,portalDir,rawMix,phase;uniform vec2 portalCoverage;
vec2 toLocal(vec2 p,bool k){return k?vec2(.96,1.05)+vec2(-p.y,p.x+2.80):vec2(-2.80,0.)+vec2(p.y-1.05,-(p.x-.96));}
vec2 localDir(vec2 d,bool k){return k?vec2(-d.y,d.x):vec2(d.y,-d.x);}
float gate(vec3 o,vec3 d,bool k,out float t){float v=k?d.x:d.y;float plane=k?-2.80:1.05;t=(plane-(k?o.x:o.y))/(abs(v)<.00001?.00001:v);if((k?-v:v)<=.0001||t<=0.)return 0.;vec3 hit=o+d*t;float lateral=k?hit.y:hit.x-.96;float halfWidth=k?.43:.40;return (1.-smoothstep(halfWidth-.018,halfWidth+.045,abs(lateral)))*smoothstep(.30,.38,hit.z)*(1.-smoothstep(2.62,2.68,hit.z));}
vec3 ray(){vec2 p=(gl_FragCoord.xy-viewport*.5)/focal;return forwardV+rightV*p.x+upV*p.y;}
float aperture(int side){float t;return gate(eye,ray(),side==0,t);}
float chainMask(int code){bool k=mod(float(code),2.)>.5;int depth=(code+1)/2;vec3 o=eye,d=ray(),p=worldPos;for(int j=0;j<4;j++){if(j<depth)p.xy=toLocal(p.xy,k);}float a=1.,last=0.;for(int i=0;i<4;i++){if(i<depth){float t;float m=gate(o,d,k,t);if(i>0 && t<last+.001)return 0.;a*=m;last=t;o.xy=toLocal(o.xy,k);d.xy=localDir(d.xy,k);}}if(depth<4){float t;float next=gate(o,d,k,t);if(t>last+.001&&(k?p.x< -2.825:p.y>1.075))a*=1.-next;}return a;}
uint hashNoise(uint x){x^=x>>16u;x*=0x7feb352du;x^=x>>15u;x*=0x846ca68bu;x^=x>>16u;return x;}
void main(){float r=dot(coord,coord);if(r>9.)discard;float a=min(.995,color.a*exp(-.50*r));if(copySide>0.){a*=chainMask(int(copySide))*step(.001,mirrorMix);}else if(groupId<9.5){float cut=0.;if(worldPos.x< -2.825)cut=max(cut,aperture(0)*portalCoverage.x);if(worldPos.y>1.075)cut=max(cut,aperture(1)*portalCoverage.y);a*=1.-cut*mirrorMix;}if(a<.003)discard;uvec2 pixel=uvec2(gl_FragCoord.xy);float g=float(hashNoise(pixel.x*73856093u^pixel.y*19349663u^grainId*83492791u^uint(floor(phase*1.5)))&0x00ffffffu)/16777216.;float region=.5+.5*sin(worldPos.x*2.7+worldPos.y*1.9+worldPos.z*3.1);float grain=mix(.035+.09*region,.54+.34*region,rawMix);a=mix(a,a>g?1.:0.,grain);if(a<.003)discard;outColor=vec4(color.rgb*a,a);}`;
const postVS=`#version 300 es
precision highp float;out vec2 uv;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const mirrorFS=`#version 300 es
precision highp float;in vec2 uv;out vec4 outColor;uniform vec3 eye,rightV,upV,forwardV,tintA;uniform vec2 focal,viewport;uniform float mirrorMix,roomDark,portalDir;
void main(){vec2 p=(gl_FragCoord.xy-viewport*.5)/focal;vec3 d=forwardV+rightV*p.x+upV*p.y;bool k=portalDir<0.;float den=k?d.x:d.y;float plane=k?-2.80:1.05;if((k?-den:den)<=.0001)discard;float t=(plane-(k?eye.x:eye.y))/den;if(t<=0.)discard;vec3 h=eye+d*t;float frame=(1.-smoothstep(.36,.48,abs(k?h.y:h.x-.96)))*smoothstep(.28,.42,h.z)*(1.-smoothstep(2.58,2.76,h.z));float glow=.35+.65*pow(frame,.55);float a=frame*mirrorMix*glow;vec3 tint=mix(vec3(.010,.011,.015),tintA*.18+.02,.55);outColor=vec4(tint*a,a);}`;
let mirrorProgram;
const postFS=`#version 300 es
precision highp float;in vec2 uv;out vec4 outColor;uniform sampler2D frameTex,historyTex;uniform vec2 pixel;uniform float t,echo,glow,vanish,kick,snare,hats,enabled,historyReady,aspect,colorDrift,drive,grainAmount;uniform float fx[43];uniform float fxSeed,foldSeed,foldZoom,foldDepth,foldSymmetry;uniform vec3 eye,rightV,upV,forwardV,tintA,tintB,tintC;uniform vec2 focal,viewport;uniform float fogLevel,fogRoom;uniform vec4 beatBands;
float hash(float x){return fract(sin(x*127.1+71.7)*43758.5453);} 
float hash21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);} 
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+vec2(1.,1.)),f.x),f.y);} 
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.02+vec2(19.1,-7.3);a*=.5;}return v;} 
float bayer(vec2 p){ivec2 q=ivec2(mod(floor(p),4.));int a=((q.x^q.y)&1)*2+(q.y&1);int b=(((q.x>>1)^(q.y>>1))&1)*2+((q.y>>1)&1);return (float(4*a+b)+.5)/16.;}
float glyphMask(int i,ivec2 p){
 if(p.x<0||p.x>4||p.y<0||p.y>6)return 0.;
 int rows[56]=int[56](
  0,0,0,0,0,0,0,
  0,0,0,0,0,4,0,
  0,0,4,0,0,4,0,
  0,4,4,31,4,4,0,
  0,17,10,4,10,17,0,
  10,31,10,10,31,10,0,
  14,17,23,21,23,16,14,
  31,31,31,31,31,31,31
 );
 int idx=clamp(i,0,7)*7+p.y; int row=rows[idx];
 return float((row>>(4-p.x))&1);
} 
vec2 foldCoords(vec2 p,float amt,float seed){float strips=mix(6.,18.,clamp(amt,0.,1.));float band=floor((p.y+.15*noise(vec2(p.x*5.,seed)))*strips);float gate=smoothstep(.40,.95,noise(vec2(band*1.7,seed*3.1)));float local=noise(vec2(band*2.3,seed*7.3))-.5;p.x=mix(p.x,fract(p.x*(1.15+gate*1.9)+local*.65),amt*gate);p.y+=amt*(gate-.5)*.06*(noise(vec2(seed,p.x*7.))-0.5);return p;} 
vec3 fogLight(vec3 p,vec3 source,vec3 axis,vec3 hue,float pulse){vec3 delta=p-source;float along=dot(delta,axis);float width=.12+.31*max(along,0.);float cone=exp(-dot(delta-axis*along,delta-axis*along)/(width*width))*smoothstep(0.,.20,along)*(1.-smoothstep(1.5,3.3,along));return hue*cone*(.30+.22*pulse);}
vec3 atmosphere(){if(fogLevel<.003||fogRoom<.003)return vec3(0.);vec2 q=(gl_FragCoord.xy-viewport*.5)/focal;vec3 ray=normalize(forwardV+rightV*q.x+upV*q.y);vec3 acc=vec3(0.);for(int i=0;i<8;i++){float t=.22+float(i)*.37;vec3 p=eye+ray*t;float bound=smoothstep(-2.90,-2.65,p.x)*(1.-smoothstep(1.20,1.52,p.x))*smoothstep(-2.92,-2.66,p.y)*(1.-smoothstep(.88,1.12,p.y))*smoothstep(.25,.42,p.z)*(1.-smoothstep(2.85,3.05,p.z));if(bound<.001)continue;vec3 a=fogLight(p,vec3(-2.53,-1.73,1.96),normalize(vec3(.23,.16,1.)),tintA,beatBands.x);vec3 b=fogLight(p,vec3(-.68,-.74,2.40),vec3(0.,0.,-1.),tintB,beatBands.y);vec3 c=fogLight(p,vec3(.78,-2.30,1.96),normalize(vec3(-.20,1.,-.25)),tintC,beatBands.z);vec3 d=fogLight(p,vec3(-1.92,-2.26,1.88),normalize(vec3(.20,1.,-.25)),tintB,beatBands.x);vec3 e=fogLight(p,vec3(1.08,-2.58,1.66),normalize(vec3(-.6,.35,.45)),tintB,beatBands.y);acc+=bound*(a+b+c+d+e*.65)*(.50+.50*noise(p.xy*2.+p.z+t*.1));}return acc*.065*pow(fogLevel,1.25)*fogRoom;}
void main(){
 vec2 p=uv;float seed=fxSeed;float energy=clamp(drive,0.,1.);float m=clamp(colorDrift,0.,1.);
 
 if(fx[13]>.001){vec2 q=p-.5;q.x*=aspect;float amt=fx[13];float a=.34+sin(t*.025+foldSeed)*.24;for(int j=0;j<5;j++){float w=smoothstep(float(j),float(j)+.75,foldDepth);vec2 r=abs(q)-vec2(.16+.035*sin(foldSeed*.31+float(j)),.12);r=mat2(cos(a),sin(a),-sin(a),cos(a))*r;q=mix(q,r*(1.+.055*float(j)),w);}float ang=atan(q.y,q.x),rad=length(q);float wedge=6.283185307/max(2.,foldSymmetry);float folded=abs(mod(ang+wedge*.5,wedge)-wedge*.5);q=mix(q,vec2(cos(folded),sin(folded))*rad,smoothstep(.18,.92,amt));q.x/=aspect;p=mix(p,.5+q*1.4/foldZoom,smoothstep(0.,1.,amt));}
 if(fx[34]>.001){vec2 q=(p-.5)*vec2(aspect,1.);float a=atan(q.y,q.x)+t*.025;float w=6.2831853/8.;a=abs(mod(a+w*.5,w)-w*.5);p=mix(p,.5+vec2(cos(a),sin(a))*length(q)/vec2(aspect,1.),fx[34]);}
 if(fx[36]>.001){p+=fx[36]*.18*vec2(fbm(p*4.+seed+t*.035)-.5,fbm(p*4.+seed+vec2(17.,4.)-t*.03)-.5);}
 if(fx[40]>.001){vec2 q=p-.5;p=.5+q*(1.+fx[40]*2.5*dot(q,q));}
 if(fx[37]>.001){vec2 q=p*mix(1.,5.,fx[37]);p=mix(p,1.-abs(mod(q,2.)-1.),fx[37]);}
 if(fx[14]>.001){vec2 q=p*vec2(5.,5./aspect)+vec2(seed*.17,t*.035);float f=fbm(q),g=fbm(q+vec2(3.8,6.2));p+=fx[14]*vec2(f-.48,g-.48)*.32;}
 if(fx[16]>.001){vec2 cell=floor(p*vec2(12.,8.));float j=hash21(cell+seed);p+=fx[16]*step(.55,j)*vec2(j-.5,hash(j*17.)-.5)*.075;}
 if(fx[5]>.001){vec2 q=foldCoords(p,fx[5],seed);float variant=hash(floor(seed*3.1));if(variant>.33)q=vec2(q.y,q.x);if(variant>.66){vec2 r=(q-.5)*mat2(.7071,.7071,-.7071,.7071);r=foldCoords(r+.5,fx[5]*.8,seed+7.);q=.5+vec2(r.x*.7071-r.y*.7071,r.x*.7071+r.y*.7071);}p=mix(p,q,fx[5]*.82);}
 if(fx[9]>.001){float wave=sin(p.y*12.+t*.28)+.36*sin(p.y*31.-t*.44);p.x+=fx[9]*wave*(.055+.037*kick);p.y+=fx[9]*(.022+.014*kick)*sin(p.x*14.+t*.21);}
 if(fx[10]>.001){float band=floor(p.y*mix(3.,8.,fx[10]));float mask=max(.22+.16*mod(band,2.),smoothstep(.52,.88,noise(vec2(band*1.1,seed*5.1))));vec2 q=vec2(fract(p.x*(1.+1.4*fx[10])+band*.11),p.y);p=mix(p,q,fx[10]*.58*mask);}
 if(fx[24]>.001){float r=floor(p.y*mix(18.,110.,fx[24]));p.x+=fx[24]*(hash(r+seed*9.)-.5)*.18*step(.45,hash(r+seed));p.y=mix(p.y,(floor(p.y*80.)+.5)/80.,fx[24]*.35);} if(fx[32]>.001){p.x+=fx[32]*(.014*sin(p.y*110.+t*.35)+.035*noise(vec2(floor(p.y*28.),seed)));}
 if(fx[12]>.001){vec2 q=p-.5;p=.5+q*(1.+fx[12]*.22*sin(length(q)*21.-t*.38));}

 // Irregular mesh-like breakup, with a coherent offset per Voronoi fragment.
 if(fx[22]>.001){vec2 g=p*vec2(11.,8.),base=floor(g),f=fract(g),best=vec2(0.);float md=10.;for(int y=-1;y<=1;y++){for(int x=-1;x<=1;x++){vec2 k=vec2(float(x),float(y));vec2 cell=base+k;vec2 site=vec2(hash21(cell+seed),hash21(cell+seed+27.));vec2 d=k+site-f;float n=dot(d,d);if(n<md){md=n;best=cell;}}}float a=hash21(best+seed);p+=fx[22]*smoothstep(.28,.75,a)*vec2(a-.5,hash21(best+19.)-.5)*.17;}
 // Misalignment: offset selected panels in both axes, independent of chromatic effects.
 if(fx[23]>.001){vec2 block=floor((p+vec2(.03*noise(p*5.+seed),0.))*vec2(5.,9.));float h=hash21(block+seed);p+=fx[23]*step(.54,h)*vec2(h-.5,hash21(block+12.)-.5)*.085;}
 // Shader glitch: continuously evolving coordinate shearing and quantized phase.
 if(fx[21]>.001){vec2 q=p-.5;float angle=fx[21]*.42*sin(q.y*17.+t*.6+seed);q=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*q;p=mix(p,.5+q+vec2(sin(q.y*40.+t)*.022,cos(q.x*22.-t)*.018),fx[21]);}
 p=1.-abs(mod(p,2.)-1.);vec3 col=texture(frameTex,p).rgb;
 float reg=clamp(fx[6]+m*.25,0.,1.);if(reg>.001){vec2 o=reg*vec2(.012+.010*sin(t*.11)+.012*snare,.006*cos(t*.17));vec3 c=vec3(texture(frameTex,1.-abs(mod(p+o,2.)-1.)).r,col.g,texture(frameTex,1.-abs(mod(p-o,2.)-1.)).b);col=mix(col,c,smoothstep(0.,.30,reg));}

 // RGB splitting is separate from the print-like misregistration treatment.
 if(fx[20]>.001){vec2 d=normalize(vec2(cos(seed+t*.12),sin(seed+t*.12)));vec2 o=d*fx[20]*(.009+.018*snare+.012*energy);vec3 rgb=vec3(texture(frameTex,clamp(p+o,0.,1.)).r,texture(frameTex,clamp(p-o*.35,0.,1.)).g,texture(frameTex,clamp(p-o*1.5,0.,1.)).b);col=mix(col,rgb,fx[20]);}
 // Threshold-constrained local pixel sorting: rank a bounded 1D run by luminance.
 
 // JPEG-like block chroma displacement, banding and local quantization.
 if(fx[19]>.001){vec2 block=floor(p/pixel/mix(10.,4.,fx[19]));float h=hash21(block+seed);vec2 center=(block*mix(10.,4.,fx[19])+vec2(2.+6.*hash21(block+3.1),2.+6.*hash21(block+7.4)))*pixel;vec3 c=texture(frameTex,clamp(center+vec2((h-.5)*.025*fx[19],(hash21(block+9.2)-.5)*.012*fx[19]),0.,1.)).rgb;float l0=dot(col,vec3(.299,.587,.114));float lc=dot(c,vec3(.299,.587,.114));float steps=mix(40.,6.,fx[19]);vec3 quant=vec3(floor(l0*steps+.5)/steps)+(c-lc)*1.3;col=mix(col,quant,fx[19]*mix(.35,1.,smoothstep(.18,.74,h)));}
 float l=dot(col,vec3(.2126,.7152,.0722));col=mix(col,vec3(l),fx[0]);col=mix(col,col.brg,fx[1]);col=mix(col,vec3(col.r*.62+col.g*.38,col.g*.44+col.b*.56,col.b*.58+col.r*.42),fx[2]);col=mix(col,1.-col,fx[3]);
 if(m>.001){vec3 drift=mix(col.gbr,col.brg,.5+.5*sin(t*.065));vec3 palette=mix(mix(tintA,tintB,.5+.5*sin(p.y*7.+t*.04)),tintC,.5+.5*sin(p.x*5.-t*.03));col=mix(col,drift,m*.20);col=mix(col,col*palette,m*(.08+.10*drive)*(0.45+0.55*noise(p*6.+seed)));}
 
 if(fx[16]>.001&&historyReady>.5){float cell=hash21(floor(uv*vec2(12.,8.))+seed);col=mix(col,texture(historyTex,uv).rgb,fx[16]*step(.42,cell)*.8);}
 float persistence=max(echo*.09,fx[12]*.30)*historyReady*(1.-smoothstep(.32,.88,fx[4]+fx[17]+fx[18]+fx[19])); if(persistence>.001){vec2 q=.5+(uv-.5)*(1.+fx[12]*.035);vec3 hist=texture(historyTex,clamp(q,0.,1.)).rgb;col=mix(col,mix(col,hist*.94,.82),persistence);}
 // Independent image-derived material treatments.
 if(fx[15]>.001){
  float amt=fx[15];vec2 sp=gl_FragCoord.xy;float lum=dot(col,vec3(.2126,.7152,.0722));
  float style=floor(hash(floor(seed*2.))*8.);float fine=hash21(floor(sp)+floor(seed*3.))-.5;
  float paper=noise(sp*.21+seed)*.65+noise(sp*.77+seed)*.35;
  float region=.35+.65*noise(p*6.+seed);vec3 material=col;
  if(style<1.){float toner=smoothstep(.20,.75,lum+(paper-.5)*.32);material=mix(vec3(.07,.065,.055),vec3(.96,.94,.86),toner);material=mix(material,col,.22);}
  else if(style<2.){material=col*(.67+.45*paper)+fine*.09;}
  else if(style<3.){vec2 o=pixel*(1.+4.*amt);vec3 a=texture(frameTex,clamp(p+o,0.,1.)).rgb,b=texture(frameTex,clamp(p-o,0.,1.)).rgb;material=mix(col,min(a,b),.65)+fine*.055;}
  else if(style<4.){float scan=.76+.24*cos(sp.y*3.14159265);float mask=mod(floor(sp.x),3.);vec3 phosphor=vec3(mask<.5?1.:.60,mask>.5&&mask<1.5?1.:.60,mask>1.5?1.:.60);material=col*scan*phosphor*1.25;}
  else if(style<5.){vec2 o=pixel*2.;float a=dot(texture(frameTex,clamp(p+o,0.,1.)).rgb-texture(frameTex,clamp(p-o,0.,1.)).rgb,vec3(.333));material=clamp(col*.78+vec3(.14+a*1.7),0.,1.);}
  else if(style<6.){float wave=sin(sp.x*.31+sp.y*.27)*sin(sp.x*.34-sp.y*.20);material=col*(.90+.15*wave)+fine*.08;}
  else if(style<7.){float dust=step(.996,hash21(floor(sp*.4)+floor(seed)));material=col*(.78+.35*paper)+fine*.06+dust*.10;}
  else{float levels=5.+floor(hash(seed*7.)*5.);material=floor(clamp(col+(paper-.5)*.13,0.,1.)*levels+.5)/levels+fine*.065;}
  col=mix(col,material,amt*region);
 }
 if(grainAmount>.001){float fine=hash21(floor(gl_FragCoord.xy)+vec2(floor(t*5.),31.))-.5;float mask=fbm(uv*vec2(8.,5.)+vec2(t*.024,0.));float level=dot(col,vec3(.2126,.7152,.0722));col+=fine*grainAmount*(.012+.075*mask+.024*hats)*sqrt(max(0.,level*(1.-level)));}
 col+=atmosphere();outColor=vec4(clamp(max(col*(1.-min(vanish,.76)),vec3(0.)),0.,1.),1.);
}`;
const copyFS=`#version 300 es
precision highp float;in vec2 uv;out vec4 outColor;uniform sampler2D image;void main(){outColor=texture(image,uv);}`;
let copyProgram, effects;
function target(){const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,cv.width,cv.height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Visual buffer allocation failed');return {tex,fb};}
function allocateTargets(){effects?.resize(cv.width,cv.height);for(const a of [sceneTarget,...(historyTargets||[])])if(a){gl.deleteTexture(a.tex);gl.deleteFramebuffer(a.fb);}gl.activeTexture(gl.TEXTURE3);sceneTarget=target();historyTargets=[target(),target()];historyIndex=0;historyValid=false;gl.bindFramebuffer(gl.FRAMEBUFFER,null);}
function post(now,pal){const fogLevel=(!introActive&&!paused&&!reduce&&visual.name!=='Still'&&$('lighting').checked)?fxValue('glow')*(.12+.18*(visual.arch?.[1]||0))*(manualMode?1:openingBuild()):0;const enabled=!paused&&!reduce&&visual.name!=='Still'&&(fxWeights.some(x=>x>.002)||glitchColorDrift>.002||($('trails').checked&&visual.echo>.015)||(!introActive&&fxValue('grainLayer')>.002)||fogLevel>.002);if(!enabled){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,sceneTarget.fb);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null);gl.blitFramebuffer(0,0,cv.width,cv.height,0,0,cv.width,cv.height,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);historyValid=false;effects?.reset();return;}const out=historyTargets[1-historyIndex];gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,out.fb);gl.useProgram(postProgram);gl.bindVertexArray(postVao);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,sceneTarget.tex);gl.uniform1i(u(postProgram,'frameTex'),3);gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,historyTargets[historyIndex].tex);gl.uniform1i(u(postProgram,'historyTex'),4);gl.uniform2f(u(postProgram,'pixel'),1/cv.width,1/cv.height);gl.uniform1fv(u(postProgram,'fx[0]'),fxWeights.subarray(0,41));for(const [k,v] of Object.entries({foldSeed,foldZoom:Math.pow(2,fxValue('foldZoom')*3),foldDepth:1+fxValue('foldDepth')*4,foldSymmetry:2+Math.round(fxValue('foldSymmetry')*10)}))gl.uniform1f(u(postProgram,k),v);const f=cv.height/(2*Math.tan(camera.fov*Math.PI/360));uniforms(postProgram,basis(),[f,f]);for(const k of ['tintA','tintB','tintC'])gl.uniform3fv(u(postProgram,k),pal[k].map(v=>mix(1,v,fxValue('color'))));gl.uniform4fv(u(postProgram,'beatBands'),lightAudio);const values={fogLevel,fogRoom:(1-rawAmount())*(1-visual.shape),t:phase,echo:$('trails').checked&&$('glitchStyle').value==='auto'?visual.echo:0,vanish:0,historyReady:historyValid?1:0,aspect:cv.width/cv.height,colorDrift:glitchColorDrift,drive:musicArc,kick:audioFrame.r[0],snare:audioFrame.r[1],hats:audioFrame.r[2],fxSeed,grainAmount:Math.max(fxValue('grainLayer'),!introActive&&!manualMode&&$('autoPhases').checked?fxValue('glitchAmount')*(.18+.20*audioFrame.b[2]):0)};for(const [k,v] of Object.entries(values))gl.uniform1f(u(postProgram,k),v);gl.drawArrays(gl.TRIANGLES,0,3);effects.render(out.tex,fxWeights,{performance:gpuFrameMs,seed:fxSeed,time:phase,history:historyValid,manual:$('glitchStyle').value!=='auto'||manualMode,section:scoreSerial,room:sceneTarget.tex,anchor:!manualMode&&$('glitchStyle').value==='auto'?(visual.arch?.[3]||0)*fxValue('glitchAmount')/.75*(.20+.80*easeSine((openingAge-100)/32)):0,roomArt:visual.arch||[0,0,0,0],colors:[pal.tintA,pal.tintB,pal.tintC]});historyIndex=1-historyIndex;historyValid=visual.vanish<.95&&visual.shape<.78&&!introActive;gl.enable(gl.BLEND);}
function shader(type,source){const s=gl.createShader(type); gl.shaderSource(s,source); gl.compileShader(s); if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s;}
function link(a,b){const p=gl.createProgram(),v=shader(gl.VERTEX_SHADER,a),f=shader(gl.FRAGMENT_SHADER,b); gl.attachShader(p,v); gl.attachShader(p,f); gl.linkProgram(p); gl.deleteShader(v); gl.deleteShader(f); if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); return p;}
const loc=new Map(); function u(p,n){ let m=loc.get(p); if(!m){m=new Map(); loc.set(p,m);} if(!m.has(n)) m.set(n,gl.getUniformLocation(p,n)); return m.get(n); }
function uniforms(p,b,focal){ gl.uniform3fv(u(p,'eye'),camera.eye); gl.uniform3fv(u(p,'rightV'),b.right); gl.uniform3fv(u(p,'upV'),b.up); gl.uniform3fv(u(p,'forwardV'),b.forward); gl.uniform2fv(u(p,'focal'),focal); gl.uniform2f(u(p,'viewport'),cv.width,cv.height); }
function texture(unit,internal,format,type,data){ gl.activeTexture(gl.TEXTURE0+unit); const t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE); gl.texStorage2D(gl.TEXTURE_2D,1,internal,texWidth,texHeight); const rows=Math.floor(total/texWidth); if(rows) gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,texWidth,rows,format,type,data.subarray(0,rows*texWidth*4)); const rem=total%texWidth; if(rem) gl.texSubImage2D(gl.TEXTURE_2D,0,0,rows,rem,1,format,type,data.subarray(rows*texWidth*4)); return t; }
function initData(m){ total=m.n; texWidth=Math.min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE)); texHeight=Math.ceil(total/texWidth); if(texHeight>gl.getParameter(gl.MAX_TEXTURE_SIZE)) throw Error('GPU texture limit is too small.'); texs=[texture(0,gl.RGBA32F,gl.RGBA,gl.FLOAT,m.positions),texture(1,gl.RGBA32UI,gl.RGBA_INTEGER,gl.UNSIGNED_INT,m.attr),texture(2,gl.RGBA32UI,gl.RGBA_INTEGER,gl.UNSIGNED_INT,m.sh)]; if(gl.getError()!==gl.NO_ERROR) throw Error('GPU allocation failed.'); ready=true; $('loadText').textContent='Preparing first view…'; $('progress').value=90; if(!sourceReady())$('loading').hidden=true; sortDirty=true; }
function effectiveMotion(){return clamp(Number($('motion').value)/100*(visual?.name==='Liquid'?1.35+sceneVariation.flow*.65:1)+fxValue('motionLayer')*.75+(musicArc*.25+dynamicLift*.65)*Number($('motion').value)/100,0,1.25);}
function requestSort(now,b){
  if(sortPending||!ready) return; const tanY=Math.tan(camera.fov*Math.PI/360), tanX=tanY*cv.width/cv.height; const snapshot=[...camera.eye,camera.yaw,camera.pitch,camera.fov,visual?.shape||0,visual?.spin||0,visual?.ring||0,visual?.ribbon||0,visual?.name==='Still'?1:0,mirrorAmount(),isolateAmount(),rawAmount(),repairAmount(),figureAmount(),portalEpoch,camera.roll,visual?.arch?.[0]||0,(visual?.arch?.[0]||0)*phase*.15];
  const change=!sortSnapshot||snapshot.some((v,i)=>Math.abs(v-sortSnapshot[i])>(i===5?.7:i===6?.025:i===7?.055:i>=8?.035:.018)); if(!sortDirty&&!change) return; if(now-lastSort<(passage?100:145)&&!test) return; sortSnapshot=snapshot; sortDirty=false; sortPending=true; lastSort=now;
  const msg={type:'sort',seq:++sortSeq,epoch:portalEpoch,eye:camera.eye.slice(),...b,tanX,tanY,budget,mask:[true,$('exterior').checked,$('captured').checked,$('backing').checked,$('backing').checked,false,$('lighting').checked&&visual?.name!=='Still',$('lighting').checked&&visual?.name!=='Still',$('lighting').checked&&visual?.name!=='Still',false,mirrorAmount()>.005,figureAmount()>.005],mirror:mirrorAmount(),isolate:isolateAmount(),raw:rawAmount(),repair:repairAmount(),figure:figureAmount(),phase,motion:paused||reduce||visual.name==='Still'?0:effectiveMotion(),portalDir:portalSide()===0?-1:1,approach:!!passage,clean:$('clean').checked,shape:visual?.shape||0,spin:visual?.spin||0,ring:visual?.ring||0,ribbon:visual?.ribbon||0,screenDepth:0,roomBend:visual?.arch?.[0]||0};
  const nearSide=DOORS.findIndex(g=>{const d=(g.center[0]-camera.eye[0])*g.normal[0]+(g.center[1]-camera.eye[1])*g.normal[1];const lateral=g.normal[0]?Math.abs(camera.eye[1]-g.center[1]):Math.abs(camera.eye[0]-g.center[0]);return d>=0&&d<1.80&&lateral<1.10;});
  if(msg.mirror>.005&&nearSide>=0){msg.approach=true;const side=nearSide,gate=DOORS[side],d=(gate.center[0]-camera.eye[0])*gate.normal[0]+(gate.center[1]-camera.eye[1])*gate.normal[1];const forwardSpeed=b.forward[0]*gate.normal[0]+b.forward[1]*gate.normal[1];if(d<1.75&&forwardSpeed>.20&&!portalRequest&&now-portalPreloadAt>6500){const turn=v=>side===0?[-v[1],v[0],v[2]]:[v[1],-v[0],v[2]];const eye=portalMap(camera.eye.map((v,i)=>v+(d+.12)*(gate.normal[i]||0)),side);portalPreloadAt=now;portalRequest={seq:msg.seq,side,epoch:portalEpoch+1};worker.postMessage({...msg,epoch:portalEpoch+1,eye,forward:turn(b.forward),right:turn(b.right),up:turn(b.up),tanX:tanX+1.1,tanY:tanY+.9,preload:true});return;}}

  let lead=passage?.28:clamp(sortMs/1000*.55,.13,.75);
  // Sort from the current room until traversal has remapped the camera.
  for(const gate of DOORS){
    const distance=(gate.center[0]-msg.eye[0])*gate.normal[0]+(gate.center[1]-msg.eye[1])*gate.normal[1];
    const speed=camera.velocity[0]*gate.normal[0]+camera.velocity[1]*gate.normal[1];
    if(distance>=0 && speed>0) lead=Math.min(lead,distance*.5/speed);
  }
  msg.eye=msg.eye.map((v,i)=>v+camera.velocity[i]*lead);worker.postMessage(msg);
}
function uploadSort(m){ sortMs=performance.now()-lastSort;sortPending=false;if(m.preload){if(portalRequest?.seq===m.seq&&m.epoch===portalEpoch+1){if(m.visible>0)portalPrepared={...m,side:portalRequest.side};}portalRequest=null;sortDirty=true;return;}if(m.epoch!==portalEpoch||m.visible===0){sortDirty=true;return;}drawEpoch=m.epoch; visible=m.visible;lastIds=m.ids; coverage=m.coverage||1; frameDirty=true; uploadIds(m.ids); if(!$('loading').hidden){ $('loading').hidden=true; notice(''); } }
function drawSplats(start,count){ if(count<=0) return; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER,idBuffer); gl.vertexAttribIPointer(0,1,gl.UNSIGNED_INT,4,start*4); gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,count); }
function draw(now,b,bands,travelPulse){
  const pal=paletteNow(phase,Number($('color').value)/100); const bg=pal.bg.map(v=>v*(.80+Number($('glow').value)/250)); gl.bindFramebuffer(gl.FRAMEBUFFER,sceneTarget.fb); gl.clearColor(bg[0],bg[1],bg[2],1); gl.clear(gl.COLOR_BUFFER_BIT); if(!visible){gl.bindFramebuffer(gl.FRAMEBUFFER,null);return;}
  const focal=[cv.height/(2*Math.tan(camera.fov*Math.PI/360)),cv.height/(2*Math.tan(camera.fov*Math.PI/360))];
  const ma=mirrorAmount(); gl.useProgram(program); uniforms(program,b,focal);gl.uniform1f(u(program,'mirrorMix'),ma);gl.uniform2f(u(program,'portalCoverage'),...portalCoverage.map(n=>n>500?1:0));gl.uniform1f(u(program,'portalDir'),portalSide()===0?-1:1);gl.uniform1f(u(program,'rawMix'),rawAmount());gl.uniform1f(u(program,'repairMix'),repairAmount());gl.uniform1f(u(program,'figureMix'),figureAmount());gl.uniform1f(u(program,'isolate'),isolateAmount());gl.uniform1f(u(program,'roomDark'),roomDarkness());gl.uniform1f(u(program,'roomRecolor'),manualMode?Number($('recolor').value)/100:Math.max(Number($('recolor').value)/100,.30+.24*(visual.arch?.[1]||0))*openingColor());gl.uniform4fv(u(program,'roomArt'),visual.arch||[0,0,0,0]);
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_2D,historyTargets[historyIndex].tex);
  gl.uniform1i(u(program,'opticalHistory'),3);
  gl.uniform1f(u(program,'opticalStrength'),historyValid ? (visual.arch?.[2]||0)*(manualMode?1:openingBuild()) : 0);
  ['posTex','attrTex','shTex'].forEach((name,i)=>{gl.activeTexture(gl.TEXTURE0+i); gl.bindTexture(gl.TEXTURE_2D,texs[i]); gl.uniform1i(u(program,name),i);});
  gl.uniform1f(u(program,'openingLight'),manualMode?1:openingColor());gl.uniform1i(u(program,'texWidth'),texWidth);gl.uniform1f(u(program,'visualMode'),0); gl.uniform1f(u(program,'phase'),phase); gl.uniform1f(u(program,'motion'),paused||reduce||visual.name==='Still'?0:effectiveMotion()); gl.uniform1f(u(program,'dissolution'),visual.shape); gl.uniform1f(u(program,'colorAmount'),paused||reduce||visual.name==='Still'?0:Number($('color').value)/100); gl.uniform1f(u(program,'glowAmount'),paused||reduce||visual.name==='Still'||!$('lighting').checked?0:Number($('glow').value)/100*(manualMode?1:openingColor())); gl.uniform1f(u(program,'speedAmount'),Number($('speed').value)/100); gl.uniform1f(u(program,'travelPulse'),travelPulse);gl.uniform1f(u(program,'cloudSpin'),visual.spin);gl.uniform1f(u(program,'ringMix'),visual.ring||0);gl.uniform1f(u(program,'ribbonMix'),visual.ribbon||0);gl.uniform1f(u(program,'coverage'),coverage);gl.uniform1f(u(program,'vanish'),visual.vanish);gl.uniform1f(u(program,'glitch'),$('trails').checked&&$('glitchStyle').value==='auto'?visual.glitch*Number($('motion').value)/100:0);gl.uniform1f(u(program,'chapterLight'),visual.light); gl.uniform1f(u(program,'qualityScale'),cv.height/Math.max(1,innerHeight)); gl.uniform4fv(u(program,'lightMix'),visual.name==='Still'?[.7,.7,.7,.7]:lightMix);gl.uniform4fv(u(program,'bands'),introActive||paused||reduce||visual.name==='Still'?[0,0,0,0]:geometryAudio);gl.uniform4fv(u(program,'rhythm'),introActive||paused||reduce||visual.name==='Still'?[0,0,0,0]:geometryRhythm.map(x=>x*($('gentle').checked?.35:1)));gl.uniform4fv(u(program,'lightAudio'),introActive||paused||reduce||visual.name==='Still'?[0,0,0,0]:lightAudio.map(x=>x*($('gentle').checked?.35:1))); gl.uniform1i(u(program,'clean'),$('clean').checked?1:0); gl.uniform1i(u(program,'useSh'),$('sh').checked?1:0); gl.uniform3fv(u(program,'tintA'),pal.tintA); gl.uniform3fv(u(program,'tintB'),pal.tintB); gl.uniform3fv(u(program,'tintC'),pal.tintC); gl.uniform3fv(u(program,'bgColor'),bg);
  drawSplats(0,visible);gl.bindVertexArray(null);post(now,pal);
}

function loop(now){
  if(failed) return; requestAnimationFrame(loop); const elapsed=Math.max(0,now-lastFrame),dt=Math.min(elapsed/1000,.075);lastFrame=now;
 const connected=sourceReady();
 if(!connected){
   if(!sourceWaiting){sourceWaiting=true; $('sourceGate').hidden=false; gateControls(true); panel('music');}
   if(roam.leg)roam.leg.start+=elapsed;if(passage)passage.start+=elapsed;if(transition)transition.start+=elapsed;
   if(Number.isFinite(autoResumeAt)&&autoResumeAt>0)autoResumeAt+=elapsed;
   fpsWindowStart=now;fpsWindowDraws=0;fpsWorstGap=0;lastFpsDraw=0;return;
 }
 if(sourceWaiting){if(!ready)$('loading').hidden=false;sourceWaiting=false;$('sourceGate').hidden=true;gateControls(false);panel(null);if(!musicStarted){musicStarted=true;lastManual=-Infinity;}}
 const lost=Math.max(0,elapsed-dt*1000);if(lost){if(roam.leg)roam.leg.start+=lost;if(passage)passage.start+=lost;if(transition)transition.start+=lost;}if(document.hidden){fpsWindowStart=now;fpsWindowDraws=0;fpsWorstGap=0;lastFpsDraw=0;if(roam.leg)roam.leg.start+=dt*1000;if(passage)passage.start+=dt*1000;if(transition)transition.start+=dt*1000;return;} frameMean=frameMean*.95+Math.min(dt*1000,150)*.05; const speed=Number($('speed').value)/100; if(!paused&&!reduce&&visual?.name!=='Still') phase+=dt*(.82+speed*1.6);
  updateMusicArc(dt);visual=chapterFrame(ready?dt:0);repairSmooth=mix(repairSmooth,repairTarget(),1-Math.exp(-dt*.85));geometryAudio=geometryAudio.map((v,i)=>mix(v,audioFrame.b[i],1-Math.exp(-dt*5.5)));geometryRhythm=geometryRhythm.map((v,i)=>mix(v,audioFrame.r[i],1-Math.exp(-dt*8.0)));visual.spin=visual.shape>.001?phase*.12:0; visual.glitch=glitchFrame(dt);if(paused||reduce||visual.name==='Still')visual.glitch=0;visual.ring*=easeSine((visual.shape-.60)/.40);visual.ribbon*=easeSine((visual.shape-.60)/.40);const autoOrbit=ready&&!introActive&&now>=autoResumeAt&&$('autoMove').checked&&!dragging&&!keys.size&&!transition&&now-lastManual>12000&&!paused&&!reduce;
  const previousEye=camera.eye.slice();const desiredOrbit=autoOrbit?Math.max(visual.orbit,easeSine((visual.shape-.45)/.35)*.94):0;
  if(desiredOrbit>.005&&!orbitAnchor){orbitAnchor=true;orbitAngle=Math.atan2(camera.eye[1]-C[1],camera.eye[0]-C[0]);}
  orbitMix=mix(orbitMix,desiredOrbit,1-Math.exp(-dt*.48));
  const follow=reduce?1:1-Math.exp(-Math.min(dt,.15)*(passage?1.8:1.25)); const travelPulse=updateRoam(now);
  if(orbitAnchor&&autoOrbit&&orbitMix>.004){const cloudBlend=ease((visual.shape-.45)/.35);orbitAngle+=dt*.083;const rad=mix(5.7,9.4,cloudBlend)+.65*Math.sin(phase*.037);const exterior=[C[0]+rad*Math.cos(orbitAngle),C[1]+rad*Math.sin(orbitAngle),C[2]+mix(1.15,1.52,cloudBlend)+mix(1.05,.38,cloudBlend)*Math.sin(phase*.07)];const drift=[exterior[0]+mix(.36,.24,cloudBlend)*Math.sin(phase*.043),exterior[1]+mix(.30,.18,cloudBlend)*Math.cos(phase*.051+1.4),exterior[2]+mix(.18,.10,cloudBlend)*Math.sin(phase*.071+2.1)];const look=sub(C,drift),yaw=Math.atan2(-look[0],-look[1]),pitch=Math.atan2(look[2],Math.hypot(look[0],look[1]));camera.target=mix3(camera.target,drift,orbitMix);camera.wantYaw=mixAngle(camera.wantYaw,yaw,orbitMix);camera.wantPitch=mix(camera.wantPitch,pitch,orbitMix);camera.wantFov=mix(camera.wantFov,mix(56,71,ease((visual.shape-.48)/.35))+3*Math.sin(phase*.11),orbitMix);}
  if(orbitMix<.005&&desiredOrbit<.005&&orbitAnchor){orbitAnchor=null;}
  let arrivalPose=false;
  if(ready&&visible>0&&!paused&&!manualMode)openingAge+=dt;
  if(introActive&&ready&&visible>0&&!paused){introTime+=dt;const approach=easeSine((introTime-1)/21),drift=0;const seat=stations.seat.eye;const pathEye=mix3(introStart,seat,approach);camera.target=pathEye.map((v,i)=>v+drift*[.055,.040,.025][i]*Math.sin((introTime-17)*.40+i));camera.wantYaw=.045*drift*Math.sin((introTime-17)*.29);camera.wantPitch=mix(-.137,stations.seat.pitch,approach);camera.wantFov=mix(66,58,approach);camera.velocity=camera.target.map((v,i)=>(v-camera.eye[i])/Math.max(dt,.001));camera.eye=camera.target.slice();arrivalPose=true;if(introTime>=INTRO_END){introActive=false;phaseIndex=0;chapterTime=0;resetScore();phaseFrom={...chapters[0],arch:[0,0,0,0],light:visual.light,colors:visual.colors.map(c=>c.slice()),bg:[0,0,0]};roam.leg=null;lastManual=-Infinity;autoResumeAt=now;camera.target=camera.eye.slice();camera.wantYaw=camera.yaw;camera.wantPitch=camera.pitch;camera.wantFov=camera.fov;}}

  if(arrivalPose){}else if(transition){ let u=clamp((now-transition.start)/transition.duration,0,1); u=u*u*(3-2*u); camera.eye=transition.from.map((v,i)=>mix(v,transition.to[i],u)); if(u>=1) transition=null; }
  else {
    const s=stations[camera.station]||stations.seat;
    if(keys.size){ const b=basis(),dir=[0,0,0]; [['w',b.forward],['s',b.forward.map(x=>-x)],['d',b.right],['a',b.right.map(x=>-x)]].forEach(([key,v])=>{ if(keys.has(key)){ dir[0]+=v[0]; dir[1]+=v[1]; dir[2]+=v[2]; } }); const d=normalize(dir); camera.target=camera.target.map((v,i)=>clamp(v+d[i]*Math.min(dt,.10)*.88,[-3.35,-3.00,.52][i],[1.95,1.42,2.65][i])); }
    const delta=sub(camera.target,camera.eye),dist=Math.hypot(...delta);const orbitCruise=passage?.55:mix(.40,1.10,ease(orbitMix));const desiredSpeed=(autoOrbit&&!dragging&&!keys.size)?Math.min(orbitCruise,dist*1.05):Math.min(.92,dist*2.15);const pathVel=autoOrbit&&orbitMix<.025&&(passage?passage.pathVelocity:roam.leg?.pathVelocity);const desiredVel=pathVel?pathVel.map((v,i)=>clamp(v+delta[i]*1.1,-.40,.40)):dist>0.0001?delta.map(v=>v/Math.max(dist,.001)*desiredSpeed):[0,0,0];const velBlend=1-Math.exp(-dt*(pathVel?2.0:autoOrbit?1.25:2.2));camera.velocity=mix3(camera.velocity,desiredVel,velBlend);camera.eye=camera.eye.map((v,i)=>v+camera.velocity[i]*dt);
  }
  traversePortal(previousEye,now);const turn=Math.atan2(Math.sin(camera.wantYaw-camera.yaw),Math.cos(camera.wantYaw-camera.yaw));camera.yaw+=autoOrbit?clamp(turn*follow,-.24*dt,.24*dt):turn*follow; camera.pitch=mix(camera.pitch,camera.wantPitch,follow); camera.fov=mix(camera.fov,camera.wantFov,1-Math.exp(-dt*1.6));const rollAmt=fxValue('cameraRoll');const rollWave=.50*Math.sin(phase*.14)+.31*Math.sin(phase*.28+1.2)+.22*Math.sin(phase*.53+2.1);const rollBurst=(fxWeights[17]+fxWeights[18]+fxWeights[22]+fxWeights[23])*.22;const rollCycle=(phase/76)%1,rollArc=ease((rollCycle-.16)/.18)*(1-ease((rollCycle-.62)/.20));const autoRoll=(Math.PI*rollArc+rollWave*.16)*Math.min(1,rollAmt*2.2)*mix(.10,1.,ease(orbitMix/.72))+rollBurst*Math.sin(phase*.21);const manualRoll=(manualMode&&!paused)?rollAmt*Math.PI:0;if(autoOrbit&&orbitMix>.75&&phase>nextFullRoll&&fullRollStart<0)fullRollStart=phase;
  let fullTurn=0;if(fullRollStart>=0){const p=clamp((phase-fullRollStart)/46);fullTurn=2*Math.PI*easeSine(p);if(p>=1){camera.roll-=2*Math.PI;fullRollStart=-1;nextFullRoll=phase+randomBetween(130,220);fullTurn=0;}else if(!autoOrbit){camera.roll=Math.atan2(Math.sin(camera.roll),Math.cos(camera.roll));fullRollStart=-1;nextFullRoll=phase+100;fullTurn=0;}}
  const rollTarget=autoOrbit?(autoRoll+fullTurn)*openingBuild():manualRoll;camera.roll=mix(camera.roll,rollTarget,1-Math.exp(-dt*.8));
  if(test)window.__visualTest={...visual,eye:camera.eye.slice(),fov:camera.fov,visible,phaseIndex,introTime,introActive,repair:repairAmount(),mirror:mirrorAmount(),portalCrossings,velocity:camera.velocity.slice(),orbitMix,settling:now<autoResumeAt,roomDark:roomDarkness(),fx:Array.from(fxWeights)};const b=basis(); if(ready) requestSort(now,b); const bands=audioFrame.b;
  const active=!paused&&visual.name!=='Still'&&(visual.shape>.001||$('autoPhases').checked||ranges.filter(k=>k!=='speed').some(k=>Number($(k).value)>0)||(!reduce&&bands.some(x=>x>.004))||travelPulse>.001||fxWeights.some(x=>x>.001)||glitchColorDrift>.001||fxValue('grainLayer')>.001);
  const visualKey=JSON.stringify([...camera.eye.map(x=>Math.round(x*1500)),Math.round(camera.yaw*1500),Math.round(camera.pitch*1500),Math.round(camera.fov*20),Math.round(camera.roll*1500),...ranges.map(k=>$(k).value),...['darkness','recolor','glitchAmount','roomPalette','dissolveView','glitchStyle'].map(k=>$(k).value),paused,$('sh').checked,$('clean').checked,$('trails').checked,$('gentle').checked,window.roomMusic?.track?.title,window.roomMusic?.track?.source,cv.width,cv.height]);
  const moving=visualKey!==lastVisualKey;
  if(ready&&visible>0&&drawEpoch===portalEpoch&&(frameDirty||moving||active)&&(now-lastDraw>=8)){ if(lastActualDraw&&now-lastActualDraw<250)gpuFrameMs=gpuFrameMs*.91+Math.min(200,now-lastActualDraw)*.09;lastActualDraw=now;lastDraw=now; drawCount++;fpsWindowDraws++;if(lastFpsDraw)fpsWorstGap=Math.max(fpsWorstGap,now-lastFpsDraw);lastFpsDraw=now; frameDirty=false; lastVisualKey=visualKey; try{draw(now,b,bands,travelPulse);}catch(e){fail(e);return;} }
  if(now-fpsWindowStart>=1000){const span=now-fpsWindowStart;$('fpsReadout').textContent=`${Math.round(fpsWindowDraws*1000/span)} fps · ${Math.round(fpsWorstGap)} ms max gap`;fpsWindowStart=now;fpsWindowDraws=0;fpsWorstGap=0;if(!active)lastFpsDraw=0;}
  if(now-lastReport>1800){ if(ready&&!test&&!paused&&!passage&&now>portalRushUntil&&drawCount>0){const fps=drawCount*1000/Math.max(1,now-reportTime);if(fps<26){slowReports++;fastReports=0;}else if(fps>48){fastReports++;slowReports=0;}else{slowReports=0;fastReports=0;}if(slowReports>=3){const prev=budget;budget=Math.max(1750000,Math.round(budget*.95));sortDirty=true;slowReports=0;}else if(fastReports>=7){budget=Math.min(qualityBudget,Math.round(budget*1.05));sortDirty=true;fastReports=0;}} lastReport=now; $('renderStatus').textContent=ready?`${visible.toLocaleString()} visible splats · ${Math.round(drawCount*1000/Math.max(1,now-reportTime))} fps (rendered) · portal L ${portalCoverage[0].toLocaleString()} / R ${portalCoverage[1].toLocaleString()} · sort ${sortPending?'pending':'ready'} (${Math.round(sortMs)} ms)`:''; drawCount=0;reportTime=now;}
}

async function start(){
  try{
    gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:true}); if(!gl) throw Error('WebGL2 is unavailable.');
    program=link(vs,fs);mirrorProgram=link(postVS,mirrorFS);postProgram=link(postVS,postFS);copyProgram=link(postVS,copyFS);postVao=gl.createVertexArray();effects=createEffects(gl,link,postVS,postVao,$);
    vao=gl.createVertexArray(); gl.bindVertexArray(vao); idBuffer=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,idBuffer); gl.enableVertexAttribArray(0); gl.vertexAttribIPointer(0,1,gl.UNSIGNED_INT,4,0); gl.vertexAttribDivisor(0,1);


    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
    quality();
    const manifest=await fetch('assets/manifest.json?v=61').then(r=>{ if(!r.ok) throw Error('Scene manifest missing.'); return r.json(); });
    worker=new Worker('worker.js?v=81.6'); worker.onerror=e=>fail(e.message); worker.onmessage=e=>{ try{ const m=e.data; if(m.type==='progress'){ $('progress').value=m.value; $('loadText').textContent=m.text; } if(m.type==='data') initData(m); if(m.type==='sort') uploadSort(m); if(m.type==='error') fail(m.error); } catch(err){ fail(err); } };
    worker.postMessage({type:'load',files:manifest.files.map(f=>({file:new URL('assets/'+f.file+'?v='+f.sha256.slice(0,12),location.href).href,group:f.group,additive:f.file==='source-additive.spz'}))});
    cv.addEventListener('webglcontextlost',e=>{ e.preventDefault(); fail('Graphics context lost. Reload the page.'); });
    gateControls(true);panel('music'); requestAnimationFrame(loop);
  }catch(e){ fail(e); }
}
start();
