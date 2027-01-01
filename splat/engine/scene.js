import {createAudioWatch,createCrossingWatch,createSortHandoff,needsPresentation} from './playback-progress.mjs?v=motion2';
import {opticalImpactRole} from './peak-impact.js?v=solstice32';
import {createProtectedOpticalHandoff} from './protected-optical-handoff.js?v=solstice34';
import {foregroundSourceGap,boundedFrameGapEnabled} from './foreground-source-gap.mjs?v=solstice28';
import {isNyeRoute,rootFallbackURL,graphicsFallbackError} from './root-fallback-policy.mjs?v=nye1';
import {rootRenderProfile,rootRenderCap,renderLoadMode,setRenderLoadMode} from './root-quality.mjs?v=solstice44';
import {densityEnabled,densitySourceId,densityStamp,densityGains} from './object-density-study.js?v=solstice22';
import {naturalHeadGrade,guidedRoomAdditive,calmCapturedGrade} from './head-pigment-policy.js?v=solstice34';
import {guidedParticleStep,particleShape,particleCamera,particleSortMatch,particleSortDemand,particleSortInterval,particleResizeMatch,captureParticleBackbuffer,restoreParticleBackbuffer} from './guided-particle-study.js?v=r5-5451504bf16b';
import {inventory,inspectIds,sameOwner} from './r1-presentation.js?v=director1';
import './r1-identity.js?v=director1';
import {V33,V39,selectRoomManifest,verifiedRoomFiles,roomReceiptMatch} from './review-next1-room-ab.js?v=solstice16';
import {capturedRoomLighting,capturedRoomDaylight} from './captured-room-lighting.js?v=solstice23';
import {rootV39Selection,verifyRootV39Load} from './root-v39-study.js?v=solstice16';
/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis.
 * Modified 2026-12-08 (V80). SPDX-License-Identifier: AGPL-3.0-only
 * See LICENSE.txt and source.html. No warranty. */
import {unlockTest,selectTestSteps,testSubjectChoices,createVisualTest,testEnvelope} from './visual-test.js?v=solstice34';
import {createCompositionDirector,createVisualTransport,passageMusicPace,chooseOpeningSubject,tapestryVisualSource} from './composition.js?v=optics3';
import {createEffects} from './effects.js?v=optics3';
import {createEffectRepertoire,canFeature} from './effect-repertoire.js?v=optics3';
import {createRootDirectionalMosh} from './root-directional-mosh.js?v=solstice22';
import {rootDirectionalEnabled,ROOT_DIRECTIONAL_STEP,rootDirectionalSource} from './root-directional-gate.js?v=solstice22';
import {vs,fs,postVS,postFS,copyFS,subjectFS} from './shaders.js?v=director1';
import {openingEffects,openingEnd,resetOpening} from './opening.js?v=84.54.3';
import {frameSteps,limitAutomaticEffects,effectProfiles,compatibility,capRenderedCost,bassGrade,createFramePacer,createEffectRotation,createEffectBalance,createOpticalPhrasing,createQualityGovernor,renderSize} from './policy.js?v=optics3';
import {faces,activeFace,selectResidentFace,validateSceneManifest} from './faces-jk.js?v=solstice44';
import {createSceneMix,createHeadEnsemble,celestialFlight,createPortraitShots,headView,headPose,blendHeadPose,layouts,labels as sceneLabels} from './scene-mix.js?v=director1';
import {createPassagePlan,openingHeadView} from './routes.js?v=solstice44';
import {createCloudGuard} from './cloud-guard.js?v=84.54.3';
import {createGeometryDirector,createMaterialDirector,neutralGeometry,peelNeutral,peelRequest,verifyPeelProof,fitGeometry,constrainPortrait,constrainPortraitCopies} from './geometry-director.js?v=director1';
import {createMusicScore} from './music-score.js?v=solstice30';
import {createChoreography,effectAffinity,swellPalette} from './choreography.js?v=solstice30';
import {createDirector,smoothScene} from './director.js?v=84.54.3';
import {createPaletteTransition,openingProgress,slew,portraitArrival,createEffectTransition,quietHandoffDrain,createCelestialDirector,createSubjectEffects,createLightingDirector,subjectEffectIndices} from './continuity.js?v=r5-5451504bf16b';
import {createLightRig,lightFrame} from './lighting.js?v=solstice11';
import {createPaletteDeck,paletteRoles} from './wada.js?v=84.54.3';
import {createArtDirection,musicalProfile,choosePalette,gradeRoles,recipeAffinity,createMusicalPaletteClock} from './art-direction.js?v=solstice30';
import {createObjectDirector,presentedObjectFade} from './objects.js?v=score2';
import {createCameraMotion,createCameraIntent,openingCameraPose,checkedPassageStep,windowGapRecovery,windowLeaseRefreshDue,protectedAbstraction,routePace,frameVisibility,createVisibilityWatch} from './camera-motion.js?v=solstice22';
import {soloRoutes,selectSoloRoute,soloFiles,soloTestSteps,soloObjectOptions,soloObjectFrame} from './solo-route.js?v=score2';
const solo=selectSoloRoute(location.pathname);
const baseObjects=createObjectDirector();
let soloEntryAge=0;
const objectDirector={
 reset:()=>baseObjects.reset(),
 update:(dt,o)=>{
  if(!solo)return baseObjects.update(dt,o);
  if(solo.group&&!o.inspect)soloEntryAge+=dt;
  return soloObjectFrame(solo,baseObjects.update(dt,soloObjectOptions(solo,o)),{...o,entryProgress:soloEntryAge/14});
 }
};
const selectScopedTests=(category='preview',subject='head')=>solo?soloTestSteps(solo,category,selectTestSteps):selectTestSteps(category,subject);
window.splatBuildEvidence?.scene?.('solstice40-root',solo?.slug??null,import.meta.url,()=>{const a=activeLoad;return a&&a.owner===worker&&a.epoch===sceneEpoch&&a.serial===loadSerial&&!failed?{...a.runtime,sceneEpoch:a.epoch,loadSerial:a.serial,geometryVariant:a.identity.worker,manifestSHA256:a.identity.manifestSHA256,rows:a.identity.rows}:null;});
const activeObjectSlot=(frame,i)=>{const slots=frame.slots.map((s,k)=>({s,k})).filter(x=>x.s.opacity>.04);return slots.length?slots[i%slots.length].k+1:0;};
let objectFrame=objectDirector.update(0,{mix:[1,0,1,1],allowed:false}),objectCounts={11:198265,12:134403,13:62082,14:71038};let presentedFade=[0,0],presentedPeel=0,testPassageHoldUntil=0;
const masterDirector=createCompositionDirector(), readTransport=createVisualTransport();
const watchAudio=createAudioWatch(),crossingWatch=createCrossingWatch(),sortHandoff=createSortHandoff();
let lastOpticalAudioSource=null,audibleFrame=null,masterAuto=false,masterPlan=null,lastDirected=0,masterMix=masterDirector.controls(0),masterEffectAffinity=null;
let festival=null,materials=null,festivalNormalOwner=null,festivalMaterialPlan=null;
const masterPermission=key=>!masterAuto||masterMix[key];
const masterGain=key=>masterAuto?masterMix[key]:1;
let headPointCount=activeFace.count||116112,fixturePointCount=8250;
function copyCapacity(){
 if(solo?.group)return 0;
 const available=budget*(sceneMix[1]>.003?.35:1);
 return Math.max(0,Math.min(8,Math.floor(available/headPointCount)-1));
}
const choreography=createChoreography(),portraitShots=createPortraitShots();let intent={color:.5,room:.5,skin:.5,hair:.5,particles:.5,light:.5,texture:.3,space:.3,contrast:.5,camera:.5,drama:.4,anticipation:0,trackAge:1e6,accentFx:[],route:{arc:0,height:0,distance:0,roll:0}};
const subjectDirector=createSubjectEffects();let subjectFx={active:false,global:null};const celestialDirector=createCelestialDirector();let celestial={values:[0,0,0,0],motion:[0,0,0],amount:0,name:""};const ensembleDirector=createHeadEnsemble();let ensemble={slots:[],strength:0,extent:0,kind:"",fast:0};const cloudGuard=createCloudGuard();const geometryDirector=createGeometryDirector(),materialDirector=createMaterialDirector();let materialLook=materialDirector.update(0,{enabled:false}),geometry=neutralGeometry();const artDirector=createArtDirection();let artProfile=musicalProfile(),profileAt=-Infinity;
const paletteClock=createMusicalPaletteClock();let openingSubject='head';const framePacer=createFramePacer();const nextWada=createPaletteDeck();let wadaIndex=nextWada(),wadaRoles=gradeRoles(wadaIndex,{...artProfile,darkness:.40});let profileActive=null;
const $=id=>document.getElementById(id), cv=$('view');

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
const windowsDesktop=/Windows/i.test(navigator.userAgent),macbook=/Macintosh|Mac OS X/i.test(navigator.userAgent)&&!/iPhone|iPad|iPod/i.test(navigator.userAgent);
function compatiblePlayer(){
 if(test||solo)return false;const next=rootFallbackURL(location.href);if(!next)return false;location.replace(next);return true;
}
const test=await unlockTest(params);const compressionPrintStudy=test===true&&!solo&&['/splat/','/splat/index.html'].includes(location.pathname)&&params.getAll('compressionPrintStudy').length===1&&params.get('compressionPrintStudy')==='1';const boundedFrameGap=boundedFrameGapEnabled(params,location.pathname,solo,test);const rootDirectionalStudy=rootDirectionalEnabled(params,location.pathname,test,solo);const rootV39=rootV39Selection(params,location.pathname,test,solo);let rootV39RoomFiles=null;const objectDensityStudy=densityEnabled(params,test);const continuousOpticsStudy=test===true&&!solo&&params.getAll('continuousOpticsStudy').length===1&&params.get('continuousOpticsStudy')==='1';const hardMoshStudy=test===true&&!solo&&params.getAll("hardMoshStudy").length===1&&params.get("hardMoshStudy")==="1";let testSteps=rootDirectionalStudy?[{...ROOT_DIRECTIONAL_STEP}]:selectScopedTests(),testRun=test&&(solo||params.get("test")==="1"||rootDirectionalStudy)?createVisualTest(testSteps,{autoAdvance:false}):null,testState=null,eyeRoomDone=false,lastTestStatus=0,testSettle=0,passage=null,passageRecovery=null,nextPassageAt=38,headHandoff=null,sortedSubjects={head:0,room:0},sortPassageId=0;document.body.classList.toggle('testing',test);$('testToggle').hidden=!test;$('modeToggle').hidden=!test;
if(test){
 const nav=document.createElement('nav'); nav.setAttribute('aria-label','Standalone scenes');
 for(const route of soloRoutes){const a=document.createElement('a');a.href='/splat/'+route.slug+'/';a.textContent=route.label;nav.append(a,document.createTextNode(' '));}
 if(solo){const a=document.createElement('a');a.href='/splat/?test';a.textContent='All scenes';nav.append(a);}
 $('testPanel').append(nav);
}
if(solo){
 document.title=solo.label+' | splat | keegan.biz';
 const select=$('testSequence'); for(const option of Array.from(select.options))if(!['preview','effects','lighting'].includes(option.value))option.remove();
}
// Persistent passage scheduler state (shared by guided and automatic playback).
let nextSurfaceAt=45,lastSurface="",lastPulseBeat=-Infinity;let passageSerial=0,lastAutomaticPassage="";
// The complete V39 scan includes the entrance, kitchen, sofa and lamp repairs.
 // Keep the comparison routes on their separately pinned worker and source.
const fullRoom=!solo&&faces.length===2&&!rootV39.enabled;
const pairedFaces=!solo&&faces.length===2&&(!test||params.get('test')===''&&!params.has('face')&&!rootV39.enabled&&!rootDirectionalStudy);
let faceIndex=pairedFaces?faces.indexOf(activeFace):0,faceVisibleTime=0,faceChanges=0;
function selectFaceMap(identity){
 const root=inventory(identity);
 return pairedFaces?{map:root.maps[faceIndex],banks:root.maps}:{map:root};
}
function rotateFace(dt){
 if(!pairedFaces||testRun||!activeLoad||!ready||introActive||paused||reduce||!masterAuto||passage||passageRecovery||festivalNormalOwner!=null)return;
 const onstage=sceneMix[3]>.8&&presentedFade[0]<.2&&sortedSubjects.headPrimary>0&&!masterPlan?.material;
 if(onstage)faceVisibleTime+=dt;
 // Rotate only behind a fully concealed subject. An independent dissolve
 // can interrupt the director's peel, camera move or material hold.
 const concealed=sceneMix[3]<.001||presentedFade[0]>.998;
 if(!concealed||faceVisibleTime<=4||sceneState.changing||peelHold||geometry.peel>.0001||
    residentPeel().peel>.0001||ensemble.strength>=.01||celestial.amount>=.01)return;
 retireSort();faceIndex=1-faceIndex;selectResidentFace(faceIndex);
 headPointCount=activeFace.count;faceVisibleTime=0;faceChanges++;
 activeLoad=Object.freeze({...activeLoad,map:activeLoad.banks[faceIndex]});
 historyValid=false;laneHistoryValid=false;effects?.reset();frameDirty=true;
}
const requestedScene=!solo&&test&&['head','room','portrait','interior'].includes(params.get('scene'))?params.get('scene'):'auto';const sceneMixer=createSceneMix(solo?'head':requestedScene),musicScore=createMusicScore();let sceneState=sceneMixer.update(0),sceneKind=sceneState.kind,sceneMix=sceneState.values,sceneLoading=false,sceneEpoch=0;let subjectPose=headPose(0,sceneMix),poseClock=0,poseRelease=null;const isHead=()=>sceneKind!=='room';$("sceneChoice").value=requestedScene;for(const opt of $("sceneChoice").options)if(sceneLabels[opt.value])opt.textContent=sceneLabels[opt.value];for(const f of faces)$("faceLibrary").add(new Option(f.label,f.id));$("faceLibrary").value=activeFace.id;$("faceLibraryLabel").hidden=!test||!!solo||faces.length<2;$("faceLibrary").onchange=()=>{const url=new URL(location.href);url.searchParams.set('face',$("faceLibrary").value);location.href=url.href;};let musicStory={energy:0,space:0,color:0,light:0,strand:0,register:0,bass:0,texture:0,voice:0,harmony:0,anticipation:0,accent:[0,0,0],role:'waiting'};
let editor=test;let manualMode=false;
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
let gl,worker,ready=false,failed=false,sortPending=false,sortDiscard=false,sortDirty=true,sortSeq=0,sortSnapshot=null;
let program,postProgram,postVao,sceneTarget,historyTargets,historyIndex=0,vao,idBuffer,texWidth=2048,texHeight=0,texs=[],total=0,visible=0,coverage=1,repairCoverage=1;
let geometryWatchdog=0;let sortRestarts=0,sortFailures=0,sortRestarting=false,sortRestartDeadline=0,geometryFiles=null;let sortMs=0,fpsWindowStart=performance.now(),fpsWindowDraws=0,fpsWorstGap=0,lastFpsDraw=0;let lastSort=0,lastDraw=0,lastFrame=performance.now(),lastReport=0,phase=0,frameMean=16.7,resScale=1,budget=700000;
let frameDirty=true,lastVisualKey='',noticeTimer,drawCount=0,reportTime=performance.now();
const ranges=['motion','dissolve','color','glow','speed'];$('filaments').oninput=()=>{$('filamentsOut').value=$('filaments').value;frameDirty=true;};
const presets={ambient:[82,0,86,70,42],club:[100,0,100,90,62],dissolve:[92,100,92,56,40],ghost:[0,0,0,0,50]};
let paused=false; let gpuFrameMs=16.7; let lastActualDraw=0; let historyValid=false,temporalExitPending=false; let phaseIndex=0, chapterTime=0, phaseFrom=null, visual=null, manualMorph=0, orbitAngle=0, orbitMix=0, orbitAnchor=null, orbitStyle=0, orbitDirection=1, lastOrbitStyle=-1;
const C=[-.65,-.55,1.45];let headClock=0,headAngle=-Math.PI/2;const headSeat=[C[0],C[1]-.08,C[2]+.04];let introActive=!reduce,introTime=0;const INTRO_HOLD=.4,INTRO_END=6,INTRO_TRAVEL=INTRO_END-INTRO_HOLD;let roomArrivalHold=0;let introPresented=false;const introStart=[-.65,8.85,2.75],introExitVelocity=[0,-.17,0];let arrivalFinishedAt=-Infinity;let firstArcSign=Math.random()<.5?-1:1;const arrivalEnvelope=()=>portraitArrival(openingAge-INTRO_END);const protectedArrival=()=>openingSubject==='head'&&!introActive&&!manualMode&&!reduce&&isHead()&&openingAge<INTRO_END+15;
let openingAge=0, musicStarted=false, sourceWaiting=true,publicCloudOpening=false,cloudFirstStarted=false,starterBridgeAge=0;let openingBridgeProof=null,openingBridgeWait=0;
function createOpeningGradeClock(){
 let age=0,last=null,proof=null;
 const reset=()=>{age=0;last=null;proof=null;};
 return {reset,interrupt(){last=null;},value(){return 1-easeSine((age-8)/12);},observe(now,receipt,candidate){
  if(!Number.isFinite(now)||!receipt||!Number.isSafeInteger(receipt.epoch)||receipt.epoch<1||!Number.isSafeInteger(receipt.seq)||receipt.seq<1){last=null;return;}
  if(proof&&proof.epoch!==receipt.epoch)reset();
  if(!proof){if(!candidate){last=null;return;}proof={subject:candidate,epoch:receipt.epoch,seq:receipt.seq};last=now;return;}
  if(!Number.isFinite(last)||now<=last||now-last>250){last=now;return;}
  age=Math.min(20,age+(now-last)/1000);last=now;
 }};
}
const openingGradeClock=createOpeningGradeClock();
let openingGradeTickActive=false;
function openingGradeAllowed(){return (!testRun||testState?.step?.openingDemo===true)&&!manualMode&&!paused&&!document.hidden&&$('roomPalette').value==='auto';}
function roomReady(){return sceneMix[1]>=.75&&geometry.roomShape<.08&&sortedSubjects.roomBase>0;}
function openingGradeCandidate(){
 if(introActive||sceneState.changing)return null;
 const headReady=()=>sceneMix[3]>=.75&&geometry.headShape<.08&&celestial.amount<.03&&presentedFade[0]<.1&&sortedSubjects.headPrimary>0&&sortedSubjects.head>Math.min(12000,budget*.18);
 const objectReady=(group,soloOnly)=>objectFrame.slots.some((s,i)=>s.solo&&s.group===group&&s.opacity>=.35&&s.cloud<=.20&&sortedSubjects.objectSlots?.[i]>=Math.max(1,Math.min(1800,Math.floor(budget*.018)))&&sortedSubjects.objectSlotGroups?.[i]===group)&&(soloOnly||presentedFade[0]>=.35);
 if(solo?.group)return objectReady(solo.group,true)?solo.subject:null;
 if(testState?.step?.openingDemo||openingSubject==='head'&&requestedScene==='auto'||solo?.group===0)return headReady()?'head':null;
 if(requestedScene!=='auto')return sceneKind===requestedScene&&(requestedScene==='head'?headReady():requestedScene==='room'||requestedScene==='interior'?roomReady():requestedScene==='portrait'?headReady()&&roomReady():false)?requestedScene:null;
 if(!openingBridgeProof||openingBridgeProof.epoch!==sceneEpoch||frameTicket.seq<openingBridgeProof.seq)return null;
 if(openingBridgeProof.mode==='fallback-armed')return frameTicket.seq>openingBridgeProof.seq&&headReady()?'head':null;
 if(openingBridgeProof.mode!=='submitted'||openingBridgeProof.subject!==openingSubject)return null;
 const group={ball:11,can:12,cheese:13,sponge:14}[openingSubject];
 return (openingSubject==='room'?roomReady():openingSubject==='abstract'?celestial.amount>=.30&&sortedSubjects.headPrimary>0:!!group&&objectReady(group,false))?openingSubject:null;
}
function observeOpeningGrade(now){
 if(!openingGradeTickActive||!openingGradeAllowed()||!frameCurrent()||introActive){openingGradeClock.interrupt();return;}
 const base=sortedSubjects.headPrimary>0||sortedSubjects.roomBase>0||objectFrame.slots.some((slot,i)=>slot.opacity>=.35&&sortedSubjects.objectSlots?.[i]>0&&sortedSubjects.objectSlotGroups?.[i]===slot.group);
 if(!base){openingGradeClock.interrupt();return;}
 openingGradeClock.observe(now,{epoch:frameTicket.epoch,seq:frameTicket.seq},openingGradeCandidate());
}

let silent=false;
function sourceReady(){
 const audio=window.roomMusic;
 if(test||silent||['local','tab','mic','device'].includes(audio?.source))return true;
 // A running live input can be muted or interrupted by the OS. Continue
 // the picture while it reconnects, without skipping initial buffering.
 return !solo&&!sourceWaiting&&['tab','mic','device'].includes(audio?.input)&&
   ['playing','live'].includes(audio.buffer?.state);
}
window.addEventListener('roomaudioended',()=>{
 // Finite device replays and the last queued file can finish in fullscreen.
 // Keep the visual show running. Never restart audio or override a pause.
 if(!test&&!solo&&musicStarted&&!failed&&!silent){
  silent=true;frameDirty=true;
  notice('Audio ended · visuals continuing');
 }
});
// Keep the existing camera/opening clock offset for standalone shots. Their
// presentation clock starts at zero, independently of that camera convention.
const nonHeadOpeningAge=()=>Math.max(0,openingAge-INTRO_END-16);
const nonHeadOpening=()=>openingSubject!=='head'&&!manualMode&&!reduce&&!testRun;
const openingColor=()=>introActive?easeSine((openingAge-2)/12):nonHeadOpening()&&!cloudFirstStarted?easeSine(nonHeadOpeningAge()/12):easeSine(openingAge/12);
const openingBuild=()=>introActive?easeSine((openingAge-12)/23):openingSubject==='head'?arrivalEnvelope().material:nonHeadOpening()?easeSine((nonHeadOpeningAge()-2)/12):1;
const openingExposure=()=>introActive?(cloudFirstStarted?.44:.34)+(cloudFirstStarted?.56:.66)*easeSine(introTime/5.4):nonHeadOpening()&&!cloudFirstStarted?.34+.66*easeSine(nonHeadOpeningAge()/5.4):1;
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
let autoResumeAt=0,repairSmooth=0,geometryAudio=[0,0,0,0],geometryRhythm=[0,0,0,0];

let chapterScale=1,chapterVisits=Array(chapters.length).fill(0),sceneVariation={flow:.5,orbit:.5,light:.5,palette:.5};
// Weighted chapters, with mandatory recovery after abstract excursions.
const abstractPhase=i=>i>=5&&i<=9;
let lastTransitionReason="arrival",previousCueClock=-Infinity,lastBeatIndicator="";let lastMusicCue=-Infinity,lastEventClock=-Infinity,sectionCueTime=-Infinity,layerActivity=Array(16).fill(0),layerEffect=Array(16).fill(-1),lastLayerTimes=Array(16).fill(-Infinity);let recentChapters=[],roomPasses=0,trackPending=null,seenTrackSerial=0,trackThemeKey='',outgoingFx=null,recipeLevels=[],recipeOffsets=[];const sectionThemes=new Map();let lastSectionKey='',sectionPending=null,themeSlot=0,grooveBlend=0,sectionAge=0;const effectRotation=createEffectRotation();let recipeLead=-1;const recipeRecent=[],effectUsage=new Float32Array(43),effectLastUsed=new Float64Array(43).fill(-1e6);
// Shared score: one chapter determines lighting, framing, and effect phrasing.
const scoreRoutes=[[0,1,2,3,4,5,10,11],[0,2,1,3,4,7,10,11],[0,1,8,2,3,4,6,10,11],[0,2,3,9,10,1,11]];
let route=scoreRoutes[0],routeAt=0,scoreSerial=0,scoreProgress=0,scoreLength=36,scoreAge=0,scoreRecipe=-1;
const scoreLights=[[.32,.22,.16,.36],[.80,.92,.48,.50],[.70,.42,.62,.54],[.36,.30,.40,.30],[.74,.46,.32,.48],[.65,.46,.86,.70],[.90,.54,.34,.62],[.52,.66,.92,.50],[.82,.88,.62,.72],[.28,.36,.50,.30],[.48,.42,.35,.40],[.40,.28,.20,.36],[.29,.95,.43,.68],[.83,.36,.93,.58],[.38,.82,.75,.85]];
const scoreFamilies=[[6,7,15,9,12,20],[0,1,2,6,7,20,17],[5,6,9,12,14,21,22],[7,14,18,20,23],[6,9,14,20,21,19],[7,13,14,20,17,22],[5,9,13,14,22,23],[7,14,18,21,20],[3,4,10,11,16,17,19,20,22,23],[0,7,12,17,20,23],[6,7,9,14,18,22],[1,2,6,7,20,21],[5,13,14,36,41,29],[25,35,39,6,7,38],[12,17,18,20,23,36]];
function scoreEnvelope(x,a,b){return ease((x-a)/.14)*ease((b-x)/.17);}
const director=createDirector();let direction={energy:.35,calm:.25,texture:.3,anticipation:0,role:0,roleMix:1};let lastPaletteChangeAge=-Infinity,lastPaletteCue=-Infinity,lastDynamicCue=-Infinity, musicalGain=0;
const lightingDirector=createLightingDirector();let lightingLook={spatial:createLightRig().update(0),values:[1,1,1,0],eye:0,eyeRole:0,name:""};let eyeGlow=0;let renderPressure=16.7,renderCostScale=1,smoothedMotion=0;let responseMode=0,previousResponseMode=0,responseMix=1,filamentMix=0;const fxEnter=new Float64Array(43).fill(-1),fxQuiet=new Float32Array(43);let nextFxEnter=0;
const responseNames=["saturation","optical breathing","filament tension","illumination","registration / texture","spatial drift"];
function resetScore(){previousResponseMode=responseMode;responseMix=0;outgoingFx=Float32Array.from(fxWeights);scoreSerial++;scoreRecipe=-1;scoreProgress=0;scoreAge=0;}

function pickChapter(section=audioFrame.section,reason='scheduled'){
 const previous=phaseIndex;chapterVisits[previous]++;recentChapters.push(previous);if(recentChapters.length>5)recentChapters.shift();
 const tension=clamp(section?.tension||0);const quiet=section?.silence,locked=grooveBlend>.64,energy=section?.energy??.42,brightness=section?.brightness??.45;
 let pool=quiet?[0,1,3,9,11,12,13,14]:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14];
 const priorAbstract=abstractPhase(previous);if(priorAbstract)pool=pool.filter(i=>!abstractPhase(i));
 // Prefer intermediate room transformations while preserving exterior and abstract states.
 const weightFor=i=>i>=12?1.3+artProfile.texture*1.7+artProfile.mechanical*.5:[0,1,2,11].includes(i)?1.1+direction.calm*1.3:abstractPhase(i)?(.18+.62*intent.drama+.40*intent.anticipation):1.0+direction.energy*.5;

 // Recall a palette and family for a returning section, but never replay the exact same recipe.
 const themeKey=section?.motifId!=null?trackThemeKey+':motif:'+section.motifId:section?.id!=null?trackThemeKey+':'+section.id:null;const remembered=themeKey&&sectionThemes.get(themeKey);
 if(remembered&&!quiet&&reason==='section'&&pool.includes(remembered.chapter))pool=[remembered.chapter,...pool.filter(x=>x!==remembered.chapter)];
 const weights=pool.map((i,j)=>i===previous?0:weightFor(i)*(remembered&&reason==='section'&&i===remembered.chapter?4:1)*Math.pow(.28,recentChapters.filter(x=>x===i).length)/(1+chapterVisits[i]*.05));
 let total=weights.reduce((a,b)=>a+b,0),r=Math.random()*total;let i=pool[weights.findIndex(v=>(r-=v)<0)]??pool.find(x=>x!==previous)??1;
 if(remembered&&!quiet)sceneVariation={...remembered.variation};else sceneVariation={flow:Math.random(),orbit:Math.random(),light:.30+Math.random()*.70,palette:((Math.floor(sceneVariation.palette*12)+1+Math.floor(Math.random()*11))%12+.5)/12,hue:Math.random()};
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
  const length=(scoreSerial<=1?18:abstractPhase(phaseIndex)?30:Math.max(27,chapters[phaseIndex].length*1.05))*chapterScale*(1.15-.24*intent.drama);scoreLength=length;scoreProgress=clamp(chapterTime/length,0,1);
  const groove=audioFrame.g,moveReady=!transition&&!sceneState.changing,locked=groove?.confidence>.58;
  const music=window.roomMusic,eventTime=musicPresence>.05?(audibleFrame?.time??0):openingAge,events=visualEvents(music,musicPresence>.05);
  const since=eventTime>=previousCueClock?Math.max(previousCueClock,eventTime-.25):eventTime-.05;previousCueClock=eventTime;
  const boundary=musicStory.major||events.filter(e=>(e.type==='section'&&e.strength>=.58||e.type==='harmony'&&e.strength>.82||e.type.startsWith('instrument-')&&e.strength>.68||e.type==='rise'&&e.strength>.80)&&e.t>lastMusicCue+.25&&e.t<=eventTime+.025&&e.t>=since-.02).sort((a,b)=>b.strength-a.strength)[0];if(boundary){sectionCueTime=eventTime;lastMusicCue=boundary.t;}
  const planned=musicStory.planned&&musicStory.planned.t>eventTime&&musicStory.planned.t<eventTime+18?musicStory.planned:null;
  const downbeat=groove?.confidence>=.50&&groove.meterConfidence>=.55&&groove.meter>0&&groove.beatInBar===1&&groove.phase<.22;
  const pulseReady=groove?.confidence>=.40&&groove.phase<.18;const cue=boundary||downbeat||(!(groove?.meterConfidence>=.55)&&pulseReady)||(chapterTime>length+5&&(!groove?.bpm||groove.confidence<.52));
  const trackChange=trackPending&&scoreAge>8&&intent.trackAge>2;const change=openingAge>19&&scoreAge>12&&director.canTransition(eventTime,11)&&(boundary||eventTime-sectionCueTime<1.2&&downbeat);
  if(moveReady&&masterPermission('allowChapter')&&(trackChange||(change&&cue)||chapterTime>=length&&cue&&(!planned||chapterTime>length+10)||chapterTime>length+12)){
    const pending=change?(sectionPending||sec):null;sectionPending=null;if(trackChange)trackPending=null;chapterTime=0;phaseFrom=visual?{...visual,colors:visual.colors.map(c=>c.slice()),bg:visual.bg.slice()}:null;
    lastTransitionReason=boundary?boundary.type:downbeat?"downbeat":pulseReady?"beat":"freeform evolution";phaseIndex=pickChapter(pending||sec,trackChange?'track':pending?'section':'scheduled');chapterScale=randomBetween(.96,1.12);sortDirty=true;
  }
 }
 const dest=chapters[phaseIndex],src=phaseFrom||chapters[(phaseIndex+chapters.length-1)%chapters.length];
 const u=ease(chapterTime/(scoreSerial<=1?10:12));
 const f={name:dest.name,arch:mix3(src.arch||artProfiles[chapters.indexOf(src)]||artProfiles[phaseIndex],artProfiles[phaseIndex],u)}; for(const k of ['shape','vanish','glitch','light','orbit','ring','ribbon','echo'])f[k]=mix(src[k],dest[k],u);
 f.raw=mix(src.raw||0,dest.raw||0,u);f.colors=src.colors.map((c,i)=>mix3(c,dest.colors[i],u));f.bg=mix3(src.bg,dest.bg,u);
 const target=paused||reduce?0:Number($('dissolve').value)/100; manualMorph=mix(manualMorph,target,1-Math.exp(-dt*2.8));
 if(!auto){f.arch=[0,0,0,0];f.raw=0;f.shape=0;f.vanish=0;f.glitch=.34;f.light=.55;f.orbit=0;f.ring=0;f.ribbon=0;f.echo=.18;f.name='Manual';}
 if(paused||reduce||(!$('autoPhases').checked&&Number($('motion').value)===0&&Number($('color').value)===0&&Number($('glow').value)===0&&Number($('dissolve').value)===0&&$('glitchStyle').value==='auto'&&['colorDrift', 'grainLayer', 'motionLayer', 'fxLayer0', 'fxLayer1', 'fxLayer2', 'fxLayer3', 'pixelLayer', 'foldLayer', 'registerLayer', 'ditherLayer', 'asciiLayer', 'warpLayer', 'fxLayer10', 'fxLayer11', 'fxLayer12', 'fxLayer13', 'fractalLayer', 'materialLayer', 'fxLayer16', 'fxLayer17', 'fxLayer18', 'fxLayer19', 'fxLayer20', 'fxLayer21', 'fxLayer22', 'fxLayer23', 'linewarpLayer', 'posterizeLayer', 'blurLayer', 'halftoneLayer', 'noiseDitherLayer', 'bloomLayer', 'contourLayer', 'sharpenLayer', 'vhsLayer', 'scanlineLayer', 'kaleidoLayer', 'embossLayer', 'displaceLayer', 'mosaicLayer', 'solarizeLayer', 'duotoneLayer', 'lensLayer', 'chromaticLayer', 'motionBlurLayer'].every(id=>Number($(id).value)===0))){f.raw=0;f.shape=0;f.vanish=0;f.glitch=0;f.light=0;f.orbit=0;f.ring=0;f.ribbon=0;f.echo=0;f.name='Still';manualMorph=0;}
 if(auto&&dest.name!=='Afterimage'){const cue=scoreEnvelope(scoreProgress,.10,.96);f.light=clamp(f.light*(.68+.46*cue),0,1);const intensity=Number($('motion').value)/100;f.shape=clamp(f.shape+(f.shape>.07?musicArc*.13*(1-f.shape):0)*intensity,0,1);f.light=clamp(f.light*(.78+.44*sceneVariation.light)+phraseEnergy*.10*intensity,0,1);if(phaseIndex===2){f.ribbon*=.4+sceneVariation.flow;f.orbit*=sceneVariation.orbit;}}if(auto){const quiet=audioFrame.section?.silence;f.light=clamp(Math.max(f.light,quiet?.32:.38)+.12*sceneVariation.light+.18*(intent.light-.5),0,1);if(quiet){f.echo=Math.max(f.echo,.24);f.glitch=Math.min(f.glitch,.18);}}if(auto&&orbitMix<.12&&f.shape<.20){const drift=(.5+.5*Math.sin(openingAge*.083+sceneVariation.flow*6.283))**2;f.shape=Math.max(f.shape,.055+.105*drift);}f.shape=Math.max(f.shape,manualMorph);f.orbit=$('dissolveView').value==='inside'?0:$('dissolveView').value==='outside'?Math.max(f.orbit,ease((Math.max(f.shape,manualMorph)-.15)/.85)):Math.max(f.orbit,manualMorph>.98&&!auto?1:0); f.vanish=Math.min(.12,f.vanish)*(1-manualMorph); if(manualMorph>.98&&!auto){f.ring=(.5+.5*Math.sin(phase*.12))**3;f.ribbon=(.5+.5*Math.sin(phase*.073+2))**5*(1-f.ring);}
 if(!manualMode&&!introActive&&openingAge<60){const b=openingBuild();f.arch=f.arch.map((v,i)=>v*b*(i===2?b:1));f.echo*=b*b;f.shape*=b;f.glitch*=b;f.light=mix(.58,f.light,b);}
 if(auto){const build=Math.max(artProfile.anticipation,intent.anticipation)*openingBuild();f.light=clamp(f.light+.10*build*Math.max(0,artProfile.direction),0,1);f.arch[1]=clamp(f.arch[1]+.12*artProfile.texture*build+.20*intent.room*openingBuild(),0,1);f.glitch=clamp(f.glitch+.09*artProfile.tension*build,0,1);}
 // The cloud guard is the sole automatic morph limiter; avoid clipping abstract targets twice.
 if(introActive){f.arch=[0,0,0,0];const reveal=openingProgress(introTime,INTRO_HOLD,INTRO_END-1);f.name='Arrival';f.shape=1-reveal;f.raw=0;f.orbit=0;f.ring=0;f.ribbon=0;f.vanish=0;f.glitch=0;f.echo=0;f.light=.40+.20*reveal;f.bg=[0,0,0];}if($('chapterStatus').textContent!==f.name)$('chapterStatus').textContent=f.name; return f;
}
function jumpChapter(i){lastTransitionReason="manual";resetScore();chapterScale=1;phaseIndex=i;chapterTime=0;phaseFrom=visual?{...visual,colors:visual.colors.map(c=>c.slice()),bg:visual.bg.slice()}:chapters[0];$('autoPhases').checked=true;$('autoMove').checked=true;lastManual=-Infinity;paused=false;$('pauseEffects').textContent='pause effects';$('pauseEffects').setAttribute('aria-pressed','false');$('dissolve').value=0;$('dissolveOut').value=0;$('playToggle').textContent='pause';$('playToggle').setAttribute('aria-pressed','true');sortDirty=true;}
$('nextPhase').onclick=()=>jumpChapter((phaseIndex+1)%chapters.length);

function notice(text){$('notice').textContent=text; clearTimeout(noticeTimer); if(text) noticeTimer=setTimeout(()=>$('notice').textContent='',3500);}
function panel(name=null){
  const music=name==='music', effects=editor&&name==='effects';$('testPanel').hidden=!(test&&name==='test');
  $('musicPanel').hidden=!music; $('effectsPanel').hidden=!effects;
  $('musicToggle').setAttribute('aria-expanded',String(music)); $('effectsToggle').setAttribute('aria-expanded',String(effects));$('testToggle').setAttribute('aria-expanded',String(test&&name==='test'));
}
$('musicToggle').onclick=()=>panel($('musicPanel').hidden?'music':null);if(test){$('testToggle').onclick=()=>panel($('testPanel').hidden?'test':null);}
$('connectMusic').onclick=()=>panel('music');
function watchOnly(){
 window.roomMusic.stopForVisuals();
 silent=true; paused=false; frameDirty=true;
 $('playToggle').textContent='pause';$('playToggle').setAttribute('aria-pressed','true');
 $('activeSource').textContent='No audio';gateControls(false);panel(null);
}
$('watchOnly').onclick=$('watchQuick').onclick=watchOnly;
$('editVisuals').onclick=()=>setManual(true);
function gateControls(waiting){$('playToggle').disabled=waiting;$('modeToggle').disabled=waiting||!test;}
$('effectsToggle').onclick=()=>panel($('effectsPanel').hidden?'effects':null);
function setManual(on){if(!test)return;if(on&&testRun){testCameraOverride=false;cancelPassage();testRun=null;testState=null;syncTestControls();}manualMode=on;editor=test;document.body.classList.toggle('editor',editor);$('effectsToggle').hidden=!editor;$('manualMoveLabel').hidden=!on;$('nextPhase').hidden=on;$('modeToggle').textContent=on?'auto':'manual';$('modeToggle').setAttribute('aria-pressed',String(on));$('autoPhases').checked=!on;$('autoMove').checked=!on;paused=false;introActive=false;stopAuto();if(!on)lastManual=-Infinity;fxRecipe=[];outgoingFx=null;scoreRecipe=-1;glitchUntil=0;nextGlitch=glitchClock+2;$('glitchStyle').value='auto';$('playToggle').textContent='pause';$('playToggle').setAttribute('aria-pressed','true');frameDirty=true;sortDirty=true;panel(on?'effects':null);}
$('modeToggle').onclick=()=>setManual(!manualMode);
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>panel(null));
window.addEventListener('keydown',e=>{if(e.key==='Escape') panel(null)});
window.addEventListener('openmusic',()=>panel('music'));
$('full').onclick=async()=>{try{if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen)?.call(document);else{panel(null);await (document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen)?.call(document.documentElement);}}catch(e){notice(e.message);}};
$('retry').onclick=()=>location.reload();

function preset(name){
  ranges.forEach((k,i)=>{$(k).value=presets[name][i]; $(k+'Out').value=$(k).value;});
  document.querySelectorAll('[data-preset]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.preset===name)));
  $('autoPhases').checked=!manualMode&&(name==='ambient'||name==='club');$('playToggle').textContent=$('autoPhases').checked?'pause':'play';$('playToggle').setAttribute('aria-pressed',String($('autoPhases').checked)); if(name==='ghost'){$('autoMove').checked=false;$('glitchStyle').value='auto';for(const id of ['colorDrift', 'grainLayer', 'motionLayer', 'fxLayer0', 'fxLayer1', 'fxLayer2', 'fxLayer3', 'pixelLayer', 'foldLayer', 'registerLayer', 'ditherLayer', 'asciiLayer', 'warpLayer', 'fxLayer10', 'fxLayer11', 'fxLayer12', 'fxLayer13', 'fractalLayer', 'materialLayer', 'fxLayer16', 'fxLayer17', 'fxLayer18', 'fxLayer19', 'fxLayer20', 'fxLayer21', 'fxLayer22', 'fxLayer23', 'linewarpLayer', 'posterizeLayer', 'blurLayer', 'halftoneLayer', 'noiseDitherLayer', 'bloomLayer', 'contourLayer', 'sharpenLayer', 'vhsLayer', 'scanlineLayer', 'kaleidoLayer', 'embossLayer', 'displaceLayer', 'mosaicLayer', 'solarizeLayer', 'duotoneLayer', 'lensLayer', 'chromaticLayer', 'motionBlurLayer']){$(id).value=0;$(id+'Out').value=0;}} else {$('autoMove').checked=true;if(Number($('colorDrift').value)===0){$('colorDrift').value=24;$('colorDriftOut').value=24;}} if(name==='ambient'||name==='club'){phaseIndex=0;chapterTime=0;phaseFrom=chapters[0];} paused=false; $('pauseEffects').setAttribute('aria-pressed','false'); $('pauseEffects').textContent='pause effects';
}
document.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{preset(b.dataset.preset);lastManual=-Infinity;});
ranges.forEach(k=>$(k).oninput=()=>{frameDirty=true;sortDirty=true;if(!manualMode&&k==='dissolve'&&Number($(k).value)>0){$('autoMove').checked=true;lastManual=-Infinity;} $(k+'Out').value=$(k).value; document.querySelectorAll('[data-preset]').forEach(b=>b.setAttribute('aria-pressed','false'));});
$('pauseEffects').onclick=()=>{openingGradeClock.interrupt();paused=!paused;if(paused){orbitAnchor=null;orbitMix=0;roam.leg=null;camera.target=camera.eye.slice();camera.velocity=[0,0,0];cameraMotion.reset();camera.wantYaw=camera.yaw;camera.wantPitch=camera.pitch;camera.wantFov=camera.fov;}else{lastManual=-Infinity;roam.leg=null;} $('pauseEffects').setAttribute('aria-pressed',String(paused)); $('pauseEffects').textContent=paused?'resume effects':'pause effects';$('playToggle').textContent=paused?'play':'pause';$('playToggle').setAttribute('aria-pressed',String(!paused));};
$('playToggle').onclick=()=>{rootDirectional?.reset();rootDirectionalHistoryFrames=0;if(manualMode){$('pauseEffects').onclick();return;}if(!$('autoPhases').checked){$('autoPhases').checked=true;$('autoMove').checked=true;paused=false;lastManual=-Infinity;roam.leg=null;phaseFrom=visual||chapters[0];chapterTime=0;$('playToggle').textContent='pause';$('playToggle').setAttribute('aria-pressed','true');$('pauseEffects').textContent='pause effects';$('pauseEffects').setAttribute('aria-pressed','false');}else $('pauseEffects').onclick();};$('autoPhases').onchange=()=>{$('autoMove').checked=$('autoPhases').checked;lastManual=-Infinity;roam.leg=null;paused=false;$('playToggle').textContent=$('autoPhases').checked?'pause':'play';$('playToggle').setAttribute('aria-pressed',String($('autoPhases').checked));};
preset('ambient'); phaseFrom=chapters[0]; $('autoMove').checked=!reduce; $('autoPhases').checked=!reduce;

const stations={
  seat:{eye:[-.78,.48,1.35],yaw:0,pitch:-.02,range:[.25,.20,.12]},
  room:{eye:[.69,-.48,1.60],yaw:.65,pitch:-.04,range:[.28,.35,.18]},
  door:{eye:[-1.98,-.04,1.56],yaw:1.42,pitch:-.05,range:[.22,.22,.15]},
  back:{eye:[.92,.58,1.55],yaw:2.72,pitch:-.03,range:[.28,.26,.18]},
  kitchen:{eye:[-3.35,.35,1.55],yaw:Math.PI/2,pitch:-.04,range:[.12,.10,.10]},
  floor:{eye:[-.50,.50,.58],yaw:1.05,pitch:.15,range:[.10,.10,.06]}
};
const camera={eye:(introActive?introStart:stations.seat.eye).slice(),target:(introActive?introStart:stations.seat.eye).slice(),yaw:0,pitch:introActive?-.137:-.02,wantYaw:0,wantPitch:introActive?-.137:-.02,fov:60,wantFov:60,roll:0,velocity:[0,0,0],station:'seat'};
const cameraMotion=createCameraMotion(),cameraIntent=createCameraIntent(),visibilityWatch=createVisibilityWatch();
let lastCameraAudioAdvance=-Infinity;
let probeDisabled=false,visibilityProbe=null,probeAt=-Infinity,probeFence=null,probePbo=null,blankRecoveries=0,blankRecoveryUntil=0,emptySorts=0,roomArrivalPose=null,sceneHandoff=null,objectShot=null;
let transition=null,pointers=new Map(),dragging=false,lastPinch=0,keys=new Set(),lastManual=-Infinity,testCameraOverride=false;
const roamPoints=[
  {eye:[-.78,.48,1.35],yaw:0,pitch:-.02,hold:13000,move:21000},
  {eye:[-.50,-.14,1.60],yaw:.23,pitch:-.045,hold:0,move:18500},
  {eye:[.69,-.48,1.60],yaw:.65,pitch:-.04,hold:13000,move:20000},
  {eye:[-.42,-.92,1.63],yaw:1.1,pitch:-.05,hold:11500,move:17000},
  {eye:[-1.98,-.04,1.56],yaw:1.42,pitch:-.05,hold:13500,move:20500},
  {eye:[-1.4,.72,1.62],yaw:2.25,pitch:-.02,hold:10000,move:18000},
  {eye:[.92,.58,1.55],yaw:2.72,pitch:-.03,hold:12000,move:22000},
  {eye:[-2.62,.24,1.53],yaw:1.57,pitch:-.03},
  {eye:[-3.35,.35,1.55],yaw:1.57,pitch:-.04},
  {eye:[-4.24,.43,1.58],yaw:0,pitch:-.10},
  {eye:[1.52,.63,1.55],yaw:1.57,pitch:-.03},
  {eye:[-.50,.50,.58],yaw:1.05,pitch:.15},
  {eye:[.48,.52,.62],yaw:1.25,pitch:.12}
];
// Randomized camera choreography along the existing interior route. No teleporting.
const randomBetween=(a,b)=>a+Math.random()*(b-a);
const easeSine=t=>.5-.5*Math.cos(Math.PI*clamp(t,0,1));
const roam={index:0,previous:-1,leg:null,visits:Array(roamPoints.length).fill(0)};
function nearestWaypoint(){return roamPoints.reduce((best,p,i)=>Math.hypot(...sub(p.eye,camera.eye))<Math.hypot(...sub(roamPoints[best].eye,camera.eye))?i:best,0);}
const viewAnchors=[[-.65,-1.85,1.35],[.55,-1.80,1.45],[-.85,-1.65,1.30],[-1.65,-1.40,1.35],[-4.0,.05,1.4],[.42,-1.55,1.42],[-1.40,-1.55,1.38],[-4.05,.12,1.45],[-4.45,-.50,1.55],[-3.20,.22,1.45],[.1,-.65,1.45],[-1.98,-.04,1.1],[-1.4,-.62,1.15]];
function aimAt(eye,target){const d=sub(target,eye);return {yaw:Math.atan2(-d[0],-d[1]),pitch:clamp(Math.atan2(d[2],Math.hypot(d[0],d[1])),-.32,.30)};}
function randomPose(i){
  const p=roamPoints[i];
  const jitter=i>=7?[.045,.045,.045]:[.19,.16,.10];const eye=p.eye.map((v,i)=>v+randomBetween(-1,1)*jitter[i]);const focus=viewAnchors[i].map((v,k)=>v+randomBetween(-1,1)*[.20,.10,.12][k]);return {eye,...aimAt(eye,focus),focus,fov:randomBetween(55,61)};
}
function hermite(a,b,va,vb,t){const t2=t*t,t3=t2*t;return (2*t3-3*t2+1)*a+(t3-2*t2+t)*va+(-2*t3+3*t2)*b+(t3-t2)*vb;}
// A connected physical route; the kitchen is entered via its actual jamb, not through a wall.
const roamGraph=[[1,2,5,11],[0,2,3],[0,1,3,6],[1,2,4],[3,5,7],[0,4,6,7],[2,5,10,12],[4,5,8],[7,9],[8],[6],[0,12],[6,11]];
// Side rooms are only entered while the image is already strongly transformed.
const sideRoom=i=>i>=7&&i<=10;
let sideRoomCover=0;
function roomEntryReady(){return !introActive&&openingAge>28&&((visual?.shape||0)>.50||[4,5,9,10,13,14,16,17,18,19,21,22,23,34,36,37,40].some(k=>fxWeights[k]>.52));}
function roomRouteAllowed(from,to){return !sideRoom(to)||sideRoom(from)||roomEntryReady();}
function sideRoomLeg(){return !!roam.leg&&(sideRoom(roam.index)||sideRoom(roam.leg.next));}
function routeNext(index,previous){const options=(roamGraph[index]||[0]).filter(i=>roomRouteAllowed(index,i));const weights=options.map(i=>(i===previous&&options.length>1?.07:1)*(sideRoom(i)?1.8:i>=11?.75:1)/(1+roam.visits[i]*.32));let pick=Math.random()*weights.reduce((a,b)=>a+b,0);return options[weights.findIndex(w=>(pick-=w)<0)]??options[0];}
function beginRoam(now,rejoin=false){
  const prior=rejoin?null:roam.leg;const from=prior?prior.to:{eye:camera.eye.slice(),yaw:camera.yaw,pitch:camera.pitch,fov:camera.fov};
  if(rejoin){roam.index=nearestWaypoint();roam.previous=-1;}
  const firstRejoin=rejoin;const next=firstRejoin&&Math.hypot(...sub(roamPoints[roam.index].eye,from.eye))>.40?roam.index:prior&&roomRouteAllowed(roam.index,prior.lookAhead)?prior.lookAhead:routeNext(roam.index,roam.previous),lookAhead=routeNext(next,roam.index);
  const to=randomPose(next);to.yaw=mixAngle(from.yaw,to.yaw,1);
  const fromFocus=prior?.to?.focus||[from.eye[0]-3*Math.sin(from.yaw)*Math.cos(from.pitch),from.eye[1]-3*Math.cos(from.yaw)*Math.cos(from.pitch),from.eye[2]+3*Math.sin(from.pitch)];
  const delta=sub(to.eye,from.eye),out=sub(roamPoints[lookAhead].eye,to.eye);
  const move=firstRejoin?clamp(Math.max(Math.hypot(...delta)/.16,Math.abs(to.yaw-from.yaw)/.16),8,22)*1000:clamp(Math.max(Math.hypot(...delta)/.20,Math.abs(to.yaw-from.yaw)/.18),7,18)*1000*(.94+.24*(1-direction.energy));
  const tangent=normalize(delta).map((v,i)=>v+normalize(out)[i]);const turnContinuity=Math.max(.20,Math.hypot(...tangent)/2);const dwell=!firstRejoin&&Math.random()<.27?2000+Math.random()*4500:0;const endVelocity=normalize(tangent).map(v=>v*.00013*turnContinuity*((next===7||next===8)?.45:1)*(dwell?0:1));
  const startVelocity=prior?prior.endVelocity:camera.velocity.map(v=>clamp(v,-.32,.32)/1000);const tight=next===7||next===8||roam.index===7||roam.index===8;
  const angular=['yaw','pitch','fov'];const endAngular=dwell>0?[0,0,0]:angular.map(k=>{const d=k==='yaw'?mixAngle(to[k],roamPoints[lookAhead][k],1)-to[k]:k==='fov'?0:roamPoints[lookAhead][k]-to[k];const a=(to[k]-from[k])/move,b=d/Math.max(12000,Math.hypot(...out)/.12*1000);return a*b>0?2*a*b/(a+b):0;});
  const startAngular=prior?prior.endAngular:[0,0,0];
  roam.leg={from,to,fromFocus,next,lookAhead,start:now,hold:dwell,move,startTangent:startVelocity.map(v=>v*move),endTangent:endVelocity.map(v=>v*move),endVelocity,startAngular,endAngular,rejoin,firstRejoin,scan:0,zoom:0};
}

function station(name){if(!test||testRun)return;introActive=false;
  const headStations={seat:{eye:headSeat,yaw:0,pitch:0},room:{eye:[C[0],C[1]-4.0,C[2]],yaw:Math.PI,pitch:0},door:{eye:[C[0]-3.8,C[1],C[2]],yaw:-Math.PI/2,pitch:0},back:{eye:[C[0],C[1]+4,C[2]],yaw:0,pitch:0},kitchen:{eye:[C[0]+3.8,C[1],C[2]],yaw:Math.PI/2,pitch:0},floor:{eye:[C[0],C[1]-2.8,C[2]-.8],yaw:Math.PI,pitch:.28}};const s=isHead()?headStations[name]:stations[name];if(isHead()&&name!=='seat')s.eye=s.eye.map((x,i)=>C[i]+(x-C[i])*Math.max(.22,sceneMix[2])+subjectPose.offset[i]); camera.station=name; orbitAnchor=null;orbitMix=0; camera.target=s.eye.slice(); transition={from:camera.eye.slice(),to:s.eye.slice(),start:performance.now(),duration:reduce?1:1800};
  camera.wantYaw=s.yaw; camera.wantPitch=s.pitch; camera.wantFov=60; lastManual=performance.now(); roam.leg=null;
  Object.keys(stations).forEach(n=>$(n).setAttribute('aria-pressed',String(n===name))); sortDirty=true;
}
Object.keys(stations).forEach(n=>$(n).onclick=()=>station(n)); $('seat').setAttribute('aria-pressed','true'); $('reset').onclick=()=>station('seat'); $('tour').onclick=()=>{$('autoMove').checked=true;lastManual=-Infinity; roam.leg=null; panel(null);};

let stunt=null,stuntRoll=0,stuntPitch=0,nextStunt=35+Math.random()*20,stuntSerial=0;
function updateStunt(dt,eligible){if(eligible&&!stunt&&openingAge>=nextStunt){const kind=Math.floor(Math.random()*3);stunt={kind,age:0,duration:randomBetween(22,30),sign:Math.random()<.5?-1:1};}if(!stunt||paused)return;if(manualMode||dragging||keys.size){stuntRoll=Math.atan2(Math.sin(stuntRoll),Math.cos(stuntRoll))*Math.exp(-dt*.85);stuntPitch=Math.atan2(Math.sin(stuntPitch),Math.cos(stuntPitch))*Math.exp(-dt*.85);if(Math.abs(stuntRoll)+Math.abs(stuntPitch)<.01){stunt=null;stuntRoll=stuntPitch=0;nextStunt=openingAge+30;}return;}stunt.age+=dt;const u=clamp(stunt.age/stunt.duration);const angle=stunt.sign*2*Math.PI*easeSine(u);stuntRoll=stunt.kind===1?0:angle;stuntPitch=stunt.kind===1?stunt.sign*.55*Math.sin(Math.PI*u)**2:0;if(stunt.kind===2)stuntRoll=stunt.sign*Math.PI*easeSine(u/.36)*(1-easeSine((u-.64)/.36));if(u>=1){stuntSerial++;stunt=null;stuntRoll=stuntPitch=0;nextStunt=openingAge+randomBetween(36,60);}}
function basis(){const y=camera.yaw,p=camera.pitch+stuntPitch,forward=[-Math.sin(y)*Math.cos(p),-Math.cos(y)*Math.cos(p),Math.sin(p)],right=[-Math.cos(y),Math.sin(y),0],up=cross(right,forward);const c=Math.cos(camera.roll+stuntRoll),s=Math.sin(camera.roll+stuntRoll);return {forward,right:right.map((v,i)=>v*c+up[i]*s),up:up.map((v,i)=>v*c-right[i]*s)};}
function cameraInputAllowed(){return test&&ready&&(!testRun||(!introActive&&!passage&&(!testState?.step?.passage||eyeRoomDone)));}
function stopAuto(){if(testRun)testCameraOverride=true;introActive=false;orbitAnchor=null;orbitMix=0;lastManual=performance.now();roam.leg=null;transition=null;camera.target=camera.eye.slice();camera.velocity=[0,0,0];cameraMotion.reset();camera.wantYaw=camera.yaw;camera.wantPitch=camera.pitch;camera.wantFov=camera.fov;}
cv.addEventListener('pointerdown',e=>{if(!cameraInputAllowed()) return; cv.focus({preventScroll:true}); pointers.set(e.pointerId,{x:e.clientX,y:e.clientY}); cv.setPointerCapture(e.pointerId); dragging=true; lastPinch=0; stopAuto(); camera.wantYaw=camera.yaw; camera.wantPitch=camera.pitch;});
cv.addEventListener('pointermove',e=>{
  const prev=pointers.get(e.pointerId); if(!prev) return; lastManual=performance.now(); pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size===2){const [a,b]=[...pointers.values()],d=Math.hypot(a.x-b.x,a.y-b.y); if(lastPinch>0) camera.wantFov=clamp(camera.wantFov*lastPinch/d,35,82); lastPinch=d;}
  else if(pointers.size===1){const sensitivity=.0028*camera.fov/60; camera.wantYaw-=(e.clientX-prev.x)*sensitivity; camera.wantPitch=clamp(camera.wantPitch+(e.clientY-prev.y)*sensitivity,-1.05,1.05);} sortDirty=true;
});
function pointerUp(e){pointers.delete(e.pointerId); dragging=pointers.size>0; lastPinch=0; lastManual=performance.now();}
['pointerup','pointercancel','lostpointercapture'].forEach(ev=>cv.addEventListener(ev,pointerUp));
cv.addEventListener('wheel',e=>{if(!cameraInputAllowed()) return; e.preventDefault(); const fov=camera.wantFov;stopAuto(); camera.wantFov=clamp(fov+e.deltaY*.037,20,82); sortDirty=true;},{passive:false});
const movementKeys=new Set(['w','a','s','d','q','e','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Shift']);
cv.addEventListener('keydown',e=>{
 const key=e.key.length===1?e.key.toLowerCase():e.key;
 if(!movementKeys.has(key)&&!['Home','+','-','='].includes(key))return;
 if(!cameraInputAllowed())return;e.preventDefault();
 if(!e.repeat&&!keys.size)stopAuto();lastManual=performance.now();
 if(key==='Home'){if(testRun)resetInspectionView();else station('seat');return;}
 if(key==='+'||key==='=')camera.wantFov=clamp(camera.wantFov-5,20,82);
 else if(key==='-')camera.wantFov=clamp(camera.wantFov+5,20,82);
 else keys.add(key);
 sortDirty=true;
});
window.addEventListener('keyup',e=>{if(keys.delete(e.key.length===1?e.key.toLowerCase():e.key))lastManual=performance.now();});cv.addEventListener('blur',()=>keys.clear());window.addEventListener('blur',()=>{keys.clear();pointers.clear();dragging=false;});
let lastRoamCheck=0,roamWatchEye=null,roamStallSeconds=0,roamRecoveries=0;
let lowViewSorts=0,viewRecoverUntil=0,lastSortWide=false,returningOrbit=false;
const safeRoomAim=[-.65,-1.10,1.45];
const autoView=()=>!testCameraOverride&&!manualMode&&!introActive&&!paused&&!reduce&&$('autoMove').checked&&!dragging&&!keys.size&&!transition&&performance.now()-lastManual>12000&&$('dissolveView').value==='auto';
function recoverView(now){roomArrivalPose=null;viewRecoverUntil=now+6500;roamRecoveries++;lowViewSorts=0;if(isHead()){headClock=0;headAngle=-Math.PI/2;const safe=headView(0,sceneKind,sceneMix[2],artProfile.drive,subjectPose,geometry);const prop=objectFrame.slots.find(s=>s.solo&&s.opacity>.25);if(prop){safe.aim=prop.center.slice();safe.eye=[prop.center[0],prop.center[1]-Math.max(2.5,prop.size*2.7),prop.center[2]+.12*prop.size];}camera.target=safe.eye;const d=sub(safe.aim,camera.eye);camera.wantYaw=Math.atan2(-d[0],-d[1]);camera.wantPitch=clamp(Math.atan2(d[2],Math.hypot(d[0],d[1])),-.75,.75);sortDirty=true;return;}returningOrbit=true;orbitAnchor=null;orbitMix=0;roam.leg=null;nextStunt=Math.max(nextStunt,openingAge+12);sortDirty=true;}

function updateRoam(now,cameraClockDt){
 if(testCameraOverride||passage||isHead()||introActive||returningOrbit||paused||!$('autoMove').checked)return 0;
 if(roomArrivalPose){if(roomArrivalPose.remaining>0){camera.target=roomArrivalPose.eye.slice();camera.wantYaw=roomArrivalPose.yaw;camera.wantPitch=roomArrivalPose.pitch;camera.wantFov=roomArrivalPose.fov;roomArrivalPose.remaining=Math.max(0,roomArrivalPose.remaining-cameraClockDt);return 0;}roomArrivalPose=null;roam.leg=null;}
 if(now<autoResumeAt||now<viewRecoverUntil)return 0;
  if(!ready||paused||reduce||!$('autoMove').checked||dragging||keys.size||transition||now-lastManual<12000){if(dragging||keys.size) lastManual=now;return 0;}
  // Keep the interior trajectory advancing even while the exterior camera is blended in.
  if(!roam.leg) beginRoam(now,true);
  if(now-lastRoamCheck>=1000){const elapsed=Math.min(2,(now-lastRoamCheck)/1000);lastRoamCheck=now;const distance=roamWatchEye?Math.hypot(...sub(camera.eye,roamWatchEye)):1;roamWatchEye=camera.eye.slice();const normal=orbitMix<.04&&!stunt;roamStallSeconds=normal&&distance<.014&&Math.hypot(...sub(camera.target,camera.eye))>.22&&Math.hypot(...(roam.leg?.pathVelocity||[0,0,0]))>.045?roamStallSeconds+elapsed:0;if(normal&&roamStallSeconds>=5){roamStallSeconds=0;roamRecoveries++;beginRoam(now,true);}}

  let l=roam.leg, t=now-l.start;
  if(t>=l.move+l.hold){roam.previous=roam.index;roam.index=l.next;roam.visits[l.next]++;const over=t-l.move-l.hold;const lag=Math.hypot(...sub(camera.eye,l.to.eye));beginRoam(lag>.65?now:now-over,lag>.65);l=roam.leg;t=lag>.65?0:over;}
  if(t<l.move){
    const u=clamp(t/l.move,0,1), e=u;
    const h00=2*e**3-3*e**2+1,h10=e**3-2*e**2+e,h01=-2*e**3+3*e**2,h11=e**3-e**2;camera.target=l.from.eye.map((v,i)=>h00*v+h10*l.startTangent[i]+h01*l.to.eye[i]+h11*l.endTangent[i]);l.pathVelocity=l.from.eye.map((v,i)=>((6*e*e-6*e)*v+(3*e*e-4*e+1)*l.startTangent[i]+(-6*e*e+6*e)*l.to.eye[i]+(3*e*e-2*e)*l.endTangent[i])*1000/l.move);if(l.rejoin&&openingAge<48&&roam.index===0){const arch=16*e*e*(1-e)*(1-e),slope=32*e*(1-e)*(1-2*e)*1000/l.move;camera.target[2]+=.085*arch;l.pathVelocity[2]+=.085*slope;camera.target[1]-=.045*arch;l.pathVelocity[1]-=.045*slope;}
    const focus=mix3(l.fromFocus,l.to.focus,easeSine(e));focus[2]+=.045*Math.sin(Math.PI*e)*Math.sin(l.next*2.3);const aim=aimAt(camera.eye,focus);const pathYaw=hermite(l.from.yaw,l.to.yaw,l.startAngular[0]*l.move,l.endAngular[0]*l.move,e);const pathPitch=hermite(l.from.pitch,l.to.pitch,l.startAngular[1]*l.move,l.endAngular[1]*l.move,e);const gaze=l.rejoin?.83*easeSine(e/.40):.83;camera.wantYaw=mixAngle(pathYaw,aim.yaw,gaze);camera.wantPitch=mix(pathPitch,aim.pitch,gaze);
    const phraseZoom=(!manualMode&&$('autoPhases').checked)?1.2*(.5+.5*Math.sin(phase*.025)):0;
    camera.wantFov=clamp(hermite(l.from.fov,l.to.fov,l.startAngular[2]*l.move,l.endAngular[2]*l.move,e)-phraseZoom*(manualMode?1:openingBuild())*(l.rejoin?easeSine(e/.25):1),42,68);
    return .18*Math.sin(Math.PI*e)**2;
  }
  if(l){camera.target=l.to.eye.slice();l.pathVelocity=[0,0,0];}
  return 0;
}

function fail(error){ if(failed)return;failed=true;sortHandoff.clear();try{rootDirectional?.dispose();rootDirectional=null;}catch{}try{festival?.leave();materials?.retire?.(masterPlan);materials?.hide();}catch{}if(graphicsFallbackError(error))compatiblePlayer();sceneEpoch++;window.roomMusic?.haltForRenderer?.();clearTimeout(geometryWatchdog);geometryWatchdog=0;worker?.terminate();worker=null;sortPending=false;sortDiscard=false;sortRestarting=false;sortSnapshot=null;sortSeq++;ready=false;sceneLoading=false;if(probeFence){if(gl&&!gl.isContextLost())gl.deleteSync(probeFence);probeFence=null;} console.error(error); $('loadText').textContent=String(error.message||error); $('loading').hidden=false;$('retry').hidden=false; $('progress').hidden=true;const f=$('fallback');if(!solo){f.src='assets/safe1-fallback.svg';f.hidden=false;}cv.hidden=true; }
let pendingResize=false,publicRenderProfile=null;
// Last submitted guided-particle pixels only, not a resident geometry ticket.
let particleResizeFrame=null;
function particleResizeOwner(){return {run:testRun,step:testState?.step,epoch:sceneEpoch,load:activeLoad};}

function resize(immediate=false){if(failed||gl?.isContextLost())return;if(ready&&immediate!==true){pendingResize=true;frameDirty=true;return;}pendingResize=false; const [w,h]=renderSize(innerWidth,innerHeight,devicePixelRatio,resScale,rootRenderCap(publicRenderProfile,gl?gl.getParameter(gl.MAX_TEXTURE_SIZE):1600));if(cv.width===w&&cv.height===h&&sceneTarget)return;
 const oldFrame=particleResizeFrame,hold=ready&&gl&&particleResizeMatch(oldFrame,particleResizeOwner(),cv.width,cv.height)?captureParticleBackbuffer(gl,cv.width,cv.height):null;
 particleResizeFrame=null;
 try{retireSort();cv.width=w;cv.height=h;cv.style.width=innerWidth+'px';cv.style.height=innerHeight+'px';if(gl){gl.viewport(0,0,cv.width,cv.height);if(postProgram)allocateTargets();}}
 finally{if(hold&&restoreParticleBackbuffer(gl,hold,cv.width,cv.height))particleResizeFrame={...oldFrame,width:cv.width,height:cv.height};}
 frameDirty=true; }
let roomSourceLayers=[],roomSourceCount=0,lastLayerReport=null,lastLayerMetricsAt=-Infinity;
let qualityBudget=480000,activeReportMs=0,headPointBudget=1200000,roomPointBudget=1200000,usingRoomBudget=false;
function syncSceneBudget(){
 const room=sceneMix[1]>.02;
 if(room===usingRoomBudget)return;
 qualityGovernor.reset();
 if(usingRoomBudget)roomPointBudget=budget;else headPointBudget=budget;
 usingRoomBudget=room;budget=room?roomPointBudget:headPointBudget;sortDirty=true;
}const qualityGovernor=createQualityGovernor();const fixedBudget=test&&params.has('budget');
function quality(){publicRenderProfile=rootRenderProfile({windows:windowsDesktop,mac:macbook,mode:$('renderLoad')?.value,eligible:!solo&&(!test||params.get('test')==='')});qualityGovernor.reset();qualityBudget=publicRenderProfile?.ceiling??1200000;budget=qualityBudget;resScale=publicRenderProfile?.scale??.63;if(test&&params.has('budget')){budget=clamp(Number(params.get('budget'))||1200000,90000,1200000);qualityBudget=budget;}headPointBudget=roomPointBudget=budget;usingRoomBudget=sceneMix[1]>.02;resize();sortDirty=true;frameDirty=true;if($('renderLoadInfo')&&publicRenderProfile)$('renderLoadInfo').textContent=publicRenderProfile.mode==='reduced'?'Smaller buffers and a lower point limit. Actual speed depends on your device.':'Adapts to your device.';}
if($('renderLoad')&&!solo){$('renderLoad').value=renderLoadMode(params);$('renderLoad').onchange=()=>{history.replaceState(null,'',setRenderLoadMode($('renderLoad').value));quality();};}
 ['darkness','recolor','glitchAmount'].forEach(k=>$(k).oninput=()=>{$(k+'Out').value=$(k).value;frameDirty=true;});['roomPalette','dissolveView'].forEach(k=>$(k).onchange=()=>{frameDirty=true;sortDirty=true;}); $('glitchStyle').onchange=()=>{frameDirty=true;};['colorDrift', 'grainLayer', 'motionLayer', 'cameraDrift', 'cameraRoll', 'fxLayer0', 'fxLayer1', 'fxLayer2', 'fxLayer3', 'pixelLayer', 'foldLayer', 'registerLayer', 'ditherLayer', 'asciiLayer', 'warpLayer', 'fxLayer10', 'fxLayer11', 'fxLayer12', 'fxLayer13', 'fractalLayer', 'materialLayer', 'fxLayer16', 'fxLayer17', 'fxLayer18', 'fxLayer19', 'fxLayer20', 'fxLayer21', 'fxLayer22', 'fxLayer23', 'linewarpLayer', 'posterizeLayer', 'blurLayer', 'halftoneLayer', 'noiseDitherLayer', 'bloomLayer', 'contourLayer', 'sharpenLayer', 'vhsLayer', 'scanlineLayer', 'kaleidoLayer', 'embossLayer', 'displaceLayer', 'mosaicLayer', 'solarizeLayer', 'duotoneLayer', 'lensLayer', 'chromaticLayer', 'motionBlurLayer'].forEach(id=>$(id).oninput=()=>{$(id+'Out').value=$(id).value;frameDirty=true;});window.addEventListener('roompalette',()=>{frameDirty=true;});window.addEventListener('roomtrack',()=>{frameDirty=true;}); window.addEventListener('resize',()=>resize()); ['captured','backing','exterior','clean','sh','lighting','trails','gentle'].forEach(k=>$(k).onchange=()=>{sortDirty=true; frameDirty=true;});


for(const id of ['foldZoom','foldDepth','foldSymmetry','glyphSize','glyphMemory','sortLength','sortThreshold','moshHold','moshSmear','moshDecay','blurRadius'])$(id).oninput=()=>{$(id+'Out').value=$(id).value;frameDirty=true;};
for(const id of ['glyphPaper','glyphSet','glyphEdge','ditherMode','sortAxis','sortOrder','sortMetric','blurOrder'])$(id).onchange=()=>{frameDirty=true;if(id==='glyphSet'||id==='glyphEdge'){effects?.reset();historyValid=false;}};
const paletteTransition=createPaletteTransition(7.5);let paletteTime=0,backgroundExposure=null;function paletteNow(sec,boost=.78){
 const overrides={amber:[[222,146,64],[157,83,38],[238,217,180]],blue:[[65,120,218],[85,160,204],[205,219,231]],rose:[[190,68,113],[118,66,132],[227,193,207]],green:[[70,158,119],[45,106,94],[203,221,191]],silver:[[175,191,211],[127,148,174],[229,230,226]],natural:[[238,238,238],[238,238,238],[238,238,238]]};
 const selected=$('roomPalette').value, curated=selected==='auto';
 const chapter=visual?.colors||chapters[0].colors;
 const chosen=curated?wadaRoles.colors:selected==='scene'?chapter:overrides[selected]||chapter;
 const now=performance.now(),dt=clamp((now-paletteTime)/1000,0,.12);paletteTime=now;
 const background=[0,0,0];const result=paletteTransition.update([...chosen,background].map(c=>c.map(v=>Math.round(v))),dt,selected==='scene');
 const amount=manualMode?1:openingColor();const paletteState=result.colors.slice(0,3).map(c=>curated?mix3([238,238,238],c,amount):c);
 const graded=curated&&!manualMode&&!paused&&!reduce&&$('autoPhases').checked?swellPalette(paletteState,intent).map((c,i)=>mix3(paletteState[i],c,masterGain('color'))):paletteState;
 const [a,b,c]=graded.map(v=>v.map(x=>x/255));
 const exposure=curated?(.045+.22*easeSine((visual?.shape||0)*1.25)*(.6+.4*Math.sin(sec*.04)**2)):.055;
 const bgBase=[0,0,0];
 window.roomMusic?.setVisualPalette?.([...graded,bgBase],(curated?'Wada '+(wadaIndex+1):selected)+(result.progress<1?' · blending '+Math.round(result.progress*100)+'%':''));
 return {tintA:a,tintB:b,tintC:c,bg:bgBase.map(x=>x/255),strength:boost};
}
let idUploadBuffers=[],idUploadIndex=0,idCapacity=[0,0];
// Density belongs to the uploaded ID list, not the next requested sort.
let presentedObjectSamples={counts:[],groups:[]};
function uploadIds(list){
 if(!(list instanceof Uint32Array)||!list.length||gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('Unsafe upload state');
 if(!idUploadBuffers.length)idUploadBuffers=[idBuffer,gl.createBuffer()];
 const next=1-idUploadIndex,target=idUploadBuffers[next];
 if(!target||target===idBuffer)throw Error('Missing inactive buffer');
 try{
  gl.bindBuffer(gl.ARRAY_BUFFER,target);
  if(list.byteLength>idCapacity[next]){
   const capacity=Math.ceil(list.byteLength/262144)*262144;
   gl.bufferData(gl.ARRAY_BUFFER,capacity,gl.DYNAMIC_DRAW);
   if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('Index allocation failed');
   idCapacity[next]=capacity;
  }
  gl.bufferSubData(gl.ARRAY_BUFFER,0,list);
  if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('Index upload failed');
 }catch(error){idCapacity[next]=0;gl.bindBuffer(gl.ARRAY_BUFFER,idBuffer);throw error;}
 idBuffer=target;idUploadIndex=next;
}
function rawAmount(){if(sceneMix[1]>.003&&(roomArrivalHold>0||passage||sceneState.changing||sceneKind==='interior'))return 0;return Math.max(ease((orbitMix-.10)/.60),visual?.raw||0);}
function arrivalRepairGate(){return passage||roomArrivalHold>0?1:reduce||manualMode||!musicStarted?1:introActive?easeSine((introTime-8.6)/3.4):1;}
function repairTarget(){return arrivalRepairGate()*(1-.42*ease(((geometry?.roomShape||0)-.87)/.13));}
function repairAmount(){return (passage||roomArrivalHold>0||sceneState.changing||sceneKind==='interior')&&sceneMix[1]>.003?1:introActive?Math.min(repairSmooth,arrivalRepairGate()):repairSmooth;}
let renderedDarkness=.86;
function darknessTarget(){
 const baseline=Number($('darkness').value)/100;
 if(manualMode)return baseline;if(openingAge<40||nonHeadOpening()&&nonHeadOpeningAge()<14)return mix(.86,baseline,openingColor());
 const stain=visual?.arch?.[1]||0;
 const cue=ease((stain-.60)/.35)*scoreEnvelope(scoreProgress,.12,.92);const lightArc=scoreEnvelope(scoreProgress,.12,.94)*Math.max(0,(visual?.light||0)-.35)*(.45+.25*sceneVariation.light);return clamp(baseline*(1-Math.max(.52*cue,lightArc))+.19*artProfile.darkness-.08*Math.max(0,artProfile.direction)+.20*(.5-intent.light),0,1);
}
function roomDarkness(){return masterAuto&&!testRun?renderedDarkness*(1-.35*sceneMix[1]):renderedDarkness;}
function isolateAmount(){return 0;}
let glitchEnvelope=0,glitchClock=0,glitchUntil=0,glitchStart=0,nextGlitch=12,glitchStrength=0,glitchMode=0;
let lightTargets=[0,1,0,0],lightMix=[0,1,0,0],lightCue=0,lightContrast=0;
let accentLayer=null,accentPrevious=null,accentNext=0;const strongFx=[3,5,8,9,10,12,13,14,16,17,18,19,21,22,23,25,34,36,37,38,39,40];const mildFx=new Set([0,1,2,6,7,15,24,28,29,30,31,32,33,41,42]);
function evolvingAccent(t,strength){if(!accentLayer||(t>=accentNext&&(!!musicStory.major||t>accentNext+15))){accentPrevious=accentLayer;const choices=strongFx.filter(k=>k!==accentLayer?.k&&!fxRecipe.includes(k));const pool=choices.length?choices:strongFx;const weights=pool.map(k=>compatibility(k,fxRecipe)/(1+effectUsage[k]*.35)*(k===8?(t-effectLastUsed[8]<135?.01:.13):1));let pick=Math.random()*weights.reduce((a,b)=>a+b,0);const k=pool[weights.findIndex(w=>(pick-=w)<0)]??pool[0];const profile=effectProfiles[k];accentLayer={k,start:t,phase:Math.random()*6.283,level:randomBetween(.50,.86)};effectLastUsed[k]=t;accentNext=t+randomBetween(Math.max(22,profile.holdMin),Math.max(42,profile.holdMax));}const u=easeSine((t-accentLayer.start)/effectProfiles[accentLayer.k].attack);const level=a=>strength*a.level*(.70+.30*Math.sin(t*6.283/effectProfiles[a.k].period+a.phase));if(accentPrevious){fxTargets[accentPrevious.k]=Math.max(fxTargets[accentPrevious.k],level(accentPrevious)*(1-u));if(u>=1)accentPrevious=null;}fxTargets[accentLayer.k]=Math.max(fxTargets[accentLayer.k],level(accentLayer)*u);}
let autoLayerCount=2;let previousRecipe=-1,fxSeed=Math.random()*100,fxSeedTarget=fxSeed,foldSeed=fxSeed;
const repertoire=createEffectRepertoire();
let feature=null,postReceipt=null;
function observeFeature(){
 if(feature&&postReceipt&&frameCurrent()&&(materials?.coverage??0)<.10&&opticalPhrasing.active(feature.lead))
  repertoire.present(postReceipt.weight,postReceipt.passes);
 postReceipt=null;
}
const fxTransition=createEffectTransition(),effectBalance=createEffectBalance(),opticalPhrasing=createOpticalPhrasing(),protectedOpticalHandoff=createProtectedOpticalHandoff(opticalPhrasing,effectProfiles);let opticalSerial=-1;let audibleAccent=[0,0,0],accentAssignment=[9,6,7],accentScore=-1,accentMix=new Float64Array(43);let fxWeights=new Float32Array(43),fxTargets=new Float32Array(43),fxRecipe=[],musicArc=0,musicLong=0,musicContrast=0,glitchColorDrift=0;
const fxValue=id=>Number($(id).value)/100;
let bassIllumination=0,beatAccent=0,anticipationCue=0,lastMappingReport=-Infinity;let visualPulse=[0,0,0],dynamicLift=0,timbreLift=0,timbreBand=-1;let audioFrame={b:[0,0,0,0],r:[0,0,0,0],g:null,section:null},lightAudio=[0,0,0,0],musicPresence=0,phraseEnergy=0,phraseContrast=0,lastPhraseBeat=-1;
let alignmentCueFloor=null;
function visualEvents(music,enabled){
 // Every discontinuity starts a fresh semantic event window. Keep future
 // confirmed analysis eligible, but do not replay events at/before the
 // new audible anchor on a seek, source/track change or sync adjustment.
 if(audibleFrame?.jump)alignmentCueFloor=Number.isFinite(audibleFrame.time)?audibleFrame.time:null;
 if(!enabled)return [];
 const events=music?.events||[];
 return alignmentCueFloor===null?events:events.filter(e=>Number.isFinite(e.t)&&e.t>alignmentCueFloor);
}
function updateMusicArc(dt,clockLost=false){
 const music=clockLost?null:window.roomMusic,b=audibleFrame?.bands||music?.sample?.()||[0,0,0,0],r=audibleFrame?.rhythm||music?.rhythm||[0,0,0,0],g=audibleFrame?.grid||null;
 const active=(!testRun||testState?.step.scene==='auto')&&!!music&&['local','tab','mic','device'].includes(music.source)&&$('react').checked&&Number($('response').value)>0;
 const incomingTrack=music?.trackEvent;if(incomingTrack?.serial&&incomingTrack.serial!==seenTrackSerial){artDirector.reset();musicScore.reset();profileAt=-Infinity;lastMusicCue=lastPaletteCue=lastDynamicCue=sectionCueTime=previousCueClock=-Infinity;lastPulseBeat=-Infinity;}const secNow=music?.section||null;const e=active?clamp(.35*(.45*b[0]+.35*b[1]+.20*b[2])+.65*(secNow?.dynamic??0)):0;
 const eventTime=active?(audibleFrame?.time??0):openingAge,events=visualEvents(music,active);if(active!==profileActive||eventTime<profileAt||eventTime-profileAt>.5){if(active!==profileActive)artDirector.reset();profileActive=active;profileAt=eventTime;artProfile=artDirector.update(dt,{time:eventTime,section:active?(secNow||{}):{},model:active?music?.model:null,character:active?music?.musicalCharacter:null,forecast:active?music?.forecast||[]:[],past:active?music?.past||[]:[],futureModels:active?music?.futureModels||[]:[],events});}direction=director.update(dt,{time:eventTime,section:secNow||{},character:active?music?.musicalCharacter:null,cues:events,score:scoreSerial,active});responseMode=direction.role;previousResponseMode=direction.previousRole;responseMix=direction.roleMix;
 if(audibleFrame?.jump){lastSectionKey='';sectionPending=null;}if(audibleFrame?.jump||eventTime<lastEventClock-.1){lastPaletteCue=-Infinity;lastDynamicCue=-Infinity;previousCueClock=-Infinity;lastMusicCue=-Infinity;sectionCueTime=-Infinity;lastLayerTimes.fill(-Infinity);layerActivity.fill(0);layerEffect.fill(-1);}lastEventClock=eventTime;
 // Layer events are confirmed from several seconds of surrounding audio, not just loud transients.
 if(active)for(const ev of events){const slot=ev.band+(ev.type.startsWith('instrument-')?8:0);if(!Number.isInteger(slot)||slot<0||slot>=16||!(ev.type.startsWith('layer-')||ev.type.startsWith('instrument-'))||ev.t>eventTime+.035||ev.t<eventTime-.20||ev.t<=lastLayerTimes[slot]+.5)continue;lastLayerTimes[slot]=ev.t;lastTransitionReason=ev.type.replaceAll('-',' ')+(ev.instrument?' · '+ev.instrument:' · spectral band '+(ev.band+1));if(ev.type.endsWith('-in')){const instrument=ev.type.startsWith('instrument');const choices=instrument?([[9,36,24],[6,19,22],[30,39,25],[13,14,40],[5,24,41],[9,26,29],[21,34,37],[7,28,32]][ev.band]||[6,25]):ev.band<3?[9,36,24]:ev.band<6?[6,13,25]:[7,30,41];layerEffect[slot]=choices[Math.floor(Math.random()*choices.length)];layerActivity[slot]=ev.strength;}else layerActivity[slot]=0;}
 if(active&&!introActive&&!manualMode&&!paused){const dynamic=events.find(ev=>(ev.type==='rise'||ev.type==='fall')&&ev.strength>.50&&ev.t<=eventTime+.025&&ev.t>=eventTime-.20&&ev.t>lastDynamicCue+7);if(dynamic){lastDynamicCue=dynamic.t;musicalGain=dynamic.type==='rise'?dynamic.strength:-dynamic.strength;}}musicalGain*=Math.exp(-dt/5);
 if(!active)layerActivity.fill(0);else for(let i=0;i<layerActivity.length;i++){if(eventTime-lastLayerTimes[i]>25)layerActivity[i]*=Math.exp(-dt/8);if(layerActivity[i]<.002){layerActivity[i]=0;layerEffect[i]=-1;}}const upcoming=events.find(ev=>(ev.type==='section'||ev.type.startsWith('instrument-')||ev.type.startsWith('layer-')&&ev.strength>.76)&&ev.t>=eventTime&&ev.t<eventTime+5);anticipationCue=mix(anticipationCue,Math.max(upcoming?easeSine(1-(upcoming.t-eventTime)/5):0,direction.anticipation)*openingBuild(),1-Math.exp(-dt/1.5));
 visualPulse=visualPulse.map((v,i)=>{const a=active?clamp(Math.max(b[i]*.40,(r[i]||0)*1.35,(audibleFrame?.accent?.[i]||0)*1.35)):0;return mix(v,a,1-Math.exp(-dt/(a>v?.035:.20)));});
 const grid=g;musicStory=musicScore.update(dt,{time:eventTime,trackSerial:active?music?.trackEvent?.serial??null:null,bands:active?(audibleFrame?.rawBands||music?.rawVisualBands||b):[0,0,0,0],onsets:active?(audibleFrame?.accent||music?.transients||r):[0,0,0],grid,section:secNow||{},model:active?music?.model:null,character:active?music?.musicalCharacter:null,events,profile:artProfile,gain:active?fxValue("response"):0,active,reanchor:!!audibleFrame?.jump,spatialReady:celestial.amount<.002&&ready&&performance.now()>=autoResumeAt&&performance.now()>=viewRecoverUntil&&!dragging&&!keys.size&&!transition&&performance.now()-lastManual>12000&&!paused&&!reduce&&!manualMode&&!introActive&&!protectedArrival()&&!passage&&!stunt&&!sceneState.changing&&sceneState.mode==='auto'&&sceneKind==='head'&&ensemble.strength<.06&&geometry.mode==='still'&&geometry.headShape<.07&&headClock>4&&$('autoMove').checked&&(!testState||testState.step.scene==='auto')});intent=choreography.update(dt,{time:eventTime,serial:active?music?.trackEvent?.serial??null:null,trackKey:music?.trackEvent?.key||trackThemeKey,motif:secNow?.motifId??secNow?.id??null,profile:artProfile,story:musicStory,section:secNow||{},events,active,reanchor:!!audibleFrame?.jump,enabled:!paused&&!reduce&&!manualMode});
 const paletteCue=paletteClock.update(dt,{enabled:!manualMode&&!paused&&!reduce&&$('autoPhases').checked&&$('roomPalette').value==='auto'&&(!testRun||testState?.step.scene==='auto'),allowed:!passage&&!sceneState.changing&&!introActive&&(!nonHeadOpening()||nonHeadOpeningAge()>=14)&&masterPermission('allowPalette'),time:active?eventTime:null,track:active?(music?.trackEvent?.serial??trackThemeKey):null,events,profile:artProfile,grid,reanchor:!!audibleFrame?.jump});
 if(paletteCue){wadaIndex=choosePalette(nextWada,paletteCue.profile);wadaRoles=gradeRoles(wadaIndex,paletteCue.profile);lastPaletteChangeAge=openingAge;lastTransitionReason='palette · '+paletteCue.reason;}
 const pulse=grid?.confidence>=.45&&!grid.held&&Number.isFinite(grid.phase)?Math.exp(-grid.phase*grid.period/.135):0;
 const status=grid?`${Math.round(grid.bpm)} BPM · ${grid.meter?'beat '+grid.beatInBar+' of '+grid.meter:'meter uncertain'}${grid.held?' · held':''}${grid.native?' · native':''}`:'Beat: acquiring';
 if(!$('musicPanel').hidden){if(lastBeatIndicator!==status){$('beatStatus').textContent=status;lastBeatIndicator=status;}const lamp=String(pulse>.32);if($('beatLamp').dataset.active!==lamp)$('beatLamp').dataset.active=lamp;}
 if(!$('musicPanel').hidden&&(eventTime-lastMappingReport>=.20||eventTime<lastMappingReport||!active)){const mappingText=active?"Visual response: "+musicStory.role+(intent.cue?" · "+intent.cue:"")+" · "+(artProfile.mechanical>.30?'mechanical':artProfile.atmospheric>.30?'atmospheric':artProfile.acoustic>.30?'acoustic':'hybrid')+" · tension "+Math.round(artProfile.tension*100)+"% · direction "+(artProfile.direction>.09?'building':artProfile.direction<-.09?'receding':'sustained')+" · impact "+(musicStory.impact>.12?musicStory.impactLane:"none")+" · rhythm "+Math.round(Math.max(musicStory.space,musicStory.color,musicStory.register)*100)+"% · voice "+Math.round(musicStory.voice*100)+"%":"Visual response: off / waiting";lastMappingReport=eventTime;const label=mappingText+" · "+sceneLabels[sceneKind];if($('debugMapping').textContent!==label)$('debugMapping').textContent=label;}
 const cueText='Last major cue: '+lastTransitionReason+(masterAuto?' · director: '+(masterPlan?(masterPlan.subject||sceneKind)+' / '+masterPlan.family+' / '+masterPlan.cue:'settling / rest'):'')+' · palette '+paletteClock.diagnostics().reason+(paletteClock.diagnostics().pending?' (queued '+paletteClock.diagnostics().pending+')':'');if($('debugCue').textContent!==cueText)$('debugCue').textContent=cueText;
 const measured=Math.max(musicStory.accent[0]||0,.85*(musicStory.accent[1]||0),.55*(musicStory.accent[2]||0));const beatTarget=active&&!paused&&!reduce&&!introActive?clamp(Math.max(musicStory.beat*.78,measured*.86,visualPulse[0]*.92,visualPulse[1]*.70)*fxValue("response")*(.70+.30*openingBuild())):0;beatAccent=active&&!audibleFrame?.jump&&!paused&&!reduce&&!introActive?Math.max(beatTarget,beatAccent*Math.exp(-dt/.115)):0;musicPresence=mix(musicPresence,active?1:0,1-Math.exp(-dt/.45));
 musicArc=mix(musicArc,clamp(.65*e+.35*direction.energy+musicalGain*.12),1-Math.exp(-dt/(e>musicArc?.75:2.4)));musicLong=mix(musicLong,e,1-Math.exp(-dt/12));
 musicContrast=mix(musicContrast,active?clamp(.35+(musicArc-musicLong)*3.2,0,1):0,1-Math.exp(-dt/1.4));
 lightAudio=lightAudio.map((v,i)=>{const target=active?(i<3?clamp(b[i]*(.62+.42*artProfile.drive)+visualPulse[i]*.16):artProfile.drive):0;const hit=active&&!audibleFrame?.jump&&!paused&&!reduce&&!introActive&&i<3?clamp((audibleFrame?.accent?.[i]||0)*fxValue("response")):0;return Math.max(mix(v,target,1-Math.exp(-dt/(target>v?.08:.32))),clamp(target+.62*hit)*Math.min(1,hit*3));});
 if(!active){lastPhraseBeat=-1;phraseEnergy=mix(phraseEnergy,0,1-Math.exp(-dt/2));phraseContrast=mix(phraseContrast,0,1-Math.exp(-dt/2));}
 else if(g?.confidence>.58&&!g.held&&g.meter>0&&g.meterConfidence>=.55){if(g.beat!==lastPhraseBeat&&g.beatInBar===1){phraseContrast=clamp(.5+(musicArc-phraseEnergy)*2.5,0,1);phraseEnergy=mix(phraseEnergy,musicArc,.45);}lastPhraseBeat=g.beat;}
 else {phraseEnergy=mix(phraseEnergy,musicArc,1-Math.exp(-dt/3));phraseContrast=mix(phraseContrast,musicContrast,1-Math.exp(-dt/2));lastPhraseBeat=-1;}
 const trackEvent=music?.trackEvent;if(trackEvent?.serial&&trackEvent.serial!==seenTrackSerial){seenTrackSerial=trackEvent.serial;trackThemeKey=trackEvent.key;lastSectionKey='';sectionPending=null;trackPending=active?trackEvent:null;lastPhraseBeat=-1;layerActivity.fill(0);layerEffect.fill(-1);lastLayerTimes.fill(-Infinity);}if(!['local','tab','mic','device'].includes(music?.source))trackPending=null;const section=music?.section||null;if(section?.serial===0&&lastSectionKey){lastSectionKey='';sectionPending=null;}grooveBlend=mix(grooveBlend,active?(section?.lock||0):0,1-Math.exp(-dt/1.6));dynamicLift=mix(dynamicLift,active?(section?.rise||0)*fxValue('response'):0,1-Math.exp(-dt/(active&&(section?.rise||0)>dynamicLift?.35:2.5)));timbreLift=mix(timbreLift,active?(section?.texture||0)*fxValue('response'):0,1-Math.exp(-dt/1.4));if(active&&section?.textureBand>=0)timbreBand=section.textureBand;audioFrame={b:active?b:[0,0,0,0],r:active?r.slice():[0,0,0,0],g:active?g:null,section:active?section:null};return audioFrame;
}
function responseWeight(k){return director.weight(k);}
function protectedOpticalFrameInput(ticket,current,requested){return {active:!!passage,automatic:passage?.automatic===true,current,blocked:!!(introActive||paused||reduce||audibleFrame?.jump||subjectFx.active||sourceWaiting||failed||document.hidden||performance.now()<blankRecoveryUntil),id:passage?.id,epoch:sceneEpoch,generation,frameRoute:ticket?.route,frameEpoch:ticket?.epoch,frameGeneration:ticket?.generation,frame:passage?.frame,frameMs:Math.max(frameMean,gpuFrameMs),requested};}
function retireProtectedOpticalOutput(){fxTransition.reset();fxWeights.fill(0);accentMix.fill(0);historyValid=false;laneHistoryValid=false;effects?.reset();}
function glitchFrame(dt,transport){
 const {b,r,g}=audioFrame;if(!paused&&!introActive)glitchClock+=dt;lightCue-=dt;
 const inScore=$('autoPhases').checked&&!manualMode&&!paused&&!introActive;
 if(inScore){const base=scoreLights[phaseIndex], rise=scoreEnvelope(scoreProgress,.08,.98);lightTargets=base.map((v,i)=>clamp(v*(.30+.72*rise*(.55+sceneVariation.light*.65))+.42*lightAudio[i%3]+.16*musicStory.voice*(i===1?1:0)+.10*musicStory.harmony*(i===2?1:0)+.08*phraseEnergy+.18*dynamicLift+.46*(musicStory.impactLight||0)*(i===1?1:.35)+.08*(audioFrame.section?.tension||0)*musicPresence+.12*timbreLift*(timbreBand>=0&&Math.floor(timbreBand/4)===i%3?1:0),0,1.4));}
 else lightTargets=introActive?[0,1,0,0]:[.7,.7,.7,.6];
 if(!manualMode)lightTargets=lightTargets.map((v,i)=>mix(i===1?1:0,clamp(v*(.66+.66*intent.light)+.22*musicStory.light*(i===1?1:.35),0,1.4),openingColor()));
 lightMix=lightMix.map((v,i)=>slew(v,lightTargets[i],dt,lightTargets[i]>v&&(musicStory.impactLight||0)>.35?1.2:5.5,lightTargets[i]>v&&(musicStory.impactLight||0)>.35?.65:.18));
 const manual=$('glitchStyle').value!=='auto', amount=fxValue('glitchAmount'),soft=$('gentle').checked?.45:1;
 const accent=g?.confidence>.65&&!g.held&&g.meter>0&&g.meterConfidence>=.55&&g.beatInBar===1;
 const strength=amount*soft;
 const structureReady=introActive?0:1;
 const roomSettled=introActive?0:1;
 glitchColorDrift=fxValue('colorDrift')*soft*(.25+.35*musicArc+.35*b[2])*(inScore?.18+.82*scoreEnvelope(scoreProgress,.10,.96):1)*Math.max(structureReady,.18);
 // Discrete hash-driven variants stay stable while their layers are visible; continuous optical parameters can drift.
 if(!fxWeights.some(x=>x>.001)){fxSeed=fxSeedTarget;foldSeed=fxSeed;} // hashed grid parameters must not drift between discrete cells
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
   const exploratory=Math.random()<.40;const weights=recipes.map((r,i)=>{
     if(i===previousRecipe)return 0;const age=Math.min(...r.map(k=>glitchClock-effectLastUsed[k]));const cooldown=age<25?.12:age<55?.45:age<100?.75:1;const match=family.includes(r[0])?1:r[0]>=24?.92:.60;const recent=recipeRecent.reduce((v,x,j)=>Math.max(v,r.filter(k=>x.includes(k)).length/Math.max(r.length,x.length)*Math.pow(.86,recipeRecent.length-1-j)),0);const usage=r.reduce((v,k)=>v+effectUsage[k],0)/r.length;const grooveHeavy=r.some(k=>[10,11,16,17,20,22,23].includes(k));const calmBias=grooveHeavy?(.48+1.0*musicArc+.40*grooveBlend):1.1;
     const breakup=r.some(x=>[10,16,5,22,23].includes(x));
     const texty=r.includes(7)||r.includes(4)||r.includes(14)||r.includes(19);
     const asciiHeavy=r.includes(8);
     const intense=r.some(x=>x>=17||x===14||x===13||x===22||x===23);
     const heavy=intense?(.65+1.8*musicArc):1.55;
     const combo=1+.38*(r.length-1);
     const familyFit=r.every(x=>family.includes(x))?1:.55;
     const styleBase=(r.includes(4)?.62:(breakup?1.95:(texty?1.78:1.66)));
     const asciiPenalty=(r.includes(27)?.65:1)*(r.includes(8)?(glitchClock-effectLastUsed[8]<135?.015:.14):1);
     const eq=audioFrame.section?.eq||[];const bass=eq.slice(0,4).reduce((a,b)=>a+b,0)/4,mid=eq.slice(4,8).reduce((a,b)=>a+b,0)/4,high=eq.slice(8,12).reduce((a,b)=>a+b,0)/4;const affinity=r.some(k=>[9,12,13,14,34,36,40].includes(k))?1+.55*bass:r.some(k=>[6,20,30,31,41].includes(k))?1+.55*high:1+.35*mid;const affinity2=r.reduce((a,k)=>a+effectAffinity(k,artProfile),0)/r.length;return Math.max(.0005,recipeAffinity(r,artProfile)*affinity2*affinity*styleBase*combo*heavy*familyFit*asciiPenalty*match*Math.pow(1-recent*.92,2)/(1+usage*.65)*calmBias*cooldown)*(exploratory?.35:1)+(exploratory?.10:0);
   });
   let total=weights.reduce((a,b)=>a+b,0),choice=0;
   if(total>0){let pick=Math.random()*total;choice=weights.findIndex(v=>(pick-=v)<0);if(choice<0)choice=0;}
   previousRecipe=choice;scoreRecipe=cueId;fxRecipe=recipes[choice].slice();const densityRoll=Math.random();autoLayerCount=densityRoll<.30?1:densityRoll<.86?2:3;const candidates=Array.from({length:43},(_,k)=>({k,rank:effectUsage[k]+Math.random()})).filter(x=>!fxRecipe.includes(x.k)&&compatibility(x.k,fxRecipe)>=.70).sort((a,b)=>a.rank-b.rank).map(x=>x.k);fxRecipe=fxRecipe.concat(candidates).slice(0,autoLayerCount);recipeLead=-1;
   if(Math.random()<.76){recipeLead=effectRotation.choose(k=>effectAffinity(k,artProfile),family);fxRecipe=[recipeLead,...fxRecipe.filter(k=>k!==recipeLead)].slice(0,autoLayerCount);}
   recipeRecent.push(fxRecipe.slice());if(recipeRecent.length>8)recipeRecent.shift();for(const k of fxRecipe){effectUsage[k]++;effectLastUsed[k]=glitchClock;}for(let k=0;k<43;k++)effectUsage[k]*=.88;fxSeedTarget=randomBetween(0,100);glitchMode=fxRecipe[0];recipeLevels=fxRecipe.map((_,i)=>i===0?randomBetween(.72,1.0):randomBetween(.26,.78));recipeOffsets=fxRecipe.map(()=>randomBetween(0,Math.PI*2));
   glitchStrength=clamp(randomBetween(.72,.96)+.10*musicContrast,0,1);glitchStart=glitchClock;
  }
  if(family.length&&scoreRecipe===cueId){const env=.70+.30*Math.sin(Math.PI*clamp(scoreProgress));fxRecipe.forEach((v,i)=>{const profile=effectProfiles[v];const cycle=(scoreAge+recipeOffsets[i]*profile.period/6.283)/profile.period;const drift=.72+.28*Math.sin(cycle*6.283);const beat=.035*b[i%3]+.04*phraseContrast+.12*musicStory.accent[i%3]*grooveBlend;fxTargets[v]=clamp(strength*glitchStrength*env*recipeLevels[i]*(drift+beat),0,.98);});if(fxRecipe.includes(8))fxTargets[8]=Math.max(fxTargets[8],strength*glitchStrength*env*.62);if(fxRecipe.includes(17)){fxTargets[20]=Math.max(fxTargets[20],strength*glitchStrength*env*.78);fxTargets[22]=Math.max(fxTargets[22],strength*glitchStrength*env*.66);fxTargets[19]=Math.max(fxTargets[19],strength*glitchStrength*env*.58);}if(fxRecipe.includes(18)){fxTargets[23]=Math.max(fxTargets[23],strength*glitchStrength*env*.56);fxTargets[7]=Math.max(fxTargets[7],strength*glitchStrength*env*.28);}if(fxRecipe.includes(5)||fxRecipe.includes(13))fxTargets[12]=Math.max(fxTargets[12],strength*glitchStrength*env*.48);if(fxRecipe.some(v=>v>=17&&v<=23)){fxTargets[6]=Math.max(fxTargets[6],strength*glitchStrength*env*.42);fxTargets[15]=Math.max(fxTargets[15],strength*glitchStrength*env*.30);}if(fxRecipe.includes(22))fxTargets[14]=Math.max(fxTargets[14],strength*glitchStrength*env*.30);}
 }
 if(!manual&&strength>0&&inScore){
  const family=scoreFamilies[phaseIndex]||[];const base=scoreEnvelope(scoreProgress,.02,.98)*Math.max(roomSettled,.10);
  if(family.length){
    fxTargets[family[0]]=Math.max(fxTargets[family[0]],strength*(.12+.16*base)*(1-.18*(visual?.shape||0)+.14*musicArc));
    if(family.length>1)fxTargets[family[1]]=Math.max(fxTargets[family[1]],strength*(.10+.18*base)*(.7+.3*musicContrast));
    if(family.length>2)fxTargets[family[2]]=Math.max(fxTargets[family[2]],strength*(.06+.14*base)*smoothstep(.0,.22,scoreProgress));
  }
  const floors=fxRecipe.length?[[fxRecipe[0],.12]]:[];
  for(const [idx,baseAmt] of floors)fxTargets[idx]=Math.max(fxTargets[idx],strength*baseAmt*roomSettled*(.8+.4*musicContrast)); if(fxRecipe.includes(15))fxTargets[15]=Math.max(fxTargets[15],strength*scoreEnvelope(scoreProgress,.22,.91)*(.32+.35*musicArc));
 }
 if(inScore&&!manual&&outgoingFx){const u=easeSine(scoreAge/12);for(let i=0;i<43;i++)fxTargets[i]=mix(outgoingFx[i],fxTargets[i],u);if(u>=1)outgoingFx=null;}


 if(inScore&&!manual){const free=1-grooveBlend;fxTargets[9]=Math.max(fxTargets[9],strength*free*.14);fxTargets[12]=Math.max(fxTargets[12],strength*free*.11);fxTargets[13]=Math.max(fxTargets[13],strength*free*(fxRecipe.includes(13)?.34:.0));for(const k of [10,16,17,20,22,23,24,32])fxTargets[k]*=.68+.32*grooveBlend;if(audioFrame.section?.silence){for(const k of [4,10,11,16,17,18,20,22,23])fxTargets[k]*=.25;fxTargets[15]=Math.max(fxTargets[15],strength*.46);fxTargets[9]=Math.max(fxTargets[9],strength*.28);fxTargets[12]=Math.max(fxTargets[12],strength*.23);}fxTargets[8]*=.96;fxTargets[27]*=.36;}if(inScore&&!manual){if(strength>0){const handoff=outgoingFx?Math.sin(Math.PI*ease(scoreAge/9))**2:0;const bridge=strength*(.095+.10*handoff+.05*Math.sin(scoreAge*.07)**2);fxTargets[12]=Math.max(fxTargets[12],bridge);fxTargets[36]=Math.max(fxTargets[36],bridge*.86);fxTargets[25]=Math.max(fxTargets[25],bridge*.62);}}if(inScore&&!manual&&strength>0&&musicPresence>.15){const lift=dynamicLift*strength;for(const k of fxRecipe)fxTargets[k]=clamp(fxTargets[k]*(1+.62*lift),0,1);fxTargets[36]=Math.max(fxTargets[36],lift*.84);fxTargets[12]=Math.max(fxTargets[12],lift*.68);fxTargets[13]=Math.max(fxTargets[13],lift*.56);fxTargets[20]=Math.max(fxTargets[20],lift*.48);const text=timbreLift*strength;const family=timbreBand<4?[[9,.74],[36,.66],[12,.52]]:timbreBand<8?[[13,.72],[25,.62],[35,.40]]:[[6,.67],[30,.58],[41,.48]];for(const [k,w] of family)fxTargets[k]=Math.max(fxTargets[k],text*w);glitchColorDrift=Math.max(glitchColorDrift,lift*.12+text*.05);const detail=audioFrame.section||{},tension=clamp((detail.tension||0)+.26*(detail.anticipation||0)+.22*(detail.essentia?.dissonance||0)+.08*(detail.essentia?.inharmonicity||0))*strength*fxValue('response'),rough=clamp(detail.sharpness||0),width=clamp(detail.spread||0);for(const k of fxRecipe)fxTargets[k]=clamp(fxTargets[k]*(1+.25*tension),0,1);fxTargets[36]=Math.max(fxTargets[36],tension*(.18+.25*width));fxTargets[13]=Math.max(fxTargets[13],tension*.30*(1-rough));fxTargets[6]=Math.max(fxTargets[6],tension*.24*rough);glitchColorDrift=Math.max(glitchColorDrift,tension*.08);}
 if(inScore&&!manual){const retain=visual.arch?.[3]||0;for(const k of [3,4,5,8,10,11,13,14,16,17,18,19,20,21,22,23,34,37,38])fxTargets[k]*=1-.30*retain;}
 if(inScore&&!manual&&strength>0&&fxRecipe.length){const allowed=new Set(fxRecipe);for(let k=0;k<43;k++){if(!allowed.has(k))fxTargets[k]=outgoingFx?outgoingFx[k]*(1-easeSine(scoreAge/12)):0;}for(const [i,k] of fxRecipe.entries()){const floor=strength*(i===0?.36:autoLayerCount>8?.10:.19)*scoreEnvelope(scoreProgress,0,1);fxTargets[k]=Math.max(fxTargets[k],floor);}if(autoLayerCount>8){const atten=Math.sqrt(8/autoLayerCount);for(const k of fxRecipe.slice(1))fxTargets[k]*=atten;}const salience=fxRecipe.reduce((sum,k)=>sum+fxTargets[k]*effectProfiles[k].salience,0);if(accentLayer||salience<.48||fxRecipe.every(k=>mildFx.has(k))||autoLayerCount<=2)evolvingAccent(glitchClock,strength*(audioFrame.section?.silence?.65:1)); }
 if(inScore&&!manual&&strength>0&&musicPresence>.05){for(const {k,value} of intent.accentFx){const target=strength*value*(.42+.40*intent.drama)*(.55+.45*compatibility(k,fxRecipe));fxTargets[k]=Math.max(fxTargets[k],target);}}
 if(!manualMode&&!manual&&$('autoPhases').checked&&openingAge<openingEnd+6){
 const blend=easeSine((openingAge-openingEnd)/6), early=openingEffects(openingAge);
 for(let i=0;i<43;i++)fxTargets[i]=Math.max(fxTargets[i]*blend,strength*early[i]*(1-blend)*(introActive?(.70+.30*musicStory.energy):1));
 }

 
 for(const [i,id] of [[0, 'fxLayer0'], [1, 'fxLayer1'], [2, 'fxLayer2'], [3, 'fxLayer3'], [4, 'pixelLayer'], [5, 'foldLayer'], [6, 'registerLayer'], [7, 'ditherLayer'], [8, 'asciiLayer'], [9, 'warpLayer'], [10, 'fxLayer10'], [11, 'fxLayer11'], [12, 'fxLayer12'], [13, 'fxLayer13'], [14, 'fractalLayer'], [15, 'materialLayer'], [16, 'fxLayer16'], [17, 'fxLayer17'], [18, 'fxLayer18'], [19, 'fxLayer19'], [20, 'fxLayer20'], [21, 'fxLayer21'], [22, 'fxLayer22'], [23, 'fxLayer23'], [24, 'linewarpLayer'], [25, 'posterizeLayer'], [26, 'blurLayer'], [27, 'halftoneLayer'], [28, 'noiseDitherLayer'], [29, 'bloomLayer'], [30, 'contourLayer'], [31, 'sharpenLayer'], [32, 'vhsLayer'], [33, 'scanlineLayer'], [34, 'kaleidoLayer'], [35, 'embossLayer'], [36, 'displaceLayer'], [37, 'mosaicLayer'], [38, 'solarizeLayer'], [39, 'duotoneLayer'], [40, 'lensLayer'], [41, 'chromaticLayer'], [42, 'motionBlurLayer']])fxTargets[i]=Math.max(fxTargets[i],fxValue(id)*soft);

 if(!manual&&!manualMode&&musicPresence>.05){for(let k=0;k<43;k++)if(fxTargets[k]>.01)fxTargets[k]*=clamp(.55+.82*musicArc+.30*(musicStory.lift||0)-.22*(musicStory.withdraw||0),.28,1.45);
 const layerCandidates=layerEffect.map((k,i)=>({k,v:layerActivity[i]})).filter(x=>x.k>=0&&x.v>0).sort((a,b)=>(fxTargets[b.k]>.05?1:0)-(fxTargets[a.k]>.05?1:0)||b.v-a.v);const chosen=layerCandidates[0];if(chosen&&(fxTargets[chosen.k]>.05||Math.max(frameMean,gpuFrameMs)<36))fxTargets[chosen.k]=Math.max(fxTargets[chosen.k],strength*chosen.v*.40*fxValue('response'));
 // Anticipation modulates an existing distortion rather than opening another shader path.
 if(fxTargets[36]>.02)fxTargets[36]=Math.max(fxTargets[36],anticipationCue*strength*.28);glitchColorDrift=clamp(glitchColorDrift+.020*visualPulse[2]*strength); }
 if(!manualMode&&!manual){
   // Avoid featureless grey caused by stacking long-lived tone treatments.
   if(fxValue('embossLayer')===0)fxTargets[35]=Math.min(fxTargets[35],.25);
   const grey=fxTargets[0]+.85*fxTargets[35]+.7*fxTargets[11];
   if(grey>.30)for(const k of [0,35,11])fxTargets[k]*=.30/grey;const destructive=fxTargets[3]+fxTargets[11]+fxTargets[38];if(destructive>.42)for(const k of [3,11,38])fxTargets[k]*=.42/destructive;
 }
 if(inScore&&!manual)fxTargets[11]=Math.min(fxTargets[11],.78);
 if(introActive&&!manualMode&&!manual){for(const k of [3,4,5,8,10,11,13,14,16,17,18,19,22,23,34,35,37,38])fxTargets[k]=Math.min(fxTargets[k],k===8?0:.09);}
 if(inScore&&!manual){const activeOrder=fxRecipe.concat(Array.from({length:43},(_,k)=>k).filter(k=>!fxRecipe.includes(k)&&fxTargets[k]>.035));for(const [i,k] of activeOrder.entries()){const musicCue=intent.accentFx.some(x=>x.k===k);const rise=musicCue?1:easeSine((scoreAge-Math.min(9,i*1.35))/Math.max(4,effectProfiles[k].attack));const old=outgoingFx?.[k]||0;fxTargets[k]=Math.max(old*(1-easeSine(scoreAge/12)),fxTargets[k]*rise);}}
 if(!manualMode&&!manual&&openingAge<60){const ramp=introActive?easeSine((introTime-6)/10)*(1-.28*easeSine((introTime-17)/8)):mix(.75,1,protectedArrival()?arrivalEnvelope().effects:openingBuild());for(let i=0;i<43;i++)fxTargets[i]*=ramp;}
 if(!manualMode&&!manual&&fxTargets[8]>.055){const g=easeSine((fxTargets[8]-.055)/.24);for(const k of [7,27,28,30,31,35])fxTargets[k]*=1-.80*g;}
 if(inScore&&!manual&&!passage&&recipeLead>=0&&strength>0&&openingAge>openingEnd+6){
   const spotlight=easeSine((scoreAge-3)/8)*(1-easeSine((scoreProgress-.72)/.28));
   const p=effectProfiles[recipeLead];fxTargets[recipeLead]=Math.max(fxTargets[recipeLead],p.max*strength*spotlight*(.68+.24*intent.drama));
   for(let k=0;k<43;k++)if(k!==recipeLead)fxTargets[k]*=1-spotlight*.33*(1-compatibility(k,[recipeLead])*.45);
 }
 if(!manualMode&&!manual){
   const faceProtect=sceneMix[3]*(1-.40*artProfile.drive)*(1-.40*visual.shape);for(const k of [5,13,14,21,34,40])fxTargets[k]*=1-(k===recipeLead?.22:.48)*faceProtect;
   effectBalance.update(fxTargets,dt,{lead:recipeLead,frameMs:Math.max(frameMean,gpuFrameMs),drama:intent.drama,deform:clamp(geometry.peel+geometry.headShape*.45),passage:!!passage});
   limitAutomaticEffects(fxTargets,Math.max(frameMean,gpuFrameMs),introActive||openingAge<30);if(!cloudGuard.active()&&sceneMix[3]>.5){for(const k of [4,5,8,11,13,14,16,17,18,21,22,23,26,34,35,36,37,38,40,42])fxTargets[k]*=k===recipeLead?.83:.52;}
 }
 // Final activation gate: all automatic layers, including late musical additions, receive their own envelope.
 if(inScore&&!manual){for(let k=0;k<43;k++){if(fxTargets[k]<.015){fxQuiet[k]+=dt;if(fxQuiet[k]>.25&&(fxEnter[k]>glitchClock||fxWeights[k]<.025))fxEnter[k]=-1;}else{fxQuiet[k]=0;if(fxEnter[k]<0){if(intent.accentFx.some(x=>x.k===k)){fxEnter[k]=glitchClock-Math.max(5,effectProfiles[k].attack)*.50;}else if(fxWeights[k]>.025){fxEnter[k]=glitchClock-Math.max(5,effectProfiles[k].attack);}else{fxEnter[k]=Math.max(glitchClock,Math.min(glitchClock+4,nextFxEnter));nextFxEnter=fxEnter[k]+1.1;}}fxTargets[k]*=easeSine((glitchClock-fxEnter[k])/Math.max(5,effectProfiles[k].attack));}}}else{fxEnter.fill(-1);fxQuiet.fill(0);nextFxEnter=glitchClock;}
 if(paused||reduce||visual.name==='Still'){fxTargets.fill(0);glitchColorDrift=0;}
 const protectedRequested=passage?.automatic?Float32Array.from(fxTargets):null;
 if(passage){const keep=passage.automatic?.24:0;for(let i=0;i<43;i++)fxTargets[i]*=keep*(effectProfiles[i].salience>.7?.35:1); }if(introActive)for(let i=0;i<43;i++)fxTargets[i]*=(.55+.45*easeSine((introTime-8)/10));if(testState?.step&&!testState.step.openingDemo&&testState.step.scene!=='auto'&&!introActive){fxTargets.fill(0);const k=testState.step.fx;if(k!=null){const level=testState.step.inspect?easeSine(Math.max(0,testState.age-(testState.step.object?2:0))/2):testEnvelope(Math.max(0,testState.age-testSettle),Math.max(1,testState.step.duration-testSettle),3);fxTargets[k]=level*effectProfiles[k].max;for(const [id,share] of testState.step.fxCombo||[])fxTargets[id]=level*effectProfiles[id].max*share;}}
 const guided=!!testState?.step&&testState.step.scene!=='auto'&&!introActive;
 if(!manual&&!manualMode&&!guided&&!introActive){const a=protectedArrival()?mix(.65,1,arrivalEnvelope().effects):1;const layout=sceneState.changing?1-.36*Math.sin(Math.PI*sceneState.progress)**2:1;const deform=clamp(Math.max(geometry.peel*.65,geometry.shift[3],...geometry.regional.map(Math.abs),Math.abs(geometry.headField[0])*.5,Math.abs(geometry.headField[1])*.5,Math.abs(geometry.roomField[0])*.5,Math.abs(geometry.roomField[1])*.5,...geometry.headMatrix.map((v,i)=>Math.abs(v-(i%4===0?1:0))*.48),...geometry.roomMatrix.map((v,i)=>Math.abs(v-(i%4===0?1:0))*.48)));for(let i=0;i<43;i++){const p=effectProfiles[i],competing=p.salience>.7?1-.65*deform:1-.22*deform;fxTargets[i]*=a*layout*competing;}}
 if(!manual&&!manualMode&&!guided&&!introActive&&lightingLook.accent>.01){for(const k of [3,8,11,17,18,26,35,38])fxTargets[k]*=1-.32*lightingLook.accent;}
 if(!manual&&!manualMode&&!guided&&celestial.amount>.002){for(let i=0;i<43;i++){const p=effectProfiles[i];fxTargets[i]*=1-celestial.amount*(p.salience>.8?.52:.12);}}
 if(masterAuto&&!guided&&!manual&&!manualMode&&!introActive){
   const plan=masterPlan, lead=masterMix.lead, optical=lead>=0;
   const gain=masterMix.optics*(nonHeadOpening()?openingBuild():1);
   for(let i=0;i<43;i++){
     if(i===lead){fxTargets[i]=Math.max(fxTargets[i]*plan.dominance,effectProfiles[i].max*.94*strength*plan.dominance*(nonHeadOpening()?openingBuild():1));continue;}
     const support=effectProfiles[i].salience>.72?.52:.86;
     fxTargets[i]*=gain*support*(optical?compatibility(i,[lead]):1);
   }
 }
 const automaticOptics=!manual&&!manualMode&&!guided;
 // Use the settled image between major scene events. The existing director
 // still owns navigation, reveals, masks, musical accents and all cuts.
 const featureReady=automaticOptics&&masterAuto&&inScore&&!testRun&&!testState&&!reduce&&
  ready&&visible>0&&!failed&&!document.hidden&&!sourceWaiting&&festivalNormalOwner===null&&
  openingAge>=INTRO_END+4&&!sceneState.changing&&!transition&&!passage&&!passageRecovery&&
  !dragging&&!keys.size&&!stunt&&visual.name!=='Still'&&performance.now()>=blankRecoveryUntil&&
  canFeature(masterPlan)&&geometry.peel<.02&&celestial.amount<.04&&!objectFrame.slots.some(s=>s.sky>.01);
 const openingPortrait=protectedArrival();
 // In visual-only playback the camera step is capped at 65 ms. The
 // opening and scene changes use the transport clock, so keep featured
 // effects on that same clock when rendering falls below 15 fps.
 const featureDt=featureReady&&!transport&&dt>0?Math.max(dt,audibleFrame?.dt||0):dt;
 feature=repertoire.update(featureDt,{enabled:featureReady,jump:audibleFrame?.jump,openingPortrait,
   strength:strength*(openingPortrait?mix(.55,1,arrivalEnvelope().effects):1),
   preferred:masterMix.lead,affinity:k=>effectAffinity(k,artProfile),story:musicStory,grid:g},fxTargets);
 if(automaticOptics){const protectedResult=protectedOpticalHandoff.update(fxTargets,fxWeights,dt,{preferred:feature?.lead??(masterAuto&&masterMix.lead>=0?masterMix.lead:recipeLead),advance:!!feature,allowChange:!passage&&!introActive&&!sceneState.changing&&!paused&&!reduce&&(!!feature||!masterAuto||masterMix.allowOpticalChange)&&performance.now()>=blankRecoveryUntil,drama:intent.drama},protectedOpticalFrameInput(frameTicket,!!passage&&ready&&visible>0&&frameCurrent(),protectedRequested));if(protectedResult.hardRetire)retireProtectedOpticalOutput();const serial=opticalPhrasing.diagnostics().serial;if(serial!==opticalSerial){opticalSerial=serial;if(feature)fxSeedTarget=randomBetween(0,100);if(!fxWeights.some(x=>x>.026)){fxSeed=fxSeedTarget;foldSeed=fxSeed;}}}else{protectedOpticalHandoff.reset();opticalPhrasing.reset();opticalSerial=-1;}
 // A full release can otherwise consume the incoming hold. Use the
 // existing two-stage passage release for outgoing automatic plates.
 const changingPlate=automaticOptics&&masterAuto&&!testRun&&opticalPhrasing.diagnostics().pending;
 const shortDrain=continuousOpticsStudy&&quietHandoffDrain({eligible:masterAuto&&!guided&&!manual&&!manualMode&&!paused&&!reduce&&!introActive&&!testRun&&!testState&&!document.hidden&&!passage&&!passageRecovery&&!sceneState.changing&&!protectedArrival()&&openingBuild()>=.999&&!audibleFrame?.jump&&performance.now()>=blankRecoveryUntil&&!experimentActiveForDrift()&&!sourceWaiting&&sourceReady()&&ready&&!failed&&registrationResidentCurrent()&&!subjectFx.active&&geometry.peel<.002&&celestial.amount<.02&&visual.name!=='Still'&&$('glitchStyle').value==='auto'&&$('autoPhases').checked&&fxValue('glitchAmount')>0,plan:masterPlan,mix:masterMix,phrase:opticalPhrasing.diagnostics(),weights:fxWeights,targets:fxTargets,accents:accentMix,dt,profiles:effectProfiles,transition:fxTransition,frameMs:Math.max(frameMean,gpuFrameMs)});
 const featureRelease=automaticOptics&&masterAuto&&!testRun&&!testState&&!feature&&
  (openingPortrait||!canFeature(masterPlan)||geometry.peel>=.02||celestial.amount>=.04||objectFrame.slots.some(s=>s.sky>.01));
 const cleanHandoff=!guided&&!manual&&!manualMode&&(sceneState.changing||!!passage||!!transition);
 if(cleanHandoff){for(let i=0;i<43;i++)fxTargets[i]=[7,8,28].includes(i)?Math.min(.20,fxTargets[i]):0;}
 const immediate=paused||reduce||visual.name==='Still';if(immediate){fxWeights.fill(0);fxTransition.reset();renderCostScale=1;}else if(guided||manual||manualMode){for(let i=0;i<43;i++)fxWeights[i]=mix(fxWeights[i],fxTargets[i],1-Math.exp(-dt*3));fxTransition.reset(fxWeights);}else{const v=fxTransition.update(fxTargets,feature?featureDt:dt,effectProfiles,!!passage||changingPlate||shortDrain||!!feature||featureRelease);fxWeights.set(v);if(cleanHandoff)for(let i=0;i<43;i++)if(![7,8,28].includes(i))fxWeights[i]*=Math.exp(-dt*8);}
 // Audible transients add detail to the selected family without restarting its long envelope.
 const accentAllowed=!manualMode&&!manual&&!guided&&!paused&&!reduce&&!introActive&&!passage&&visual.name!=='Still'&&musicPresence>.05&&!cleanHandoff&&!audibleFrame?.jump;
 // The transport owns attack age and decay. Never accumulate this lane in frame time.
 const fastAllowed=accentAllowed&&!audibleFrame?.jump&&$('react').checked&&['local','tab','mic','device'].includes(transport?.source);
 audibleAccent=fastAllowed?[0,1,2].map(i=>clamp((transport.accent?.[i]||0)*fxValue('response'))):[0,0,0];
 bassIllumination=bassGrade(b[0],transport?.accent?.[0],fxValue('response'),!manualMode&&!manual&&!guided&&!paused&&!reduce&&!introActive&&!passage&&!audibleFrame?.jump&&visual.name!=='Still'&&$('react').checked&&['local','tab','mic','device'].includes(transport?.source));
 const accentGroups=[[9,12,21,36],[6,10,19,20,22,23,24,32],[7,28,30,41]];
 // Keep one role per frequency lane for a phrase; musical transients modulate amplitude, not the random seed.
 const accentKey=masterAuto?(masterPlan?.id??0):scoreSerial;if(accentScore!==accentKey){accentScore=accentKey;accentAssignment=accentGroups.map(pool=>{const w=pool.map(k=>(.22+fxWeights[k]*2+effectAffinity(k,artProfile))*(fxRecipe.includes(k)?2.2:1)*(masterAuto&&masterMix.lead>=0?compatibility(k,[masterMix.lead]):1));let r=Math.random()*w.reduce((a,b)=>a+b,0);return pool[w.findIndex(x=>(r-=x)<0)]??pool[0];});}
 const fastTargets=new Float64Array(43),slowTargets=new Float64Array(43);
 if(accentAllowed){const motionGate=(1-.62*clamp(geometry.peel+geometry.headShape*.50))*masterGain('optics'),layerGate=sceneState.changing?.55:1,beatGate=audioFrame.g?.confidence>.52?.72:0;for(let i=0;i<3;i++){const k=automaticOptics?opticalPhrasing.accent(accentAssignment[i],i):accentAssignment[i];if(k<0)continue;const base=fxWeights[k],gain=amount*soft*motionGate*layerGate*compatibility(k,fxRecipe)**.35,depth=Math.min(.54,.24+base*.33+.14*(musicStory.pace||0)+.25*(musicStory.impactOptics||0));fastTargets[k]=Math.max(fastTargets[k],audibleAccent[i]*depth*gain);slowTargets[k]=Math.max(slowTargets[k],(.025*musicStory.energy+(i===0?musicStory.beat*beatGate:0)*depth)*gain);}}
 if(accentAllowed&&musicStory.impactOptics>.001){const role=opticalImpactRole(accentAssignment[0],opticalPhrasing.diagnostics(),automaticOptics&&masterAuto&&fastAllowed,k=>opticalPhrasing.active(k));if(role){const {k,scale}=role;slowTargets[k]=Math.max(slowTargets[k],scale*musicStory.impactOptics*amount*soft*masterGain('optics')*compatibility(k,fxRecipe)**.4);}}
 for(let k=0;k<43;k++){if(automaticOptics&&!opticalPhrasing.active(k)){fastTargets[k]=0;slowTargets[k]=0;}accentMix[k]=immediate?0:mix(accentMix[k],slowTargets[k],1-Math.exp(-dt/(slowTargets[k]>accentMix[k]?.060:.30)));if(!guided&&!manual&&!manualMode)fxWeights[k]=Math.min(effectProfiles[k].max,fxWeights[k]+Math.max(accentMix[k],fastTargets[k])*(1-.55*fxWeights[k]));}


 // Do not reapply pairwise attenuation every frame. Only the hard rendering cost cap is needed here.
 // Bound the rendered overlap as well. Normal crossfades stay below this ceiling; manual remains unrestricted.
 // All plates, including print, must be able to release below the phrasing
 // threshold. A permanent floor here prevents every future handoff.
 if(!manualMode&&!manual&&!paused&&!reduce&&testState?.step.fx==null){renderPressure=slew(renderPressure,Math.max(frameMean,gpuFrameMs),dt,3,6);const capped=capRenderedCost(Float32Array.from(fxWeights),renderPressure);const total=fxWeights.reduce((a,b)=>a+b,0),allowed=capped.reduce((a,b)=>a+b,0);const scale=total>1e-6?allowed/total:1;renderCostScale=slew(renderCostScale,scale,dt,scale<renderCostScale?.65:3,.55);for(let i=0;i<43;i++)fxWeights[i]*=renderCostScale;if(renderPressure>65)capRenderedCost(fxWeights,renderPressure);}
 else renderCostScale=1;
 if(inScore&&!manual&&!passage&&(!testState||testState.step.scene==='auto'))effectRotation.observe(fxWeights,dt);
 if(amount===0&&!manual)glitchEnvelope=0;else glitchEnvelope=Math.max(fxWeights[9],fxWeights[10],fxWeights[11],fxWeights[12],fxWeights[17],fxWeights[18],fxWeights[22],fxWeights[23]);
 return glitchEnvelope;
}








let copyProgram, subjectProgram, headContributionTarget, isolatedTarget, effects, rootDirectional=null, rootDirectionalFrame=0, rootDirectionalHistoryFrames=0;
let laneHistory=null,laneHistoryValid=false,laneHistoryIndex=0,lastLaneScope=null;
function target(width=cv.width,height=cv.height){let tex=gl.createTexture(),fb;try{if(!tex)throw Error('Visual texture allocation failed');gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);fb=gl.createFramebuffer();if(!fb)throw Error('Visual framebuffer allocation failed');gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Visual buffer allocation failed');return {tex,fb};}catch(e){if(!gl.isContextLost()){if(fb)gl.deleteFramebuffer(fb);if(tex)gl.deleteTexture(tex);}throw e;}}
function allocateTargets(){if(probeFence){gl.deleteSync(probeFence);probeFence=null;}visibilityWatch.reset();effects?.resize(cv.width,cv.height);if(rootDirectional){try{rootDirectional.resize(cv.width,cv.height);}catch(e){rootDirectional.dispose();rootDirectional=null;console.warn('Directional target unavailable',e);}}for(const a of [sceneTarget,headContributionTarget,isolatedTarget,...(laneHistory?.flat()||[]),...(historyTargets||[])])if(a){gl.deleteTexture(a.tex);gl.deleteFramebuffer(a.fb);}sceneTarget=headContributionTarget=isolatedTarget=null;historyTargets=[];laneHistory=null;laneHistoryValid=false;laneHistoryIndex=0;lastLaneScope=null;historyIndex=0;historyValid=false;gl.activeTexture(gl.TEXTURE3);const allocated=[],allocate=(...args)=>{const v=target(...args);allocated.push(v);return v;};try{sceneTarget=allocate();headContributionTarget=allocate();isolatedTarget=allocate();gl.bindFramebuffer(gl.FRAMEBUFFER,sceneTarget.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1,gl.TEXTURE_2D,headContributionTarget.tex,0);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("Subject buffer allocation failed");gl.drawBuffers([gl.COLOR_ATTACHMENT0]);historyTargets=[allocate(),allocate()];historyIndex=0;historyValid=false;}catch(e){sceneTarget=headContributionTarget=isolatedTarget=null;historyTargets=[];historyValid=false;if(!gl.isContextLost())for(const v of allocated){gl.deleteTexture(v.tex);gl.deleteFramebuffer(v.fb);}throw e;}finally{if(!gl.isContextLost())gl.bindFramebuffer(gl.FRAMEBUFFER,null);}}
function isolateSubjects(pal){
 if(!subjectFx.active||testState?.step.sourceInspection){laneHistoryValid=false;lastLaneScope=null;return;}
 const temporal=subjectFx.temporal,hw=Math.max(1,cv.width>>1),hh=Math.max(1,cv.height>>1);
 if(temporal&&!laneHistory){
   // Two ping-pong pairs of half-resolution lane textures; never read from
   // a texture attached to the active draw framebuffer.
   const made=[],allocateLane=()=>{const v=target(hw,hh);made.push(v);return v;};try{laneHistory=Array.from({length:2},()=>[allocateLane(),allocateLane()]);
   for(const pair of laneHistory){gl.bindFramebuffer(gl.FRAMEBUFFER,pair[0].fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1,gl.TEXTURE_2D,pair[1].tex,0);gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Subject history allocation failed');}}catch(e){laneHistory=null;laneHistoryValid=false;if(!gl.isContextLost())for(const v of made){gl.deleteTexture(v.tex);gl.deleteFramebuffer(v.fb);}throw e;}
 }
 const maskKey=[subjectFx.scope,subjectFx.key,subjectFx.slot,subjectFx.region].join(':');
 if(lastLaneScope!==maskKey)laneHistoryValid=false;
 lastLaneScope=maskKey;
 gl.bindFramebuffer(gl.FRAMEBUFFER,isolatedTarget.fb);gl.drawBuffers([gl.COLOR_ATTACHMENT0]);gl.disable(gl.BLEND);gl.useProgram(subjectProgram);gl.bindVertexArray(postVao);
 const samples=[sceneTarget.tex,headContributionTarget.tex,laneHistory?.[laneHistoryIndex][0].tex||headContributionTarget.tex,laneHistory?.[laneHistoryIndex][1].tex||sceneTarget.tex];
 ['combinedTex','headTex','previousHead','previousRoom'].forEach((name,i)=>{gl.activeTexture(gl.TEXTURE3+i);gl.bindTexture(gl.TEXTURE_2D,samples[i]);gl.uniform1i(u(subjectProgram,name),3+i);});
 for(const key of ['head','room'])gl.uniform1fv(u(subjectProgram,key+'Fx[0]'),subjectFx[key]);
 gl.uniform1f(u(subjectProgram,'hasHistory'),temporal&&laneHistoryValid?1:0);
 gl.uniform1f(u(subjectProgram,'clock'),phase);gl.uniform1f(u(subjectProgram,'seed'),subjectFx.seed||0);gl.uniform2f(u(subjectProgram,'pixel'),1/cv.width,1/cv.height);
 gl.uniform3fv(u(subjectProgram,'paletteA'),pal.tintA);gl.uniform3fv(u(subjectProgram,'paletteC'),pal.tintC);
 gl.uniform1i(u(subjectProgram,'memoryPass'),0);gl.drawArrays(gl.TRIANGLES,0,3);
 if(temporal){
   // Render the processed lanes themselves at half resolution. Unlike the
   // old raw previous-frame blit, this preserves independent feedback.
   const next=1-laneHistoryIndex;gl.bindFramebuffer(gl.FRAMEBUFFER,laneHistory[next][0].fb);gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);gl.viewport(0,0,hw,hh);gl.uniform1i(u(subjectProgram,'memoryPass'),1);gl.drawArrays(gl.TRIANGLES,0,3);gl.viewport(0,0,cv.width,cv.height);laneHistoryIndex=next;
 }
 laneHistoryValid=!!temporal;
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,isolatedTarget.fb);gl.readBuffer(gl.COLOR_ATTACHMENT0);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,sceneTarget.fb);gl.drawBuffers([gl.COLOR_ATTACHMENT0]);gl.blitFramebuffer(0,0,cv.width,cv.height,0,0,cv.width,cv.height,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.enable(gl.BLEND);
}
let ordinaryMoshSig=null,ordinaryMoshToken=0;
function ordinaryMoshOwner(){
 const t=residentTicket,owned=t&&sameOwner(t,sortOwner())&&t.buffer===idBuffer&&t.count===visible&&ready&&!failed&&!pendingResize&&!sortRestarting&&!sortDiscard;
 if(!owned){ordinaryMoshSig=null;return undefined;}
 const p=objectFrame?.slots?.find((s,i)=>s.solo&&s.opacity>=.35&&sortedSubjects.objectSlots?.[i]>0&&sortedSubjects.objectSlotGroups?.[i]===s.group&&t.props?.[s.slot]===s.group);
 const wanted=objectFrame?.slots?.filter(s=>s.solo&&s.opacity>=.35)||[];
 if(wanted.length&&(wanted.length!==1||!p||t.propPoses?.[p.slot]!==p.poseId)){ordinaryMoshSig=null;return undefined;}
 const sig=[activeLoad,worker,sceneEpoch,loadSerial,generation,activeFace.id,sceneKind,opticalSerial,testRun,testState?.step,testState?.index,manualMode,$('glitchStyle').value,window.roomMusic?.source,window.roomMusic?.trackEvent?.serial,!!owned,p?.slot,p?.group,p?.poseId,p?.assetId];
 if(!ordinaryMoshSig||sig.some((x,i)=>!Object.is(x,ordinaryMoshSig[i]))){ordinaryMoshSig=sig;ordinaryMoshToken++;}
 return ordinaryMoshToken;
}
function compressionPrintActive(){const step=testState?.step;return !!(compressionPrintStudy&&testRun&&testState?.running&&!testState.finished&&!document.hidden&&step&&[19,25].includes(step.fx)&&step.scene!=='auto'&&!step.sourceInspection&&!step.openingDemo&&!introActive&&!manualMode&&!paused&&!reduce&&!passage&&!passageRecovery&&!sceneState.changing&&!subjectFx.active&&registrationResidentCurrent());}
function post(now,pal){if(testState?.step.sourceInspection||guidedParticleStep(testState?.step)&&!introActive&&!passage&&!passageRecovery){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,sceneTarget.fb);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null);gl.blitFramebuffer(0,0,cv.width,cv.height,0,0,cv.width,cv.height,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);historyValid=false;laneHistoryValid=false;effects?.reset();return;}const postWeights=subjectFx.active?subjectFx.global:fxWeights;const fogLevel=(!testState?.step.lightOnly&&!testState?.step.sourceInspection&&!introActive&&!paused&&!reduce&&visual.name!=='Still'&&$('lighting').checked)?fxValue('glow')*(.12+.18*(visual.arch?.[1]||0))*(manualMode?1:openingBuild()):0;const enabled=(!introActive||introTime>6)&&!testState?.step.openingDemo&&!(testState?.step.clean&&testState.step.fx==null)&&!paused&&!reduce&&visual.name!=='Still'&&(musicStory.space>.015||musicStory.color>.015||musicStory.light>.015||beatAccent>.015||bassIllumination>.015||fxWeights.some(x=>x>.002)||glitchColorDrift>.002||($('trails').checked&&visual.echo>.015)||(!introActive&&fxValue('grainLayer')>.002)||fogLevel>.002);if(!enabled){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,sceneTarget.fb);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null);gl.blitFramebuffer(0,0,cv.width,cv.height,0,0,cv.width,cv.height,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);historyValid=false;effects?.reset();return;}const out=historyTargets[1-historyIndex];gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,out.fb);gl.useProgram(postProgram);const compressionPrint=compressionPrintActive();gl.uniform1f(u(postProgram,'compressionPrintStudy'),compressionPrint?1:0);gl.bindVertexArray(postVao);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,sceneTarget.tex);gl.uniform1i(u(postProgram,'frameTex'),3);gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,historyTargets[historyIndex].tex);gl.uniform1i(u(postProgram,'historyTex'),4);gl.uniform2f(u(postProgram,'pixel'),1/cv.width,1/cv.height);gl.uniform1fv(u(postProgram,'fx[0]'),postWeights.subarray(0,41));for(const [k,v] of Object.entries({foldSeed,foldZoom:Math.pow(2,fxValue('foldZoom')*3),foldDepth:1+fxValue('foldDepth')*4,foldSymmetry:2+Math.round(fxValue('foldSymmetry')*10)}))gl.uniform1f(u(postProgram,k),v);const f=cv.height/(2*Math.tan(camera.fov*Math.PI/360));uniforms(postProgram,basis(),[f,f]);uploadLightFrame(postProgram);for(const k of ['tintA','tintB','tintC'])gl.uniform3fv(u(postProgram,k),pal[k].map(v=>mix(1,v,fxValue('color'))));gl.uniform4fv(u(postProgram,'beatBands'),lightAudio);const values={beatPush:musicStory.space*(introActive?0:openingBuild())*($('gentle').checked?.35:1),fogLevel,fogRoom:sceneMix[1]*(1-.75*sceneMix[3])*(1-rawAmount())*globalThis.SplatGeometry.roomSupport(geometry.roomShape,celestial.values[1])*(1-smoothstep(.02,.35,Math.max(Math.abs(geometry.architecture?.[1]||0),Math.abs(roomWarpAmount()),Math.abs(geometry.roomField?.[0]||0),Math.abs(geometry.roomField?.[1]||0),...geometry.roomMatrix.map((v,i)=>Math.abs(v-globalThis.SplatGeometry.identity[i]))))),t:phase,echo:$('trails').checked&&$('glitchStyle').value==='auto'?visual.echo:0,vanish:0,historyReady:historyValid&&!passage&&!sceneState.changing?1:0,aspect:cv.width/cv.height,colorDrift:driftUniform(),drive:musicArc*(manualMode?1:openingBuild()),kick:musicStory.space*(manualMode?1:openingBuild()),snare:musicStory.register*(manualMode?1:openingBuild()),hats:musicStory.strand*(manualMode?1:openingBuild()),fxSeed,grainAmount:Math.max(fxValue('grainLayer'),!introActive&&!manualMode&&$('autoPhases').checked?fxValue('glitchAmount')*(.18+.20*audioFrame.b[2])*openingBuild():0)};for(const [k,v] of Object.entries(values))gl.uniform1f(u(postProgram,k),v);gl.drawArrays(gl.TRIANGLES,0,3);const passes=effects.render(out.tex,postWeights,{featured:masterAuto&&!testRun&&!testState&&!manualMode&&$('glitchStyle').value==='auto',attack:Math.max(...audibleAccent),compressionPrintStudy:compressionPrint,moshOwner:ordinaryMoshOwner(),performance:gpuFrameMs,seed:fxSeed,time:phase,clock:testRun||manualMode?now*.001:(audibleFrame?.time??now*.001),renderClock:now*.001,history:historyValid&&!passage&&!sceneState.changing,glyphContinuity:!passage&&!sceneState.changing&&!introActive&&(!!testRun||manualMode||!audibleFrame?.jump),manual:$('glitchStyle').value!=='auto'||manualMode||testState?.step.fx!=null,section:scoreSerial,beatSaturation:clamp(musicStory.color*1.55+('auto'===$('glitchStyle').value&&!manualMode&&$('autoPhases').checked?.18*(intent.color-.25):0))*(introActive?0:openingBuild())*($('gentle').checked?.35:1),beatIllumination:Math.max(bassIllumination,clamp(musicStory.light*1.50+(!manualMode&&$('autoPhases').checked?.14*intent.anticipation:0)))*(introActive?0:openingBuild())*($('gentle').checked?.35:1),room:sceneTarget.tex,anchor:!manualMode&&$('glitchStyle').value==='auto'?(1-sceneMix[3])*(visual.arch?.[3]||0)*fxValue('glitchAmount')/.75*(.20+.80*easeSine((openingAge-100)/32)):0,roomArt:visual.arch||[0,0,0,0],colors:[pal.tintA,pal.tintB,pal.tintC]});if(feature)postReceipt={weight:postWeights[feature.lead],passes};historyIndex=1-historyIndex;historyValid=!passage&&!sceneState.changing&&visual.vanish<.95&&(introActive?introTime>8:visual.shape<.78);gl.enable(gl.BLEND);}
function shader(type,source){const s=gl.createShader(type); gl.shaderSource(s,source); gl.compileShader(s); if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw Error('WebGL shader compilation failed: '+gl.getShaderInfoLog(s)); return s;}
function link(a,b){const p=gl.createProgram(),v=shader(gl.VERTEX_SHADER,a),f=shader(gl.FRAGMENT_SHADER,b); gl.attachShader(p,v); gl.attachShader(p,f); gl.linkProgram(p); gl.deleteShader(v); gl.deleteShader(f); if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error('WebGL program link failed: '+gl.getProgramInfoLog(p)); return p;}
const loc=new Map(); function u(p,n){ let m=loc.get(p); if(!m){m=new Map(); loc.set(p,m);} if(!m.has(n)) m.set(n,gl.getUniformLocation(p,n)); return m.get(n); }
let activeLightFrame=null,passageScreenSpill=0,roomCloudRetired=false;
function automaticPostSourceGrade(){
 const heads=activeLoad?.identity?.rows?.filter(r=>r.head)||[];
 return !!(!test&&!testRun&&!testState&&!manualMode&&!solo&&masterAuto&&!subjectFx.active&&!peelHold&&heads.length===1&&Number.isSafeInteger(heads[0]?.count)&&heads[0].count>0&&/^[0-9a-f]{64}$/.test(heads[0]?.sha256||'')&&sortedSubjects.headPrimary>0&&registrationResidentCurrent());
}
function calmCapturedOwner(){
 const enabled=test===true&&params.getAll('calmCapturedStudy').length===1&&params.get('calmCapturedStudy')==='1'&&!solo;
 if(!enabled)return {enabled:false};
 const t=residentTicket,heads=activeLoad?.identity?.rows?.filter(r=>r.head)||[];
 const owned=!!t&&sameOwner(t,sortOwner())&&t.buffer===idBuffer&&t.count===visible&&visible>0&&sortedSubjects.headPrimary>0&&heads.length===1&&activeFace.id==='j'&&!peelHold&&!failed&&!pendingResize&&!sortRestarting&&!sortDiscard&&ready&&!gl.isContextLost();
 return {enabled,owned,sourceSHA:heads[0]?.sha256,rows:heads[0]?.count};
}
function rootCapturedRoomLight(frame,step){const id=activeLoad?.identity;const eligibility={verified:!!(rootV39.enabled&&activeLoad?.owner===worker&&activeLoad.epoch===sceneEpoch&&activeLoad.serial===loadSerial&&id?.worker==='geometry-v39'&&id.manifestSHA256===V39&&id.total===3412314&&residentGeometry?.sceneEpoch===sceneEpoch&&residentGeometry?.worker==='geometry-v39'&&residentGeometry?.manifestSHA256===V39&&residentGeometry?.total===3412314&&activeFace.id==='j'),lighting:$('lighting').checked,roomOnly:sceneKind==='room'&&sceneMix[0]>.999&&sceneMix[0]<1.001&&sceneMix[1]>.999&&sceneMix[3]<.001,safe:!!(testRun&&ready&&!reduce&&!introActive&&!manualMode&&!passage&&!passageRecovery&&!sceneState.changing&&!subjectFx.active&&!objectFrame.slots.some(s=>s.opacity>.002)&&registrationResidentCurrent()&&sortedSubjects.roomBase>0&&sortedSubjects.head===0&&sortedSubjects.objects===0),source:step?.sourceInspection===true};const capture=capturedRoomLighting(frame,step,eligibility);const automatic=!testRun||step?.scene==='auto';const neutral=$('roomPalette').value==='natural'||(!manualMode&&masterPlan?.scoreMood==='quiet'&&fxValue('color')<=.10);return {...capture,daylight:capturedRoomDaylight(frame,step,{...eligibility,safe:eligibility.safe||(automatic&&ready&&!paused&&!reduce&&!introActive&&!manualMode&&!passage&&!passageRecovery&&!sceneState.changing&&!subjectFx.active&&!objectFrame.slots.some(s=>s.opacity>.002)&&registrationResidentCurrent()&&sortedSubjects.roomBase>0&&sortedSubjects.head===0&&sortedSubjects.objects===0),automatic,neutral})};}
function uploadLightFrame(program){const step=testState?.step,source=step?.sourceInspection===true,palette=$('roomPalette').value,preview=!!(testRun&&$('testSequence').value==='preview'&&step?.inspect&&step?.clean&&!step.lightOnly);const neutralGrade=source?0:testRun&&!step?.openingDemo?(preview?1:0):palette==='natural'?1:manualMode||palette!=='auto'?0:openingGradeClock.value();gl.uniform1i(u(program,'classicScans'),params.get('retro')==='0'?0:1);gl.uniform1i(u(program,'sourceInspection'),source?1:0);gl.uniform1f(u(program,'neutralGrade'),neutralGrade);gl.uniform1f(u(program,'guidedRoomAdditive'),guidedRoomAdditive(step,{lighting:$('lighting').checked,source,level:fxValue('glow')}));gl.uniform1f(u(program,'headNaturalGrade'),calmCapturedGrade({step,testRun:!!testRun,source,palette,manual:manualMode,shape:geometry?.headShape||0,peel:geometry?.peel||0,weights:fxWeights,localOptics:Math.max(0,...(subjectFx.head||[])),opening:openingGradeClock.value(),protectedGeometry:!!passage||!!passageRecovery,preserveSourceOptics:!solo,intactPostSource:automaticPostSourceGrade()},calmCapturedOwner()));gl.uniform1i(u(program,'spongeNaturalAuto'),!source&&!testRun&&!manualMode&&palette==='auto'?1:0);const captured=rootCapturedRoomLight(activeLightFrame,step),f=captured.frame;gl.uniform1f(u(program,'roomWindowPaneGrade'),captured.paneGrade);gl.uniform1f(u(program,'capturedRoomDaylight'),Math.max(captured.daylight,masterAuto&&!testRun&&$('roomPalette').value==='auto'?.22*sceneMix[1]*(1-geometry.roomShape):0));if(!f)return;gl.uniform1i(u(program,'relightEnabled'),!testState?.step.sourceInspection&&$('lighting').checked?1:0);gl.uniform1f(u(program,'relightBlend'),$('lighting').checked&&!testState?.step.sourceInspection?1:0);gl.uniform4fv(u(program,'roomLightPos[0]'),f.positions);gl.uniform4fv(u(program,'roomLightAxis[0]'),f.axes);gl.uniform4fv(u(program,'roomLightPlane[0]'),f.planes);gl.uniform4fv(u(program,'roomLightEnergy[0]'),f.room);gl.uniform4fv(u(program,'portraitLightEnergy[0]'),f.head);gl.uniform2fv(u(program,'relightAmbient'),f.ambient);gl.uniform4fv(u(program,'lightRoomFrame'),[...(presentedRoomOffset()),sceneMix[0]]);}
function uniforms(p,b,focal){ gl.uniform3fv(u(p,'eye'),camera.eye); gl.uniform3fv(u(p,'rightV'),b.right); gl.uniform3fv(u(p,'upV'),b.up); gl.uniform3fv(u(p,'forwardV'),b.forward); gl.uniform2fv(u(p,'focal'),focal); gl.uniform2f(u(p,'viewport'),cv.width,cv.height); }
function texture(unit,internal,format,type,data){ gl.activeTexture(gl.TEXTURE0+unit); const t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE); gl.texStorage2D(gl.TEXTURE_2D,1,internal,texWidth,texHeight); const rows=Math.floor(total/texWidth); if(rows) gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,texWidth,rows,format,type,data.subarray(0,rows*texWidth*4)); const rem=total%texWidth; if(rem) gl.texSubImage2D(gl.TEXTURE_2D,0,0,rows,rem,1,format,type,data.subarray(rows*texWidth*4)); return t; }
function initData(m){ total=m.n; texWidth=Math.min(2048,gl.getParameter(gl.MAX_TEXTURE_SIZE)); texHeight=Math.ceil(total/texWidth); if(texHeight>gl.getParameter(gl.MAX_TEXTURE_SIZE)) throw Error('GPU texture limit is too small.'); texs=[texture(0,gl.RGBA32F,gl.RGBA,gl.FLOAT,m.positions),texture(1,gl.RGBA32UI,gl.RGBA_INTEGER,gl.UNSIGNED_INT,m.attr),texture(2,gl.RGBA32UI,gl.RGBA_INTEGER,gl.UNSIGNED_INT,m.sh)]; if(gl.getError()!==gl.NO_ERROR) throw Error('GPU allocation failed.'); ready=true;sceneLoading=false;window.roomMusic?.rendererReady?.();$("sceneChoice").disabled=false; $('loadText').textContent='Preparing first view…'; $('progress').value=90; if(!sourceReady())$('loading').hidden=true; sortDirty=true; }
function effectiveMotion(){return clamp(Number($('motion').value)/100*(visual?.name==='Liquid'?1.35+sceneVariation.flow*.65:1)+fxValue('motionLayer')*.75+(musicArc*.25+dynamicLift*.65)*Number($('motion').value)/100,0,1.25);}
// A restarted sorter decodes the same ordered manifest. Existing GPU data and audio stay resident.
let loadSerial=0,residentGeometry=null,activeLoad=null;
function startGeometryWorker(epoch,recovering){
 sortHandoff.clear();
 const serial=++loadSerial,variant=fullRoom||rootV39.enabled?'v39':'v33';
 const identity=SplatR1.identity(geometryFiles,epoch,serial,variant,document.baseURI);
 activeLoad=null;let accepted=false;
 const workerPath=rootV39.enabled?'review-next1-room-load-worker.js?v=r5-c192223b8490':'r1-worker.js?v=director1';const workerURL=new URL(workerPath,document.baseURI).href;const w=new Worker(workerURL);worker=w;clearTimeout(geometryWatchdog);
 const current=()=>epoch===sceneEpoch&&worker===w&&!failed;
 const onFailure=error=>{if(!current())return;if(ready){if(recovering){clearTimeout(geometryWatchdog);w.terminate();worker=null;sortRestartDeadline=performance.now()+Math.min(8000,1000*2**sortFailures);}else recoverSorter(performance.now());}else fail(error);};
 const arm=()=>{clearTimeout(geometryWatchdog);geometryWatchdog=setTimeout(()=>onFailure('Geometry download or decoding timed out.'),120000);};arm();
 w.onerror=e=>onFailure('Geometry worker: '+(e.message||'unknown error'));
 w.onmessageerror=()=>onFailure('Geometry worker message could not be decoded.');
 w.onmessage=e=>{if(!current()||e.currentTarget!==w||loadSerial!==serial)return;try{const m=e.data;
  if((fullRoom||rootV39.enabled)&&m.type==='download'&&Number.isFinite(m.loaded)&&m.loaded>0){arm();if(recovering)sortRestartDeadline=performance.now()+120000;}
  if(m.type==='progress'){arm();if(recovering)sortRestartDeadline=performance.now()+120000;if(!recovering){$('progress').value=m.value;$('loadText').textContent=m.text;}}
  if(m.type==='data'){
   if(accepted||m.n!==identity.total||!SplatR1.verifyLoadReceipt(identity,m.receipt)||!SplatR1.verifyWorkerRuntime(m.receipt,workerURL))throw Error('Unverified decoded geometry');
   if(rootV39.enabled&&!verifyRootV39Load(identity,rootV39RoomFiles,m,recovering))throw Error('Root V39 source/normal receipt mismatch');
   if(recovering&&(!residentGeometry||residentGeometry.sceneEpoch!==epoch||residentGeometry.worker!==identity.worker||JSON.stringify(residentGeometry.rows)!==JSON.stringify(identity.rows)))throw Error('Recovery inventory changed');
   accepted=true;clearTimeout(geometryWatchdog);if(recovering){if(m.n!==total)throw Error('Recovered geometry differs from resident scene');sortRestarting=false;sortDirty=true;sortSnapshot=null;lastSort=-Infinity;}else {initData(m);residentGeometry=identity;}
   activeLoad=Object.freeze({owner:w,epoch,serial,identity,runtime:Object.freeze({workerURL:m.receipt.workerURL,cacheEpoch:m.receipt.cacheEpoch}),...selectFaceMap(identity)});
  }
  if(m.type==='sort'&&accepted&&activeLoad?.owner===w&&sortPending&&m.seq===sortSeq){
   sortHandoff.receive(()=>{
    if(!current()||loadSerial!==serial||activeLoad?.owner!==w)return;
    try{uploadSort(m);}catch(err){onFailure(err);}
   },!test&&!solo&&(passage?.automatic||masterAuto&&sceneState.changing));
  }
  if(m.type==='error')onFailure(m.error);
 }catch(err){onFailure(err);}};
 w.postMessage({type:'load',epoch,serial,variant,files:geometryFiles,recovery:recovering});
}
function recoverSorter(now){
 if(failed||!geometryFiles)return;
 materials?.retire?.();clearTimeout(geometryWatchdog);worker?.terminate();worker=null;sortPending=false;sortDiscard=false;sortSnapshot=null;sortDirty=true;sortSeq++;
 if(++sortFailures>3){sortRestarting=false;fail('Geometry sorter could not recover. Reload the page.');return;}
 sortRestarts++;sortRestarting=true;sortRestartDeadline=now+120000;
 try{startGeometryWorker(sceneEpoch,true);}catch(err){console.warn('Geometry restart failed',err);sortRestartDeadline=now+2000;}
}
function roomWarpAmount(){return (visual?.arch?.[0]||0)*(passage?1-easeSine(passage.age/4):1)*(1-easeSine(Math.abs(geometry.architecture[1])/.18));}
let generation=0,requestTicket=null,residentTicket=null,frameTicket=null,peelHold=null;
function residentPeel(){return residentTicket&&residentTicket.buffer===idBuffer?(residentTicket.peelTuple||peelNeutral):peelNeutral;}
function peelStatus(now,reason=''){if(test)window.__peelStatus={reason,requested:requestTicket?.peelTuple||null,accepted:residentTicket?.peelTuple||null,frame:frameCurrent()?frameTicket?.peelTuple||null:null,seq:requestTicket?.seq,acceptedSeq:residentTicket?.seq,attempts:peelHold?.attempts||0,terminal:!!peelHold?.terminal,age:peelHold?now-peelHold.since:0};}
function sortOwner(){
 return {load:activeLoad,worker,epoch:sceneEpoch,serial:loadSerial,generation,
  route:passage?.id||0,plan:passage?.plan,target:passage?.plan?.kind??sceneState.targetKind,
  run:testRun,step:testState?.step,index:testState?.index,width:cv.width,height:cv.height};
}
function frameCurrent(){
 const t=frameTicket;
 return !peelHold&&!!t&&t===residentTicket&&sameOwner(t,sortOwner())&&t.buffer===idBuffer&&t.count===visible&&visible>0&&
   !failed&&!pendingResize&&!sortRestarting&&!sortDiscard&&ready&&!gl.isContextLost();
}
function particlePresentationCurrent(){
 const active=guidedParticleStep(testState?.step)&&!introActive&&!passage&&!passageRecovery;
 if(!active)return true;
 const t=residentTicket,owned=!!t&&sameOwner(t,sortOwner())&&t.buffer===idBuffer&&t.count===visible&&visible>0&&!failed&&!pendingResize&&!sortRestarting&&!sortDiscard&&ready&&!gl.isContextLost();
 return particleSortMatch(testState.step,t,geometry.headShape,owned);
 }
 function present(now,b,bands,travelPulse){
 postReceipt=null;
 if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR){frameTicket=null;throw Error('Invalid draw state');}
 if(!particlePresentationCurrent()){sortDirty=true;frameTicket=null;chapterFrameReceipt=null;return false;}
 particleResizeFrame=null;
 if(draw(now,b,bands,travelPulse)!==true){openingGradeClock.interrupt();frameTicket=null;chapterFrameReceipt=null;return false;}
 if(gl.getError()!==gl.NO_ERROR||gl.isContextLost()){frameTicket=null;throw Error('Frame submission failed');}
 frameTicket=residentTicket;if(temporalExitPending&&frameCurrent())temporalExitPending=false;
 chapterFrameReceipt=captureChapter();
 if(chapterFrameReceipt&&guidedParticleStep(testState?.step))particleResizeFrame={...particleResizeOwner(),width:cv.width,height:cv.height};
 else particleResizeFrame=null;

 if(chapterFrameReceipt)chapterQualified=true;
 if(frameCurrent())presentedPeel=residentPeel().peel;peelStatus(now,peelHold?'HOLD: peel pair receipt missing':'');
 if(starterBridgeAge>0&&!openingBridgeProof&&frameCurrent()&&now>=frameTicket.at&&now-frameTicket.at<=8000&&masterPlan?.opening&&masterPlan.subject===openingSubject){const g={ball:11,can:12,cheese:13,sponge:14}[openingSubject],threshold=Math.max(1,Math.min(1800,Math.floor(budget*.018)));const correct=openingSubject==='room'?sceneMix[1]>=.75&&sortedSubjects.roomBase>0&&geometry.roomShape<.08:openingSubject==='abstract'?celestial.amount>=.30&&sortedSubjects.headPrimary>0:!!g&&presentedFade[0]>=.35&&objectFrame.slots.some((s,i)=>s.solo&&s.group===g&&s.opacity>=.35&&s.cloud<=.20&&sortedSubjects.objectSlots?.[i]>=threshold&&sortedSubjects.objectSlotGroups?.[i]===g);if(correct)openingBridgeProof={subject:openingSubject,seq:frameTicket.seq,epoch:sceneEpoch,mode:'submitted'};}
 observeOpeningGrade(now);
 if(frameCurrent()&&passage&&!passage.settle&&destinationReady(passage.plan.prewarmHead,passage.plan.prewarm)){
  passage.roomReady=true;passage.readyAt=residentTicket.at;
 }
 return true;
}
function requestSort(now,b){
 // The director and the camera have just consumed the previous submission.
 // Apply the queued result through the ordinary owner and layer checks.
 sortHandoff.flush();
 if(sortRestarting){if(now>sortRestartDeadline)recoverSorter(now);return;}if(sortPending&&now-lastSort>8000){recoverSorter(now);return;}if(sortPending||!ready||!worker)return;
 if(peelHold&&!sameOwner(peelHold.ticket,sortOwner()))peelHold=null;
 if(peelHold?.terminal&&sceneMix[3]>=.003){
  if(test||solo||!masterAuto||paused){peelStatus(now,'HOLD: peel halted; replay or change view');return;}
  // Never present an unverified underlayer. Request an intact face and let
  // the director move on instead of permanently disabling the sorter.
  if(masterPlan?.family==='peel')releaseBlockedPlan();
  geometryDirector.reset();geometry=neutralGeometry();sortDirty=true;
 }
 if(!peelHold&&needsPresentation(sceneState.changing||passage,residentTicket,frameTicket,
    frameTicket!==residentTicket&&residentTicket?.buffer===idBuffer&&residentTicket?.count===visible&&sameOwner(residentTicket,sortOwner()))){
  frameDirty=true;return;
 }
 if(peelHold&&sceneMix[3]<.003)peelHold=null;
 const tanY=Math.tan(camera.fov*Math.PI/360),tanX=tanY*cv.width/cv.height;
 const snapshot=[...camera.eye,camera.yaw,camera.pitch+stuntPitch,camera.fov,visual?.shape||0,visual?.spin||0,visual?.ring||0,visual?.ribbon||0,repairAmount(),camera.roll+stuntRoll,...sceneMix,...subjectPose.offset,...subjectPose.rotation,...geometry.headMatrix,...celestial.values,...celestial.motion,ensemble.pile||0,ensemble.pileFill||0,ensemble.pileSpread||0,...ensemble.slots.flatMap(c=>[...c.offset,c.scale,c.opacity,c.stretchX,c.stretchZ]),...geometry.roomMatrix,...geometry.headField,...geometry.roomField,...geometry.architecture,roomWarpAmount(),...geometry.region,...geometry.shift,...geometry.regional,...objectFrame.slots.flatMap(s=>[...s.center,...s.matrix,s.size,s.opacity,s.cloud,s.sky,s.skyAngle,s.skyTide,s.twist,s.group]),geometry.peel,residentPeel().peel,geometry.peelFade||0,geometry.peelStyle||0,geometry.peelRelease||0,geometry.headShape,geometry.roomShape,...(presentedRoomOffset()),introActive?1:0];
 const particleSortActive=guidedParticleStep(testState?.step)&&!introActive&&!passage&&!passageRecovery;const particleInterval=particleSortActive?particleSortInterval(testState.step,frameMean,sortMs):null;const change=!sortSnapshot||(particleSortActive&&particleSortDemand(testState.step,geometry.headShape,sortSnapshot[6],sortMs))||snapshot.some((v,i)=>Math.abs(v-sortSnapshot[i])>(i===5?.9:i===6?.045:i>=12?.025:.06));
 const refreshDue=windowLeaseRefreshDue({passage,paused,hidden:document.hidden,current:frameCurrent(),now,sortMs});
 if(!sortDirty&&!change&&!refreshDue&&!((geometry.peel>.001||residentPeel().peel>.0001||isHead()&&sceneMix[1]<.003&&introActive)))return;if(now-lastSort<(passage?Math.max(100,Math.min(260,frameMean*5)):(geometry.peel>.001||residentPeel().peel>.0001||isHead()&&sceneMix[1]<.003&&introActive)?Math.max(75,Math.min(150,frameMean*3)):(particleInterval??Math.max(220,Math.min(750,frameMean*10)))))return;
 sortSnapshot=snapshot;sortDirty=false;sortDiscard=false;sortPending=true;lastSort=now;
 const audit=testState?.step.layerAudit?testState.step:null;const requestBudget=audit?.fullSource?roomSourceCount+fixturePointCount:introActive?Math.min(budget,Math.round(mix(850000,budget,easeSine((introTime-3)/7)))):budget;
 const wideView=!!audit?.fullSource||celestial.amount>.002||!!passage||sceneState.changing||introActive&&isHead()||(!isHead()&&!introActive&&(!!stunt||(openingAge>=nextStunt-4))&&orbitMix<.35);
 lastSortWide=wideView;const lead=clamp(sortMs/1000*.55,.10,.65);
 const sortingMix=sceneMix.slice();const targetLayout=layouts[sceneState.targetKind]||layouts.head,prewarmLayout=!passage&&sceneState.changing&&targetLayout[1]>.05,prewarmLayoutHead=!passage&&sceneState.changing&&targetLayout[3]>.05;if(passage?.plan.prewarm||prewarmLayout)sortingMix[1]=Math.max(.004,sortingMix[1]);if(passage?.plan.prewarmHead||prewarmLayoutHead)sortingMix[3]=Math.max(.004,sortingMix[3]);if(passage)sortPassageId=passage.id;else sortPassageId=0;
 // Include worker time. Measuring from the last upload only gave a busy
 // renderer one frame of movement per sort, so it could miss the reveal.
 const oldPeel=residentPeel(),closing=!!peelHold&&(peelHold.attempts>=6||now-peelHold.since>=2000),peelTuple=sceneMix[3]<.003||peelHold?.terminal?peelNeutral:paused?oldPeel:peelRequest(oldPeel,closing?peelNeutral:geometry,Math.max(.016,Math.min(.2,(now-(residentTicket?.requestedAt??now))/1000)));const peelTarget=closing||peelTuple.peelStyle!==geometry.peelStyle?peelTuple.peel:Math.max(peelTuple.peel,geometry.peel);
 requestTicket=Object.freeze({...sortOwner(),seq:sortSeq+1,requestedAt:now,limit:requestBudget,peelTuple,...(guidedParticleStep(testState?.step)&&!introActive&&!passage&&!passageRecovery?{particleShape:geometry.headShape}:{}),
  copies:ensemble.slots.map(c=>c.opacity>.002),pile:ensemble.pile>.002,
  props:Object.fromEntries(objectFrame.slots.filter(s=>s.opacity>.002).map(s=>[s.slot,s.group])),propPoses:Object.fromEntries(objectFrame.slots.filter(s=>s.opacity>.002).map(s=>[s.slot,s.poseId])),...(objectDensityStudy?{densityObject:densityStamp(objectFrame,densitySourceId(testState?.step,solo))}:{})});
 try{worker.postMessage({type:'sort',faceIndex,guidedParticleSort:particleSortActive,objects:objectFrame.slots,objectHeadFade:objectFrame.headFade,sceneMix:sortingMix,headOffset:subjectPose.offset,headRotation:subjectPose.rotation,headCopies:ensemble.slots,pile:ensemble.pile||0,pileFill:ensemble.pileFill||0,pileSpread:ensemble.pileSpread||0,celestial:celestial.values,celestialMotion:celestial.motion,geometry:{...geometry,...peelTuple,peelTarget},roomWarpAmount:roomWarpAmount(),wideView,arrival:introActive||starterBridgeAge>0&&openingSubject!=='abstract',roomOffset:presentedRoomOffset(),surfaceClip:presentedSurfaceClip(),prewarmRoom:!!passage?.plan.prewarm||prewarmLayout,prewarmHead:!!passage?.plan.prewarmHead||prewarmLayoutHead,seq:++sortSeq,eye:camera.eye.map((v,i)=>v+camera.velocity[i]*(passage||introActive?0:lead)),...b,tanX,tanY,budget:requestBudget,auditLayers:!!audit,windowBacking:!audit&&$('lighting').checked&&fxValue('glow')>.001,mask:audit?Array.from({length:10},(_,i)=>audit.layerGroups.includes(i)):[true,$('exterior').checked,$('captured').checked,$('backing').checked,false,false,$('lighting').checked,$('lighting').checked,$('lighting').checked,$('lighting').checked],repair:introActive&&introTime>5.5?Math.max(.015,repairAmount()):repairAmount(),clean:$('clean').checked,shape:visual?.shape||0,spin:visual?.spin||0,ring:visual?.ring||0,ribbon:visual?.ribbon||0,phase});}catch(err){console.warn(err);recoverSorter(now);}
}
function destinationReady(needsHead,needsRoom,counts=sortedSubjects){
 if(counts===sortedSubjects&&!frameCurrent())return false;
 return (!needsHead||counts.headPrimary>0&&counts.head>Math.min(12000,budget*.18))&&
   (!needsRoom||counts.roomBase>0&&counts.room>=Math.min(30000,budget*.31)&&
    (!$('lighting').checked||counts.lights>=fixturePointCount)&&
    (!$('backing').checked||counts.repair>Math.min(1000,budget*.008)));
}
// Guided step changes retire the result, not the actual in-flight request.
function retireSort(){materials?.retire?.();rootDirectional?.reset();rootDirectionalHistoryFrames=0;generation++;frameTicket=null;if(sortPending)sortDiscard=true;sortDirty=true;}
function uploadSort(m){if(!sortPending||m.seq!==sortSeq)return;const now=performance.now();sortMs=now-lastSort;sortPending=false;if(sortDiscard||requestTicket?.seq!==m.seq||!sameOwner(requestTicket,sortOwner())){sortDiscard=false;sortDirty=true;return;}
 const verified=inspectIds(m,activeLoad.map,requestTicket);
 if(!verifyPeelProof(m,activeLoad.map,requestTicket)){const prior=peelHold&&sameOwner(peelHold.ticket,sortOwner())?peelHold:null;const attempts=(prior?.attempts||0)+1,since=prior?.since??now;peelHold={ticket:requestTicket,attempts,since,terminal:attempts>=12||now-since>=4000};frameTicket=null;chapterFrameReceipt=null;sortDirty=!peelHold.terminal;if(attempts===1||peelHold.terminal)notice(peelHold.terminal?(test||solo?'Peel held: missing paired surface. Replay or change view.':'Restoring the face…'):'Peel waiting for paired surface.');peelStatus(now,'HOLD: incomplete paired surface');return;}
 // A later partial result must not replace the complete resident list after
 // the destination gate has opened. Retain it and retry, without queuing twice.
 if(passage&&!passage.settle&&passage.roomReady&&sortPassageId===passage.id&&!destinationReady(passage.plan.prewarmHead,passage.plan.prewarm,verified)){sortDirty=true;return;}
 const intentional=protectedAbstraction(testState?.step,passage,passageRecovery,starterBridgeAge,masterPlan?.family==='cloud'||celestial.amount>.002);
 if(!intentional&&autoView()&&!lastSortWide&&m.visible<Math.min(sceneMix[3]>.1?6500:18000,budget*.025)&&visible>18000&&!headHandoff){lowViewSorts++;sortDirty=true;if(lowViewSorts>=2&&now>=viewRecoverUntil)recoverView(now);return;}else if(!lastSortWide)lowViewSorts=0;
 if(!m.visible){sortDirty=true;emptySorts++;if(emptySorts>=3&&(!intentional||emptySorts>=8&&!passage&&!passageRecovery)&&autoView()&&now>=viewRecoverUntil){recoverView(now);emptySorts=0;}return;}if(!(m.ids instanceof Uint32Array)||m.ids.length!==m.visible)throw Error('Invalid index receipt');
 uploadIds(m.ids);
 emptySorts=0;sortFailures=0;lastLayerReport=m.layerReport||null;sortedSubjects={...verified,head:m.headVisible||0,room:m.roomVisible||0,repair:m.repairVisible||0,lights:m.lightVisible||0,copies:m.copyVisible||0,objects:m.objectVisible||0,objectSlots:m.objectSlots||[0,0,0,0],objectSlotGroups:m.objectSlotGroups||[0,0,0,0],peelPrepared:m.peelPrepared||0,peelBase:m.peelBaseVisible||0,peelCore:m.peelCoreVisible||0};residentTicket=Object.freeze({...requestTicket,buffer:idBuffer,count:m.visible,at:now});frameTicket=null;if(peelHold&&(requestTicket.peelTuple?.peel===0||peelHold.attempts<6&&now-peelHold.since<2000))peelHold=null;
 visible=m.visible;coverage=m.coverage||1;repairCoverage=fullRoom?m.repairCoverage??1:1;frameDirty=true;presentedObjectSamples={counts:sortedSubjects.objectSlots,groups:sortedSubjects.objectSlotGroups};if(!$('loading').hidden){$('loading').hidden=true;notice('');}}
function drawSplats(start,count){ if(count<=0) return; gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER,idBuffer); gl.vertexAttribIPointer(0,1,gl.UNSIGNED_INT,4,start*4); gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,count); }
// Small asynchronous readback of the final rendered image. No full-resolution
// readback, and never override manual tests or an authored blackout.
function pollVisibility(now){
 if(!probeFence)return;
 const status=gl.clientWaitSync(probeFence,0,0);if(status===gl.TIMEOUT_EXPIRED&&now-probeAt<8000)return;
 gl.deleteSync(probeFence);probeFence=null;if(status!==gl.ALREADY_SIGNALED&&status!==gl.CONDITION_SATISFIED)return;
 const bytes=new Uint8Array(48*27*4);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,probePbo);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,bytes);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
 const eligible=autoView()&&!testRun&&!sceneLoading&&!introActive&&ready&&now>=blankRecoveryUntil&&!(sceneMix[1]>.5&&lightingLook.spatial?.roomName==='Blackout')&&(visual?.vanish||0)<.70;
 if(visibilityWatch.sample(now,frameVisibility(bytes),eligible)){
   blankRecoveries++;blankRecoveryUntil=now+10000;visibilityWatch.reset();historyValid=false;laneHistoryValid=false;effects?.reset();opticalPhrasing.reset();opticalSerial=-1;fxWeights.fill(0);fxTargets.fill(0);fxTransition.reset();accentMix.fill(0);
   if(passage){const origin=passage.origin,automatic=passage.automatic;cancelPassage(true);sceneMixer.adopt(origin,layouts[origin],automatic?'auto':origin);sceneKind=origin;sceneMix=layouts[origin].slice();}
   recoverView(now);frameDirty=true;sortDirty=true;lastTransitionReason='Rendered visibility recovery';
 }
}
function sampleVisibility(now){
 if(probeDisabled||probeFence||now-probeAt<2000||!autoView()||testRun)return;probeAt=now;
 if(!visibilityProbe){visibilityProbe=target(48,27);probePbo=gl.createBuffer();gl.bindBuffer(gl.PIXEL_PACK_BUFFER,probePbo);gl.bufferData(gl.PIXEL_PACK_BUFFER,48*27*4,gl.STREAM_READ);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);}
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null);gl.readBuffer(gl.BACK);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,visibilityProbe.fb);gl.drawBuffers([gl.COLOR_ATTACHMENT0]);gl.blitFramebuffer(0,0,cv.width,cv.height,0,0,48,27,gl.COLOR_BUFFER_BIT,gl.LINEAR);
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,visibilityProbe.fb);gl.readBuffer(gl.COLOR_ATTACHMENT0);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,probePbo);gl.readPixels(0,0,48,27,gl.RGBA,gl.UNSIGNED_BYTE,0);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);probeFence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();gl.bindFramebuffer(gl.FRAMEBUFFER,null);
}
function directionalRootPost(now){
 const requested=rootDirectionalStudy&&testState?.step?.rootDirectional===true;
 if(!requested){rootDirectional?.reset();return false;}
 // Immediately after this frame's raw draw, not a previous frame receipt.
 if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('Directional raw source draw failed');
 const r=residentTicket,heads=activeLoad?.identity?.rows?.filter(x=>x.head)||[],owned=!!r&&sameOwner(r,sortOwner())&&r.buffer===idBuffer&&r.count===visible&&Number.isSafeInteger(r.seq)&&r.seq<=sortSeq;
 const safe=!!(rootDirectional&&testRun&&ready&&!failed&&!paused&&!reduce&&!manualMode&&!document.hidden&&!introActive&&!passage&&!passageRecovery&&!peelHold&&!pendingResize&&!sortRestarting&&!sortDiscard&&!sortPending&&!sceneState.changing&&!subjectFx.active&&!testState.step.sourceInspection&&geometry.peel<.002&&sceneMix[1]<.002&&celestial.amount<.002&&sceneMix[3]>.999&&!solo);
 const eligible=rootDirectionalSource({active:requested,raw:true,ownerCurrent:owned,ready,safe,scene:sceneKind,face:activeFace.id,headSHA:heads.length===1?heads[0].sha256:null,headRows:heads.length===1?heads[0].count:0,visible,primary:sortedSubjects.headPrimary,head:sortedSubjects.head,room:sortedSubjects.room,copies:sortedSubjects.copies,objects:sortedSubjects.objects});
 let out=null;gl.disable(gl.BLEND);
 try{
  if(eligible){const owner=[activeLoad,worker,sceneEpoch,testRun,activeFace.id,sceneTarget.tex,cv.width+':'+cv.height,'idle',testState.index];out=rootDirectional.render(sceneTarget.tex,fxWeights[17],testState.age,now*.001,owner,{eligible:true,frame:++rootDirectionalFrame,sortEpoch:generation,sortPending:false},false);}
  else rootDirectional?.reset();
  if(out){rootDirectional.present(out.texture);if(out.status==='history-pass')rootDirectionalHistoryFrames++;}else{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,sceneTarget.fb);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null);gl.blitFramebuffer(0,0,cv.width,cv.height,0,0,cv.width,cv.height,gl.COLOR_BUFFER_BIT,gl.NEAREST);}
  window.__rootDirectionalStatus={eligible,status:out?.status||'source / held',epoch:sceneEpoch,rawFrame:rootDirectionalFrame,historyFrames:rootDirectionalHistoryFrames,visible};
 }finally{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.enable(gl.BLEND);}
 historyValid=false;laneHistoryValid=false;effects?.reset();return true;
}
function draw(now,b,bands,travelPulse){if(temporalExitPending){historyValid=false;laneHistoryValid=false;effects?.reset();}registrationRawTicket=null;registrationApplied=false;
  if(passage&&passage.automatic){const r=residentTicket,current=!!r&&sameOwner(r,sortOwner())&&r.buffer===idBuffer&&r.count===visible&&visible>0&&ready&&!failed&&!pendingResize&&!sortRestarting&&!sortDiscard&&!gl.isContextLost();if(!protectedOpticalHandoff.beforeDraw(protectedOpticalFrameInput(r,current,null)))retireProtectedOpticalOutput();}

  gl.enable(gl.BLEND);const pal=paletteNow(phase,Number($('color').value)/100); const bg=pal.bg; gl.bindFramebuffer(gl.FRAMEBUFFER,sceneTarget.fb);gl.drawBuffers(subjectFx.active?[gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]:[gl.COLOR_ATTACHMENT0]);gl.clearBufferfv(gl.COLOR,0,new Float32Array([bg[0],bg[1],bg[2],1]));if(subjectFx.active)gl.clearBufferfv(gl.COLOR,1,new Float32Array([0,0,0,0])); if(!visible){gl.bindFramebuffer(gl.FRAMEBUFFER,null);return;}
  const focal=[cv.height/(2*Math.tan(camera.fov*Math.PI/360)),cv.height/(2*Math.tan(camera.fov*Math.PI/360))];
  activeLightFrame=lightFrame(lightingLook.spatial,pal,{color:fxValue('color'),level:fxValue('glow'),accent:paused||reduce||introActive?[0,0,0]:lightAudio,impact:paused||reduce||introActive?0:lightingLook.accent,geometry,warpAmount:roomWarpAmount(),phase,enabled:$('lighting').checked,screenSpill:passageScreenSpill,neutral:introActive||!!testState?.step.inspect||!!testState?.step.lightOnly});
  gl.useProgram(program); uniforms(program,b,focal);uploadLightFrame(program);gl.uniform1f(u(program,'rawMix'),rawAmount());gl.uniform1f(u(program,'repairMix'),repairAmount());gl.uniform1f(u(program,'repairCoverage'),repairCoverage);
  const peelDraw=residentPeel();gl.uniform1f(u(program,'peelStyle'),peelDraw.peelStyle);
  const renderedPeel=peelDraw.peel;gl.uniform1f(u(program,'peelRelease'),peelDraw.peelRelease);
  gl.uniform4f(u(program,'fixtureHits'),musicStory.accent[0],musicStory.accent[1],musicStory.accent[2],musicStory.harmony*.50+musicStory.voice*.25);gl.uniform1f(u(program,'arrivalRepairGate'),arrivalRepairGate());gl.uniform1f(u(program,'filamentAmount'),introActive||testState?.step.openingDemo?0:filamentMix);gl.uniform1f(u(program,'filamentBeat'),musicStory.strand);gl.uniform1f(u(program,'isolate'),isolateAmount());gl.uniform1f(u(program,'roomDark'),testState?.step.lightOnly?.86:roomDarkness());gl.uniform1f(u(program,'roomRecolor'),testState?.step.lightOnly?0:manualMode?Number($('recolor').value)/100:clamp(Math.max(Number($('recolor').value)/100,.25+.65*intent.room+.22*(visual.arch?.[1]||0)))*openingColor());gl.uniform4fv(u(program,'roomArt'),testState?.step.lightOnly?[0,0,0,0]:visual.arch||[0,0,0,0]);gl.uniform2fv(u(program,'architecture'),geometry.architecture);gl.uniform1f(u(program,'roomWarpAmount'),roomWarpAmount());
  gl.activeTexture(gl.TEXTURE3);
  gl.bindTexture(gl.TEXTURE_2D,historyTargets[historyIndex].tex);
  gl.uniform1i(u(program,'opticalHistory'),3);
  gl.uniform1f(u(program,'opticalStrength'),historyValid ? (1-sceneMix[3])*(visual.arch?.[2]||0)*(manualMode?1:openingBuild()) : 0);
  ['posTex','attrTex','shTex'].forEach((name,i)=>{gl.activeTexture(gl.TEXTURE0+i); gl.bindTexture(gl.TEXTURE_2D,texs[i]); gl.uniform1i(u(program,name),i);});
  gl.uniform1f(u(program,'openingLight'),manualMode||passage||roomArrivalHold>0?1:openingColor());gl.uniform1i(u(program,'arrival'),introActive||starterBridgeAge>0&&openingSubject!=='abstract'?1:0);gl.uniform1f(u(program,'arrivalExposure'),openingExposure());gl.uniform1f(u(program,'formationLight'),ensemble.strength||0);gl.uniform3fv(u(program,'arrivalMusic'),introActive&&!reduce&&!paused?[musicStory.pressure||0,musicStory.harmony||0,musicStory.accent?.[2]||0]:[0,0,0]);gl.uniform1f(u(program,'arrivalGrade'),testState?.step.lightOnly||manualMode||reduce?0:introActive||testState?.step.openingDemo?1:1-easeSine((openingAge-INTRO_END-4)/24));gl.uniform3fv(u(program,'roomOffset'),presentedRoomOffset());gl.uniform4fv(u(program,'celestial'),celestial.values);gl.uniform3fv(u(program,'celestialMotion'),celestial.motion);gl.uniform4fv(u(program,'surfaceClip'),presentedSurfaceClip());gl.uniform1i(u(program,'texWidth'),texWidth);gl.uniform1f(u(program,'visualMode'),0);gl.uniform1i(u(program,"headScene"),isHead()?1:0);gl.uniform4fv(u(program,'sceneMix'),sceneMix);gl.uniform3fv(u(program,'headOffset'),subjectPose.offset);gl.uniformMatrix3fv(u(program,'headRotation'),false,subjectPose.rotation);gl.uniformMatrix3fv(u(program,'headMatrix'),false,geometry.headMatrix);gl.uniformMatrix3fv(u(program,'roomMatrix'),false,geometry.roomMatrix);gl.uniform2fv(u(program,'headField'),geometry.headField);gl.uniform2fv(u(program,'roomField'),geometry.roomField);gl.uniform2fv(u(program,'subjectShapes'),[geometry.headShape,geometry.roomShape]);gl.uniform2fv(u(program,'materialMix'),[geometry.skin,geometry.hair]);gl.uniform4fv(u(program,'headLook'),materialLook.head);gl.uniform4fv(u(program,'roomLook'),materialLook.room);gl.uniform3fv(u(program,'headLamp'),materialLook.lamp);gl.uniform3fv(u(program,'roomPools'),materialLook.pools);gl.uniform4fv(u(program,'regionMaterial'),materialLook.regions);gl.uniform3fv(u(program,'regionalMorph'),geometry.regional);gl.uniform4fv(u(program,'compositionColor'),manualMode||paused||reduce||!$('autoPhases').checked?[.5,.5,.5,.5]:[intent.skin,intent.hair,intent.particles,intent.contrast]);gl.uniform4fv(u(program,'faceRegion'),geometry.region);gl.uniform4fv(u(program,'faceShift'),geometry.shift);gl.uniform1f(u(program,'peel'),renderedPeel);gl.uniform1f(u(program,'peelFade'),peelDraw.peelFade);gl.uniform1f(u(program,'eyeGlow'),eyeGlow);gl.uniform4fv(u(program,'lightingLook'),manualMode||paused||reduce||introActive?[1,1,1,0]:lightingLook.values);gl.uniform1f(u(program,'eyeRole'),lightingLook.eyeRole); gl.uniform1i(u(program,'guidedParticle'),guidedParticleStep(testState?.step)&&!introActive&&!passage&&!passageRecovery?1:0);gl.uniform1f(u(program,'phase'),guidedParticleStep(testState?.step)&&!introActive&&!passage&&!passageRecovery?0:phase); gl.uniform1f(u(program,'motion'),paused||reduce||visual.name==='Still'?0:manualMode||introActive?effectiveMotion():smoothedMotion); gl.uniform1f(u(program,'dissolution'),visual.shape); gl.uniform1f(u(program,'colorAmount'),testState?.step.lightOnly||paused||reduce||visual.name==='Still'?0:Number($('color').value)/100*(manualMode?1:introActive?.18*easeSine((introTime-15)/10):mix(.60,1,easeSine((openingAge-25)/12)))); gl.uniform1f(u(program,'glowAmount'),testState?.step.lightOnly||paused||reduce||visual.name==='Still'||!$('lighting').checked?0:Number($('glow').value)/100*(manualMode||passage||roomArrivalHold>0?1:openingColor())); gl.uniform1f(u(program,'speedAmount'),Number($('speed').value)/100); gl.uniform1f(u(program,'travelPulse'),travelPulse);gl.uniform1f(u(program,'cloudSpin'),visual.spin);gl.uniform1f(u(program,'ringMix'),visual.ring||0);gl.uniform1f(u(program,'ribbonMix'),visual.ribbon||0);gl.uniform1f(u(program,'coverage'),coverage);gl.uniform1f(u(program,'vanish'),visual.vanish);gl.uniform1f(u(program,'glitch'),$('trails').checked&&$('glitchStyle').value==='auto'?visual.glitch*Number($('motion').value)/100:0);gl.uniform1f(u(program,'chapterLight'),visual.light); gl.uniform1f(u(program,'qualityScale'),cv.height/Math.max(1,innerHeight)); gl.uniform4fv(u(program,'lightMix'),visual.name==='Still'?[.7,.7,.7,.7]:lightMix);gl.uniform4fv(u(program,'bands'),introActive||paused||reduce||visual.name==='Still'?[0,0,0,0]:geometryAudio);gl.uniform4fv(u(program,'rhythm'),introActive||paused||reduce||visual.name==='Still'?[0,0,0,0]:geometryRhythm.map((x,i)=>Math.max(x,audibleAccent[i]||0)*($('gentle').checked?.35:1)));gl.uniform4fv(u(program,'lightAudio'),introActive||paused||reduce||visual.name==='Still'?[0,0,0,0]:lightAudio.map(x=>x*($('gentle').checked?.35:1))); gl.uniform1i(u(program,'clean'),$('clean').checked?1:0); gl.uniform1i(u(program,'useSh'),$('sh').checked?1:0); gl.uniform3fv(u(program,'tintA'),pal.tintA); gl.uniform3fv(u(program,'tintB'),pal.tintB); gl.uniform3fv(u(program,'tintC'),pal.tintC); gl.uniform3fv(u(program,'bgColor'),bg);
  const obj=objectFrame.slots,objectDensity=(s,i)=>presentedObjectSamples.groups[i]===s.group?Math.min(1,(presentedObjectSamples.counts[i]||0)/objectCounts[s.group]):0;gl.uniform4fv(u(program,'objectPos[0]'),obj.flatMap(s=>[...s.center,s.size]));gl.uniformMatrix3fv(u(program,'objectMatrix[0]'),false,obj.flatMap(s=>s.matrix));gl.uniform4fv(u(program,'objectStyle[0]'),obj.flatMap(s=>[s.opacity,s.color,s.glow,s.cloud]));gl.uniform4fv(u(program,'objectSky[0]'),obj.flatMap(s=>[s.sky,s.skyMode,s.skyAngle,s.skyTide]));gl.uniform4fv(u(program,'objectInfo[0]'),obj.flatMap((s,i)=>[s.room,objectDensity(s,i),s.twist,s.group]));gl.uniform4fv(u(program,'objectDensityGain'),densityGains({enabled:objectDensityStudy,safe:!!(testRun&&ready&&!manualMode&&!introActive&&!passage&&!passageRecovery&&!sceneState.changing&&sceneKind==='head'&&sceneMix[1]<.003&&geometry.headShape<.002&&geometry.roomShape<.002&&!subjectFx.active&&['auto','natural'].includes($('roomPalette').value)&&residentTicket&&sameOwner(residentTicket,sortOwner())&&residentTicket.buffer===idBuffer&&residentTicket.count===visible&&Number.isSafeInteger(residentTicket.seq)&&residentTicket.seq<=sortSeq&&!failed&&!pendingResize&&!sortRestarting&&!sortDiscard&&!gl.isContextLost()),step:testState?.step,solo,frame:objectFrame,ticket:residentTicket,identity:activeLoad?.identity,sorted:sortedSubjects,budget,visible,weights:fxWeights}));gl.uniform2f(u(program,'objectFaceFade'),...presentedFade);
  gl.uniform4fv(u(program,'pileState'),[ensemble.pile||0,activeLoad?.map.headStart??(total-2*headPointCount),ensemble.pileFill||0,ensemble.pileSpread||0]);const copies=Array.from({length:8},(_,i)=>ensemble.slots[i]||{offset:[0,0,0],scale:1,opacity:0,tint:0});gl.uniform4fv(u(program,'copyTransform[0]'),copies.flatMap(c=>[...c.offset,c.scale]));gl.uniform4fv(u(program,'copyStyle[0]'),copies.flatMap(c=>[c.opacity,c.tint,c.stretchX??1,c.stretchZ??1]));gl.uniform3fv(u(program,'copyTreatment[0]'),copies.flatMap(c=>c.treatment||[0,0,0]));const maskMode=subjectFx.active?({copy:1,region:2,additive:3,object:4}[subjectFx.scope]||0):0;gl.uniform2f(u(program,'isolationMask'),maskMode,subjectFx.scope==='object'?subjectFx.objectSlot||0:subjectFx.slot||0);gl.uniform4fv(u(program,'isolationRegion'),activeFace.regions[subjectFx.region]||activeFace.regions[0]);drawSplats(0,visible);gl.bindVertexArray(null);if(registrationPlan){if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('Registration source draw failed');if(registrationPlan.tex===sceneTarget.tex&&registrationResidentCurrent(registrationPlan.t))registrationRawTicket=residentTicket;}if(now<blankRecoveryUntil&&!testRun){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,sceneTarget.fb);gl.readBuffer(gl.COLOR_ATTACHMENT0);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null);gl.blitFramebuffer(0,0,cv.width,cv.height,0,0,cv.width,cv.height,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.FRAMEBUFFER,null);}else if(!directionalRootPost(now)){isolateSubjects(pal);post(now,pal);}try{sampleVisibility(now);}catch(err){console.warn('Visibility probe disabled',err);probeDisabled=true;gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);gl.bindFramebuffer(gl.FRAMEBUFFER,null);}
  return true;
}

function formationView(view){
  const R=subjectPose.rotation,v=clamp(ensemble.serpentView||0)*1.15,away=normalize([-R[3]+v*R[0]+.10*R[6],-R[4]+v*R[1]+.10*R[7],-R[5]+v*R[2]+.10*R[8]]);
  const right=normalize(cross(away,[0,0,1])),up=normalize(cross(right,away));
  const subjects=[{offset:[0,0,0],scale:1},...ensemble.slots.filter(s=>s.opacity>.002)];
  const mid=[0,1,2].map(i=>(Math.min(...subjects.map(s=>s.offset[i]))+Math.max(...subjects.map(s=>s.offset[i])))*.5);
  const focus=C.map((x,i)=>x+subjectPose.offset[i]+mid[i]);
  const tan=Math.tan(view.fov*Math.PI/360),aspect=cv.width/cv.height;
  let radius=Math.max(3.4,(ensemble.pile||0)*(10.5+2.1*(ensemble.pileSpread||0)));
  for(const item of subjects){const p=sub(item.offset,mid),r=item.scale*sceneMix[2]*1.18;
    radius=Math.max(radius,dot(p,away)+r+1.12*Math.max((Math.abs(dot(p,right))+r)/(tan*aspect),(Math.abs(dot(p,up))+r)/tan));}
  const w=easeSine(clamp(ensemble.strength/.48));
  return {aim:mix3(view.aim,focus,w),eye:mix3(view.eye,focus.map((x,i)=>x+away[i]*radius),w),fov:view.fov};
}
// The group shot moves along an exterior arc. Both its look and its distance
// reach the fitted frame before the complete copies finish fading in.
let compositionShot=null,skyShot=null;
function compositionCamera(view,dt,plan){
 if(compositionShot?.id!==plan.id){
   compositionShot={id:plan.id,eye:camera.eye.slice(),yaw:camera.yaw,pitch:camera.pitch,fov:camera.fov,age:0};
 }
 const s=compositionShot;s.age+=dt;
 const q=clamp(s.age/6),t=q*q*q*(10+q*(-15+6*q));
 const A=sub(s.eye,view.aim),B=sub(view.eye,view.aim);
 const az=mixAngle(Math.atan2(A[1],A[0]),Math.atan2(B[1],B[0]),t);
 const el=mix(Math.atan2(A[2],Math.hypot(A[0],A[1])),Math.atan2(B[2],Math.hypot(B[0],B[1])),t);
 const rad=mix(Math.hypot(...A),Math.hypot(...B),t);
 const eye=view.aim.map((x,i)=>x+rad*[Math.cos(az)*Math.cos(el),Math.sin(az)*Math.cos(el),Math.sin(el)][i]);
 const d=sub(view.aim,camera.eye);
 return {eye,yaw:mixAngle(s.yaw,Math.atan2(-d[0],-d[1]),t),pitch:mix(s.pitch,Math.atan2(d[2],Math.hypot(d[0],d[1])),t),fov:mix(s.fov,view.fov,t)};
}
function directedGeometry(plan){
 if(!plan||!['geometry','peel'].includes(plan.family))return {mode:-1,musical:!!plan&&!plan.opening&&!plan.auxiliary&&plan.phase==='hold'&&['portrait','optics'].includes(plan.family)};
 const peeling=plan.family==='peel';
 return {mode:peeling?8:plan.variant,target:peeling?'head':plan.target,region:plan.region,
   musical:!peeling,sign:plan.sign,axis:plan.axis,progress:plan.progress,fullPeel:peeling&&plan.full,
   vanishPeel:peeling&&(pairedFaces||plan.variant==='detach'),peelStyle:({slices:1,detach:2,strata:3,embers:4})[plan.variant]||0};
}
function createDrift(){
 let age=0,source=null;
 function clear(){age=0;source=null;}
 function advance(s){
  if(!s.allowed||!s.connected||s.jump||!(s.dt>0&&s.dt<=.2)||!s.source){
   clear();return;
  }
  if(source!==s.source){source=s.source;age=0;}
  age+=s.dt;
 }
 function uniform(base,limit,strength){
  if(!age||!(base>.004&&base<limit&&limit<=1&&strength>0&&strength<=1))return base;
  // Existing postFS reads m directly and folds .25*m into its registration.
  // Stay entirely inside the already executing branch and its control range.
  const wave=.5-.5*Math.asin(.96*Math.cos(age*2*Math.PI/7.4))/Math.asin(.96);
  const ramp=Math.min(1,age/1.2);
  return base+Math.min(limit-base,.20)*strength*ramp*ramp*(3-2*ramp)*(.035+.66*wave);
 }
 return {advance,uniform,clear};
}

const registration=createDrift();
let registrationOwner=null,registrationPendingDt=0,registrationPlan=null,registrationRawTicket=null,registrationApplied=false;
function clearRegistration(){registration.clear();registrationOwner=null;registrationPendingDt=0;registrationPlan=null;registrationRawTicket=null;registrationApplied=false;}
function registrationResidentCurrent(t=residentTicket){
 return !!(t&&t===residentTicket&&sameOwner(t,sortOwner())&&t.buffer===idBuffer&&t.count===visible&&Number.isSafeInteger(t.seq)&&t.seq<=sortSeq&&ready&&visible>0&&!failed&&!pendingResize&&!sortRestarting&&!sortDiscard&&!gl.isContextLost()&&
 (sortedSubjects.headPrimary>0||sortedSubjects.roomBase>0||sortedSubjects.objectSlots?.some(n=>n>0)));
}
function advanceRegistration(now,available,compositionDt,measured){
 const lease=opticalPhrasing.diagnostics();
 const live=!silent&&['local','tab','mic','device'].includes(measured?.source)&&Number.isFinite(measured?.time)&&audibleFrame?.dt>0&&!audioFrame.section?.silence;
 const allowed=masterAuto&&!!masterPlan&&masterMix.allowOpticalChange===true&&masterPlan.scoreMood!=='quiet'&&available&&ready&&!failed&&!paused&&!reduce&&!manualMode&&!test&&!testState&&!testRun&&
  !experimentActiveForDrift()&&!passage&&!passageRecovery&&!sceneState.changing&&!sourceWaiting&&!subjectFx.active&&!introActive&&visual?.name!=='Still'&&
  !document.hidden&&now>=blankRecoveryUntil&&cloudGuard.status()!=='recovery'&&$('glitchStyle').value==='auto'&&$('autoPhases').checked&&fxValue('glitchAmount')>0&&
  fxValue('colorDrift')>0&&!lease.pending&&lease.lead>=0&&opticalPhrasing.active(lease.lead)&&fxWeights[lease.lead]>.001&&(masterMix.lead<0||masterMix.lead===lease.lead)&&
  sourceReady()&&(silent||live)&&!audibleFrame?.jump&&compositionDt>0&&compositionDt<=.2&&registrationResidentCurrent();
 if(!allowed){clearRegistration();return;}
 const owner=[activeLoad,worker,sceneEpoch,loadSerial,generation,sceneKind,activeFace.id,masterPlan.id,lease.serial,silent?'watch':measured.source,measured?.serial??null];
 if(!registrationOwner||!owner.every((v,i)=>Object.is(v,registrationOwner[i]))||registrationPendingDt+compositionDt>.2){clearRegistration();registrationOwner=owner;}
 registrationPendingDt+=compositionDt;
 registrationPlan={t:residentTicket,tex:sceneTarget.tex,owner:registrationOwner};
}
function driftUniform(){
 const opening=manualMode?1:openingBuild(),base=glitchColorDrift*opening;
 if(!registrationPlan||registrationPlan.owner!==registrationOwner||registrationPlan.t!==registrationRawTicket||registrationPlan.tex!==sceneTarget.tex||!registrationResidentCurrent(registrationRawTicket))return base;
 if(!registrationApplied&&registrationPendingDt>0){registration.advance({allowed:true,connected:true,source:registrationOwner,dt:registrationPendingDt,jump:false});registrationPendingDt=0;registrationApplied=true;}
 return registration.uniform(base,fxValue('colorDrift')*($('gentle').checked?.45:1)*opening,fxValue('glitchAmount'));
}
function experimentActiveForDrift(){return !!solo;}

let festivalCameraAt;
if(!solo){
 // These materials also render the regular object, sky and tapestry passages.
 try{
  materials=(await import('../festival/materials.mjs?v=score2')).createMaterials();
 }catch(e){console.warn('Optional scenes unavailable',e)}
 if(isNyeRoute(location.pathname)&&$('rehearse')){
  try{
   const [player,camera]=await Promise.all([import('../festival/player.mjs?v=solstice44'),import('../festival/camera-contract.mjs?v=solstice22')]);
   festivalCameraAt=camera.cameraAt;
   festival=player.install({rehearsalOnly:test,preludeRehearsal:test});
   $('rehearse').disabled=false;
  }catch(e){
   console.warn('New Year show unavailable',e);
   $('nyeTiming').textContent='New Year show unavailable. Reload to retry.';
  }
 }
 cv.addEventListener('webglcontextlost',()=>{festival?.leave();materials?.retire?.(masterPlan);materials?.hide()});
}
function loop(now){
  if(failed){clearRegistration();return;} requestAnimationFrame(loop); if(document.hidden){clearRegistration();lastFrame=now;return;} try { const elapsed=Math.max(0,now-lastFrame),steps=frameSteps(elapsed);let dt=steps.camera,compositionDt=0;lastFrame=now;
 if(festival?.intercept(performance.now(),ready&&sourceReady()&&!paused&&!reduce&&!sceneLoading,ready&&visible>0&&frameCurrent())){
   if(festivalMaterialPlan||masterPlan?.material)materials?.retire?.(festivalMaterialPlan||masterPlan);festivalMaterialPlan=null;materials?.hide();frameDirty=true;historyValid=false;laneHistoryValid=false;lastActualDraw=0;return
 }
 const festivalLease=festival?.normalLease?.()||null;
 if((festivalLease?.id??null)!==festivalNormalOwner){if(festivalMaterialPlan)materials?.retire?.(festivalMaterialPlan);festivalNormalOwner=festivalLease?.id??null;festivalMaterialPlan=festivalLease&&masterPlan?.material?masterPlan:null;}
 if(festivalLease&&festivalMaterialPlan&&(festivalLease.phase==='recovery'||festivalLease.elapsed>=6)){materials?.retire?.(festivalMaterialPlan);materials?.hide();festivalMaterialPlan=null;}
 if(sceneLoading){openingGradeClock.interrupt();clearRegistration();lastFrame=now;return;}
 if(gl&&probeFence)try{pollVisibility(now);}catch(err){console.warn('Visibility probe disabled',err);probeDisabled=true;if(probeFence)gl.deleteSync(probeFence);probeFence=null;}
 if(silent&&['local','tab','mic','device'].includes(window.roomMusic?.source))silent=false;
 const connected=sourceReady();
 if(!connected){materials?.hide();openingGradeClock.interrupt();clearRegistration();
   drawCount=0;activeReportMs=0;reportTime=now;lastReport=now;lastActualDraw=0;qualityGovernor.reset();
   // Keep the last presented frame while waiting for audio; resize on the next draw.
   watchAudio(null,0,false);readTransport(0,null,false);
   if(!sourceWaiting){sourceWaiting=true; $('sourceGate').hidden=false; gateControls(true); panel('music');}
   if(roam.leg)roam.leg.start+=elapsed;if(transition)transition.start+=elapsed;
   if(Number.isFinite(autoResumeAt)&&autoResumeAt>0)autoResumeAt+=elapsed;
   fpsWindowStart=now;fpsWindowDraws=0;fpsWorstGap=0;lastFpsDraw=0;return;
 }
 if(sourceWaiting){historyValid=false;laneHistoryValid=false;effects?.reset();frameDirty=true;if(!ready||!visible)$('loading').hidden=false;sourceWaiting=false;$('sourceGate').hidden=true;gateControls(false);if(!test&&$('musicPanel').hidden)panel(null);if(!musicStarted){musicStarted=true;lastManual=-Infinity;}}
 const audio=window.roomMusic;
 const sample=audio&&['local','tab','mic','device'].includes(audio.source)?audio.visualTransport():null;
 const measured=watchAudio(sample,elapsed/1000,!paused&&!reduce&&!test&&!solo);
 const clockLost=!!sample&&!measured;
 audibleFrame=readTransport(elapsed/1000,measured,!document.hidden&&!paused);
 // Pointer and keyboard navigation keep working while the visual transport is paused.
 if(!paused)dt=Math.min(steps.camera,.065);
 const guidedClock=manualMode||!!testRun;
 compositionDt=ready&&(!introActive||visible>0)&&!paused?(measured&&!guidedClock?audibleFrame.dt:dt):0;
 if(audibleFrame.jump)lastCameraAudioAdvance=-Infinity;else if(audibleFrame.dt>0)lastCameraAudioAdvance=now;
 const opticalAudioSource=audio?.source||null;if(audibleFrame.jump||opticalAudioSource!==lastOpticalAudioSource){materials?.retire?.();historyValid=false;laneHistoryValid=false;effects?.reset();}lastOpticalAudioSource=opticalAudioSource;
 const cameraClockDt=ready&&!paused&&(!measured||guidedClock||now-lastCameraAudioAdvance<180)?Math.min(dt,.065):0;
 const audibleElapsed=compositionDt>0?(guidedClock?compositionDt:Math.min(audibleFrame.elapsed,.20)):0;
 const lost=Math.max(0,elapsed-dt*1000);if(lost){if(roam.leg)roam.leg.start+=lost;if(transition)transition.start+=lost;}const recoverWindowGap=windowGapRecovery({elapsed,hidden:document.hidden,passage,ready,visible,paused,reduced:reduce,intro:introActive,manual:manualMode,dragging,keys:keys.size});if(recoverWindowGap){clearRegistration();frameDirty=true;if(!frameCurrent())sortDirty=true;}const maintainSourceGap=boundedFrameGap&&foregroundSourceGap({elapsed,hidden:document.hidden,ready,visible,paused,reduced:reduce,intro:introActive,manual:manualMode,dragging,keys:keys.size,passage,recovery:passageRecovery,changing:sceneState.changing,owner:registrationResidentCurrent(),source:sourceReady()&&!!activeLoad?.identity?.rows?.length&&residentTicket?.load===activeLoad,jump:audibleFrame.jump,contextLost:gl.isContextLost(),ordinary:masterPlan?.family==='object'||(test===true&&!!testRun&&!!testState?.step?.object&&!testState.step.inspect&&!testState.step.passage),hadDraw:lastDraw>0});if(maintainSourceGap){clearRegistration();historyValid=false;laneHistoryValid=false;effects?.reset();frameDirty=true;if(!frameCurrent())sortDirty=true;}if(document.hidden||elapsed>2000&&!recoverWindowGap&&!maintainSourceGap){clearRegistration();fpsWindowStart=now;fpsWindowDraws=0;fpsWorstGap=0;lastFpsDraw=0;drawCount=0;activeReportMs=0;reportTime=now;qualityGovernor.reset();lastReport=now;lastActualDraw=0;if(roam.leg)roam.leg.start+=dt*1000;if(transition)transition.start+=dt*1000;return;} frameMean=frameMean*.95+Math.min(elapsed,250)*.05; const speed=Number($('speed').value)/100; if(!paused&&!reduce&&visual?.name!=='Still') phase+=compositionDt*(.82+speed*1.6);
  // Once the first cloud was presented, neither a pending sort nor audio preroll
  // should stall the reveal. Keep the transport and the director on audio time.
  if(introActive&&introPresented&&ready&&visible>0&&!paused){
    const advance=publicCloudOpening?Math.min(elapsed/1000,1):cameraClockDt;
    introTime=Math.min(INTRO_END,introTime+advance);
  }
  updateMusicArc(paused?0:measured?Math.min(.2,audibleFrame.elapsed):dt,clockLost);testState=updateTest(compositionDt,now);
  syncSceneBudget();masterAuto=!manualMode&&!reduce&&$('autoPhases').checked&&$('sceneChoice').value==='auto'&&(!testState||testState.step.scene==='auto')&&$('dissolveView').value==='auto'&&Number($('dissolve').value)===0;
  const available=ready&&visible>0&&!passageRecovery&&roomArrivalHold<=0&&!introActive&&!protectedArrival()&&!dragging&&!keys.size&&!transition&&!stunt&&!returningOrbit&&now>=autoResumeAt&&now>=viewRecoverUntil&&now-lastManual>12000;
  if(!paused){
    const hardSettled=(solo||objectFrame.slots.every(s=>s.opacity<.02))&&ensemble.strength<.035&&celestial.amount<.025;
    const settled=hardSettled&&(visual?.shape||0)<.12&&geometry.peel<.035&&!cloudGuard.active()&&geometry.headField.every(v=>Math.abs(v)<.10)&&geometry.roomField.every(v=>Math.abs(v)<.10)&&Math.abs(geometry.architecture[1])<.04;
    if(!masterPlan||!masterEffectAffinity)masterEffectAffinity=effectProfiles.map((p,k)=>effectAffinity(k,artProfile));
    masterPlan=masterDirector.update(publicCloudOpening&&introActive?0:audibleElapsed,{materialsReady:!!materials&&!introActive&&!starterBridgeAge,materialObjects:materials?.objects,covered:materials?.coverage??0,enabled:masterAuto,available:available&&!(starterBridgeAge>0&&(openingBridgeProof?.mode==='fallback-armed'||!openingBridgeProof&&masterPlan?.opening&&masterPlan.age>=masterPlan.length*.55)),busy:!!passage||sceneState.changing,settled,hardSettled,spatialReady:settled&&!orbitAnchor,
      scene:sceneKind,soloSubject:solo?.subject,canNavigate:!solo&&$('autoMove').checked,subjectVisibility:{head:(sortedSubjects.head>0?1:0)*sceneMix[3]*(1-presentedFade[0])*(1-Math.max(geometry.headShape,celestial.values[0])),room:(sortedSubjects.room>0?1:0)*sceneMix[1]*(1-Math.max(geometry.roomShape,celestial.values[1])),ball:(sortedSubjects.objects>0?1:0)*Math.max(0,...objectFrame.slots.filter(s=>s.group===11).map(s=>s.opacity)),can:(sortedSubjects.objects>0?1:0)*Math.max(0,...objectFrame.slots.filter(s=>s.group===12).map(s=>s.opacity)),sponge:(sortedSubjects.objects>0?1:0)*Math.max(0,...objectFrame.slots.filter(s=>s.group===14).map(s=>s.opacity)),cheese:(sortedSubjects.objects>0?1:0)*Math.max(0,...objectFrame.slots.filter(s=>s.group===13).map(s=>s.opacity)),abstract:Math.max(sceneMix[3]*Math.max(geometry.headShape,celestial.values[0]),sceneMix[1]*Math.max(geometry.roomShape,celestial.values[1]))},maxCopies:copyCapacity(),pileReady:sceneKind==='head'&&budget>=headPointCount+96*1000,largeEnsembles:headPointBudget>=5*headPointCount,story:musicStory,profile:artProfile,grid:audibleFrame.grid,sceneEvents:()=>visualEvents(window.roomMusic,!!audioFrame.section),
      time:audibleFrame.time,track:trackThemeKey,motif:audioFrame.section?.motifId??audioFrame.section?.id??null,jump:audibleFrame.jump,effectAffinity:masterEffectAffinity,portraitOpticalBias:automaticPostSourceGrade()&&$('roomPalette').value==='auto'&&!introActive&&!passage&&!passageRecovery&&!sceneState.changing&&!paused&&!reduce&&!document.hidden&&!festivalLease,
      layers:ensemble.strength,abstract:Math.max(visual?.shape||0,celestial.amount),cloudReady:cloudGuard.status()!=='recovery',festivalLease});
    masterMix=masterDirector.controls(audibleElapsed);
    if(masterPlan&&masterPlan.id!==lastDirected){
      lastDirected=masterPlan.id;
      if(masterPlan.family==='subject'){if(sceneKind!==masterPlan.subject)sceneMixer.request(masterPlan.subject,masterPlan.transitionSeconds);}
      else if(masterPlan.family==='object'){const target=masterPlan.target==='room'?'room':'head';if(sceneKind!==target)sceneMixer.request(target,masterPlan.transitionSeconds);}
      else if(masterPlan.family==='spatial'){
        if(layouts[masterPlan.variant])sceneMixer.request(masterPlan.variant,masterPlan.transitionSeconds);
        else {startPassage(masterPlan.variant,masterPlan.side,true,masterPlan.id);if(!passage){masterDirector.reject(masterPlan.id);masterPlan=null;masterMix=masterDirector.controls(0);}}
      }
    }
  }
  advancePassage(cameraClockDt);
  const layoutReady=!sceneState.changing||!!passage||!!passageRecovery||
   destinationReady(layouts[sceneState.targetKind][3]>.05,layouts[sceneState.targetKind][1]>.05);
  const automaticCrossing=masterAuto&&!test&&!solo&&!passage&&!passageRecovery&&!introActive&&!festivalLease;
  if(!layoutReady&&automaticCrossing)sortDirty=true;
  const rollback=crossingWatch.update(!paused&&compositionDt>0&&!dragging&&!keys.size?elapsed/1000:0,
   automaticCrossing?sceneState:null,layoutReady);
  if(rollback)recoverLayout(rollback);
  if(!paused){const spill=passage?.frame?.screenSpill|| (passageRecovery?passageRecovery.spill*(1-easeSine(passageRecovery.age/passageRecovery.duration)):0);passageScreenSpill+=clamp(spill-passageScreenSpill,-cameraClockDt*.65,cameraClockDt*.65);}roomArrivalHold=Math.max(0,roomArrivalHold-compositionDt);const recoveryFrame=advancePassageRecovery(cameraClockDt),routeFrame=passage?.frame;const nextScene=routeFrame?{mode:passage.automatic?'auto':sceneState.mode,kind:routeFrame.kind,targetKind:routeFrame.targetKind,values:routeFrame.values.slice(),progress:routeFrame.progress,age:routeFrame.age,changing:true}:recoveryFrame??sceneMixer.update(masterAuto?audibleElapsed:compositionDt,{directed:masterAuto,advance:!introActive&&((!paused&&!reduce)||$('sceneChoice').value!=='auto')&&layoutReady,allow:!solo&&!masterAuto&&!(musicStory.drop&&musicStory.impactLane==='space')&&!passage&&!introActive&&(!protectedArrival()||arrivalEnvelope().scene>=1)&&!manualMode&&!paused&&!reduce&&!stunt&&!transition&&!dragging&&!keys.size&&$('autoMove').checked,cue:!!musicStory.major||musicStory.anticipation>.19,energy:musicStory.energy,profile:artProfile,intent,time:musicPresence>.05?(audibleFrame?.time??0):openingAge,motif:audioFrame.section?.motifId!=null?trackThemeKey+":"+audioFrame.section.motifId:null,onChoice:(next,from)=>{if(passage||manualMode||testState&&testState.step.scene!=='auto')return false;if(ensemble.strength>.12||celestialDirector.pending()||objectFrame.slots.some(s=>s.opacity>.05))return 'defer';if(from==='room'&&next==='head'){if(geometry.roomShape>.12||geometry.mode!=='still')return 'defer';startPassage('windowReverse',Math.random()<.5?-1:1,true);return true;}if(from!=='head')return false;if(geometry.mode!=='still'||geometry.headShape>.12)return 'defer';const variants=next==='room'?['window','window','window','direct']:next==='portrait'?['eyes','return']:['nested'];startPassage(variants[Math.floor(Math.random()*variants.length)],Math.random()<.5?-1:1,true);return true;}});if(nextScene.kind!==sceneKind){const wasHead=isHead();sceneKind=nextScene.kind;lastTransitionReason=(musicStory.major?.type||(musicStory.planned?'approaching '+musicStory.planned.type:'scene evolution'))+' · '+sceneLabels[sceneKind];const names=isHead()?['inside','front','left','back','right','low']:['seat','room','doorway','back','kitchen','floor'];['seat','room','door','back','kitchen','floor'].forEach((id,i)=>$(id).textContent=names[i]);roam.leg=null;orbitAnchor=null;orbitMix=0;returningOrbit=false;if(isHead()&&!passage){headClock=0;portraitShots.reset();headHandoff={eye:camera.eye.slice(),forward:basis().forward.slice(),age:0,duration:12,fov:camera.fov};}if(!isHead()&&!passage){roomArrivalHold=18;repairSmooth=1;beginRoam(now,true);}if(manualMode||!$('autoMove').checked)station(isHead()?'room':'seat');sortDirty=true;frameDirty=true;}if(!passage&&(sceneState.targetKind!==nextScene.targetKind||sceneState.changing!==nextScene.changing))retireSort();
  sceneState=nextScene;sceneMix=nextScene.values;if(!paused&&!reduce&&!introActive&&!passage)poseClock+=compositionDt*(protectedArrival()?arrivalEnvelope().clock:1);const nextVisual=chapterFrame(ready?compositionDt:0);const sampleStep=testState?.step;const guidedParticles=guidedParticleStep(sampleStep)&&!introActive&&!passage&&!passageRecovery;const sampleEnvelope=testState?testEnvelope(Math.max(0,testState.age-testSettle),Math.max(1,sampleStep.duration-testSettle),4):0;const cloudSample=sampleStep?.cloud?(guidedParticles?particleShape(testState.age-testSettle,sampleStep.duration-testSettle)/.96:testEnvelope(testState.age-testSettle-2,8,3)):0;
    if(!paused){const directedSky=masterAuto&&masterPlan?.family==='celestial';const forced=sampleStep?.celestial??(directedSky?masterPlan.variant:null);const eligible=!masterAuto&&!introActive&&!protectedArrival()&&!passage&&!sceneState.changing&&!stunt&&!returningOrbit&&!manualMode&&!reduce&&$('autoPhases').checked&&$('autoMove').checked&&$('dissolveView').value==='auto'&&Number($('dissolve').value)===0&&ensemble.strength<.025&&!ensembleDirector.running()&&(!sampleStep||sampleStep.scene==='auto');celestial=celestialDirector.update(compositionDt,{allowed:eligible,settled:!sceneState.changing&&(geometry.mode==='still'||celestial.amount>.002),head:sceneMix[3],room:sceneMix[1],story:musicStory,profile:artProfile,cue:!!musicStory.major||intent.phraseChanged,forced,forcedScope:(directedSky?masterPlan.target==='room':sampleStep?.scene==='room')?[0,1]:[1,0],forcedProgress:directedSky?(masterPlan.opening?Math.max(.30,masterPlan.progress):masterPlan.progress):clamp((testState?.age-testSettle)/Math.max(1,(sampleStep?.duration||1)-testSettle)),enabled:!introActive&&!reduce&&!manualMode&&!passage});}
  const coverTarget=!introActive&&!manualMode&&!paused&&!reduce&&$('autoMove').checked&&now-lastManual>12000&&!isHead()&&sideRoomLeg()?1:0;
  sideRoomCover=mix(sideRoomCover,coverTarget,1-Math.exp(-dt/(coverTarget>sideRoomCover?.65:2.8)));
  if(!introActive&&!manualMode&&!paused&&$('autoPhases').checked&&$('dissolveView').value==='auto'){
    // All additive musical/scene terms belong to the target, never to the smoothed output.
    const head=isHead(),base=Math.max(nextVisual.shape,(!passage&&(!sampleStep||sampleStep.scene==='auto')) ? .55*(musicStory.impactGeometry||0) : 0,.18*sideRoomCover,sceneState.changing?.10*Math.sin(Math.PI*sceneState.progress):0);
    const requested=masterAuto?(masterPlan?.family==='cloud'?.96*masterPlan.dominance:Math.min(.055,base)):clamp(base+.035*artProfile.anticipation+.022*musicStory.bass*(1-base));
    nextVisual.shape=Math.max(manualMorph,cloudGuard.update(compositionDt,{requested,head,abstract:masterAuto?masterPlan?.family==='cloud':abstractPhase(phaseIndex),strength:artProfile.drive,openingAge,enabled:true,allowBurst:(masterAuto?masterPlan?.family==='cloud':!celestialDirector.pending())&&!protectedArrival()&&!passage&&!sceneState.changing&&!stunt&&!returningOrbit&&now>=viewRecoverUntil}));
  }else if(introActive)cloudGuard.reset();
  // Gate the target, not the previous smoothed morph (which would accumulate attenuation).
  if(sampleStep&&sampleStep.scene!=='auto'&&!introActive){nextVisual.shape=sampleStep.cloud?cloudSample*.96:0;nextVisual.ring=sampleStep.ring?cloudSample*.85:0;nextVisual.ribbon=sampleStep.ring?cloudSample*.6:0;nextVisual.glitch=0;nextVisual.arch=[0,0,0,0];nextVisual.raw=0;nextVisual.vanish=0;nextVisual.echo=0;nextVisual.orbit=sampleStep.ring?cloudSample:0;nextVisual.light=.8;}if(passage||passageRecovery){nextVisual.shape=0;nextVisual.ring=nextVisual.ribbon=nextVisual.glitch=nextVisual.echo=0;nextVisual.arch=[0,0,0,0];nextVisual.light=.78;}else if(protectedArrival()){const a=arrivalEnvelope();nextVisual.shape*=a.geometry;for(const k of ['ring','ribbon','orbit','echo','glitch','vanish','raw'])nextVisual[k]*=a.effects;nextVisual.arch=nextVisual.arch.map(v=>v*a.effects);nextVisual.light=mix(.56,nextVisual.light,a.material);}
  if(celestial.amount>.002){nextVisual.shape*=1-celestial.amount;nextVisual.ring*=1-celestial.amount;nextVisual.ribbon*=1-celestial.amount;}
  if(masterAuto&&masterPlan?.family==='cloud'){
    nextVisual.ring=masterPlan.variant==='ring'?.96:0;
    nextVisual.ribbon=masterPlan.variant==='ribbon'?.96:0;
    nextVisual.orbit=.92;
  }
  nextVisual.ring*=easeSine((nextVisual.shape-.18)/.50);nextVisual.ribbon*=easeSine((nextVisual.shape-.18)/.50);
  visual=(!introActive&&!manualMode&&!paused&&!reduce&&openingAge>INTRO_END)?smoothScene(visual,nextVisual,dt):nextVisual;
  // Automatic morph is bounded by the time envelope, not a permanent intensity ceiling.
  visual.shape=clamp(visual.shape);if(!introActive&&!manualMode&&nextVisual.shape<visual.shape&&nextVisual.shape<.10)visual.shape=mix(visual.shape,nextVisual.shape,1-Math.exp(-dt/1.2));if(guidedParticles){visual.shape=reduce?0:particleShape(testState.age-testSettle,sampleStep.duration-testSettle);visual.ring=visual.ribbon=visual.spin=0;}
  if(!paused){geometry=geometryDirector.update(compositionDt,{enabled:!reduce,shape:visual.shape,manual:manualMode||!$('autoPhases').checked||$('dissolveView').value!=='auto'||Number($('dissolve').value)>0,opening:introActive||(sampleStep?.mode==null&&protectedArrival()&&arrivalEnvelope().geometry<1),changing:sceneState.changing||(!masterAuto&&(!sampleStep||sampleStep.scene==='auto')&&(celestialDirector.pending()||sceneMix[3]>.98&&ensembleDirector.pending()&&budget*(sceneMix[1]>.003?.35:1)>=348336))||(musicStory.drop&&musicStory.impactLane==='space'),mixValues:sceneMix,profile:artProfile,story:{...musicStory,pressure:musicStory.pressure*masterGain('geometry'),impactGeometry:musicStory.impactGeometry*masterGain('geometry'),drop:musicStory.drop&&musicStory.impactLane==='geometry',impact:musicStory.impactGeometry||0},cue:!!musicStory.major||musicStory.drop&&musicStory.impactLane==='geometry'||intent.phraseChanged&&intent.drama>.64,phaseIndex,motion:Number($('motion').value)/100,forced:passage||passageRecovery||celestial.amount>.002?{mode:-1}:masterAuto?directedGeometry(masterPlan):sampleStep&&sampleStep.scene!=='auto'?{mode:sampleStep.mode??-1,target:sampleStep.target||'head',region:sampleStep.region,compressAll:sampleStep.compressAll,fullPeel:sampleStep.fullPeel,peelStyle:sampleStep.peelStyle||0,vanishPeel:sampleStep.vanishPeel,progress:sampleStep.peelProgress??clamp((testState.age-testSettle)/Math.max(1,sampleStep.duration-testSettle))}:null});if(reduce){geometry.headShape=geometry.roomShape=visual.shape;}if(sampleStep&&sampleStep.scene!=='auto'&&!introActive){geometry.headShape=geometry.roomShape=visual.shape;if(sampleStep.cloudTarget){geometry.headShape=sampleStep.cloudTarget==='head'?visual.shape:0;geometry.roomShape=sampleStep.cloudTarget==='room'?visual.shape:0;geometry.mode=sampleStep.cloudTarget+' only / dissolution';}if(sampleStep.mode===6){const melt=sampleEnvelope*.15;geometry.headShape=sampleStep.target==='head'?melt:0;geometry.roomShape=sampleStep.target==='room'?melt:0;}if(sampleStep.material){geometry.skin=.15+.8*Math.sin(Math.PI*testState.age/sampleStep.duration)**2;geometry.hair=1-geometry.skin;}}}
  // The isolated particle study uses a fixed head scale and a fixed camera.
  if(guidedParticles)geometry.growth=1;
  // The public opening cloud belongs to the outgoing head, never the room.
  if((publicCloudOpening&&introActive||starterBridgeAge>0)&&!passage&&!passageRecovery&&!testState&&!manualMode&&!reduce)geometry.roomShape=0;
  if(passage&&routeFrame){
    // Use one transform for both shader and sorter, including while the room is growing.
    const g=neutralGeometry(),blend=easeSine(passage.age/4),prior=passage.initialGeometry;
    for(const k of ['headMatrix','roomMatrix','headField','roomField','shift'])g[k]=mix3(prior[k],g[k],blend);
    g.architecture=[prior.architecture?.[0]||0,(prior.architecture?.[1]||0)*(1-blend)];g.region=prior.region.slice();g.peel=prior.peel*(1-blend);g.peelFade=(prior.peelFade||0)*(1-blend);g.peelRelease=(prior.peelRelease||0)*(1-blend);g.peelStyle=prior.peelStyle||0;g.skin=geometry.skin;g.hair=geometry.hair;
    g.headShape=routeFrame.headShape;g.roomShape=routeFrame.roomShape;g.mode='passage / '+routeFrame.stage;geometry=g;
    subjectPose={...passage.frozenPose,...routeFrame.headAngles,offset:routeFrame.headOffset.slice(),rotation:routeFrame.headRotation.slice()};sceneMix=routeFrame.values.slice();
  }else{subjectPose=passageRecovery?.holdHead?structuredClone(passageRecovery.pose):guidedParticles?headPose(0,sceneMix,0):headPose(poseClock,sceneMix,artProfile.drive,geometry.rotation);if(poseRelease&&!passageRecovery?.holdHead){poseRelease.age+=paused?0:compositionDt;subjectPose=blendHeadPose(poseRelease.from,subjectPose,poseRelease.age/6);if(poseRelease.age>=6)poseRelease=null;}if(!sceneState.changing){sceneMix=fitGeometry(geometry,sceneMix,subjectPose);if(sceneKind==='portrait'&&sceneMix[1]>.98&&geometry.roomShape<.025&&geometry.headShape<.025&&celestial.amount<.002&&geometry.roomField.every(x=>Math.abs(x)<.02)&&geometry.roomMatrix.every((x,i)=>Math.abs(x-(i%4===0?1:0))<.02)){const w=easeSine(sceneState.age/12);sceneMix[2]*=1+w*(.24*Math.sin(poseClock*.045+firstArcSign*1.7));subjectPose.offset[0]+=w*.15*Math.sin(poseClock*.063+firstArcSign*2);subjectPose.offset[1]+=w*.09*Math.sin(poseClock*.049);sceneMix=constrainPortrait(geometry,sceneMix,subjectPose,poseClock,w);}}}
  // At the actual support retirement boundary, discard earlier architectural
  // images once. Subsequent cloud frames can still build their own temporal effects.
  reconcileRoomCloudHistory(sampleStep);
  if((sampleStep?.lightOnly||sampleStep?.fixedView)&&!introActive&&!sceneState.changing)subjectPose=headPose(0,sceneMix,0);
  materialLook=materialDirector.update(paused?0:compositionDt,{profile:artProfile,story:musicStory,intent,cue:!!musicStory.major||intent.phraseChanged,enabled:!manualMode&&!reduce&&$('autoPhases').checked,opening:introActive||nonHeadOpening()&&nonHeadOpeningAge()<12,locked:!!passage||sceneState.changing||!masterPermission('allowMaterial'),forced:sampleStep?.materialLane});
  // Keep outgoing head support as cloud during first non-head handoff. Do not dissolve room geometry or override a portal.
  if(starterBridgeAge>0){if(testState||manualMode||reduce||!masterAuto){starterBridgeAge=0;openingBridgeProof=null;}else if(!passage&&!passageRecovery){if(!paused){openingBridgeWait+=compositionDt;if(!openingBridgeProof&&openingBridgeWait>=30){if(frameCurrent()&&sceneKind==='head'&&!sceneState.changing&&sceneMix[3]>=.5&&sortedSubjects.headPrimary>0){if(masterPlan?.opening)masterDirector.reject(masterPlan.id);masterPlan=null;masterMix=masterDirector.controls(0);openingBridgeProof={subject:'head',seq:frameTicket.seq,epoch:sceneEpoch,mode:'fallback-armed'};lastTransitionReason='Opening target unavailable · recovering the head cloud';}else lastTransitionReason='Opening target still waiting for a checked submission';}if(openingBridgeProof)starterBridgeAge+=compositionDt;}const bridge=openingBridgeProof?1-easeSine((starterBridgeAge-8)/10):1;geometry.headShape=Math.max(geometry.headShape,bridge);if(starterBridgeAge>=18)starterBridgeAge=0;}}
  // Keep the smoothed master shape intact; room-specific camera decisions use roomShape.
  ensemble=ensembleDirector.update(paused?0:compositionDt,{allowed:(masterAuto?masterPlan?.family==='ensemble':!celestialDirector.pending()||ensembleDirector.running()||!!sampleStep?.ensemble)&&!introActive&&!passage&&!sceneState.changing&&!manualMode&&!reduce&&sceneMix[3]>.98&&geometry.headShape<.26&&geometry.peel<.12&&(!testState||sampleStep?.scene==='auto'||!!sampleStep?.ensemble),headScale:sceneMix[2],headRotation:subjectPose.rotation,room:sceneMix[1]>.1,energy:musicStory.energy,texture:musicStory.texture,harmony:musicStory.harmony,grid:audioFrame.g,cue:!!musicStory.major,forced:sampleStep?.ensemble,directed:masterAuto&&masterPlan?.family==='ensemble'?masterPlan:null,beat:musicStory.beat,maxCopies:copyCapacity(),forcedDuration:Math.max(28,(sampleStep?.duration||45)-testSettle-5)});
  if(!passage&&!sceneState.changing&&sceneKind==='portrait'&&sceneMix[1]>.98&&geometry.roomShape<.025&&geometry.headShape<.025&&geometry.roomField.every(x=>Math.abs(x)<.02)&&geometry.roomMatrix.every((x,i)=>Math.abs(x-(i%4===0?1:0))<.02)){ensemble.slots=constrainPortraitCopies(ensemble.slots,subjectPose,sceneMix[2],geometry);}
  objectFrame=objectDirector.update(paused?0:compositionDt,{reduced:reduce,dissolve:solo?.group?Number($('dissolve').value)/100:0,auto:masterAuto&&!manualMode&&(!sampleStep||sampleStep.scene==='auto'),allowed:!introActive&&!passage&&!sceneState.changing&&(!reduce||!!sampleStep?.inspect)&&(!sampleStep?.lightOnly||!!sampleStep?.object)&&geometry.peel<.12&&celestial.amount<.03&&!ensemble.slots.some(c=>c.opacity>.1),forced:sampleStep?.object,inspect:!!sampleStep?.inspect,fixedLight:!!sampleStep?.lightOnly,progress:objectProgress(sampleStep,sampleStep?.inspect?.5:sampleStep?Math.max(0,(testState.age-testSettle)/Math.max(1,sampleStep.duration-testSettle)):0,compositionDt),plan:masterPlan,mix:sceneMix,pose:subjectPose,pupils:activeFace.pupils,geometry,roomOffset:presentedRoomOffset(),roomShape:geometry.roomShape,headShape:geometry.headShape,peel:geometry.peel,beat:Math.max(beatAccent,musicStory.beat),energy:musicStory.energy});
  presentedFade=presentedObjectFade(objectFrame,sortedSubjects.objectSlots,budget,presentedFade,compositionDt,nonHeadOpening()&&nonHeadOpeningAge()<.20||!!sampleStep?.inspect,sortedSubjects.objectSlotGroups);
  rotateFace(compositionDt);
  const autoFilaments=!manualMode&&!introActive&&$('autoPhases').checked?openingBuild()*Math.max((phaseIndex===7||phaseIndex===6? .85: .0)*Math.sin(Math.PI*clamp(scoreProgress)),responseWeight(2)*(.18+.67*smoothstep(.08,.55,visual.shape))+.20*musicStory.texture+.22*artProfile.strings+.13*musicStory.harmony+.15*intent.texture*intent.particles):0;const filamentTarget=paused||reduce||passage?0:sampleStep&&sampleStep.scene!=='auto'&&!introActive?(sampleStep.filament?sampleEnvelope*.95:0):Math.max(Number($('filaments').value)/100,masterGain('texture')*autoFilaments*(.28+.72*smoothstep(.20,.65,visual.shape)));filamentMix=mix(filamentMix,filamentTarget,1-Math.exp(-dt/3.2));
  repairSmooth=mix(repairSmooth,repairTarget(),1-Math.exp(-dt*(introActive?3.0:1.45)));geometryAudio=geometryAudio.map((v,i)=>mix(v,audioFrame.b[i]*(protectedArrival()?arrivalEnvelope().material:1),1-Math.exp(-dt*6.0)));smoothedMotion=slew(smoothedMotion,effectiveMotion()*(protectedArrival()?arrivalEnvelope().geometry:1),dt,3,.28);geometryRhythm=geometryRhythm.map((v,i)=>mix(v,(manualMode?Math.max(audioFrame.r[i],i===0?beatAccent:0):i===0?musicStory.space*.32:i===1?musicStory.register*.28:i===2?musicStory.strand*.40:0)*(!manualMode?Math.max(.15,openingBuild()):1),1-Math.exp(-dt*(audioFrame.r[i]>v?7:4))));visual.spin=!guidedParticles&&!introActive&&visual.shape>.001?phase*.028:0; lightingLook=lightingDirector.update(paused?0:compositionDt,{enabled:!manualMode&&!reduce&&!paused&&$('lighting').checked&&$('autoPhases').checked&&(!testState||sampleStep?.scene==='auto'||sampleStep?.lightLook!=null||sampleStep?.portraitLook!=null||sampleStep?.roomLight!=null||!!sampleStep?.forceEyes),active:musicPresence>.10,opening:introActive||nonHeadOpening()&&nonHeadOpeningAge()<12,locked:!!passage||sceneState.changing||!masterPermission('allowLight'),head:sceneMix[3],story:{...musicStory,impactLight:musicStory.impactLight*masterGain('light'),beat:musicStory.beat*masterGain('light')},profile:artProfile,cue:!!musicStory.major||intent.phraseChanged,forced:sampleStep?.lightLook??null,portraitForced:sampleStep?.portraitLook??null,roomForced:sampleStep?.roomLight??null,forceEyes:!!sampleStep?.forceEyes,snap:!!sampleStep?.inspect&&!!sampleStep?.lightOnly});eyeGlow=paused||reduce||!$('lighting').checked?0:lightingLook.eye;const priorColorDrift=glitchColorDrift;visual.glitch=glitchFrame(compositionDt,measured);if(sampleStep&&!sampleStep.openingDemo&&sampleStep.scene!=='auto'&&!introActive){glitchColorDrift=0;visual.glitch=0;}if(!manualMode&&!paused&&!reduce)glitchColorDrift=slew(priorColorDrift,glitchColorDrift,dt,4,.08);renderedDarkness=slew(renderedDarkness,darknessTarget(),dt,manualMode?.25:6,manualMode?2:.10);if(paused||reduce||visual.name==='Still')visual.glitch=0;subjectFx=subjectDirector.update(paused?0:compositionDt,{globalMosh:hardMoshStudy,allowed:!introActive&&!paused&&!reduce&&!manualMode&&$('autoPhases').checked&&$('glitchStyle').value==='auto'&&!passage&&!sceneState.changing&&(sceneMix[1]>.85||sceneMix[3]>.85)&&celestial.amount<.02&&(!testState||sampleStep?.scene==='auto'||!!sampleStep?.subjectFx),weights:fxWeights,story:musicStory,cue:!!musicStory.major||intent.phraseChanged,forced:sampleStep?.subjectFx,forcedEffect:sampleStep?.subjectEffect??null,directed:masterAuto&&masterPlan?.family==='optics'&&![17,18].includes(masterPlan.variant)&&subjectEffectIndices.includes(masterPlan.variant)?masterPlan:masterAuto&&masterPlan?.family==='ensemble'&&ensemble.slots.some(c=>c.opacity>.25)?{...masterPlan,variant:[6,9,29,30,39,41,26,14][masterPlan.id%8]}:null,master:masterAuto,head:sceneMix[3]>.40,room:sceneMix[1]>.65,copies:ensemble.slots.filter(c=>c.opacity>.25).length,progress:masterPlan?.progress??(sampleStep?Math.min(1,testState.age/sampleStep.duration):.5),performance:Math.max(frameMean,gpuFrameMs)});if(subjectFx.active&&(ensemble.pile>.10||ensemble.slots.some(c=>c.opacity>.10))&&['copy','region'].includes(subjectFx.scope))subjectFx={...subjectFx,scope:'head',slot:0};if(objectFrame.slots.some(s=>s.opacity>.04)&&!passage&&!paused&&!reduce&&!manualMode&&(sampleStep?.objectEffect!=null||masterAuto&&masterPlan?.family==='optics'&&![17,18].includes(masterPlan.variant)&&subjectEffectIndices.includes(masterPlan.variant))){const k=sampleStep?.objectEffect??masterPlan.variant,amount=(sampleStep?.objectEffect!=null?.8:fxWeights[k]||0)*Math.max(...objectFrame.slots.map(s=>s.opacity));if(amount>.003){const h=new Float32Array(43),r=new Float32Array(43),g=Float32Array.from(fxWeights);h[k]=amount;g[k]*=1-Math.max(...objectFrame.slots.map(s=>s.opacity));if(sampleStep?.objectEffect!=null)g.fill(0);subjectFx={active:true,scope:'object',objectSlot:sampleStep?.objectSlot??(masterPlan?.id%2?activeObjectSlot(objectFrame,0):activeObjectSlot(objectFrame,1)),key:'object:'+objectFrame.mode+':'+k+':'+(sampleStep?.objectSlot??(masterPlan?.id%2?activeObjectSlot(objectFrame,0):activeObjectSlot(objectFrame,1))),seed:17,head:h,room:r,global:g,temporal:[12,16,17,42].includes(k)};}}
  // Keep a legible full-frame image behind local object and portrait accents.
  if(feature&&subjectFx.active){
   const k=feature.lead;
   subjectFx.global[k]=Math.max(subjectFx.global[k],fxWeights[k]*.78);
  }
  if(paused||reduce||manualMode||$('glitchStyle').value!=='auto'||testState&&sampleStep?.scene!=='auto'&&!sampleStep?.subjectFx&&sampleStep?.objectEffect==null){subjectFx.active=false;}if(!subjectFx.active){subjectFx.global=null;laneHistoryValid=false;}const autoOrbit=ready&&!testCameraOverride&&!introActive&&now>=autoResumeAt&&$('autoMove').checked&&!dragging&&!keys.size&&!transition&&now-lastManual>12000&&!paused&&!reduce;
  const viewMode=$('dissolveView').value;
  if(passage||!autoOrbit||manualMode||viewMode!=='auto'){returningOrbit=false;if(!autoOrbit&&now>=viewRecoverUntil)viewRecoverUntil=0;}else if(!isHead()&&orbitAnchor&&geometry.roomShape<.27&&celestial.values[1]<.025&&!cloudGuard.active()){returningOrbit=true;}
  const roomDistance=Math.hypot(...sub(camera.eye,stations.seat.eye));
  if(returningOrbit&&roomDistance<.75&&now>=viewRecoverUntil){returningOrbit=false;orbitAnchor=null;orbitMix=0;roam.leg=null;beginRoam(now,true);}
  const desiredOrbit=!isHead()&&autoOrbit&&!roomArrivalPose&&!returningOrbit&&!stunt&&viewMode!=='inside'?(viewMode==='outside'?visual.orbit:Math.max(celestial.values[1]*.96,Math.max(visual.orbit,.94)*easeSine((geometry.roomShape-.24)/.40))):0;
  if(desiredOrbit>.005&&!orbitAnchor){orbitAnchor=true;orbitAngle=Math.atan2(camera.eye[1]-C[1],camera.eye[0]-C[0]);const pool=[0,1,2,3].filter(k=>k!==lastOrbitStyle);orbitStyle=pool[Math.floor(Math.random()*pool.length)];lastOrbitStyle=orbitStyle;orbitDirection=Math.random()<.5?-1:1;}
  orbitMix=mix(orbitMix,desiredOrbit,1-Math.exp(-dt*.48));
  const cameraMood=cameraIntent.update(cameraClockDt,{energy:musicStory.energy,drive:artProfile.drive,pace:intent.camera,roll:intent.route.roll,...Object.fromEntries(Object.entries(intent.route).map(([k,v])=>['route_'+k,v]))});
  if(roam.leg)roam.leg.start+=Math.max(0,(dt-cameraClockDt)*1000);
  let groupView=null;if(masterPlan?.family!=='ensemble'&&masterPlan?.family!=='celestial')compositionShot=null;const follow=reduce?1:1-Math.exp(-Math.min(dt,.15)*1.25); const travelPulse=sceneState.changing&&!passage?0:updateRoam(now,cameraClockDt);
  if(orbitAnchor&&autoOrbit&&orbitMix>.004){const cloudBlend=ease((visual.shape-.45)/.35);orbitAngle+=dt*(orbitStyle===3?.065:.083)*orbitDirection;const rad=mix(orbitStyle===2?7.2:5.7,9.4,cloudBlend)+.65*Math.sin(phase*.037),ellipse=orbitStyle===3?.76:1,alt=orbitStyle===1?-.25:orbitStyle===2?1.95:1.15;const exterior=[C[0]+rad*Math.cos(orbitAngle),C[1]+rad*ellipse*Math.sin(orbitAngle),C[2]+mix(alt,1.52,cloudBlend)+mix(orbitStyle===1?.36:1.05,.38,cloudBlend)*Math.sin(phase*.07)];const drift=[exterior[0]+mix(.36,.24,cloudBlend)*Math.sin(phase*.043),exterior[1]+mix(.30,.18,cloudBlend)*Math.cos(phase*.051+1.4),exterior[2]+mix(.18,.10,cloudBlend)*Math.sin(phase*.071+2.1)];const look=sub(C,drift),yaw=Math.atan2(-look[0],-look[1]),pitch=Math.atan2(look[2],Math.hypot(look[0],look[1]));camera.target=mix3(camera.target,drift,orbitMix);camera.wantYaw=mixAngle(camera.wantYaw,yaw,orbitMix);camera.wantPitch=mix(camera.wantPitch,pitch,orbitMix);camera.wantFov=mix(camera.wantFov,mix(56,71,ease((visual.shape-.48)/.35))+3*Math.sin(phase*.11),orbitMix);}
  if(returningOrbit&&autoOrbit){const dir=sub(safeRoomAim,camera.eye);camera.target=stations.seat.eye.slice();camera.wantYaw=Math.atan2(-dir[0],-dir[1]);camera.wantPitch=clamp(Math.atan2(dir[2],Math.hypot(dir[0],dir[1])),-.5,.5);camera.wantFov=61;roam.leg=null;}
  if(!returningOrbit&&orbitMix<.005&&desiredOrbit<.005&&orbitAnchor){orbitAnchor=null;roam.leg=null;beginRoam(now,true);}
  // Ordinary portrait drift is separate from landmark passages. Never chase a moving pupil.
  if(!passage&&isHead()&&autoOrbit&&now>=viewRecoverUntil){
    const first=protectedArrival(),a=arrivalEnvelope(),cameraFreedom=first?a.camera:1;headClock+=cameraClockDt*(first?a.clock:1)*mix(1,.86+.36*cameraMood.pace,cameraFreedom);
    const free=!testState||testState.step.scene==='auto';
    // A drop may take the next spatial cue ahead of its ordinary cooldown, only from a safe view.
    if(!masterAuto&&!celestialDirector.pending()&&free&&!first&&!passage&&sceneState.mode==='auto'&&sceneKind==='head'&&!sceneState.changing&&!stunt&&ensemble.strength<.06&&geometry.mode==='still'&&geometry.headShape<.07&&musicStory.drop&&musicStory.impactLane==='space'&&headClock>4){startPassage('window',Math.random()<.5?-1:1,true);nextPassageAt=openingAge+62+Math.random()*45;}
    const pulseGrid=audioFrame.g,pulseBeat=Number(pulseGrid?.beat),pulseReady=musicPresence>.05&&pulseGrid?.confidence>.67&&!pulseGrid.held&&(pulseGrid.meterConfidence??0)>.55&&pulseGrid.bpm>=110&&pulseGrid.phase<.16&&pulseGrid.meter&&pulseGrid.beatInBar===1;
    if(!masterAuto&&!celestialDirector.pending()&&!passage&&free&&!first&&sceneState.mode==='auto'&&sceneKind==='head'&&!sceneState.changing&&!stunt&&ensemble.strength<.06&&geometry.mode==='still'&&geometry.headShape<.07&&openingAge>=nextPassageAt-12&&headClock>8&&pulseReady&&Number.isFinite(pulseBeat)&&pulseBeat!==lastPulseBeat){lastPulseBeat=pulseBeat;if(Math.random()<.20+.26*musicStory.energy+.16*artProfile.drive){startPassage('pulse',Math.random()<.5?-1:1,true);nextPassageAt=openingAge+105+Math.random()*65;}}
    if(!masterAuto&&!celestialDirector.pending()&&!passage&&free&&!first&&ensemble.strength<.08&&sceneKind==='head'&&!sceneState.changing&&!stunt&&geometry.mode==='still'&&geometry.headShape<.07&&openingAge>=nextPassageAt&&headClock>7.5){
      const musicGate=clamp(.34*musicStory.energy+.25*musicStory.space+.21*musicStory.strand+.14*musicStory.register+.16*intent.anticipation+.10*(audioFrame.section?.tension||0));
      const sceneRandom=Math.random();
      if(sceneRandom<(.16+.68*musicGate)){
        const pool=sceneState.mode==='auto'?[
          ['direct',.65+.35*musicStory.energy+.20*musicStory.texture],
          ['window',1.35+.80*musicStory.space+.45*intent.anticipation],
          ['eyes',.82+.52*musicStory.register+.28*musicStory.voice],
          ['return',.58+.38*musicStory.harmony+.22*musicStory.voice],
          ['nested',.44+.44*musicStory.harmony+.32*musicStory.color],
          ['ear',.86+.58*musicStory.strand+.26*musicStory.texture]
        ]:[['ear',1]];
        let totalWeight=0,chosen=pool[0][0];
        for(const item of pool){if(item[0]===lastAutomaticPassage)item[1]*=.46;totalWeight+=item[1];}
        let pick=Math.random()*Math.max(totalWeight,1e-6);
        for(const [variant,weight] of pool){if((pick-=weight)<=0){chosen=variant;break;}}
        const leftBias=.5+.16*(musicStory.color-musicStory.register)+.10*Math.sin(openingAge*.17);
        startPassage(chosen,Math.random()<clamp(leftBias,.24,.76)?-1:1,sceneState.mode==='auto');
        nextPassageAt=openingAge+(chosen==='window'||chosen==='nested'?58:46)+Math.random()*(42+36*(1-musicGate));
      }else nextPassageAt=openingAge+10+Math.random()*14;
    }
    if(!passage){const view=headView(headClock,sceneKind,sceneMix[2],cameraMood.drive,subjectPose,geometry,{...Object.fromEntries(Object.keys(intent.route).map(k=>[k,(cameraMood['route_'+k]||0)*cameraFreedom*masterGain('camera')])),direction:firstArcSign,peelProgress:masterPlan?.family==='peel'?masterPlan.progress:null,shot:free&&sceneKind!=='interior'?portraitShots.update(cameraClockDt,{energy:cameraMood.energy,drive:cameraMood.drive,atmospheric:artProfile.atmospheric,texture:musicStory.texture,portrait:sceneKind==='portrait',arrival:first}):null,portraitOnly:first||!!sampleStep&&sampleStep.scene==='head'&&!sampleStep.cloud},sceneMix[0]);
      let aim=view.aim;camera.target=view.eye;
      if(celestial.values[0]>.002&&sceneKind==='head'){
        const away=normalize(sub(view.eye,view.aim)),a=celestial.values[0];
        camera.target=view.eye.map((v,i)=>v+away[i]*sceneMix[2]*4.4*a);
        if(masterAuto&&masterPlan?.family==='celestial'&&celestial.mode===1&&!stunt){
          const R=subjectPose.rotation,s=sceneMix[2],front=normalize([-R[3],-R[4],-R[5]+.065]);
          const focus=C.map((v,i)=>v+subjectPose.offset[i]-.9*s*R[3+i]);
          const fov=53,r=s*(1.3+Math.max(2.65,2.16*cv.height/cv.width)/Math.tan(fov*Math.PI/360));
          const framed={aim:focus,eye:focus.map((v,i)=>v+front[i]*r),fov};
          groupView=compositionCamera(framed,cameraClockDt,masterPlan);
        }
      }
      if(ensemble.strength>.002&&sceneKind==='head'){
        const frame=formationView(view);aim=frame.aim;camera.target=frame.eye;if(masterAuto&&masterPlan?.family==='ensemble'&&!stunt)groupView=compositionCamera(frame,cameraClockDt,masterPlan);
      }
      if(headHandoff){headHandoff.age+=cameraClockDt;const t=easeSine(headHandoff.age/headHandoff.duration);camera.target=mix3(headHandoff.eye,camera.target,t);if(t>=1)headHandoff=null;}
      const d=sub(aim,camera.eye);camera.wantYaw=Math.atan2(-d[0],-d[1]);camera.wantPitch=clamp(Math.atan2(d[2],Math.hypot(d[0],d[1])),-1.12,1.12);if(headHandoff){const k=easeSine(headHandoff.age/headHandoff.duration),f=headHandoff.forward;camera.wantYaw=mixAngle(Math.atan2(-f[0],-f[1]),camera.wantYaw,k);camera.wantPitch=mix(Math.atan2(f[2],Math.hypot(f[0],f[1])),camera.wantPitch,k);}camera.wantFov=headHandoff?.fov!=null?mix(headHandoff.fov,view.fov-3.0*cameraMood.energy*cameraFreedom,easeSine(headHandoff.age/headHandoff.duration)):view.fov-3.0*cameraMood.energy*cameraFreedom;roam.leg=null;
    }
  }
  if(!passage&&(sampleStep?.mode===6&&sampleStep.target==='room'||sampleStep?.cloudTarget==='room')&&sampleStep.scene==='portrait'&&autoOrbit&&!sceneState.changing){const t=testState.age;camera.target=[-.78+.10*Math.sin(t*.16),.48+.08*Math.cos(t*.12),1.35+.06*Math.sin(t*.13)];const d=sub([-.65,-.80,1.45],camera.eye);camera.wantYaw=Math.atan2(-d[0],-d[1]);camera.wantPitch=Math.atan2(d[2],Math.hypot(d[0],d[1]));camera.wantFov=64;}
  if(!masterAuto&&!celestialDirector.pending()&&!passage&&!introActive&&autoOrbit&&sceneKind==='room'&&sceneState.mode==='auto'&&!sceneState.changing&&!stunt&&!returningOrbit&&orbitMix<.05&&geometry.roomShape<.08&&geometry.mode==='still'&&roomArrivalHold<=0&&(!testState||sampleStep?.scene==='auto')&&openingAge>=nextSurfaceAt&&sceneState.age>14){
    const cue=!!musicStory.major||intent.phraseChanged,likelihood=.22+.32*musicStory.energy+.17*musicStory.harmony;
    if(cue||Math.random()<likelihood){const surfaces=['tv','floor','table','rearFurniture','windowWall'],weights=surfaces.map((k,i)=>(k===lastSurface?.27:1)*([.85+.5*musicStory.texture,.70+.5*musicStory.space,.85+.5*musicStory.harmony,.85+.4*musicStory.texture,.85+.4*musicStory.space][i]));let pick=Math.random()*weights.reduce((a,b)=>a+b,0);const kind=surfaces[weights.findIndex(w=>(pick-=w)<0)]||'table';lastSurface=kind;startPassage(kind,1,true);nextSurfaceAt=openingAge+80+Math.random()*75;}else nextSurfaceAt=openingAge+10+Math.random()*14;
  }
  // Flight uses the same smoothed group-camera integrator as ensemble shots.
  // No flight is allowed through a recognizable room or an anatomical crossing.
  if(!passage&&!introActive&&!manualMode&&!reduce&&autoOrbit&&!stunt&&!returningOrbit&&!dragging&&!keys.size&&[0,2,3,4,5].includes(celestial.mode)&&celestial.amount>.025&&((sceneKind==='head'&&celestial.values[0]>.025)||(sceneKind==='room'&&celestial.values[1]>.025))){
    const key=celestial.mode+':'+sceneKind;
    if(skyShot?.key!==key)skyShot={key,origin:camera.eye.slice(),sign:masterPlan?.sign||firstArcSign,style:sampleStep?.celestial!=null?0:masterPlan?.axis??Math.floor(Math.random()*3)};
    const focus=sceneKind==='head'?C.map((v,i)=>v+subjectPose.offset[i]):C;
    const fly=celestialFlight({progress:celestial.progress||0,amount:celestial.amount,mode:celestial.mode,origin:skyShot.origin,center:focus,scale:sceneKind==='head'?sceneMix[2]:sceneMix[0],sign:skyShot.sign,style:skyShot.style});
    const eye=mix3(camera.target,fly.eye,fly.weight),d=sub(fly.aim,camera.eye);
    groupView={eye,yaw:mixAngle(camera.wantYaw,Math.atan2(-d[0],-d[1]),fly.weight),pitch:mix(camera.wantPitch,clamp(Math.atan2(d[2],Math.hypot(d[0],d[1])),-1.15,1.15),fly.weight),fov:mix(camera.wantFov,fly.fov,fly.weight)};
  }else if(celestial.amount<.025||passage||introActive)skyShot=null;
  const ownedPassage=!!passage&&!!routeFrame&&!passage.settle&&!paused&&!reduce;
  if(ownedPassage){const v=routeFrame;camera.target=v.eye.slice();const d=v.forward;camera.wantYaw=Math.atan2(-d[0],-d[1]);camera.wantPitch=Math.atan2(d[2],Math.hypot(d[0],d[1]));camera.wantFov=v.fov;roam.leg=null;returningOrbit=false;orbitAnchor=null;orbitMix=0;}


  openingGradeTickActive=ready&&visible>0&&openingGradeAllowed()&&compositionDt>0&&!audibleFrame.jump;if(!openingGradeTickActive)openingGradeClock.interrupt();
  if(ready&&visible>0&&!paused&&!manualMode)openingAge+=audibleElapsed;
  const arrivalPose=introActive&&ready&&visible>0&&!paused;
  if(arrivalPose){
   const u=clamp((introTime-INTRO_HOLD)/INTRO_TRAVEL),approach=easeSine(u);
   if(isHead()){const v=openingHeadView(introTime,INTRO_HOLD,INTRO_END,sceneMix[2]);camera.target=v.eye.slice();camera.wantYaw=Math.atan2(-v.forward[0],-v.forward[1]);camera.wantPitch=Math.atan2(v.forward[2],Math.hypot(v.forward[0],v.forward[1]));camera.wantFov=v.fov;}
   else{const seat=stations.seat.eye;camera.target=introStart.map((v,i)=>hermite(v,seat[i],0,introExitVelocity[i]*INTRO_TRAVEL,u));camera.wantYaw=0;camera.wantPitch=mix(-.137,stations.seat.pitch,approach);camera.wantFov=mix(66,58,approach);}
  }
  let cameraOwner=arrivalPose?'opening':ownedPassage?'passage':passage?'hold':groupView?(skyShot?'celestial':'ensemble'):transition?'station':autoOrbit?(now<viewRecoverUntil||returningOrbit?'recovery':isHead()?'portrait':'room'):'manual';
  if(!arrivalPose&&!passage){
   if(groupView){camera.target=groupView.eye.slice();camera.wantYaw=groupView.yaw;camera.wantPitch=groupView.pitch;camera.wantFov=groupView.fov;}
   else if(transition){camera.target=transition.to.slice();if(now-transition.start>=transition.duration&&Math.hypot(...sub(camera.target,camera.eye))<.03)transition=null;}
   else if(!autoOrbit){
    if(keys.size){const turnRate=1.1*dt;camera.wantYaw+=((keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0))*turnRate;camera.wantPitch=clamp(camera.wantPitch+((keys.has('ArrowUp')?1:0)-(keys.has('ArrowDown')?1:0))*turnRate,-1.3,1.3);const y=camera.yaw;const forward=[-Math.sin(y),-Math.cos(y),0],right=[-Math.cos(y),Math.sin(y),0];const f=(keys.has('w')?1:0)-(keys.has('s')?1:0),r=(keys.has('d')?1:0)-(keys.has('a')?1:0),z=(keys.has('e')?1:0)-(keys.has('q')?1:0);const dir=normalize(forward.map((v,i)=>v*f+right[i]*r+(i===2?z:0)));const speed=keys.has('Shift')?1.5:.75;camera.target=camera.eye.map((v,i)=>clamp(v+dir[i]*speed*.55,(isHead()?[-7,-8,-2]:[-5.25,-3.05,.50])[i],(isHead()?[6,7,7]:[2.10,1.42,2.65])[i]));}
    else if(!autoOrbit&&!dragging&&!transition&&(testCameraOverride||now-lastManual<12000))camera.target=camera.eye.slice();
   }
  }
  // Layout changes own a single composed shot instead of switching unrelated
  // camera planners at the opacity midpoint. Use a common visible focus while
  // the small portrait bridges the two full-size subjects.
  if(!passage&&!arrivalPose&&sceneState.changing&&autoOrbit&&!groupView&&now>=viewRecoverUntil){
   const target=sceneState.targetKind;
   if(!sceneHandoff||sceneHandoff.target!==target){sceneHandoff={target,eye:camera.eye.slice(),yaw:camera.yaw,pitch:camera.pitch,fov:camera.fov};roam.leg=null;}
   const k=easeSine(sceneState.progress),h=sceneHandoff;
   const focus=C.map((v,i)=>v+subjectPose.offset[i]*sceneMix[3]);
   let dest,aim,fov;
   if(target==='room'){dest=stations.seat.eye;aim=[-.65,-1.65,1.48];fov=63;}
   else if(target==='portrait'){dest=[-.65,.68,1.60];aim=focus;fov=63;}
   else if(target==='interior'){const v=headView(0,target,sceneMix[2],0,subjectPose,null,null,sceneMix[0]);dest=v.eye;aim=v.aim;fov=61;}
   else{dest=[focus[0]+.25,focus[1]-3.50,focus[2]+.20];aim=focus;fov=50;}
   camera.target=mix3(h.eye,dest,k);const d=sub(aim,camera.eye);camera.wantYaw=mixAngle(h.yaw,Math.atan2(-d[0],-d[1]),k);camera.wantPitch=mix(h.pitch,Math.atan2(d[2],Math.hypot(d[0],d[1])),k);camera.wantFov=mix(h.fov,fov,k);cameraOwner='handoff';roam.leg=null;
  }else if(sceneHandoff){
   if(!passage&&autoOrbit&&!sceneState.changing){if(isHead())headHandoff={eye:camera.eye.slice(),forward:basis().forward.slice(),age:0,duration:8,fov:camera.fov};else{roomArrivalPose={eye:camera.eye.slice(),yaw:camera.yaw,pitch:camera.pitch,fov:camera.fov,remaining:2.2};roam.leg=null;}}
   sceneHandoff=null;
  }
  // Frame the actual standalone object, not the hidden face. Keep its center
  // and projected scale in the same continuous camera target lane.
  if(autoOrbit&&now>=viewRecoverUntil&&!arrivalPose&&!passage&&!groupView&&objectFrame.headFade>.002){
   const prop=objectFrame.slots.find(s=>s.solo&&s.opacity>.002);
   if(prop){
    if(!objectShot||objectShot.slot!==prop.slot){const rel=sub(camera.eye,prop.center);objectShot={slot:prop.slot,angle:Math.atan2(rel[0],-rel[1]),age:0,sign:masterPlan?.side||firstArcSign,style:(masterPlan?.id||0)%3};}
    objectShot.age+=cameraClockDt;
    const t=objectShot.age,w=easeSine(objectFrame.headFade),angle=objectShot.angle+objectShot.sign*(objectShot.style===0?.68*Math.sin(t*.045):objectShot.style===1?.052*t:.25*Math.sin(t*.06));
    const radius=Math.max(2.4,prop.size*mix(objectShot.style===2?2.85:2.40,4.15,prop.sky)),height=prop.size*(objectShot.style===1?.30:.15+.26*Math.sin(t*.04));
    const target=[prop.center[0]+Math.sin(angle)*radius,prop.center[1]-Math.cos(angle)*radius,prop.center[2]+height];
    camera.target=mix3(camera.target,target,w);const d=sub(prop.center,camera.eye);camera.wantYaw=mixAngle(camera.wantYaw,Math.atan2(-d[0],-d[1]),w);camera.wantPitch=mix(camera.wantPitch,Math.atan2(d[2],Math.hypot(d[0],d[1])),w);camera.wantFov=mix(camera.wantFov,objectShot.style===2?56:49,w);cameraOwner='object';
   }
  }else if(objectFrame.headFade<=.002)objectShot=null;
  if(autoOrbit&&!passage&&!arrivalPose&&!groupView&&!sceneState.changing&&!returningOrbit&&!orbitAnchor&&now>=viewRecoverUntil&&sceneMix[1]>.90&&objectFrame.slots.some(s=>s.room>.5&&s.size>.8&&s.opacity>.002)){
    const props=objectFrame.slots.filter(s=>s.room>.5&&s.opacity>.002);if(props.length){const total=props.reduce((n,p)=>n+p.opacity,0),focus=C.map((_,k)=>props.reduce((n,p)=>n+p.center[k]*p.opacity,0)/total),w=easeSine(Math.max(...props.map(p=>p.opacity)));
    // Retain a seated interior perspective while the object arc comes into view.
    // Follow the center of the group, keeping the wall behind it visible.
    const target=[-.65,.68,1.60],d=sub(focus,camera.eye);camera.target=mix3(camera.target,target,w*.85);camera.wantYaw=mixAngle(camera.wantYaw,Math.atan2(-d[0],-d[1]),w);camera.wantPitch=mix(camera.wantPitch,Math.atan2(d[2],Math.hypot(d[0],d[1])),w);camera.wantFov=mix(camera.wantFov,72,w);cameraOwner='object';roam.leg=null;}
  }
  if(guidedParticles&&autoOrbit&&!arrivalPose&&!passage&&!transition){const v=particleCamera(sceneMix[2],cv.width/cv.height);camera.target=v.eye.slice();const d=sub(v.aim,camera.eye);camera.wantYaw=Math.atan2(-d[0],-d[1]);camera.wantPitch=Math.atan2(d[2],Math.hypot(d[0],d[1]));camera.wantFov=v.fov;cameraOwner='portrait';roam.leg=null;}
 let festivalSeatWeight=0;
 if(festivalLease?.phase==='prelude'&&festivalLease.remaining<=16&&autoOrbit&&!manualMode&&!passage&&!passageRecovery&&!arrivalPose&&!groupView&&!sceneState.changing&&!roomArrivalPose&&!orbitAnchor&&!returningOrbit&&!stunt&&sceneKind==='room'&&sceneMix[1]>.98&&sceneMix[3]<.02&&frameCurrent()&&sortedSubjects.room>0){
   const seat=festivalCameraAt(0,cv.width>=cv.height?'desktop':'portrait'),f=seat.forward;festivalSeatWeight=easeSine((16-festivalLease.remaining)/12);
   camera.target=mix3(camera.target,seat.eye,festivalSeatWeight);camera.wantYaw=mixAngle(camera.wantYaw,Math.atan2(-f[0],-f[1]),festivalSeatWeight);camera.wantPitch=mix(camera.wantPitch,Math.atan2(f[2],Math.hypot(f[0],f[1])),festivalSeatWeight);camera.wantFov=mix(camera.wantFov,60,festivalSeatWeight);cameraOwner='handoff';roam.leg=null;
 }
 const rollAmt=fxValue('cameraRoll');const rollWave=.50*Math.sin(phase*.14)+.31*Math.sin(phase*.28+1.2)+.22*Math.sin(phase*.53+2.1);const rollBurst=(fxWeights[17]+fxWeights[18]+fxWeights[22]+fxWeights[23])*.22;const rollCycle=(phase/76)%1,rollArc=ease((rollCycle-.16)/.18)*(1-ease((rollCycle-.62)/.20));const autoRoll=(Math.PI*rollArc+rollWave*.16)*Math.min(1,rollAmt*2.2)*mix(.13,.035,ease(orbitMix/.35))+rollBurst*Math.sin(phase*.21);const manualRoll=(manualMode&&!paused)?rollAmt*Math.PI:0;const rollTarget=autoOrbit&&!stunt&&!passage&&now>=viewRecoverUntil?(autoRoll*.55+(isHead()?cameraMood.roll*.28:0))*openingBuild():manualRoll;
  const settlingPassage=!!passage?.settle&&!paused&&!reduce;
  if(settlingPassage){cameraOwner='hold';camera.target=camera.eye.slice();camera.wantYaw=passage.settle.yaw;camera.wantPitch=passage.settle.pitch;camera.wantFov=passage.settle.fov;}
  const exact=!!(arrivalPose||ownedPassage);
  // A paused scripted route retains its exact pose; manual controls remain available
  // outside the route. Deliberate inspection resets are handled separately.
  if((!passage||ownedPassage||settlingPassage)&&(!paused||dragging||keys.size||testCameraOverride||transition||manualMode||now-lastManual<12000)){const feed=cameraOwner==='room'&&!orbitAnchor?roam.leg?.pathVelocity:null;const motionDt=autoOrbit||passage||arrivalPose?cameraClockDt:dt;cameraMotion.step(camera,{kind:cameraOwner,dt:motionDt,exact,feed,brake:settlingPassage,roll:guidedParticles||exact||settlingPassage?0:rollTarget*(1-festivalSeatWeight)});}
  if(arrivalPose){
   if(introTime>=INTRO_END){introActive=false;openingAge=INTRO_END;if(publicCloudOpening){masterPlan=masterDirector.beginOpening(openingSubject,true);masterMix=masterDirector.controls(0);if(openingSubject!=='head'){openingAge=INTRO_END+16;starterBridgeAge=.001;openingBridgeProof=null;openingBridgeWait=0;}}publicCloudOpening=false;arrivalFinishedAt=now;phaseIndex=0;chapterTime=0;headClock=0;portraitShots.reset();headHandoff={eye:camera.eye.slice(),forward:basis().forward.slice(),age:0,duration:7,fov:camera.fov};poseClock=0;resetScore();phaseFrom={...visual,arch:[0,0,0,0],shape:0,raw:0,orbit:0,ring:0,ribbon:0,glitch:0,echo:0,light:visual.light,colors:visual.colors.map(c=>c.slice()),bg:[0,0,0]};lastManual=-Infinity;autoResumeAt=now;camera.target=camera.eye.slice();camera.wantYaw=camera.yaw;camera.wantPitch=camera.pitch;camera.wantFov=camera.fov;roam.leg=null;if(!isHead()&&$('autoMove').checked&&!reduce&&!manualMode)beginRoam(now,true);sortDirty=true;}
  }
  updateStunt(manualMode||dragging||keys.size?dt:cameraClockDt,!festivalLease&&(!masterAuto||masterPlan?.family==='portrait'&&masterPlan.age<1)&&celestial.amount<.002&&!passage&&(!testState||testState.step.scene==='auto')&&autoOrbit&&!returningOrbit&&!manualMode&&!protectedArrival()&&openingAge>38&&(!isHead()||sceneState.kind==='head'&&Math.hypot(...sub(camera.eye,C))>2.8&&!sceneState.changing)&&orbitMix<.08&&visual.shape<.28&&fxValue('cameraRoll')>.15&&(direction.sinceChange>10||direction.anticipation>.7));
  if(!testCameraOverride&&sampleStep?.object&&!introActive&&!sceneState.changing&&!dragging&&!keys.size&&sceneMix[1]>.85){const aim=[-.075,-.61,.70],eye=[-.60,.55,1.34],d=sub(aim,eye);camera.eye=camera.target=eye.slice();camera.yaw=camera.wantYaw=Math.atan2(-d[0],-d[1]);camera.pitch=camera.wantPitch=Math.atan2(d[2],Math.hypot(d[0],d[1]));camera.fov=camera.wantFov=53;camera.roll=stuntRoll=stuntPitch=0;camera.velocity=[0,0,0];cameraMotion.reset();}
  if(!testCameraOverride&&(sampleStep?.lightOnly||sampleStep?.fixedView)&&!introActive&&!sceneState.changing&&!dragging&&!keys.size)setTestView(sceneKind,sceneMix);
  if(peelHold&&!peelHold.terminal&&geometry.peel<=.0001&&residentPeel().peel<=.0001)peelHold=null;
  if(test)window.__visualTest={presentedPeel,...visual,composition:masterPlan?{...masterPlan}:null,occupancy:masterDirector.occupancy(),director:masterDirector.diagnostics(),paletteClock:paletteClock.diagnostics(),openingSubject,lighting:lightingLook.spatial,sceneKind,sceneMix:sceneMix.slice(),musicStory:{...musicStory},intent:{...intent},eye:camera.eye.slice(),fov:camera.fov,visible,phaseIndex,introTime,introActive,repair:repairAmount(),velocity:camera.velocity.slice(),cameraMotion:cameraMotion.diagnostics(),visibilityWatch:visibilityWatch.diagnostics(),blankRecoveries,orbitMix,settling:now<autoResumeAt,roomDark:roomDarkness(),fx:Array.from(fxWeights),stuntRoll,stuntPitch,geometry,subjectPose,passage:passage?{variant:passage.plan.variant,side:passage.plan.side,stage:passage.settle?'camera settling':passage.frame?.stage,age:passage.age,duration:passage.plan.duration,roomReady:passage.roomReady,target:passage.plan.kind}:null,sortedSubjects:{...sortedSubjects},objects:objectFrame,subjectFx:{scope:subjectFx.scope,slot:subjectFx.slot,region:subjectFx.region,active:subjectFx.active,temporal:subjectFx.temporal,head:Array.from(subjectFx.head||[]),room:Array.from(subjectFx.room||[])},celestial:{...celestial},ensemble:{kind:ensemble.kind,strength:ensemble.strength,pileFill:ensemble.pileFill,pileSpread:ensemble.pileSpread,copies:sortedSubjects.copies,accentAssignment:accentAssignment.slice()},failed};advanceRegistration(now,available,compositionDt,measured);const b=basis(); if(ready) requestSort(now,b);const bands=audioFrame.b;
  const active=!paused&&(visual.name!=='Still'||filamentMix>.001)&&(filamentMix>.001||visual.shape>.001||$('autoPhases').checked||ranges.filter(k=>k!=='speed').some(k=>Number($(k).value)>0)||(!reduce&&bands.some(x=>x>.004))||travelPulse>.001||fxWeights.some(x=>x>.001)||glitchColorDrift>.001||fxValue('grainLayer')>.001);
  const visualKey=JSON.stringify([...camera.eye.map(x=>Math.round(x*1500)),Math.round(camera.yaw*1500),Math.round(camera.pitch*1500),Math.round(camera.fov*20),Math.round((camera.roll+stuntRoll)*1500),Math.round(stuntPitch*1500),Math.round(filamentMix*1000),...ranges.map(k=>$(k).value),...['darkness','recolor','glitchAmount','roomPalette','dissolveView','glitchStyle'].map(k=>$(k).value),paused,$('sh').checked,$('clean').checked,$('trails').checked,$('gentle').checked,window.roomMusic?.track?.title,window.roomMusic?.track?.source,cv.width,cv.height]);
  const moving=visualKey!==lastVisualKey;
  if(ready&&visible>0&&!paused&&(moving||active))activeReportMs+=Math.min(elapsed,2500);
  if(ready&&visible>0&&(frameDirty||moving||active)&&framePacer(now,Number($('fpsTarget').value))){ if(lastActualDraw&&now-lastActualDraw<250){const intentional=Math.max(0,1000/Number($('fpsTarget').value)-16.7);gpuFrameMs=gpuFrameMs*.91+Math.max(16.7,Math.min(200,now-lastActualDraw)-intentional)*.09;}lastActualDraw=now;lastDraw=now; frameDirty=false; lastVisualKey=visualKey; try{if(pendingResize)resize(true);if(present(now,b,bands,travelPulse)){
   const visualSource=tapestryVisualSource(masterPlan,{current:frameCurrent(),changing:sceneState.changing,epoch:frameTicket?.epoch,seq:frameTicket?.seq,scene:sceneKind,mix:sceneMix,roomReady:roomReady(),roomCount:sortedSubjects.room,fade:presentedFade[0],budget,slots:objectFrame.slots,counts:sortedSubjects.objectSlots,groups:sortedSubjects.objectSlotGroups,props:frameTicket?.props,propPoses:frameTicket?.propPoses});
   const knitReady=masterPlan?.material!=='tapestry'||!!visualSource;
   if(!paused){const materialAllowed=masterAuto&&!introActive&&!passage&&!passageRecovery&&!transition&&!dragging&&!keys.size&&!audibleFrame.jump&&knitReady;
    const eligibleMaterial=materialAllowed&&frameCurrent()?masterPlan:null;
    if(festivalLease){if(festivalLease.phase==='prelude'&&festivalLease.elapsed<6&&festivalMaterialPlan===eligibleMaterial&&festivalMaterialPlan?.material){materials?.show(eligibleMaterial,cv,visualSource,1-easeSine(festivalLease.elapsed/6));}else if(festivalMaterialPlan){materials?.retire?.(festivalMaterialPlan);materials?.hide();festivalMaterialPlan=null;}else materials?.hide();}
    else if(materialAllowed&&masterPlan?.studyTreatment&&!frameCurrent())materials?.hold(masterPlan);
    else {const materialReceipt=materials?.show(eligibleMaterial,cv,visualSource);masterDirector.observeModel(materialReceipt,frameCurrent());}}
   observeFeature();
   if(introActive)introPresented=true;drawCount++;fpsWindowDraws++;if(lastFpsDraw)fpsWorstGap=Math.max(fpsWorstGap,now-lastFpsDraw);lastFpsDraw=now;}}catch(e){fail(e);return;} }
  if(now-fpsWindowStart>=1000){if($('lightStatus'))$('lightStatus').textContent=`Lighting: ${$('lighting').checked?(sceneMix[1]>.5?lightingLook.spatial.roomName:lightingLook.spatial.headName):'off (captured color)'}`;const span=now-fpsWindowStart;$('fpsReadout').textContent=`${Math.round(fpsWindowDraws*1000/span)} fps · ${Math.round(fpsWorstGap)} ms max gap${active||moving?"":" · idle"}`;fpsWindowStart=now;fpsWindowDraws=0;fpsWorstGap=0;if(!active)lastFpsDraw=0;}
  if(now-lastReport>1800){window.splatBuildEvidence?.state?.({ms:now,ready,failed,optical:repertoire.diagnostics(),face:activeFace.id,faceChanges,introActive,introTime,openingSubject,openingAge,publicCloudOpening,starterBridgeAge,openingBridgeProof,openingBridgeWait,sceneKind,subject:masterPlan?.subject||null,family:masterPlan?.family||null,variant:masterPlan?.variant||null,sceneMix:sceneMix.slice(),visible,sortedSubjects:{...sortedSubjects},objectSlots:objectFrame.slots.map(s=>({group:s.group,opacity:s.opacity})),palette:wadaIndex+1,effects:Array.from(fxWeights),cameraOwner,eye:camera.eye.slice(),fps:drawCount*1000/Math.max(1,now-reportTime),sortMs,sortPending,sortRestarts,budget,renderScale:resScale,passage:passage?.plan?.variant||null});if(!$('musicPanel').hidden){$('scoreState').textContent=(masterPlan?.subject==='ball'?'Soccer ball':masterPlan?.subject==='can'?'Gira can':masterPlan?.subject==='sponge'?'SpongeBob':masterPlan?.subject==='cheese'?'Cheese':masterPlan?.subject==='abstract'?'Abstraction':sceneLabels[sceneKind])+' / '+(visual?.name||'Arrival')+' · '+(sceneState.changing?'transitioning':Math.round((visual?.shape||0)*100)+'% dissolution');const activeNames=Array.from(fxWeights,(v,i)=>({v,i})).filter(x=>x.v>.08).sort((a,b)=>b.v-a.v).slice(0,3).map(x=>effectProfiles[x.i].name+" "+Math.round(x.v*100)+"%");$('analysisActivity').textContent=(activeNames.length?"Active: "+activeNames.join(", "):"Active: geometry / lighting")+(geometry.mode!=="still"?" · "+geometry.target+" "+geometry.mode:"")+(celestial.name?" · "+celestial.name:"")+(filamentMix>.08?" · filaments "+Math.round(filamentMix*100)+"%":"");} const reportSpan=Math.max(1,now-reportTime),sampleActive=activeReportMs/reportSpan>.85;const fps=drawCount*1000/reportSpan;const adjusted=qualityGovernor.update({fps,target:Number($('fpsTarget').value),active:ready&&!paused&&visible>0&&sampleActive,changing:sceneState.changing,scale:resScale,budget,ceiling:qualityBudget,locked:fixedBudget||!!testState?.step.fullSource,room:sceneMix[1]>.02,scaleCeiling:publicRenderProfile?.maxScale??.80,sortMs:sortPending?Math.max(sortMs,now-lastSort):now-lastSort<2500?sortMs:0});if(adjusted.scale!==resScale){resScale=adjusted.scale;resize();}if(adjusted.budget!==budget){budget=adjusted.budget;sortDirty=true;} lastReport=now; if(!$('musicPanel').hidden&&$('musicDebug').open)$('renderStatus').textContent=ready?`${sceneLabels[sceneKind]}${sceneState.changing?" (blending)":""} · ${Math.round(resScale*100)}% render scale · ${visible.toLocaleString()} visible splats · ${masterPlan?masterPlan.family+" / "+(masterPlan.variant??masterPlan.support)+" · ":""}${sortedSubjects.room.toLocaleString()} room / ${(sortedSubjects.repair||0).toLocaleString()} repair / ${(sortedSubjects.lights||0).toLocaleString()} light / ${(sortedSubjects.objects||0).toLocaleString()} object · ${(sortedSubjects.peelBase||0).toLocaleString()} reveal / ${(sortedSubjects.peelCore||0).toLocaleString()} inner · ${Math.round(fps)} fps (rendered${sampleActive?"":"; idle/mixed"}) · sort ${sortPending?'pending':'ready'} (${Math.round(sortPending?now-lastSort:sortMs)} ms) · worker restarts ${sortRestarts} · budget ${budget.toLocaleString()}${fixedBudget?" (fixed)":""} · opening ${openingAge.toFixed(1)}s · arrival ${introActive?introTime.toFixed(1):"done"} · dissolve ${Math.round((visual?.shape||0)*100)}% · cloud ${cloudGuard.status()} · repair ${Math.round(repairAmount()*100)}% · eye ${camera.eye.map(v=>v.toFixed(2)).join(",")} · camera ${cameraMotion.diagnostics().owner} ${Math.hypot(...camera.velocity).toFixed(2)} m/s · blank recoveries ${blankRecoveries} · frame luminance ${(visibilityWatch.diagnostics().frame?.mean??0).toFixed(1)} · path ${roam.leg?((now-roam.leg.start)/1000).toFixed(1)+"/"+(roam.leg.move/1000).toFixed(1)+"s":"none"} · rotation ${stunt?(["roll","backflip","inversion"][stunt.kind]):"none"} · recoveries ${roamRecoveries}${returningOrbit?" · returning to room":""} · palette ${$('roomPalette').value==='auto'?'Wada '+(wadaIndex+1)+' / 348':$('roomPalette').value} · active FX ${Array.from(fxWeights).map((v,i)=>v>.08?effectProfiles[i].name+':'+Math.round(v*100):null).filter(v=>v!==null).join(' ')}`:''; drawCount=0;activeReportMs=0;reportTime=now;}
 }catch(error){fail(error);}
}


function populateTestSteps(){const select=$('testStep');select.replaceChildren();testSteps.forEach((step,i)=>select.add(new Option(step.name,String(i))));}
function syncTestControls(){const guided=!!testRun,multiple=testSteps.length>1;document.body.classList.toggle('guided-test',guided);$('sceneChoice').parentElement.hidden=!!solo||guided;$('testSubjectLabel').hidden=!testSubjectChoices($('testSequence').value).length;$('testStepLabel').hidden=!multiple;$('testAdvanceLabel').hidden=!multiple;$('testNavigation').hidden=!guided||$('testSequence').value==='preview';$('testPrev').hidden=$('testNext').hidden=!multiple;$('testPrev').disabled=!testRun||testRun.index===0;$('testNext').disabled=!testRun||testRun.index>=testSteps.length-1;$('testExit').textContent=guided?'Watch automatically':'Start test';$('testDetails').hidden=!guided;$('testCameraControls').hidden=!guided;if(!guided)$('testProgress').textContent='Free run';}
function populateTestSubjects(){const el=$('testSubject'),old=el.value;const choices=solo?[[solo.subject,solo.label]]:testSubjectChoices($('testSequence').value);el.replaceChildren();for(const [id,name] of choices)el.add(new Option(name,id));if(choices.some(([id])=>id===old))el.value=old;}
function resumeGuided(){paused=false;$('playToggle').textContent='pause';$('playToggle').setAttribute('aria-pressed','true');frameDirty=true;}
function startTestSequence(){retireSort();testCameraOverride=false;cancelPassage(true);if(manualMode){setManual(false);panel('test');}resumeGuided();testSteps=rootDirectionalStudy&&$('testSequence').value==='effects'&&$('testSubject').value==='head'?[{...ROOT_DIRECTIONAL_STEP}]:selectScopedTests($('testSequence').value,$('testSubject').value||'head');testRun=createVisualTest(testSteps,{autoAdvance:$('testAdvance').checked});testState=null;populateTestSteps();$('autoPhases').checked=true;$('autoMove').checked=true;$('glitchStyle').value='auto';lastManual=-Infinity;syncTestControls();}
function seekTest(i){retireSort();if(!testRun)startTestSequence();testRun.seek(i);resumeGuided();syncTestControls();}
function leaveTest(){openingGradeClock.reset();retireSort();if(testRun){temporalExitPending=true;historyValid=false;laneHistoryValid=false;effects?.reset();}testCameraOverride=false;cancelPassage(true);testRun=null;testState=null;geometryDirector.reset();objectDirector.reset();objectFrame=objectDirector.update(0,{mix:sceneMix,allowed:false});resumeGuided();sceneMixer.setMode(solo?'head':'auto');$('sceneChoice').value='auto';syncTestControls();sortDirty=true;}
if(test){if(rootDirectionalStudy)$('testSequence').value='effects';$('testPanel').insertBefore($('sceneChoice').parentElement,$('testSequence').parentElement);populateTestSubjects();populateTestSteps();syncTestControls();$('testSequence').onchange=()=>{populateTestSubjects();startTestSequence();};$('testSubject').onchange=()=>{const keep=$('testSequence').value==='effects'?Number($('testStep').value):0;startTestSequence();if(keep>0)seekTest(keep);};$('testStep').onchange=()=>seekTest(Number($('testStep').value));$('testPrev').onclick=()=>seekTest(testRun.index-1);$('testNext').onclick=()=>seekTest(testRun.index+1);$('testReplay').onclick=()=>seekTest(testRun.index);$('testResetView').onclick=resetInspectionView;$('testAdvance').onchange=()=>testRun?.setAutoAdvance($('testAdvance').checked);$('testExit').onclick=()=>testRun?leaveTest():startTestSequence();}

function reconcileRoomCloudHistory(sampleStep){
 const support=globalThis.SplatGeometry.roomSupport(geometry.roomShape,celestial.values[1]);
 const fullyCloudRoom=sceneMix[1]>.003&&(roomCloudRetired?support<.02:support<=.0001);
 if(fullyCloudRoom!==roomCloudRetired){roomCloudRetired=fullyCloudRoom;if(!manualMode&&$('glitchStyle').value==='auto'&&sampleStep?.fx==null){historyValid=false;laneHistoryValid=false;effects?.reset();sortDirty=true;}}
}
function presentedRoomOffset(){return passage?.frame?.roomOffset||passageRecovery?.offset||[0,0,0];}
function presentedSurfaceClip(){return passage?.frame?.surfaceClip||passageRecovery?.clip||[0,0,0,0];}
function releaseBlockedPlan(){
 if(masterPlan){
  materials?.retire?.(masterPlan);
  masterDirector.reject(masterPlan.id);
  masterPlan=null;masterMix=masterDirector.controls(0);
 }
}
function recoverLayout(origin){
 // Use the normal recovery blend from the current pose. Do not grant
 // readiness to a missing face, wall layer or light just to escape a wait.
 const from=sceneMix.slice(),to=layouts[origin].slice(),offset=presentedRoomOffset().slice();
 releaseBlockedPlan();retireSort();
 passageRecovery={origin,mode:'auto',from,to,fromOffset:offset,offset,clip:presentedSurfaceClip().slice(),
  pose:structuredClone(subjectPose),holdHead:false,spill:0,age:0,duration:4};
 sceneMixer.adopt(origin,from,'auto');sceneKind=origin;sceneHandoff=null;roomArrivalPose=null;
 returningOrbit=false;orbitAnchor=null;orbitMix=0;roam.leg=null;roomArrivalHold=0;frameDirty=true;
 lastTransitionReason='Destination unavailable · returning to '+origin;
}
function advancePassageRecovery(dt){
 const r=passageRecovery;if(!r)return null;
 r.age=Math.min(r.duration,r.age+Math.max(0,dt));const q=easeSine(r.age/r.duration),v=mix3(r.from,r.to,q);
 // Invisible geometry can be reset only after its visible contribution is gone.
 // Retain room registration when the cancelled shot is returning to a head.
 if(r.to[1]<.003&&q<1){v[0]=r.from[0];r.offset=r.fromOffset.slice();}
 else r.offset=mix3(r.fromOffset,[0,0,0],q);
 if(r.to[3]<.003&&q<1)v[2]=r.from[2];
 if(q>=1){sceneMixer.adopt(r.origin,r.to,r.mode);passageRecovery=null;retireSort();return sceneMixer.update(0,{allow:false});}
 return {mode:r.mode,kind:r.origin,targetKind:r.origin,values:v,progress:q,age:r.age,changing:true};
}
function cancelPassage(immediate=false){
 if(!passage){if(immediate&&passageRecovery){const r=passageRecovery;passageRecovery=null;sceneMixer.adopt(r.origin,r.to,r.mode);sceneState=sceneMixer.update(0,{allow:false});sceneKind=r.origin;sceneMix=sceneState.values.slice();retireSort();}return;}
 retireSort();const p=passage,origin=p.origin,mode=p.automatic?'auto':origin,from=sceneMix.slice(),to=layouts[origin].slice(),offset=presentedRoomOffset().slice(),clip=presentedSurfaceClip().slice(),pose=structuredClone(subjectPose);
 const visibleChange=Math.abs(from[1]-to[1])>.003||Math.abs(from[3]-to[3])>.003||(from[1]>.003&&(Math.abs(from[0]-to[0])>.003||Math.hypot(...offset)>.003))||(from[3]>.003&&Math.abs(from[2]-to[2])>.003);
 // Retire only the automatic spatial lease that actually started this cancelled route.
 if(p.automatic&&Number.isSafeInteger(p.directorId)&&masterPlan?.id===p.directorId&&masterPlan?.family==='spatial'&&masterPlan.variant===p.variant){masterDirector.reject(p.directorId);masterPlan=null;masterMix=masterDirector.controls(0);}
 passage=null;headHandoff=null;sceneHandoff=null;sceneKind=origin;passageRecovery=null;
 if(!immediate&&!p.settle&&visibleChange){
   // Preserve the actually presented transform and mix for the first recovery
   // frame. The normal camera servo owns the return; no camera teleport.
   const holdHead=origin==='room'&&Math.hypot(...clip.slice(0,3))>.5;
   passageRecovery={origin,mode,from,to,fromOffset:offset,offset,clip,pose,holdHead,spill:passageScreenSpill,age:0,duration:6};
   sceneMixer.adopt(origin,from,mode);sceneState={...sceneMixer.update(0,{allow:false}),changing:true,progress:0};sceneMix=from;poseRelease=holdHead?null:{from:pose,age:0};
 }else{sceneMixer.adopt(origin,to,mode);sceneState=sceneMixer.update(0,{allow:false});sceneMix=sceneState.values.slice();poseRelease={from:pose,age:0};}
 sortDirty=true;
}
function startPassage(variant,side,automatic,directorId=null){if(solo||passage||passageRecovery||automatic&&objectFrame.headFade>.08)return;retireSort();roomArrivalPose=null;poseRelease=null;const forward=basis().forward;const start={eye:camera.eye.slice(),forward,velocity:camera.velocity.slice(),pose:structuredClone(subjectPose),mix:sceneMix.slice(),geometry:structuredClone(geometry),fov:camera.fov,nearWindowStudy:!automatic&&!!testRun&&['window','windowReverse'].includes(variant)&&params.getAll('nearWindowStudy').length===1&&params.get('nearWindowStudy')==='1',surfaceStyle:automatic?[Math.random(),Math.random(),Math.random()]:(testState?.step?.surfaceStyle||[.5,.5,.5]),rhythm:{period:audioFrame.g?.period||.5,meter:audioFrame.g?.meter||4,phase:automatic?audioFrame.g?.phase||0:0,cycles:automatic&&Math.random()<.28?3:2}};const plan=createPassagePlan(variant,side,start);const yaw=Math.atan2(-forward[0],-forward[1]),pitch=Math.atan2(forward[2],Math.hypot(forward[0],forward[1]));camera.yaw=yaw;camera.pitch=pitch;camera.roll+=stuntRoll;passage={start,variant,side,directorId,settle:{yaw,pitch,fov:camera.fov,age:0},id:++passageSerial,plan,automatic,origin:sceneKind,age:0,frame:plan.sample(0),initialGeometry:structuredClone(geometry),frozenPose:structuredClone(subjectPose),roomReady:!plan.prewarm&&!plan.prewarmHead,wait:0,rate:0,done:false,audioAnchor:automatic&&variant==='pulse'?window.roomMusic?.eventClock:null,audioLast:automatic&&variant==='pulse'?window.roomMusic?.eventClock:null,audioSerial:window.roomMusic?.trackEvent?.serial,rush:automatic&&musicStory.drop?1:0};if(automatic)lastAutomaticPassage=variant;headHandoff=null;stunt=null;stuntRoll=stuntPitch=0;roam.leg=null;viewRecoverUntil=0;lowViewSorts=0;returningOrbit=false;orbitAnchor=null;orbitMix=0;sortDirty=true;lastTransitionReason='eye passage / '+variant;}
function advancePassage(dt){
 if(!passage||reduce||introActive)return;
 if(paused||dt<=0){passage.rate=0;return;}
 if(manualMode||dragging||keys.size){cancelPassage();return;}
 const p=passage;
 if(p.settle){
   p.settle.age+=dt;
   if(!cameraMotion.settled(camera)||Math.abs(Math.atan2(Math.sin(camera.roll),Math.cos(camera.roll)))>.035){
     if(p.settle.age>12){cancelPassage();lastTransitionReason='passage deferred: camera settling';nextPassageAt=openingAge+35;}
     return;
   }
   // Re-author only the approach start from the settled, actually presented pose.
   // The original landmark, crossing, scaling, and destination recipes are unchanged.
   p.start={...p.start,eye:camera.eye.slice(),forward:basis().forward.slice(),velocity:[0,0,0],fov:camera.fov};
   retireSort();p.plan=createPassagePlan(p.variant,p.side,p.start);p.roomReady=!p.plan.prewarm&&!p.plan.prewarmHead;p.readyAt=null;p.frame=p.plan.sample(0);p.settle=null;p.rate=0;p.age=0;p.paceBucket=-1;sortDirty=true;return;
 }
 const fresh=(!p.plan.prewarm&&!p.plan.prewarmHead)||p.roomReady&&destinationReady(p.plan.prewarmHead,p.plan.prewarm)&&Number.isFinite(p.readyAt)&&performance.now()>=p.readyAt&&performance.now()-p.readyAt<=8000;
 if(p.done&&fresh){retireSort();if(testRun)testPassageHoldUntil=performance.now()+4000;const dest=p.plan.kind;if(dest==='room'){roomArrivalHold=22;repairSmooth=1;roomArrivalPose={eye:camera.eye.slice(),yaw:camera.yaw,pitch:camera.pitch,fov:camera.fov,remaining:3.2};}sceneMixer.adopt(dest,p.plan.finalLayout,p.automatic?'auto':dest);sceneKind=dest;sceneMix=p.plan.finalLayout.slice();$('sceneChoice').value=p.automatic?'auto':dest;poseRelease={from:structuredClone(subjectPose),age:0};passage=null;geometryDirector.reset();headClock=0;portraitShots.reset();headHandoff=dest==='room'?null:{eye:camera.eye.slice(),forward:basis().forward.slice(),age:0,duration:10,fov:camera.fov};returningOrbit=false;roam.leg=null;viewRecoverUntil=0;lowViewSorts=0;sortDirty=true;nextPassageAt=Math.max(nextPassageAt,openingAge+65);return;}
 // Preselect the hidden room in the same sorter well before revealing it. If a sort is stalled,
 // hold inside the head (not at its pupil) rather than arriving at an empty destination.
 // Follow the actual audible clock on rhythmic routes, but never jump the camera after a seek or stalled worker.
 const desiredPace=p.automatic&&p.plan.variant==='window'&&p.rush?1.08:1;
 const bucket=Math.floor(p.age*4);
 if(p.paceBucket!==bucket||audibleFrame?.jump){
  p.paceBucket=bucket;
  const target=p.automatic&&!audibleFrame?.jump&&p.directorId!=null
   ?passageMusicPace(p.plan,p.age,audibleFrame?.time,musicStory.planned,desiredPace):desiredPace;
  p.pace=routePace(p.plan,p.age,target);
 }
 const pace=p.pace??desiredPace;
 const tick=checkedPassageStep(p.age,p.rate??1,dt,{now:performance.now(),at:p.readyAt,required:!!(p.plan.prewarm||p.plan.prewarmHead),acquired:!!p.roomReady,ready:fresh,hold:p.plan.marks.readyHold??p.plan.marks.inside,duration:p.plan.duration,pace});p.age=tick.age;p.rate=tick.rate;
 if(tick.waiting){p.wait+=dt;sortDirty=true;if(p.wait>15){const origin=p.origin,automatic=p.automatic;
   cancelPassage();
   $('sceneChoice').value=automatic?'auto':origin;lastTransitionReason='passage deferred while geometry recovers';
   if(origin==='room'){beginRoam(performance.now(),true);roomArrivalHold=8;}
   else headHandoff={eye:camera.eye.slice(),forward:basis().forward.slice(),age:0,duration:8};
   nextPassageAt=openingAge+55;sortDirty=true;return;} }else p.wait=0;
 p.frame=p.plan.sample(p.age);p.done=p.frame.done;
}

// Direct guided selection is a test fixture, not an automatic scene transition.
function setTestView(kind,values,particles=false){const v=particles?particleCamera(values[2],cv.width/cv.height):kind==='room'?{eye:[-.65,.68,1.60],aim:[-.65,-2.60,1.45],fov:75}:kind==='portrait'?{eye:[-.65,.68,1.60],aim:[-.65,-.55,1.45],fov:65}:kind==='interior'?headView(0,kind,values[2],0,headPose(0,values),null,null,values[0]):{eye:[-.65,-4.35,1.52],aim:[-.65,-.60,1.48],fov:48};const d=sub(v.aim,v.eye);camera.eye=v.eye.slice();camera.target=v.eye.slice();camera.yaw=camera.wantYaw=Math.atan2(-d[0],-d[1]);camera.pitch=camera.wantPitch=Math.atan2(d[2],Math.hypot(d[0],d[1]));camera.fov=camera.wantFov=v.fov;camera.roll=stuntRoll=stuntPitch=0;camera.velocity=[0,0,0];cameraMotion.reset();}
function resetInspectionView(){if(!cameraInputAllowed()||!testRun)return;stopAuto();setTestView(sceneKind,sceneMix,guidedParticleStep(testState?.step));keys.clear();sortDirty=true;frameDirty=true;}
// A successful submission is evidence of the intended source, never pixel or effect approval.
let chapterFrameReceipt=null,chapterQualified=false,preRoll=0;
function objectProgress(step,progress,dt){
 // Forced props have zero opacity at age zero. Prepare their authored entrance
 // without awarding chapter time before a matching slot has actually drawn.
 if(step?.object&&!step.inspect&&!chapterQualified&&!paused&&!reduce)
  preRoll=Math.min(.13,preRoll+Math.max(0,dt)/Math.max(1,step.duration-testSettle));
 return Math.max(progress,preRoll);
}
function captureChapter(){
 const step=testState?.step;
 if(!step||!testRun||!frameCurrent()||testRun.index!==testState.index||introActive||!particlePresentationCurrent())return null;
 const head=sceneMix[3]>=.003&&sortedSubjects.headPrimary>0;
 const room=sceneMix[1]>=.003&&sortedSubjects.roomBase>0;
 const dark=lightingLook.spatial?.roomName==='Blackout'&&sceneMix[1]>.5;
 const cloud=!!step.cloud&&visual?.shape>0;
 if((dark||cloud)&&step.scene!=='auto'&&!step.cloud&&step.roomLight==null&&!chapterQualified)return null;
 const has=g=>objectFrame.slots.some((slot,i)=>slot.group===g&&slot.opacity>.002&&sortedSubjects.objectSlots?.[i]>0&&sortedSubjects.objectSlotGroups?.[i]===g);
 const base=step.scene==='room'?room:step.scene==='head'?head:step.scene==='auto'?head||room||[11,12,13,14].some(has):head&&room;
 let correct=base;
 if(step.layerAudit)correct=!!lastLayerReport&&step.layerGroups.some(g=>g===3?sortedSubjects.repair>0:g>=6?sortedSubjects.lights>0:roomSourceLayers.some(l=>l.group===g&&lastLayerReport[l.id]>0));
 else if(step.passage&&chapterQualified)correct=head||room;
 else if(step.object){
  const groups=step.object==='both-room'?[11,12]:[{ball:11,can:12,cheese:13,sponge:14}[step.object.split('-')[0]]];
  correct=groups.every(has)&&(step.scene!=='room'||room);
  // After a verified entrance a scripted fade-out can return to its host.
  if(chapterQualified&&!step.inspect&&testState.age>=testSettle+.84*(step.duration-testSettle)&&base)correct=true;
 }

 if(!correct)return null;
 return Object.freeze({frame:frameTicket,step,run:testRun,index:testState.index,mode:dark?'blackout':cloud?'cloud':'source'});
}
function guidedSubjectPresented(step){
 const r=chapterFrameReceipt;
 return !!r&&r.step===step&&r.run===testRun&&r.index===testRun?.index&&r.frame===frameTicket&&frameCurrent();
}
function chapterTick(dt){
 if(!ready||paused||introActive||document.hidden||!guidedSubjectPresented(testState?.step))return 0;
 // The last successful frame can remain on screen at a lower draw rate than RAF.
 return dt;
}
function updateTest(dt,now){if(!testRun)return null;const state=testRun.update(chapterTick(dt),{holdFinish:!!passage||!!passageRecovery||now<testPassageHoldUntil});const step=state.step;if(state.entry){openingGradeClock.reset();chapterQualified=false;chapterFrameReceipt=null;preRoll=0;
 testCameraOverride=false;testPassageHoldUntil=0;presentedFade=[0,0];presentedPeel=0;peelHold=null;keys.clear();pointers.clear();dragging=false;lastPinch=0;roomArrivalPose=null;sceneHandoff=objectShot=null;visibilityWatch.reset();cameraMotion.reset();cameraIntent.reset();
 cancelPassage(true);passageScreenSpill=0;roomCloudRetired=false;headHandoff=null;viewRecoverUntil=0;eyeRoomDone=false;geometryDirector.reset();geometry=neutralGeometry();cloudGuard.reset();celestialDirector.reset();celestial={values:[0,0,0,0],motion:[0,0,0],amount:0,name:''};ensembleDirector.reset();ensemble={slots:[],strength:0,extent:0,kind:'',fast:0};objectDirector.reset();objectFrame=objectDirector.update(0,{mix:sceneMix,allowed:false});subjectDirector.reset();subjectFx={active:false,global:null};materialDirector.reset();lightingDirector.reset();fxWeights.fill(0);fxTargets.fill(0);fxTransition.reset();opticalPhrasing.reset();opticalSerial=-1;historyValid=false;laneHistoryValid=false;effects?.reset();renderCostScale=1;manualMorph=0;visual=null;filamentMix=0;poseRelease=null;poseClock=0;headClock=step.route??0;portraitShots.reset();roam.leg=null;stunt=null;transition=null;orbitAnchor=null;orbitMix=0;returningOrbit=false;stuntRoll=stuntPitch=0;roomArrivalHold=0;lastManual=-Infinity;autoResumeAt=0;testSettle=0;introActive=false;publicCloudOpening=false;cloudFirstStarted=false;starterBridgeAge=0;openingBridgeProof=null;openingBridgeWait=0;introTime=INTRO_END;openingAge=INTRO_END+40;introPresented=false;
 if(step.scene!=='auto'){sceneMixer.adopt(step.scene,layouts[step.scene],step.scene);sceneState=sceneMixer.update(0);sceneKind=sceneState.kind;sceneMix=sceneState.values;subjectPose=headPose(0,sceneMix);repairSmooth=sceneMix[1]>.003?1:0;setTestView(sceneKind,sceneMix,guidedParticleStep(step));}else sceneMixer.setMode('auto');$('sceneChoice').value=step.scene;
 if(step.palette!=null){wadaIndex=step.palette;wadaRoles=gradeRoles(wadaIndex,artProfile);}
 if(step.openingDemo){openingSubject='head';publicCloudOpening=false;starterBridgeAge=0;introActive=!reduce;introTime=0;openingAge=0;resetOpening();firstArcSign=Math.random()<.5?-1:1;const v=openingHeadView(0,INTRO_HOLD,INTRO_END,1);camera.eye=camera.target=v.eye.slice();camera.velocity=[0,0,0];camera.yaw=camera.wantYaw=Math.atan2(-v.forward[0],-v.forward[1]);camera.pitch=camera.wantPitch=Math.atan2(v.forward[2],Math.hypot(v.forward[0],v.forward[1]));camera.fov=camera.wantFov=v.fov;}
 $('testStep').value=state.index;syncTestControls();lastLayerReport=null;sortedSubjects={head:0,room:0};retireSort();frameDirty=true;lastTestStatus=-Infinity;
 }if(step.passage&&!eyeRoomDone&&!introActive&&!sceneState.changing&&state.age>=testSettle+4){eyeRoomDone=true;startPassage(step.passage,step.side||1,false);}if(step.route!=null&&state.age<testSettle+1)headClock=step.route;
 if(now-lastTestStatus>250){lastTestStatus=now;$('testResetView').disabled=!cameraInputAllowed();$('testCameraHint').textContent=cameraInputAllowed()?'Drag to look · WASD move · Q/E height · scroll zoom':'Camera follows the scripted passage';const age=step.openingDemo?introActive?introTime:INTRO_END+state.age:state.age,duration=step.openingDemo?INTRO_END+step.duration:step.duration;const preparing=!ready||!guidedSubjectPresented(step)||!!step.object&&!(sortedSubjects.objects>0);const status=preparing?'Preparing subject…':paused?'Paused':step.rootDirectional?(state.finished?(rootDirectionalHistoryFrames?'Directional rendered · replay':'HOLD · no directional frame rendered'):`${Math.round(age)} / ${duration}s · ${rootDirectionalHistoryFrames?'Directional rendered':'Waiting for current source'}`):$('testSequence').value==='preview'?'Inspecting':state.finished?(step.inspect?'Inspecting':'Complete · replay or choose another step'):`${Math.round(age)} / ${duration}s`;$('testProgress').textContent=(state.count>1?`${state.index+1} / ${state.count} · `:'')+status;$('testMetrics').textContent=`${step.object?step.name:sceneLabels[sceneKind]} · ${Math.round((visual?.shape||0)*100)}% cloud · ${passage?(passage.settle?'camera settling':passage.frame?.stage):geometry.mode} · ${visible.toLocaleString()} splats${passage?' · '+(passage.plan.prewarmHead?'head':'room')+' '+(passage.roomReady?'ready':'preparing'):''}${sceneMix[1]>.003?' · '+(sortedSubjects.repair||0).toLocaleString()+' repair / '+(sortedSubjects.lights||0).toLocaleString()+' light splats':''}${step.object?' · '+(sortedSubjects.objects||0).toLocaleString()+' object splats':''} · camera ${cameraMotion.diagnostics().owner}`;}
 const metrics=$('testLayerMetrics');metrics.hidden=!step.layerAudit;if(step.layerAudit&&$('testDetails').open&&now-lastLayerMetricsAt>500){lastLayerMetricsAt=now;if(!lastLayerReport)metrics.textContent='Waiting for layer selection…';else{const rows=roomSourceLayers.filter(l=>step.layerGroups.includes(l.group));const count=rows.reduce((sum,l)=>sum+(lastLayerReport[l.id]||0),0);const available=rows.reduce((sum,l)=>sum+l.count,0);metrics.textContent=rows.length?`${rows.filter(l=>lastLayerReport[l.id]>0).length}/${rows.length} layers submitted · ${count.toLocaleString()}/${available.toLocaleString()} source splats\nCounts reflect view culling and point budget, not pixel visibility.\n\n`+rows.map(l=>`${l.source.replace('Scene/','').replace('.ply','')}: ${(lastLayerReport[l.id]||0).toLocaleString()} / ${l.count.toLocaleString()}`).join('\n'):`Atmospheric splats submitted: ${sortedSubjects.lights||0} / ${fixturePointCount}`;}}
 return state;}

async function loadScene(kind){
 sortHandoff.clear();crossingWatch.reset();
 openingGradeClock.reset();
 soloEntryAge=0;
 const epoch=++sceneEpoch;sceneLoading=true;ready=false;visible=0;sortPending=false;sortDiscard=false;sortRestarting=false;sortRestarts=0;sortFailures=0;geometryFiles=null;sortSnapshot=null;sortDirty=true;historyValid=false;laneHistoryValid=false;effects?.reset();
 $('sceneChoice').disabled=true;$('loading').hidden=false;$('progress').value=0;$('loadText').textContent='Loading '+(isHead()?'head':'living room')+'…';
 worker?.terminate();for(const t of texs)gl.deleteTexture(t);texs=[];gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);
 objectDirector.reset();objectFrame=objectDirector.update(0,{mix:[1,0,1,1],allowed:false});masterDirector.reset();masterPlan=null;compositionShot=skyShot=null;lastDirected=0;masterMix=masterDirector.controls(0);masterEffectAffinity=null;passage=null;passageRecovery=null;passageScreenSpill=0;roomCloudRetired=false;roomArrivalHold=0;nextPassageAt=38;nextSurfaceAt=45;lastSurface="";lastPulseBeat=-Infinity;eyeGlow=0;lightingDirector.reset();materialDirector.reset();audibleAccent=[0,0,0];accentMix.fill(0);accentScore=-1;effectBalance.reset();opticalPhrasing.reset();opticalSerial=-1;subjectDirector.reset();subjectFx={active:false,global:null};musicScore.reset();headHandoff=null;sortedSubjects={head:0,room:0};effectRotation.reset();repertoire.reset();feature=postReceipt=null;recipeLead=-1;cloudGuard.reset();celestialDirector.reset();celestial={values:[0,0,0,0],motion:[0,0,0],amount:0,name:""};choreography.reset();artDirector.reset();profileAt=-Infinity;profileActive=null;geometryDirector.reset();ensembleDirector.reset();ensemble={slots:[],strength:0,extent:0,kind:"",fast:0};geometry=neutralGeometry();poseClock=0;poseRelease=null;resetOpening();introActive=(!solo||solo.group===0)&&!reduce&&!manualMode&&!testRun;introTime=0;introPresented=false;openingAge=0;phaseIndex=0;chapterTime=0;phaseFrom=null;visual=null;repairSmooth=0;orbitAnchor=null;orbitMix=0;returningOrbit=false;roam.leg=null;transition=null;stunt=null;stuntRoll=stuntPitch=0;camera.roll=0;camera.velocity=[0,0,0];headClock=0;portraitShots.reset();headAngle=-Math.PI/2;firstArcSign=Math.random()<.5?-1:1;lastManual=-Infinity;autoResumeAt=0;lastSort=0;lastActualDraw=0;lowViewSorts=0;viewRecoverUntil=0;fxWeights.fill(0);fxTransition.reset();renderCostScale=1;smoothedMotion=0;fxTargets.fill(0);fxEnter.fill(-1);fxQuiet.fill(0);nextFxEnter=glitchClock;accentLayer=null;accentPrevious=null;resetScore();outgoingFx=null;
 // The primary subject is chosen before the first geometry sort, not after the face appears.
 paletteClock.reset();renderedDarkness=.86;presentedFade=[0,0];presentedPeel=0;peelHold=null;testPassageHoldUntil=0;openingSubject='head';publicCloudOpening=false;cloudFirstStarted=false;starterBridgeAge=0;openingBridgeProof=null;openingBridgeWait=0;
 if(!solo&&!reduce&&!manualMode&&!testRun&&requestedScene==='auto'){
  // Start in the existing cloud. Admit the first directed subject only after presentation.
  // Always form the resident scan. The director chooses subsequent scenes.
  openingSubject='head';
  sceneMixer.adopt('head',layouts.head,'auto');sceneState=sceneMixer.update(0);sceneKind='head';sceneMix=sceneState.values;subjectPose=headPose(0,sceneMix);
  publicCloudOpening=true;cloudFirstStarted=true;
 }
 if(solo?.group){introTime=INTRO_END;openingAge=INTRO_END+40;}
 const entry=introActive?(isHead()?openingHeadView(0,INTRO_HOLD,INTRO_END,sceneMix[2]).eye:introStart):isHead()?[C[0],C[1]-Math.max(.82,3.05*sceneMix[2]),C[2]+.10*sceneMix[2]]:stations.seat.eye;const arrivalView=introActive?(isHead()?openingHeadView(0,INTRO_HOLD,INTRO_END,sceneMix[2]):{eye:introStart,forward:[0,-Math.cos(-.137),Math.sin(-.137)],fov:66}):null;const initial=openingCameraPose({arrivalView,entry,head:isHead(),seat:stations.seat,center:C,prop:objectFrame.slots.find(p=>p.solo&&p.opacity>.002)});camera.eye=initial.eye.slice();camera.target=initial.eye.slice();camera.yaw=camera.wantYaw=initial.yaw;camera.pitch=camera.wantPitch=initial.pitch;camera.fov=camera.wantFov=initial.fov;camera.station='seat';cameraMotion.reset();cameraIntent.reset();visibilityWatch.reset();if(probeFence){gl.deleteSync(probeFence);probeFence=null;}roomArrivalPose=null;sceneHandoff=objectShot=null;emptySorts=0;blankRecoveryUntil=0;
 const names=isHead()?['inside','front','left','back','right','low']:['seat','room','doorway','back','kitchen','floor'];['seat','room','door','back','kitchen','floor'].forEach((id,i)=>$(id).textContent=names[i]);
 try{const readManifest=path=>SplatR1.read(path).then(validateSceneManifest);
  const blank={files:[],source_layers:[]};
  if(rootV39.invalid)throw Error('Root V39 requires one explicit authenticated root test flag and no optional layers');
  rootV39RoomFiles=null;
  const [baseRoomManifest,headManifest,objectManifest]=await Promise.all([
    solo?blank:readManifest('manifest.json'),
    solo?.group?blank:pairedFaces?Promise.all(faces.map(f=>readManifest(f.manifest))).then(parts=>({files:parts.flatMap(p=>p.files)})):readManifest(activeFace.manifest),
    solo&&solo.group===0?blank:readManifest('object-manifest.json')
  ]);
  if(epoch!==sceneEpoch)return;const roomPlan=fullRoom||rootV39.enabled?selectRoomManifest(await readManifest('manifest-room-v39-main.json'),{variant:'v39',optional:[],sha256:V39},baseRoomManifest):null;if(epoch!==sceneEpoch)return;const roomManifest=roomPlan?.manifest||baseRoomManifest;
  const manifest={files:solo?soloFiles(solo,solo.group===0?headManifest:objectManifest):[...roomManifest.files,...objectManifest.files,...headManifest.files.map(f=>({...f,head:true}))]};
  validateSceneManifest(manifest);if(epoch!==sceneEpoch)return;
  window.splatBuildEvidence?.manifest?.(solo?{room:{files:[]},head:{files:solo.group===0?manifest.files:[]},objects:{files:solo.group?manifest.files:[]}}:{room:roomManifest,head:headManifest,objects:objectManifest});
  headPointCount=pairedFaces?activeFace.count:headManifest.files.reduce((sum,f)=>sum+f.count,0);
  fixturePointCount=roomManifest.files.reduce((sum,f)=>sum+(f.group>=6&&f.group<=9?f.count:0),0);
  roomSourceLayers=roomPlan?roomPlan.layers:roomManifest.source_layers.map((l,i)=>({...l,id:i+1}));roomSourceCount=roomSourceLayers.reduce((s,l)=>s+l.count,0);lastLayerReport=null;
  geometryFiles=manifest.files.map(f=>({bytes:f.bytes,sha256:f.sha256,layers:roomSourceLayers.filter(l=>f.file===`v33-part-${l.part}-${l.group}.spz`).map(({id,count})=>({id,count})),file:new URL('assets/'+f.file+'?v='+f.sha256.slice(0,12),document.baseURI).href,group:f.group,count:f.count,windowBacking:f.synthetic==='window-light-backing',head:f.head===true,normalFile:f.head&&f.normal?new URL('assets/'+f.normal.file+'?v='+f.normal.sha256.slice(0,16),document.baseURI).href:f.head&&f.file==='maverick-head.spz'?new URL('assets/maverick-head-normals.bin?v=1c11638bfd371788',document.baseURI).href:null,additive:f.group===3}));if(roomPlan){rootV39RoomFiles=verifiedRoomFiles(roomPlan,document.baseURI);geometryFiles=[...rootV39RoomFiles,...geometryFiles.slice(roomPlan.files.length)];if(rootV39.enabled)$('loadText').textContent='Root V39 room · verified loading';}startGeometryWorker(epoch,false);
 }catch(e){if(epoch===sceneEpoch)fail(e);}
}
async function start(){
  try{
    gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:true}); if(!gl){compatiblePlayer();throw Error('WebGL2 is unavailable.')}
    program=link(vs,fs);postProgram=link(postVS,postFS);copyProgram=link(postVS,copyFS);subjectProgram=link(postVS,subjectFS);postVao=gl.createVertexArray();effects=createEffects(gl,link,postVS,postVao,$,hardMoshStudy);if(rootDirectionalStudy){try{rootDirectional=createRootDirectionalMosh(gl,link,postVS,postVao);}catch(e){console.warn('Directional adapter unavailable',e);}}
    vao=gl.createVertexArray(); gl.bindVertexArray(vao); idBuffer=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,idBuffer); gl.enableVertexAttribArray(0); gl.vertexAttribIPointer(0,1,gl.UNSIGNED_INT,4,0); gl.vertexAttribDivisor(0,1);


    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
    quality();
    $('sceneChoice').onchange=()=>{if(solo||!test||testRun)return;cancelPassage(true);sceneMixer.setMode($('sceneChoice').value);sortDirty=true;frameDirty=true;};
    await loadScene(sceneKind);
    if(failed)return;
    gateControls(!sourceReady());panel(test?'test':silent?null:'music'); requestAnimationFrame(loop);
  }catch(e){ fail(e);if(windowsDesktop)compatiblePlayer(); }
}
// Install before initialization so a loss during allocation is also recoverable.
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();compatiblePlayer();fail('Graphics context lost. Audio stopped. Reload to reconnect.');});
// A full reload is the safe restoration boundary for GPU objects, workers and audio.
// Do not automatically reacquire capture permission or replay audio.
cv.addEventListener('webglcontextrestored',()=>{$('loadText').textContent='Graphics restored. Reload to reconnect audio and rebuild the scene.';$('retry').hidden=false;});
const fullscreenChanged=()=>{if(document.fullscreenElement||document.webkitFullscreenElement)panel(null);pendingResize=true;frameDirty=true;};document.addEventListener('fullscreenchange',fullscreenChanged);document.addEventListener('webkitfullscreenchange',fullscreenChanged);
let hiddenAt=null;
document.addEventListener('visibilitychange',()=>{openingGradeClock.interrupt();if(document.hidden){rootDirectional?.reset();clearRegistration();hiddenAt=performance.now();keys.clear();pointers.clear();dragging=false;return;}const now=performance.now(),gap=Math.max(0,now-(hiddenAt??lastFrame));hiddenAt=null;if(roam.leg)roam.leg.start+=gap;if(transition)transition.start+=gap;lastFrame=now;lastActualDraw=0;fpsWindowStart=now;fpsWindowDraws=0;fpsWorstGap=0;lastFpsDraw=0;reportTime=lastReport=now;drawCount=0;activeReportMs=0;qualityGovernor.reset();historyValid=false;laneHistoryValid=false;effects?.reset();visibilityWatch.reset();if(probeFence&&!gl?.isContextLost()){gl.deleteSync(probeFence);probeFence=null;}sortDirty=true;frameDirty=true;resize();});
start();
