/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis.
 * Modified 2026-12-08 (V80). SPDX-License-Identifier: AGPL-3.0-only
 * See LICENSE.txt and source.html. No warranty. */
(()=>{'use strict';
const $=id=>document.getElementById(id),audio=$('audio');
const musicExperiment=name=>typeof location!=='undefined'&&new URLSearchParams(location.search).getAll(name).length===1&&new URLSearchParams(location.search).get(name)==='1',orderedMotifs=musicExperiment('orderedMotifs'),tonalEvidence=musicExperiment('tonalEvidence');
let mode='live',input='files',files=[],index=-1,url=null;
let ctx=null,analyser=null,frequency=null,timeData=null,levels=[0,0,0],peak=[.08,.03,.01],last=performance.now(),bassMean=0,onset=0;
let worklet=null,workletPacket=null,workletTime=0,workletHistory=[],contextInit=null,workletEpoch=0;
let workletSelected=false,workletRecovery=0,workletLastSerial=-1,analysisSwitches=0,audioClock=0,previousAudioClock=null,packetAgeMs=null,analysisMs=0,deepAudioTime=null;
let mediaElementSource=null,localOutputConnected=false,streamSource=null,inputStream=null,silentSink=null; let beatAt=-Infinity,beatMean=0,beatDev=.02,priorBass=0,fluxMean=.02,priorSpectrum=null,latest=[0,0,0,0],lastMeter=0,captureEpoch=0;
let pendingCapture=null;
let beatSpectrum=null,analysisFrames=0,fluxAverage=[0,0,0],fluxDeviation=[.0002,.0002,.0002];let rhythm=[0,0,0,0],transient=[0,0,0],bandPrior=[0,0,0],bandMean=[0,0,0],bandDev=[.02,.02,.02],bandAt=[-Infinity,-Infinity,-Infinity];
let groove={bpm:0,confidence:0,phrase:0,beat:0};let track=null;
let trackEvent=null,trackEventSerial=0,localTrackKey='',lastLocalAnnounced='';
let trackMap=null,trackMapIndex=0,featureClock=0,features=null,analysisWorker=null,analysisCancel=null;let featureRms;
// Conservative pitch-class recurrence *diagnostic* (Advanced review only).
// This is not a note/chord transcription, song ID, or meter estimate.
const pitchClamp=x=>Math.max(0,Math.min(1,x));
const pitchCos=(a,b)=>{let d=0,x=0,y=0;for(let i=0;i<12;i++){d+=a[i]*b[i];x+=a[i]*a[i];y+=b[i]*b[i];}return x>0&&y>0?d/Math.sqrt(x*y):0;};
const pitchNorm=a=>{const n=a.reduce((x,y)=>x+y,0);return n>0?a.map(x=>x/n):null;};
function pitchSpectrumDescriptor(mag,bin,rms){
 if(!mag||mag.length<128||!Number.isFinite(bin)||bin<1||bin>12||!Number.isFinite(rms)||rms<.006)return null;
 const lo=Math.ceil(80/bin),hi=Math.min(mag.length-4,Math.floor(5000/bin)),minHz=Math.max(200,bin*42),maxHz=Math.min(3200,hi*bin),peaks=[];
 let total=0;for(let i=lo;i<=hi;i++){const m=mag[i];if(!Number.isFinite(m)||m<0)return null;total+=m*m;}if(total<1e-7)return null;
 for(let i=Math.max(lo+3,Math.ceil(minHz/bin));i<=Math.floor(maxHz/bin)-3;i++){
  const m=mag[i];if(m<=mag[i-1]||m<mag[i+1]||m<=2.2*Math.max(mag[i-3],mag[i+3],1e-9))continue;
  const l=Math.log(Math.max(1e-12,mag[i-1])),c=Math.log(Math.max(1e-12,m)),r=Math.log(Math.max(1e-12,mag[i+1])),curve=l-2*c+r;
  if(curve>-.10)continue;
  const offset=Math.max(-.5,Math.min(.5,.5*(l-r)/curve)),hz=(i+offset)*bin,p=69+12*Math.log2(hz/440),near=Math.round(p),tune=Math.abs(p-near);
  if(tune>.22||hz<minHz||hz>maxHz)continue;
  let e=0;for(let j=i-3;j<=i+3;j++)e+=mag[j]*mag[j];if(e<total*.035)continue;
  peaks.push({i,pc:(near%12+12)%12,e,tune});
 }
 peaks.sort((a,b)=>b.e-a.e);
 const kept=[];for(const p of peaks){if(kept.every(q=>Math.abs(q.i-p.i)>6))kept.push(p);if(kept.length>=6)break;}
 if(!kept.length)return null;
 const c=Array(12).fill(0);let covered=0,tune=0;for(const p of kept){c[p.pc]+=p.e;covered+=p.e;tune+=p.tune*p.e;}const coverage=pitchClamp(covered/total);
 if(coverage<.58)return null;
 const vector=pitchNorm(c),quality=pitchClamp((coverage-.58)/.32)*pitchClamp(1-(tune/covered)*.95);
 return vector&&quality>=.60?{vector,quality}:null;
}
function createPitchRecurrence(){
 const width=.5,length=12,maxBins=144,minLag=16;let last=null,index=null,rows=[],history=[],quiet=0,priorMatch=null,result=null;
 function reset(){last=index=null;rows=[];history=[];quiet=0;priorMatch=result=null;return null;}
 const diverse=a=>{const d=a.map(x=>x?.vector.indexOf(Math.max(...x.vector)));return d.length===length&&new Set(d).size>=3&&d.reduce((n,x,i)=>n+(i>0&&x!==d[i-1]?1:0),0)>=3;};
 function close(at){
  const valid=rows.filter(Boolean);let bin=null;
  if(rows.length>=3&&valid.length>=3&&valid.length>=Math.ceil(rows.length*.65)){
   const medoid=valid.reduce((a,b)=>valid.reduce((s,x)=>s+pitchCos(b.vector,x.vector),0)>valid.reduce((s,x)=>s+pitchCos(a.vector,x.vector),0)?b:a);
   const cluster=valid.filter(x=>pitchCos(x.vector,medoid.vector)>=.90);
   if(cluster.length>=3&&cluster.length>=Math.ceil(rows.length*.65)){const c=Array(12).fill(0);for(const x of cluster)for(let i=0;i<12;i++)c[i]+=x.vector[i];bin={at,vector:pitchNorm(c),quality:cluster.reduce((s,x)=>s+x.quality,0)/cluster.length};}
  }
  history.push(bin);if(history.length>maxBins)history.shift();rows=[];result=null;
  const n=history.length,end=n-length,current=history.slice(end);
  if(end<minLag||current.length!==length||current.some(x=>!x)||!diverse(current)){priorMatch=null;return;}
  let best=null;
  for(let j=end-minLag;j>=0;j--){
   const candidate=history.slice(j,j+length);if(candidate.length!==length||candidate.some(x=>!x)||!diverse(candidate))continue;
   // Do not smooth across real missing frames or stretch/reverse the pitch trajectory.
   const lag=(end-j)*width;
   if(Math.abs(current[0].at-candidate[0].at-lag)>.01)continue;
   const sims=current.map((x,i)=>pitchCos(x.vector,candidate[i].vector)),mean=sims.reduce((s,x)=>s+x,0)/length;
   if(mean<.945||sims.filter(x=>x>=.92).length<11||Math.min(...sims)<.68)continue;
   const quality=Math.min(current.reduce((s,x)=>s+x.quality,0)/length,candidate.reduce((s,x)=>s+x.quality,0)/length),strength=mean*quality;
   if(strength<.72)continue;
   if(!best||strength>best.strength+.012)best={lag,strength,at:current.at(-1).at};
  }
  if(!best){priorMatch=null;return;}
  if(priorMatch&&Math.abs(priorMatch.lag-best.lag)<.01&&Math.abs(best.at-priorMatch.at-width)<.01)result={lag:best.lag,strength:best.strength};
  priorMatch=best;
 }
 return {reset,update(t,descriptor){
  if(!Number.isFinite(t)||t<0)return reset();
  if(last!==null&&(t<=last||t-last>.35)){if(t===last)return result;reset();}
  const dt=last===null?0:t-last;last=t;
  // Invalid spectral evidence is not an invented class. Sustained silence/noise breaks identity.
  const valid=descriptor?.vector?.length===12&&descriptor.vector.every(x=>Number.isFinite(x)&&x>=0&&x<=1)&&Math.abs(descriptor.vector.reduce((s,x)=>s+x,0)-1)<.001&&Number.isFinite(descriptor.quality)&&descriptor.quality>=.60&&descriptor.quality<=1;
  quiet=valid?0:quiet+dt;if(quiet>=1.25){reset();last=t;return null;}
  const next=Math.floor(t/width+1e-7);
  if(index!==null&&next!==index){close(index*width);for(let i=index+1;i<next;i++){history.push(null);if(history.length>maxBins)history.shift();priorMatch=result=null;}rows=[];}
  index=next;rows.push(valid?{vector:descriptor.vector.slice(),quality:descriptor.quality}:null);
  return valid&&result?{...result}:null;
 }};
}
const pitchRecurrence=createPitchRecurrence(),pitchTimeline=new window.SplatAudioTimeline(90);
function resetPitchStudy(){pitchRecurrence.reset();pitchTimeline.clear();}
function capturePitchStudy(mag,bin,rms,t){
 if(!Number.isFinite(t)||t<0)return;
 const last=pitchTimeline.frames.at(-1)?.t;if(last===t)return;if(Number.isFinite(last)&&(t<last||t-last>.35))resetPitchStudy();
 const result=pitchRecurrence.update(t,pitchSpectrumDescriptor(mag,bin,rms));
 pitchTimeline.push({t,result});
}
function outputPitchStudy(){
 if(responseGain()<=0||!transportActive()||!outputFeatures())return null;
 return pitchTimeline.at(descriptorPosition(),.35)?.result||null;
}
function pitchDiagnosticText(){const x=outputPitchStudy();return x?' · pitch-pattern match '+Math.round(100*x.strength)+'% / '+x.lag.toFixed(1)+'s lag':' · pitch pattern: unconfirmed';}
let deepWorker=null,deepStatus="not started",deepBusy=false,deepLast=0,deepResult=null,deepReceived=0,deepMs=0,deepStarted=0;
function startDeep(){if(deepWorker||deepStatus==="unavailable")return;try{const w=new Worker("essentia-worker.js?v=solstice33");deepWorker=w;deepStatus="loading";deepStarted=performance.now();w.onmessage=e=>{if(deepWorker!==w)return;const m=e.data;if(m.type==="ready"){deepStatus="ready";return;}if(m.type==="unavailable"){deepStatus="unavailable";deepBusy=false;w.terminate();deepWorker=null;return;}deepBusy=false;if(m.generation!==analysisGeneration)return;if(m.type==="result"){if(Number.isFinite(featureRms)&&featureRms<=1e-5){deepResult=null;deepStatus='ready';return;}deepResult=m.result;deepReceived=performance.now();deepAudioTime=m.audioTime;deepMs=m.ms;deepStatus="active";}else if(m.type==="error"){deepResult=null;deepStatus="fallback";}};w.onerror=()=>{if(deepWorker===w){deepStatus="unavailable";deepBusy=false;deepWorker=null;w.terminate();}};}catch{deepStatus="unavailable";}}
function submitDeep(mag,now){if(!$('deepAnalysis').checked)return;if(Number.isFinite(featureRms)&&featureRms<=1e-5){deepResult=null;return;}if(input==='files'&&trackMap?.essentiaFrames>0){deepStatus='full-track analysis';return;}startDeep();if(deepWorker&&((deepStatus==="loading"&&now-deepStarted>15000)||(deepBusy&&now-deepLast>5000))){deepWorker.terminate();deepWorker=null;deepBusy=false;deepResult=null;deepStatus="unavailable";}if(!deepWorker||deepStatus==="loading"||deepBusy||now-deepLast<800)return;deepLast=now;deepBusy=true;const copy=mag.slice();deepWorker.postMessage({type:"analyze",generation:analysisGeneration,mag:copy,rate:ctx.sampleRate,audioTime:ctx.currentTime},[copy.buffer]);}
function freshDeep(now){return $('deepAnalysis').checked&&!(Number.isFinite(featureRms)&&featureRms<=1e-5)&&deepResult&&now-deepReceived<1800&&Number.isFinite(deepAudioTime)&&ctx.currentTime-deepAudioTime<2?deepResult:null;}const analyzedFiles=new WeakMap();
let lastDiagnosticUI=-Infinity;
let sectionTracker=new window.SplatSectionTracker({tonalEvidence}),sectionState=sectionTracker.snapshot(),delayNode=null,lookaheadSeconds=0,rawBands=[0,0,0];
// PCM stays in the native DelayNode; only timestamped musical descriptors are queued here.
const timeline=new window.SplatAudioTimeline(90);const contextAnalysis=window.SplatMusicalContext;
const bufferDuration=()=>[15,30,60,90].includes(Number($('bufferDuration').value))?Number($('bufferDuration').value):90;
const audibleGridTracker=window.SplatAudibleGrid.create();const musical=window.SplatMusicalEvents;let eventRows=[],eventModels=[],liveLayers=[],rhythmWorker=null,rhythmBusy=false,rhythmSent=0,spectralMs=0,gridMs=0,droppedPCM=0,fluxScale=[.008,.008,.008],lastGridAt=-Infinity,lastEventAt=-Infinity,previousPulse=[0,0,0],liveBoundaries=[],lastBoundarySerial=null;
let metronomeNodes=[],lastClickTime=-Infinity;
// The worklet has only three transferable PCM buffers. Recover even if the grid
// has not yet received enough spectral rows to start its own timeout.
let spectralPending=0,spectralProgress=0,spectralRetryAt=0,spectralRecoveries=0,rhythmRequestSerial=0,gridRequestId=null;const spectralRequests=new Set();
function resetWorklet(){rhythmWorker?.terminate();rhythmWorker=null;rhythmBusy=false;gridRequestId=null;spectralRequests.clear();spectralPending=0;spectralProgress=0;workletEpoch++;worklet?.port.postMessage({type:'reset',generation:analysisGeneration,epoch:workletEpoch,pcm:input!=='files'||(!trackMap&&!mediaWaiting&&!audio.paused&&!audio.seeking&&!audio.ended&&Math.abs((audio.playbackRate||1)-1)<.001)});}
function recoverRhythmWorker(w,now=performance.now()){
 if(!w||w!==rhythmWorker)return false;
 w.terminate();rhythmWorker=null;rhythmBusy=false;spectralPending=0;spectralProgress=0;spectralRetryAt=now+2000;spectralRecoveries++;
 workletSelected=false;workletRecovery=0;workletLastSerial=-1;workletPacket=null;workletTime=0;
 resetWorklet();return true;
}
function checkSpectralWorker(now){if(rhythmWorker&&spectralPending>0&&now-spectralProgress>(rhythmBusy?8500:3000))recoverRhythmWorker(rhythmWorker,now);}
const modelClient=new window.SplatModelClient('model-worker.js?v=84.54.3');let modelRows=[],modelEvents=[],lastModelEnd=-Infinity,modelRetryAt=-Infinity,modelFailures=0;
let modelReadCache=null,modelReadTime=-Infinity,modelReadGeneration=-1,liveContext=[],liveCuts=[],liveInstrumentFrames=[],lastAudibleCut=-Infinity,modelSampleCount=0,localPCMOffset=null;let nativeWorker=null,nativeBusy=false,nativeChunks=[],nativeEnd=0,nativeLast=-Infinity,nativeMs=0,nativeStatus="waiting",nativeModels=[],liveStructureEvents=[],liveSegments=[],motifMemory=[],motifSerial=0;
let bufferStart=0,bufferStatus='idle',bufferReason='',audibleClock=0,published=null,bufferAnnounced=false,monitorGain=null;let capturePolicy=null,mediaWaiting=true,descriptorTime=null,lastMediaPosition=null,lastMediaClock=null,quietSeconds=0;const AudioTimeline=window.SplatAudioTimeline,outputClock=AudioTimeline.createOutputClock(),rhythmEvidence=window.SplatAudibleGrid,visualGridTracker=rhythmEvidence.createPresentation();let fallbackEvidence=[null,null,null],fallbackRmsMean=0,fallbackRmsPrevious=0;
// Packet-clock attack history is independent of descriptor sampling. Retain the queued audible tail during analysis recovery.
const packetAttacks=[[],[],[]];
// A native, monitored delay can retain already measured attack timestamps
// while rendering stalls. Never extend this to unsuppressed live monitoring.
function ownsBufferedPCM(){return ctx?.state==='running'&&['tab','device'].includes(input)&&capturePolicy?.route==='buffer'&&!!inputStream&&!!monitorGain&&!!delayNode&&lookaheadSeconds>0&&['filling','playing'].includes(bufferStatus);}
function bufferedRecentHit(t=descriptorPosition()){if(!ownsBufferedPCM()||!transportActive())return null;let best=null;for(const a of packetAttacks){const hit=rhythmEvidence.recentAttack(a,t,.10);if(hit&&(!best||hit.t>best.t))best=hit;}return best;}
function storePacketAttacks(q){for(let i=0;i<3;i++){const h=q.evidence?.[i],a=packetAttacks[i];if(h&&Number.isFinite(h.t)&&h.t<=q.audioTime+.005&&h.strength>=.25&&h.t>(a.at(-1)?.t??-Infinity))a.push({...h});while(a.length&&(a[0].t<q.audioTime-130||a.length>4096))a.shift();}}
function bufferedAttackWindow(t){const out=[];for(const a of packetAttacks){let lo=0,hi=a.length;while(lo<hi){const m=(lo+hi)>>1;if(a[m].t<t-3.5)lo=m+1;else hi=m;}for(let j=lo;j<a.length&&a[j].t<=t+3.5;j++)out.push(a[j]);}return out.sort((a,b)=>a.t-b.t);}
function audiblePacketHit(i,t,f){const a=rhythmEvidence.recentAttack(packetAttacks[i],t,1.8),b=f?.evidence?.[i];return a&&(!b||b.t>t||a.t>=b.t)?a:b;}
const responseGain=()=>$('react').checked?Number($('response').value)/100:0;
const waitingSection=()=>({state:'waiting',serial:0,id:0,lock:0,energy:0,brightness:.5,density:0});
function audibleContextTime(now,clock){let stamp;try{stamp=ctx?.getOutputTimestamp?.();}catch{}return outputClock.update(clock??ctx?.currentTime,stamp,now,ctx?.baseLatency,ctx?.outputLatency,ctx);}
function transportActive(){return ctx?.state==='running'&&sourceState!=='idle'&&bufferStatus!=='filling'&&(input==='files'?!mediaWaiting&&!audio.paused&&!audio.seeking&&!audio.ended&&audio.readyState>=2:!!inputStream?.getAudioTracks().some(t=>t.readyState==='live'&&(lookaheadSeconds>0||t.enabled&&!t.muted)));}
function descriptorPosition(){const clock=ctx?.currentTime||0;return (input==='files'||monitorGain?audibleContextTime(performance.now())-lookaheadSeconds:clock)+Number($('syncOffset').value||0)/1000/(input==='files'?(audio.playbackRate||1):1);}
function outputFeatures(t){if(!transportActive())return null;if(t===undefined)t=descriptorPosition();const end=timeline.frames.at(-1)?.t;if(!Number.isFinite(end))return null;const raw=t-Number($('syncOffset').value||0)/1000/(input==='files'?(audio.playbackRate||1):1);if(raw-end>.30)return null;return timeline.at(Math.min(t,end),.30);}
function rawVisualBands(){const f=outputFeatures();return (f&&!f.section?.silence?f.bands:[0,0,0,0]).slice();}
function outputBands(){return rawVisualBands().map(v=>clamp(v*responseGain()));}
function spectralAccent(t){if(input==='files'&&trackMap?.accentBytes){const a=trackMap?.accentBytes,step=trackMap?.accentStep||.025;const out=[0,0,0];if(a)for(let i=Math.floor(t/step);i>=0&&i*step>=t-.18;i--)for(let k=0;k<3;k++)out[k]=Math.max(out[k],(a[i*3+k]||0)/255*Math.exp(-(t-i*step)/.065));return out;}let lo=0,hi=eventRows.length;while(lo<hi){const m=(lo+hi)>>1;if(eventRows[m].t<=t)lo=m+1;else hi=m;}const a=[0,0,0];for(let i=lo-1;i>=0&&eventRows[i].t>=t-.18;i--){const r=eventRows[i],decay=Math.exp(-(t-r.t)/.065);for(let k=0;k<3;k++)a[k]=Math.max(a[k],(r.accent?.[k]||0)*decay);}return a;}
function mappedSpectrum(t,from=-Infinity,to=Infinity){const a=trackMap?.accentBytes,step=trackMap?.accentStep||.025,out=[0,0,0];if(!a)return out;
 // This is offline evidence only. Centered FFT windows distribute an attack
 // on both sides of its edge; their local peak gives the band profile.
 for(let i=Math.max(0,Math.floor((t-.075)/step));i<Math.min(a.length/3,Math.ceil((t+.040)/step)+1);i++)if(i*step>=from&&i*step<to)for(let k=0;k<3;k++)out[k]=Math.max(out[k],a[i*3+k]/255);return out;}
function mappedAttack(t){return input==='files'&&trackMap&&transportActive()?rhythmEvidence.recentAttack(trackMap.attacks,t):null;}
function outputAttacks(f=outputFeatures(),t=eventPosition(),descriptor){
 if(input==='files'&&trackMap&&transportActive())return trackMap.attacks||[];
 if(!f&&!ownsBufferedPCM()||f?.section?.silence&&lookaheadSeconds<=0||!transportActive())return [];
 const d=descriptor??descriptorPosition(),rate=input==='files'?(audio.playbackRate||1):1;
 return [0,1,2].map(i=>!f||f.section?.silence?rhythmEvidence.recentAttack(packetAttacks[i],d,.10):audiblePacketHit(i,d,f)).filter(h=>h&&Number.isFinite(h.t)&&d-h.t>=-.000001&&d-h.t<1.8).map(h=>({...h,t:t-(d-h.t)*rate})).sort((a,b)=>a.t-b.t);
}
function outputTransients(f=outputFeatures(),t=eventPosition(),descriptor){
 if(input==='files'&&trackMap){if(Array.isArray(trackMap.visualAttacks)&&trackMap.accentBytes&&Number.isFinite(trackMap.accentStep)&&trackMap.accentStep>0){if(!transportActive())return [0,0,0];const out=[0,0,0],hits=trackMap.visualAttacks;let lo=0,hi=hits.length;while(lo<hi){const m=(lo+hi)>>1;if(hits[m].t<=t+1e-7)lo=m+1;else hi=m;}for(let i=lo-1;i>=0&&t-hits[i].t<=.10;i--){const env=rhythmEvidence.hitEnvelope(hits[i],t);if(!env)continue;const at=hits[i].t,from=i?(hits[i-1].t+at)/2:-Infinity,to=i+1<hits.length?(at+hits[i+1].t)/2:Infinity;const spectral=mappedSpectrum(at,from,to);for(let k=0;k<3;k++)out[k]=Math.max(out[k],clamp(spectral[k]*env));}return out;}const a=mappedAttack(t),env=rhythmEvidence.hitEnvelope(a,t);if(!env)return [0,0,0];const spectral=mappedSpectrum(a.t);return spectral.map(v=>clamp(v*env));}
 if(!f&&(!ownsBufferedPCM()||!transportActive()))return [0,0,0];
 const d=descriptor??descriptorPosition();return [0,1,2].map(i=>clamp(rhythmEvidence.hitEnvelope(!f||f.section?.silence?(lookaheadSeconds>0?rhythmEvidence.recentAttack(packetAttacks[i],d,.10):null):audiblePacketHit(i,d,f),d)));
}
function outputRhythm(){const f=outputFeatures();return [...outputTransients(f),f&&!f.section?.silence?f.rhythm[3]||0:0].map(v=>clamp(v*responseGain()));}
// One coherent set of audible/input timestamps for the renderer's fast
// lanes. Descriptor reads later in the same frame cannot shift a new
// observed attack backward onto the earlier sampled transport time.
function visualClock(){const clock=ctx?.currentTime??audioClock,output=audibleContextTime(performance.now(),clock),media=input==='files'?audio.currentTime:null,rate=input==='files'?(audio.playbackRate||1):1,alignment=Number($('syncOffset').value||0),offset=alignment/1000,monitor=!!monitorGain;
 return {time:Math.max(0,AudioTimeline.position({clock,output,media,rate,delay:lookaheadSeconds,monitor,offset})),descriptor:(input==='files'||monitor?output-lookaheadSeconds:clock)+offset/rate,alignment};}
function eventPosition(){const clock=ctx?.currentTime??audioClock;return Math.max(0,AudioTimeline.position({clock,output:audibleContextTime(performance.now()),media:input==='files'?audio.currentTime:null,rate:audio.playbackRate||1,delay:lookaheadSeconds,monitor:!!monitorGain,offset:Number($('syncOffset').value||0)/1000}));}
function eventMap(){let map=input==='files'&&trackMap?trackMap.eventMap:{models:[...eventModels,...($('deepAnalysis').checked?nativeModels:[])],boundaries:liveBoundaries,layers:liveLayers,structureEvents:liveStructureEvents.concat(modelEvents),segments:liveSegments,context:liveContext,instrumentFrames:liveInstrumentFrames,cuts:liveCuts};if(map&&!$('deepAnalysis').checked&&map.models?.some(m=>m.native))map={...map,models:map.models.filter(m=>!m.native)};return map&&!$('modelAnalysis').checked?{...map,structureEvents:(map.structureEvents||[]).filter(e=>!e.type.startsWith('instrument-'))}:map;}
let grooveCacheTime=-Infinity,grooveCacheGeneration=-1,grooveCacheValue=null;function musicalGroove(t=eventPosition(),f=outputFeatures()){const buffered=lookaheadSeconds>0&&(f||ownsBufferedPCM()&&transportActive())?bufferedAttackWindow(t):null,pulse=buffered?rhythmEvidence.bufferedPulse(buffered,t):null;if(!transportActive()||(!f||f.section?.silence)&&!mappedAttack(t)&&!pulse&&!(buffered&&rhythmEvidence.recentAttack(buffered,t,.10))){audibleGridTracker.reset();grooveCacheTime=-Infinity;return null;}if(grooveCacheGeneration===analysisGeneration&&t>=grooveCacheTime&&t-grooveCacheTime<.016&&(!grooveCacheValue||t<grooveCacheValue.nextBeatTime)){const c=grooveCacheValue;return c?{...c,phase:clamp((t-c.beatTime)/Math.max(.05,c.period),0,.999999)}:null;}const map=eventMap(),range=contextAnalysis.range(map?.cuts,t);const candidates=(map?.models||[]).filter(m=>m.start>=range.min-1&&m.end<=range.max+1);if(!candidates.length&&Number.isFinite(range.min)){for(const m of map?.models||[])if(m.native&&m.ticks?.length&&m.end>=t&&m.end<=range.max+1){const ticks=m.ticks.filter(x=>x>=range.min);if(ticks.length>=8&&ticks.at(-1)-ticks[0]>=4){const gaps=ticks.slice(1).map((x,i)=>x-ticks[i]).sort((a,b)=>a-b),period=gaps[Math.floor(gaps.length/2)];if(period>.23&&period<1.65)candidates.push({...m,start:range.min,origin:ticks[0],ticks,period,bpm:60/period,meter:0,meterConfidence:0,downbeat:ticks[0],confidence:m.confidence*.9});}}}const m=musical.modelAt(candidates,t,modelAtAudible(t)?.tempo);const estimated=musical.grooveAt(m,t)||observedFallback(t,f),g=buffered?rhythmEvidence.preferBufferedPulse(estimated,pulse,t):estimated;grooveCacheTime=t;grooveCacheGeneration=analysisGeneration;const tracked=audibleGridTracker.update(g,t);return grooveCacheValue=input==='files'&&trackMap?rhythmEvidence.align(tracked,t,trackMap.attacks):buffered?rhythmEvidence.align(tracked,t,buffered):tracked; }
// Provisional phase is based on a timestamped worklet interval, not on BPM alone.
function observedFallback(t,f=outputFeatures()){const g=f?.phaseEvidence;if(!g||g.confidence<.56||!Number.isFinite(g.period)||g.period<.23||g.period>1.65)return null;const elapsed=t-g.origin;if(elapsed<-.03||t-g.evidenceEnd>1.5)return null;const n=Math.floor(Math.max(0,elapsed)/g.period),at=g.origin+n*g.period;return {bpm:60/g.period,period:g.period,nominalPeriod:g.period,confidence:Math.min(.59,g.confidence*.85),beatTime:at,nextBeatTime:at+g.period,phase:clamp((t-at)/g.period),meter:0,meterConfidence:0,beatInBar:0,held:false,evidenceEnd:g.evidenceEnd};}
function visualGroove(t=eventPosition(),f=outputFeatures(),descriptor){const g=musicalGroove(t,f);return visualGridTracker.update(g,t,outputAttacks(f,t,descriptor));}
function outputGroove(){return responseGain()>0?(visualGroove()||emptyGroove()):emptyGroove();}
let cachedEvents=[],cachedEventTime=-Infinity,cachedEventGeneration=-1;function upcomingEvents(){if(responseGain()<=0||!transportActive()||!outputFeatures()||outputFeatures().section?.silence)return [];const t=eventPosition();if(cachedEventGeneration!==analysisGeneration||Math.abs(t-cachedEventTime)>.030){cachedEventGeneration=analysisGeneration;cachedEventTime=t;const map=eventMap(),range=contextAnalysis.range(map?.cuts,t);const horizon=lookaheadSeconds>0?Math.max(1,lookaheadSeconds-1):input==='files'&&trackMap?30:1;cachedEvents=musical.events(map,t,Math.min(horizon,range.max-t),musicalGroove()).filter(e=>e.t>=range.min&&e.t<range.max).map(e=>e.estimated&&!['beat','downbeat'].includes(e.type)?{...e,strength:e.strength*.9}:e);if(Number.isFinite(range.max)&&range.max<=t+horizon)cachedEvents.push({t:range.max,type:'section',strength:.94,reason:'anticipated recording boundary'});}return cachedEvents;}
function ingestSpectral(rows){for(const r of rows||[]){if(!Number.isFinite(r.t)||r.t<0||r.t<=(eventRows.at(-1)?.t??-Infinity))continue;const v=[r.low,r.mid,r.high];r.accent=v.map((x,i)=>{fluxScale[i]=Math.max(.001,fluxScale[i]*.996,x*.6);return clamp((x/fluxScale[i]-.30)*.72);});eventRows.push(r);}const end=eventRows.at(-1)?.t??0;while(eventRows.length&&eventRows[0].t<end-145)eventRows.shift();}
function ensureRhythmWorker(){if(rhythmWorker)return rhythmWorker;const w=new Worker('review-next1-rhythm-worker.js?v=solstice33');rhythmWorker=w;w.onmessage=e=>{const r=e.data;if(w!==rhythmWorker||r.generation!==analysisGeneration)return;if(r.type==='spectral'){if(r.epoch!==workletEpoch||!Number.isSafeInteger(r.requestId)||!(r.pcm instanceof Float32Array)||r.pcm.length!==4096||!spectralRequests.delete(r.requestId))return;spectralPending=spectralRequests.size;spectralProgress=performance.now();spectralMs=r.ms;try{if(input!=='files'||!trackMap)ingestSpectral(r.rows);}finally{if(r.pcm)worklet?.port.postMessage({type:'recycle',generation:r.generation,epoch:r.epoch,pcm:r.pcm},[r.pcm.buffer]);}return;}if(r.type!=='grid'||r.epoch!==workletEpoch||!Number.isSafeInteger(r.requestId)||r.requestId!==gridRequestId)return;gridRequestId=null;rhythmBusy=false;gridMs=r.ms||0;cachedEventTime=-Infinity;grooveCacheTime=-Infinity;if(r.model){eventModels.push(r.model);while(eventModels.length&&eventModels[0].end<analysisPosition()-155)eventModels.shift();if(eventModels.length>64)eventModels.shift();}for(const v of r.layers||[]){const old=liveLayers.find(x=>x.band===v.band&&x.type===v.type&&Math.abs((x.estimatedTime??x.t)-v.t)<2.5);if(!old)liveLayers.push({...v,estimatedTime:v.t,t:Math.max(v.t,eventPosition())});}liveLayers=liveLayers.filter(v=>v.t>analysisPosition()-155).sort((a,b)=>a.t-b.t);for(const v of r.structure?.events||[]){if(v.type==='buildup'&&lookaheadSeconds===0)continue;if(!liveStructureEvents.some(x=>x.type===v.type&&Math.abs((x.estimatedTime??x.t)-v.t)<(v.type==='section'?8:4)))liveStructureEvents.push({...v,estimatedTime:v.t,t:lookaheadSeconds>0?v.t:Math.max(v.t,v.confirmedAt||v.t,analysisPosition())});}const now=analysisPosition();for(const c of r.context?.cuts||[])if(!liveCuts.some(x=>Math.abs(x.t-c.t)<4)){liveCuts.push(c);liveCuts.sort((a,b)=>a.t-b.t);refreshModelPresence();}liveCuts=liveCuts.filter(c=>c.t>now-190);const frames=new Map(liveContext.filter(x=>x.t>now-155).map(x=>[x.t,x]));for(const x of r.context?.frames||[])frames.set(x.t,x);liveContext=Array.from(frames.values()).sort((a,b)=>a.t-b.t);liveStructureEvents=contextAnalysis.mergeEvents([...liveStructureEvents,...(r.context?.events||[]).filter(v=>!liveStructureEvents.some(x=>x.type===v.type&&Math.abs((x.estimatedTime??x.t)-v.t)<(v.type==='resolution'?6:2))).map(v=>({...v,estimatedTime:v.t,t:lookaheadSeconds>0?v.t:Math.max(v.t,v.confirmedAt||v.t,analysisPosition())}))]).filter(v=>v.t>now-155);const latestSegments=(r.structure?.segments||[]).map(seg=>{const d=(a,b)=>a.reduce((n,x,i)=>n+Math.abs(x-b[i]),0)/2;const old=motifMemory.find(x=>Math.abs(x.db-seg.db)<7&&d(x.p,seg.p)<.12&&seg.c.some(v=>v>0)&&d(x.c,seg.c)<.18);if(old)return {...seg,motifId:old.motifId};const next={...seg,motifId:++motifSerial};motifMemory.push(next);if(motifMemory.length>48)motifMemory.shift();return next;});const first=latestSegments[0]?.t??Infinity;liveSegments=[...liveSegments.filter(x=>x.end<=first+.01&&x.end>now-155),...latestSegments];};w.onerror=w.onmessageerror=()=>recoverRhythmWorker(w);return w;}
function analysisPosition(){return input==='files'?audio.currentTime:ctx?.currentTime??audioClock;}
function refreshModelPresence(){modelReadTime=-Infinity;const p=SplatModelTimeline.analyze(modelRows,{cuts:liveCuts.map(c=>c.t)});liveInstrumentFrames=p.frames;const old=modelEvents;modelEvents=p.events.map(e=>{const prior=old.find(x=>x.type===e.type&&x.band===e.band&&Math.abs(x.estimatedTime-e.t)<.1);return prior||{...e,estimatedTime:e.t,t:lookaheadSeconds>0?Math.max(e.t,eventPosition()):Math.max(e.t,e.confirmedAt||e.t,analysisPosition())};});cachedEventTime=-Infinity;}
function modelAtAudible(t){if(!$('modelAnalysis').checked||!transportActive()||!outputFeatures()||outputFeatures().section?.silence)return null;const current=Math.abs(t-eventPosition())<.12;if(current&&modelReadGeneration===analysisGeneration&&Math.abs(t-modelReadTime)<.10)return modelReadCache;const range=contextAnalysis.range(eventMap()?.cuts,t);const r=SplatModelTimeline.nearest(input==='files'&&trackMap?trackMap.modelRows:modelRows,t,{future:(input==='files'&&!!trackMap)||lookaheadSeconds>0,...range});if(current){modelReadTime=t;modelReadGeneration=analysisGeneration;modelReadCache=r;}return r;}
function instrumentPresence(t){if(!$('modelAnalysis').checked||!transportActive()||!outputFeatures()||outputFeatures().section?.silence)return [];const map=eventMap();return SplatModelTimeline.presence(map?.instrumentFrames,t,{future:false,...contextAnalysis.range(map?.cuts,t)});}
function maybeModels(rate,end){if(!$('modelAnalysis').checked||end<modelRetryAt||nativeBusy||modelClient.busy||end-lastModelEnd<Math.max(7,Math.min(18,(modelRows.at(-1)?.ms||0)/1000+3))||nativeChunks.length<2||end-nativeChunks[0].start<5)return;
 const first=nativeChunks[0].start,count=nativeChunks.reduce((n,c)=>n+c.pcm.length,0),pcm=new Float32Array(count);let j=0;for(const c of nativeChunks){pcm.set(c.pcm,j);j+=c.pcm.length;}
 const gen=analysisGeneration,attempt=modelSampleCount++;lastModelEnd=end;const tempo=attempt%3===0&&end-first>=12;modelClient.run(pcm,rate,first,{tempo,character:true,tags:attempt%2===0,center:Math.max(1,(end-first)-(tempo?6:2))}).then(r=>{if(gen!==analysisGeneration)return;if(!r||!r.active?.length||!['tempo','embedding','tags','instruments','voice','moods'].some(k=>r[k]?.length)){modelRetryAt=end+Math.min(180,15*2**Math.min(3,modelFailures++));modelClient.cancel();modelClient.status='retry scheduled; signal analysis active';return;}modelFailures=0;modelRetryAt=-Infinity;modelRows.push(r);modelRows=modelRows.filter(v=>v.end>analysisPosition()-190).sort((a,b)=>a.t-b.t).slice(-36);SplatModelTimeline.labelMotifs(modelRows);refreshModelPresence();});}
function collectNative(packet){
 if((!$('deepAnalysis').checked&&!$('modelAnalysis').checked)||(input==='files'&&trackMap)||!ctx||!packet.pcm?.length)return;
 const rate=ctx.sampleRate,start=packet.start,end=start+packet.pcm.length/rate;
 if(!Number.isFinite(start))return;if(nativeChunks.length&&Math.abs(start-nativeEnd)>.004)nativeChunks=[];nativeEnd=end;nativeChunks.push({start,pcm:packet.pcm.slice()});
 while(nativeChunks.length>1&&nativeChunks[1].start<end-18)nativeChunks.shift();
 if(!$('deepAnalysis').checked||end-nativeLast<16||end-nativeChunks[0].start<12)maybeModels(rate,end);if(!$('deepAnalysis').checked)return;
 if(nativeBusy&&end-nativeLast>25){nativeWorker?.terminate();nativeWorker=null;nativeBusy=false;nativeStatus='timeout';}
 if(nativeBusy||modelClient.busy||end-nativeLast<(nativeMs>3000?30:16)||end-nativeChunks[0].start<12)return;
 const count=nativeChunks.reduce((n,c)=>n+c.pcm.length,0),pcm=new Float32Array(count);let k=0;for(const c of nativeChunks){pcm.set(c.pcm,k);k+=c.pcm.length;}
 try{if(!nativeWorker){const w=new Worker('native-rhythm-worker.js?v=84.54.3');nativeWorker=w;w.onmessage=e=>{if(w!==nativeWorker)return;const r=e.data;if(r.type==='unavailable'){nativeStatus='unavailable';nativeBusy=false;w.terminate();nativeWorker=null;return;}if(r.generation!==analysisGeneration)return;nativeBusy=false;nativeMs=r.ms||0;nativeStatus=r.type==='error'?'fallback':r.model?'ready':'uncertain';if(r.model){const m=r.model,custom=musical.modelAt(eventModels,(m.start+m.end)/2);if(custom&&Math.abs(custom.bpm/m.bpm-1)<.05&&custom.meter&&custom.meterConfidence>.55){m.meter=custom.meter;m.meterConfidence=custom.meterConfidence;m.downbeat=custom.downbeat;if(custom.meterPhase)m.meterPhase={...custom.meterPhase};}if(m.confidence>=.64||custom&&Math.abs(custom.bpm/m.bpm-1)<.05){nativeModels.push(m);nativeModels=nativeModels.filter(x=>x.end>analysisPosition()-155).slice(-16);}}};w.onerror=()=>{if(w===nativeWorker){nativeStatus='fallback';nativeBusy=false;nativeWorker=null;w.terminate();}};}
 nativeBusy=true;nativeLast=end;nativeStatus='analyzing';nativeWorker.postMessage({pcm,rate,start:nativeChunks[0].start,generation:analysisGeneration},[pcm.buffer]);}catch(e){nativeBusy=false;nativeStatus='fallback';}
}
function relayPCM(packet){const {pcm,generation,epoch}=packet;if(generation!==analysisGeneration||epoch!==workletEpoch||!(pcm instanceof Float32Array)||pcm.length!==4096)return;droppedPCM=packet.dropped||0;if(input==='files'&&(trackMap||mediaWaiting||audio.paused||audio.seeking||audio.ended||Math.abs((audio.playbackRate||1)-1)>.001)){worklet?.port.postMessage({type:'recycle',generation,epoch,pcm},[pcm.buffer]);return;}if(input==='files'){if(localPCMOffset===null)localPCMOffset=audio.currentTime-(ctx?.currentTime||0);packet={...packet,start:packet.start+localPCMOffset};if(packet.start<0){worklet?.port.postMessage({type:'recycle',generation,epoch,pcm},[pcm.buffer]);return;}}try{collectNative(packet);if(performance.now()<spectralRetryAt){worklet?.port.postMessage({type:'recycle',generation,epoch,pcm},[pcm.buffer]);return;}const w=ensureRhythmWorker();const requestId=++rhythmRequestSerial;w.postMessage({...packet,requestId},[pcm.buffer]);spectralRequests.add(requestId);if(spectralPending===0)spectralProgress=performance.now();spectralPending=spectralRequests.size;}catch(e){if(pcm.byteLength)worklet?.port.postMessage({type:'recycle',generation,epoch,pcm},[pcm.buffer]);if(!recoverRhythmWorker(rhythmWorker))spectralRetryAt=performance.now()+2000;}}
function updateEventMap(t,signal){if(t-lastEventAt<.02)return;lastEventAt=t;
 if((!workletSelected||input==='files'&&Math.abs((audio.playbackRate||1)-1)>.001)&&(!eventRows.length||t-eventRows.at(-1).t>.2)){const pulse=transient.map((v,i)=>Math.max(0,v-previousPulse[i]*.87));previousPulse=transient.slice();ingestSpectral([{t,onset:signal?Math.max(pulse[0],pulse[1]*.82,pulse[2]*.56):0,low:pulse[0],mid:pulse[1],high:pulse[2]}]);}
 if(t-lastGridAt>=(bufferStatus==='filling'?2:3)&&eventRows.length>230&&!rhythmBusy&&performance.now()>=spectralRetryAt){lastGridAt=t;try{const w=ensureRhythmWorker();rhythmBusy=true;rhythmSent=t;const requestId=++rhythmRequestSerial;w.postMessage({generation:analysisGeneration,epoch:workletEpoch,requestId,rows:eventRows.filter(r=>r.t>=t-36),...(tonalEvidence?{tonalEvidence:true}:{})});gridRequestId=requestId;}catch(e){gridRequestId=null;rhythmBusy=false;}}
 if(rhythmBusy&&t-rhythmSent>8)recoverRhythmWorker(rhythmWorker);
 const serial=sectionState.serial;if(serial&&serial!==lastBoundarySerial){if(lastBoundarySerial!==null&&!sectionState.silence&&(!liveBoundaries.length||t-liveBoundaries.at(-1).t>=6))liveBoundaries.push({t,id:sectionState.id,novelty:sectionState.structureNovelty||sectionState.novelty||.4});lastBoundarySerial=serial;}while(liveBoundaries.length&&liveBoundaries[0].t<t-155)liveBoundaries.shift();}
function offlineAt(t){const a=trackMap?.frames||[];let lo=0,hi=a.length;while(lo<hi){const m=(lo+hi)>>1;if(a[m].t<=t)lo=m+1;else hi=m;}return lo&&t-a[lo-1].t<1.6?a[lo-1]:{};}
function outputSection(){if(responseGain()<=0||!transportActive())return waitingSection();const f=outputFeatures(),t=eventPosition(),attack=mappedAttack(t);if((!f||f.section?.silence)&&bufferedRecentHit())return {...waitingSection(),silence:false,packetOnly:true};if(!f&&!attack)return {...waitingSection(),silence:true};const live=f?.section||waitingSection();const s=live.silence&&!attack?live:input==='files'&&trackMap?.frames?.length?{...live,...offlineAt(t),...(attack?{silence:false}:{})}:live;if(s.silence)return {...waitingSection(),silence:true,db:s.db??-90};const db=Number.isFinite(s.db)?s.db:-90,map=eventMap(),range=contextAnalysis.range(map?.cuts,t),seg=(map?.segments||[]).find(x=>t>=x.t&&t<x.end&&x.t>=range.min-1),local=contextAnalysis.at(map?.context,t),ml=modelAtAudible(t);return {...s,dynamic:clamp((db+46)/38),chord:(local?local.chord:seg?.chord)?.confidence>=.38?(local?local.chord:seg?.chord):null,texture:local?clamp(.64*local.texture+.36*(s.texture||0)):s.texture,tension:local?clamp(.55*local.tension+.45*(s.tension||0)):s.tension,brightness:local?clamp(.55*local.brightness+.45*(s.brightness||0)):s.brightness,development:local?.direction||0,harmonicShift:local?.harmonicShift||0,tonal:local?.tonal??s.harmonic,motifId:map?.orderedMotifs===true&&seg?(seg.motifId??seg.id??null):ml?.motifId??(seg?(seg.motifId??seg.id):null),returning:!!seg?.returning,instrumentPresence:instrumentPresence(t)};}
function handleAudibleBoundary(){if(input==='files'||sourceState==='idle')return;const t=eventPosition(),cut=liveCuts.filter(c=>c.t<=t).at(-1);if(cut&&cut.t>lastAudibleCut&&t-cut.t<4){lastAudibleCut=cut.t;audibleGridTracker.reset();visualGridTracker.reset();grooveCacheTime=-Infinity;cachedEventTime=-Infinity;metronomeReset();announceTrack(input+':'+captureEpoch+':'+Math.round(cut.t*10),cut.reason,cut.t);}}
let analysisGeneration=0,sourceState='idle',analysisEngine='idle',reactiveStrength=0,visualPalette=null,fallbackHits=[],fallbackPeriod=0,fallbackConfidence=0,fallbackBeat=0,fallbackOrigin=0;
const emptyGroove=()=>({bpm:0,confidence:0,phrase:0,beat:0,phase:0});
// Remove credentials left by the retired account connection. No external requests.
try { for(let i=sessionStorage.length-1;i>=0;i--){const key=sessionStorage.key(i);if(key?.startsWith('splat.'+'spotify'+'.'))sessionStorage.removeItem(key);} } catch {}
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
function activeTrack(){return track;}
function announceTrack(key,reason,position=null){trackEvent={serial:++trackEventSerial,key,reason,position};window.dispatchEvent(new CustomEvent('roomtrackchange',{detail:trackEvent}));}
function emitTrack(){ const shown=activeTrack();$('trackStatus').textContent=shown?(shown.playing?'Playing · ':'Paused · ')+shown.title:''; window.dispatchEvent(new Event('roomtrack')); }
let rendererAvailable=false,rendererRetired=false;
const rendererControls=['tabAudio','deviceAudio','micAudio','audioFile'];
function rendererReady(){if(rendererRetired)return;rendererAvailable=true;for(const id of rendererControls)$(id).disabled=false;}
function haltForRenderer(){if(rendererRetired)return;rendererRetired=true;rendererAvailable=false;captureEpoch++;pendingCapture=null;analysisCancel?.();$('cancelAnalysis').hidden=true;stopStream();audio.pause();resetMeters();for(const id of [...rendererControls,'previous','next'])$(id).disabled=true;for(const b of $('queue').querySelectorAll('button'))b.disabled=true;$('liveStatus').textContent='Graphics unavailable. Audio stopped; reload to reconnect.';$('sourceGateText').textContent='Graphics unavailable. Reload to reconnect.';}
window.roomMusic={stopForVisuals(){
 captureEpoch++;pendingCapture=null;analysisCancel?.();$('cancelAnalysis').hidden=true;
 audio.pause();stopStream();resetMeters();$('audioStatus').textContent='';$('liveStatus').textContent='Audio off.';updateLocal();
},rendererReady,haltForRenderer,visualTransport(){
 const {time,descriptor,alignment}=visualClock(),active=transportActive(),gain=active?responseGain():0,reactive=gain>0,f=reactive?outputFeatures(descriptor):null;
 // All fast reactive values now belong to the same sampled audible frame.
 const grid=reactive?visualGroove(time,f,descriptor):null,accent=reactive?outputTransients(f,time,descriptor):[0,0,0],rawBands=(f&&!f.section?.silence?f.bands:[0,0,0,0]).slice(),bands=rawBands.map(v=>clamp(v*gain)),rhythm=[...accent,f&&!f.section?.silence?f.rhythm[3]||0:0].map(v=>clamp(v*gain));
 return {time,grid,accent,rawBands,bands,rhythm,source:active?sourceState:'idle',serial:trackEvent?.serial??null,alignment};
},get codecSourceEpoch(){return captureEpoch+':'+analysisGeneration},get rawVisualBands(){return rawVisualBands()},get model(){return modelAtAudible(eventPosition())},get instruments(){return instrumentPresence(eventPosition())},get musicalCharacter(){return SplatModelTimeline.character(modelAtAudible(eventPosition()))},get track(){return activeTrack()},get trackEvent(){return trackEvent},get mode(){return mode},get input(){return input},get rhythm(){return outputRhythm()},get transients(){return outputTransients()},get groove(){return outputGroove()},get beatGrid(){return visualGroove()},get source(){return transportActive()?sourceState:'idle'},get reactiveStrength(){const b=outputBands();return clamp(.55*b[0]+.38*b[1]+.24*b[2])},get section(){return outputSection()},get clock(){return eventPosition()},get forecast(){if(!transportActive()||!outputFeatures())return [];if(lookaheadSeconds>0&&published)return timeline.forecast(descriptorPosition(),[5,10,20,29,45,59,75,89].filter(t=>t<lookaheadSeconds));if(input==='files'&&trackMap?.frames?.length)return [5,10,20,29].map(offset=>{const t=eventPosition()+offset;if(t>trackMap.duration)return null;const f=trackMap.frames[Math.min(trackMap.frames.length-1,Math.floor(t*2))];return f?{offset,t:f.t,section:f}:null;}).filter(Boolean);return [];},get futureModels(){if(!transportActive()||!outputFeatures())return [];const t=eventPosition();return (input==='files'&&trackMap?[8,16,24]:lookaheadSeconds>0?[8,16,24].filter(x=>x<lookaheadSeconds-3):[]).map(x=>{const m=modelAtAudible(t+x);return m&&Math.abs(m.sampleTime-(t+x))<=5?m:null;}).filter(Boolean);},get past(){if(!transportActive()||!outputFeatures())return [];const t=eventPosition();if(lookaheadSeconds>0&&published)return timeline.forecast(descriptorPosition(),[-5,-10,-20,-30]);if(input==='files'&&trackMap?.frames?.length)return [-5,-10,-20,-30].map(offset=>({offset,section:trackMap.frames[Math.floor((t+offset)*2)]})).filter(f=>f.section);return [];},get events(){return upcomingEvents()},get eventClock(){return eventPosition()},get buffer(){return {state:bufferStatus,delay:lookaheadSeconds,remaining:Math.max(0,bufferStart+lookaheadSeconds-audibleContextTime(performance.now())),inputClock:audioClock,audibleClock,featureAge:published?audibleClock-published.t:null,reason:bufferReason}},get analysis(){return {engine:analysisEngine,packetAgeMs,switches:analysisSwitches,analysisMs,generation:analysisGeneration,outputLag:ctx?Math.max(0,ctx.currentTime-audibleContextTime(performance.now())):null,rhythmicEvidence:!!visualGroove()?.rhythmicEvidence,featureAge:outputFeatures()?Math.max(0,descriptorPosition()-outputFeatures().t):null,capturePolicy:capturePolicy?{...capturePolicy}:null}},get lookahead(){return lookaheadSeconds},setVisualPalette(colors,label){visualPalette={colors,label};},sample};

function ensureContext(){
  if(contextInit) return contextInit;
  contextInit=initContext().catch(async e=>{const partial=ctx;ctx=null;analyser=null;silentSink=null;frequency=null;timeData=null;worklet=null;try{await partial?.close();}catch{}contextInit=null;throw e;});return contextInit;
}
async function initContext(){
  if(ctx) return ctx;
  const C=window.AudioContext||window.webkitAudioContext;
  if(!C) throw Error('Audio analysis is not supported in this browser.');
  ctx=new C();
  analyser=ctx.createAnalyser(); analyser.fftSize=8192; analyser.smoothingTimeConstant=.05; silentSink=ctx.createGain();silentSink.gain.value=0;analyser.connect(silentSink);silentSink.connect(ctx.destination);
  frequency=new Float32Array(analyser.frequencyBinCount); timeData=new Float32Array(analyser.fftSize);
  try{if(ctx.audioWorklet){await ctx.audioWorklet.addModule('audio-worklet.js?v=84.55.0-audio');worklet=new AudioWorkletNode(ctx,'splat-rhythm');worklet.connect(silentSink);resetWorklet();worklet.port.onmessage=e=>{if(e.data.generation!==analysisGeneration||e.data.epoch!==workletEpoch)return;if(e.data.type==='pcm'){relayPCM(e.data);return;}const q=e.data;if(!Number.isFinite(q.audioTime)||q.audioTime>ctx.currentTime+.05)return;if(ctx.currentTime-q.audioTime>.85){
 // Receipt-age rejection still protects CURRENT analyser data. A packet in
 // the actual native delay line has not necessarily reached the speaker.
 // Preserve only its observed timestamps, never use it as the live packet.
 if(ownsBufferedPCM()&&q.audioTime>=Math.max(bufferStart-.005,descriptorPosition()-1.8))storePacketAttacks(q);return;
 }if(workletPacket&&(q.packetId<=workletPacket.packetId||q.audioTime<=workletPacket.audioTime))return;storePacketAttacks(q);workletPacket=q;workletTime=performance.now();};}}catch(e){try{if(worklet){worklet.port.onmessage=null;worklet.disconnect();}}catch{}worklet=null;console.warn('Using analyser fallback',e);}
  return ctx;
}
async function connectElement(ticket){
  await ensureContext();
  if(ticket!==captureEpoch||!rendererAvailable||input!=='files') return;
  if(!mediaElementSource){ mediaElementSource=ctx.createMediaElementSource(audio); mediaElementSource.connect(analyser); if(worklet)mediaElementSource.connect(worklet); }
  if(input==='files'&&!localOutputConnected){mediaElementSource.connect(ctx.destination);localOutputConnected=true;}
  if(ctx.state!=='running') await ctx.resume();
}
async function connectStream(stream, label, ticket, requested=false){
  try{await ensureContext();}catch(e){stream.getTracks().forEach(t=>t.stop());throw e;}
  if(ticket!==captureEpoch){stream.getTracks().forEach(t=>t.stop());return;}
  analysisCancel?.();stopStream(); audio.pause(); resetMeters();
  inputStream=stream;$('stopInput').disabled=false; try{if(ctx.state!=='running')await ctx.resume();}catch(e){if(inputStream===stream)stopStream();else stream.getTracks().forEach(t=>t.stop());throw e;}
  if(ticket!==captureEpoch||inputStream!==stream){if(inputStream===stream)stopStream();else stream.getTracks().forEach(t=>t.stop());return;}
  if(!stream.getAudioTracks().some(t=>t.readyState==='live')){stopStream();throw Error('Audio sharing ended before capture started. Reconnect to continue.');}
  input=label; resetMeters(); $('stopInput').disabled=false; $('bufferAudio').disabled=true;$('bufferDuration').disabled=true;
  const settings=stream.getAudioTracks()[0]?.getSettings?.()||{};
  const policy=AudioTimeline.describe(label,requested,settings),route=policy.route;capturePolicy=policy;
  if(route==='unsafe'){stopStream();throw Error(policy.reason);}
  bufferReason=policy.reason;
  try{if(localOutputConnected){mediaElementSource.disconnect(ctx.destination);localOutputConnected=false;}streamSource=ctx.createMediaStreamSource(stream);streamSource.connect(analyser);if(worklet)streamSource.connect(worklet);if(route==='buffer'||route==='monitor'){
    monitorGain=ctx.createGain();monitorGain.gain.value=1;
    if(route==='buffer'){const seconds=bufferDuration();timeline.delay=seconds;delayNode=ctx.createDelay(seconds+1);delayNode.delayTime.value=seconds;streamSource.connect(delayNode);delayNode.connect(monitorGain);lookaheadSeconds=seconds;bufferStart=ctx.currentTime;bufferStatus='filling';timeline.clear();}else{streamSource.connect(monitorGain);bufferStatus='live';}
    monitorGain.connect(ctx.destination);
  }else bufferStatus='live';}catch(e){stopStream();throw e;}
  $('liveStatus').textContent=lookaheadSeconds?'Buffering music · '+lookaheadSeconds+' seconds':bufferReason||'Live audio active.';
  track={title:label==='tab'?'Tab audio':label==='device'?'Device audio':'Microphone',artist:'Live input',playing:!lookaheadSeconds,source:label,art:''};if(!lookaheadSeconds){announceTrack(label+':'+captureEpoch,'live input started');bufferAnnounced=true;}emitTrack();
  stream.getTracks().forEach(t=>t.onended=()=>{if(inputStream===stream)stopStream();});
}
function stopStream(){for(const a of packetAttacks)a.length=0;$('stopInput').disabled=true;if(monitorGain){try{monitorGain.gain.value=0;monitorGain.disconnect()}catch{}monitorGain=null;}timeline.clear();timeline.delay=0;published=null;bufferStart=0;bufferStatus='idle';bufferReason='';capturePolicy=null;bufferAnnounced=false;audibleClock=0;sourceState='idle';$('bufferAudio').disabled=false;$('bufferDuration').disabled=false;$('sourceGateText').textContent='';if(delayNode){try{delayNode.disconnect()}catch{}delayNode=null;}lookaheadSeconds=0; if(inputStream)resetMeters(); if(streamSource){try{streamSource.disconnect()}catch{} streamSource=null;} if(inputStream){const old=inputStream;inputStream=null;old.getTracks().forEach(t=>{t.onended=null;t.stop();});} if(input!=='files'){ input='files'; $('stopInput').disabled=true; if(index<0){track=null; emitTrack();} else updateLocal(); $('liveStatus').textContent='Live input stopped.'; $('audioStatus').textContent=''; }}
function resetMeters({recovering=false}={}){resetPitchStudy();if(!recovering||!(lookaheadSeconds>0&&inputStream&&monitorGain))for(const a of packetAttacks)a.length=0;if(!recovering)analysisRetryAt=0;sourceState='idle';fallbackEvidence=[null,null,null];fallbackRmsMean=fallbackRmsPrevious=0;descriptorTime=null;lastMediaPosition=null;lastMediaClock=null;quietSeconds=0;deepWorker?.terminate();deepWorker=null;deepBusy=false;deepStatus="not started";modelReadTime=-Infinity;modelReadCache=null;localPCMOffset=null;liveContext=[];liveCuts=[];liveInstrumentFrames=[];lastAudibleCut=-Infinity;modelSampleCount=0;cachedEventTime=-Infinity;grooveCacheTime=-Infinity;audibleGridTracker.reset();visualGridTracker.reset();modelClient.cancel();modelRows=[];modelEvents=[];lastModelEnd=-Infinity;modelRetryAt=-Infinity;modelFailures=0;metronomeReset();nativeWorker?.terminate();nativeWorker=null;nativeBusy=false;nativeChunks=[];nativeEnd=0;nativeLast=-Infinity;nativeMs=0;nativeStatus="waiting";nativeModels=[];liveStructureEvents=[];liveSegments=[];motifMemory=[];motifSerial=0;rhythmWorker?.terminate();rhythmWorker=null;rhythmBusy=false;spectralPending=0;spectralProgress=0;spectralRetryAt=0;spectralRecoveries=0;spectralMs=0;gridMs=0;droppedPCM=0;liveLayers=[];fluxScale=[.008,.008,.008];eventRows=[];eventModels=[];lastGridAt=-Infinity;lastEventAt=-Infinity;previousPulse=[0,0,0];liveBoundaries=[];lastBoundarySerial=null;timeline.clear();published=null;workletSelected=false;workletRecovery=0;workletLastSerial=-1;analysisSwitches=0;previousAudioClock=null;audioClock=0;packetAgeMs=null;deepAudioTime=null;deepResult=null;deepReceived=0;deepLast=0;featureClock=0;features=null;featureRms=undefined;sectionTracker.reset();sectionState=sectionTracker.snapshot();rawBands=[0,0,0];workletPacket=null;workletTime=0;workletHistory=[];groove=emptyGroove();analysisGeneration++;resetWorklet();fallbackHits=[];fallbackPeriod=0;fallbackConfidence=0;fallbackBeat=0;fallbackOrigin=0;reactiveStrength=0;analysisFrames=0;beatSpectrum=null;fluxAverage=[0,0,0];fluxDeviation=[.0002,.0002,.0002]; peak=[.08,.03,.01]; levels=[0,0,0]; bassMean=0; onset=0;beatAt=-Infinity;beatMean=0;beatDev=.02;priorBass=0;fluxMean=.02;priorSpectrum=null;latest=[0,0,0,0];rhythm=[0,0,0,0];transient=[0,0,0];bandPrior=[0,0,0];bandMean=[0,0,0];bandDev=[.02,.02,.02];bandAt=[-Infinity,-Infinity,-Infinity]; }
function updateLocal(){ const playing=input==='files'&&index>=0&&!audio.paused&&!audio.ended; track=input==='tab'||input==='mic'||input==='device'?track:index>=0?{title:files[index].name.replace(/\.[^.]+$/,''),artist:'Local audio',playing,source:'local',art:''}:null; emitTrack(); $('previous').disabled=!rendererAvailable||index<=0; $('next').disabled=!rendererAvailable||index<0||index>=files.length-1; $('clearAudio').disabled=index<0; [...$('queue').querySelectorAll('button')].forEach((b,i)=>{b.disabled=!rendererAvailable;b.setAttribute('aria-current',String(i===index));}); }
function queue(){ const list=$('queue'); audio.hidden=!files.length;$('queueControls').hidden=!files.length;list.hidden=files.length<2;list.replaceChildren(); files.forEach((f,i)=>{const li=document.createElement('li'),b=document.createElement('button'); b.textContent=f.name; b.onclick=()=>load(i,true); li.append(b); list.append(li);}); updateLocal(); }
async function analyzeFile(file,ticket){if(ticket!==captureEpoch)return null;const deepRequested=$('deepAnalysis').checked;const cached=analyzedFiles.get(file);if(cached&&cached.essentiaRequested===deepRequested&&((cached.tonalEvidence===true)===tonalEvidence)&&((cached.eventMap?.orderedMotifs===true)===orderedMotifs)&&(!$('modelAnalysis').checked||cached.modelRows?.length))return cached;const bytes=await file.arrayBuffer();if(ticket!==captureEpoch||deepRequested!==$('deepAnalysis').checked)return null;const data=await ctx.decodeAudioData(bytes);if(ticket!==captureEpoch||deepRequested!==$('deepAnalysis').checked)return null;const rate=24000,length=Math.ceil(data.duration*rate),samples=new Float32Array(length),ratio=data.sampleRate/rate,channels=Array.from({length:data.numberOfChannels},(_,i)=>data.getChannelData(i));const power=channels.map(()=>0);let mixPower=0;for(let j=0;j<data.length;j++){let sum=0;for(let c=0;c<channels.length;c++){const x=channels[c][j];power[c]+=x*x;sum+=x;}mixPower+=(sum/channels.length)**2;}let strongest=0;for(let c=1;c<power.length;c++)if(power[c]>power[strongest])strongest=c;const selected=channels.length>1&&mixPower<power[strongest]*.0625?[channels[strongest]]:channels;for(let i=0;i<length;i++){const lo=i*ratio,hi=Math.min(data.length,(i+1)*ratio);let sum=0,weight=0;for(let j=Math.floor(lo);j<hi;j++){const w=Math.min(hi,j+1)-Math.max(lo,j);if(w<=0)continue;for(const ch of selected)sum+=ch[j]*w;weight+=w;}samples[i]=weight>0?sum/(weight*selected.length):0;}return new Promise((resolve,reject)=>{const w=new Worker('review-next1-track-analysis.js?v=solstice33');analysisWorker=w;let timer;const done=()=>{clearTimeout(timer);w.terminate();if(analysisWorker===w){analysisWorker=null;analysisCancel=null;}};const failure=message=>{done();reject(Error(message));};const arm=()=>{clearTimeout(timer);timer=setTimeout(()=>failure('Advance analysis stalled; live analysis retained.'),120000);};arm();analysisCancel=()=>{done();resolve(null);};w.onerror=e=>failure(e.message||'Track worker failed');w.onmessageerror=()=>failure('Track worker message invalid');w.onmessage=e=>{if(analysisWorker!==w||ticket!==captureEpoch){done();resolve(null);return;}if(e.data.progress!=null){arm();$('audioStatus').textContent=`${e.data.stage||'Analyzing track'} · ${Math.round(e.data.progress*100)}%`;return;}done();if(e.data.error){reject(Error(e.data.error));return;}analyzedFiles.set(file,e.data);resolve(e.data);};try{w.postMessage({samples,rate,models:$('modelAnalysis').checked,deep:deepRequested,...(orderedMotifs?{orderedMotifs:true}:{}),...(tonalEvidence?{tonalEvidence:true}:{})},[samples.buffer]);}catch(e){failure(e.message);}});}
async function load(i,play){if(!rendererAvailable)return;if(i<0||i>=files.length)return;const ticket=++captureEpoch;analysisCancel?.();stopStream();audio.pause();if(url)URL.revokeObjectURL(url);audio.removeAttribute('src');audio.load();index=i;const file=files[i];localTrackKey='local:'+file.name+':'+file.size+':'+file.lastModified;lastLocalAnnounced='';trackMap=null;trackMapIndex=0;resetMeters();updateLocal();$('audioStatus').textContent='Preparing audio…';$('cancelAnalysis').hidden=false;try{await connectElement(ticket);if(ticket!==captureEpoch)return;const map=await analyzeFile(file,ticket);if(ticket!==captureEpoch)return;trackMap=map?.essentiaRequested===$('deepAnalysis').checked&&((map?.tonalEvidence===true)===tonalEvidence)&&((map?.eventMap?.orderedMotifs===true)===orderedMotifs)?map:null;}catch(e){if(ticket===captureEpoch)$('audioStatus').textContent='Advance analysis unavailable; using live analysis.';}if(ticket!==captureEpoch||input!=='files')return;$('cancelAnalysis').hidden=true;url=URL.createObjectURL(file);audio.src=url;trackMapIndex=0;if(!trackMap)$('audioStatus').textContent='Using live signal analysis.';if(trackMap)$('audioStatus').textContent='Track analyzed · '+(trackMap.eventMap?.models.length||0)+' rhythm windows · '+trackMap.boundaries.length+' sections'+(trackMap.essentiaFrames?' · Essentia':'')+'.';if(play){try{await audio.play();}catch(e){if(ticket===captureEpoch&&rendererAvailable)$('audioStatus').textContent='Press play to start. '+e.message;}}}


$('cancelAnalysis').onclick=()=>{captureEpoch++;analysisCancel?.();$('cancelAnalysis').hidden=true;trackMap=null;resetMeters();$('audioStatus').textContent='Analysis canceled. Choose a file again to restart.';};
$('audioFile').onchange=()=>{if(!rendererAvailable)return;const added=[...$('audioFile').files]; if(!added.length) return; setMode('local'); files=added; index=-1; queue(); load(0,true); $('audioFile').value='';};
$('previous').onclick=()=>load(index-1,true); $('next').onclick=()=>load(index+1,true); $('clearAudio').onclick=()=>{if(input==='files'){captureEpoch++;analysisCancel?.();resetMeters();}$('cancelAnalysis').hidden=true;trackMap=null;audio.pause(); audio.removeAttribute('src'); audio.load(); if(url) URL.revokeObjectURL(url); url=null; files=[]; index=-1;localTrackKey='';lastLocalAnnounced=''; queue(); $('audioStatus').textContent='';};
audio.addEventListener('play',()=>{if(!rendererAvailable){audio.pause();return;}if(audio.paused||audio.ended)return;const ticket=++captureEpoch;if(input!=='files')stopStream();mediaWaiting=true;connectElement(ticket).then(()=>{if(ticket===captureEpoch&&rendererAvailable)resumeMedia('local track started');}).catch(e=>{if(ticket===captureEpoch&&rendererAvailable)$('audioStatus').textContent=e.message;});updateLocal();});
function suspendMedia(){mediaWaiting=true;if(input==='files')resetMeters();}
function resumeMedia(reason){if(input!=='files'||ctx?.state!=='running'||audio.paused||audio.seeking||audio.readyState<2)return;const wasWaiting=mediaWaiting;mediaWaiting=false;if(wasWaiting){resetMeters();if(localTrackKey)announceTrack(localTrackKey,reason,Math.round(audio.currentTime*1000));}}
audio.addEventListener('seeking',()=>{suspendMedia();trackMapIndex=0;});
audio.addEventListener('seeked',()=>resumeMedia('local seek completed'));
audio.addEventListener('waiting',suspendMedia);audio.addEventListener('stalled',()=>{if(audio.readyState<2)suspendMedia();});
audio.addEventListener('playing',()=>resumeMedia('local playback resumed'));
audio.addEventListener('ratechange',()=>{if(input==='files'){suspendMedia();resumeMedia('local rate changed');}});
audio.addEventListener('pause',()=>{suspendMedia();updateLocal();}); audio.addEventListener('ended',()=>{if(input!=='files'||inputStream)return;if(pendingCapture?.ticket===captureEpoch){if(index+1<files.length)pendingCapture.next=index+1;suspendMedia();updateLocal();return;}if(index+1<files.length)load(index+1,true);else{suspendMedia();updateLocal();}}); audio.addEventListener('error',()=>{if(input==='files')suspendMedia();$('audioStatus').textContent='Could not play this file. Try MP3, WAV, AAC, FLAC, or Ogg.'; updateLocal();});
// Request suppression, but never replay system audio without a confirmed safe route.
// Hold automatic queue advance while explicit capture permission is pending.
function beginCapture(){const next=pendingCapture?.ticket===captureEpoch?pendingCapture.next:null;setMode('live');const ticket=++captureEpoch;pendingCapture={ticket,next};return ticket;}
function finishCapture(ticket){if(pendingCapture?.ticket!==ticket)return;const next=pendingCapture.next;pendingCapture=null;if(ticket===captureEpoch&&!inputStream&&input==='files'&&audio.ended&&next!==null&&next===index+1&&next<files.length)load(next,true);}
async function captureDisplay(label){if(!rendererAvailable)return;const requested=$('bufferAudio').checked;const ticket=beginCapture();let stream=null;
 try{if(inputStream)stopStream();$('stopInput').disabled=false;$('liveStatus').textContent='Choose a source in the browser sharing dialog.';if(!navigator.mediaDevices?.getDisplayMedia)throw Error('Screen audio capture is unavailable. Try uploaded audio.');
 const tab=label==='tab';stream=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:tab?'browser':'monitor'},audio:{suppressLocalAudioPlayback:requested,restrictOwnAudio:true,echoCancellation:false,noiseSuppression:false,autoGainControl:false},systemAudio:tab?'exclude':'include',selfBrowserSurface:'exclude'});
 if(ticket!==captureEpoch){stream.getTracks().forEach(t=>t.stop());return;}
 const surface=stream.getVideoTracks()[0]?.getSettings?.().displaySurface;
 if(surface&&(tab?surface!=='browser':surface==='browser'))throw Error(tab?'Choose a browser tab and share its audio.':'Choose a screen or window with system audio sharing enabled.');
 if(!stream.getAudioTracks().length)throw Error('No audio track was shared. Enable audio sharing or choose another source.');
 await connectStream(stream,label,ticket,requested);
 }catch(e){if(stream&&inputStream!==stream)stream.getTracks().forEach(t=>t.stop());if(ticket===captureEpoch){$('stopInput').disabled=!inputStream;$('liveStatus').textContent=AudioTimeline.errorMessage(e);}}finally{finishCapture(ticket);}}
$('tabAudio').onclick=()=>captureDisplay('tab');$('deviceAudio').onclick=()=>captureDisplay('device');
$('micAudio').onclick=async()=>{if(!rendererAvailable)return;const ticket=beginCapture();try{if(inputStream)stopStream();$('stopInput').disabled=false;$('liveStatus').textContent='Allow microphone access in the browser.';if(!navigator.mediaDevices?.getUserMedia)throw Error('Microphone access is unavailable. Open the page over HTTPS.');const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}}); if(ticket!==captureEpoch){s.getTracks().forEach(t=>t.stop());return;}await connectStream(s,'mic',ticket); }catch(e){if(ticket===captureEpoch){$('stopInput').disabled=!inputStream;$('liveStatus').textContent=AudioTimeline.errorMessage(e);} }finally{finishCapture(ticket);} };
$('stopInput').onclick=()=>{captureEpoch++;stopStream();resetMeters();$('liveStatus').textContent='Capture stopped.';};
$('deepAnalysis').addEventListener('change',()=>{
 const enabled=$('deepAnalysis').checked;
 if(!enabled){deepWorker?.terminate();deepWorker=null;deepBusy=false;deepResult=null;deepAudioTime=null;deepReceived=0;deepLast=-Infinity;deepStatus='not started';nativeWorker?.terminate();nativeWorker=null;nativeBusy=false;nativeModels=[];nativeLast=-Infinity;nativeStatus='waiting';if(!$('modelAnalysis').checked){nativeChunks=[];nativeEnd=0;}}
 if(input==='files'&&!$('cancelAnalysis').hidden){analysisCancel?.();}
 // Existing maps include fused descriptors, not only native rhythm rows. Retire
 // the map whenever the requested mode changes; continue current audio with the matching live analyzer.
 if(input==='files'&&trackMap&&trackMap.essentiaRequested!==enabled){trackMap=null;trackMapIndex=0;resetMeters();$('audioStatus').textContent='Essentia '+(enabled?'on':'off')+' · live signal analysis.';}
 cachedEventTime=grooveCacheTime=-Infinity;
});
$('syncOffset').addEventListener('change',()=>{audibleGridTracker.reset();visualGridTracker.reset();grooveCacheTime=cachedEventTime=-Infinity;metronomeReset();});

// Fallback uses observed low-band onsets only. Never synthesize a beat.
function fallbackGroove(now,hit){
 const t=now/1000;
 if(hit){const gap=fallbackOrigin?t-fallbackOrigin:0;fallbackOrigin=t;fallbackBeat++;
  if(gap>.25&&gap<2.1){fallbackHits.push(gap);if(fallbackHits.length>16)fallbackHits.shift();}
  if(fallbackHits.length>=4){let best=0,score=0;for(let p=.30;p<=.90;p+=.005){let q=0;for(const d of fallbackHits){const m=Math.round(d/p);if(m>=1&&m<=4)q+=Math.exp(-Math.pow((d-m*p)/p,2)/.009)/(1+.65*(m-1));}if(q>score){score=q;best=p;}}fallbackConfidence=score/fallbackHits.length;if(fallbackConfidence>.56)fallbackPeriod=best;}
 }
 const age=t-fallbackOrigin,confidence=age>2.4?0:fallbackConfidence,elapsed=confidence>.57&&fallbackPeriod?Math.max(0,age/fallbackPeriod):0,beat=fallbackBeat+Math.floor(elapsed),phase=elapsed%1;
 return {bpm:fallbackPeriod?60/fallbackPeriod:0,confidence,beat,phase,phrase:(beat%16+phase)/16};
}
function setText(id,value){const el=$(id);if(el.textContent!==value)el.textContent=value;}
function updateDiagnostics(running,gain,now){
 const actual=running?(input==='files'?'Local audio':input==='tab'?'Tab audio':input==='device'?'Device audio':'Microphone'):null;
 const g=outputGroove(),st=outputSection(),bands=outputBands(),signal=Math.max(...bands,...outputRhythm())>.015;
 const groove=g,sectionState=st,reactiveStrength=clamp(.55*bands[0]+.38*bands[1]+.24*bands[2]);
 const reason=gain===0?'response off':signal?'active':'no signal';const path=input==='files'?(trackMap?'uploaded / preanalysis':'uploaded / live analysis'):input==='mic'?'mic / analysis only':lookaheadSeconds?'native delayed monitor':monitorGain?'native monitor':'capture / analysis only';
 setText('activeSource',actual?`${input==='files'&&track?.title?track.title:actual} · ${bufferStatus==='filling'?'buffering':reason}`:index>=0&&audio.paused?'Audio paused':'No audio');
 $('tabAudio').setAttribute('aria-pressed',String(input==='tab'));$('micAudio').setAttribute('aria-pressed',String(input==='mic'));$('deviceAudio').setAttribute('aria-pressed',String(input==='device'));
 $('audioStatus').hidden=!$('audioStatus').textContent;
 const audibleGrid=musicalGroove();const locked=running&&bufferStatus!=='filling'&&audibleGrid?.confidence>=.40&&audibleGrid.bpm>0;
 setText('tempoStatus',locked?`${Math.round(audibleGrid.bpm)} BPM${gain===0?' · response off':''}`:running?(signal?'Finding rhythm':'No signal'):'No signal');
 if($('musicPanel').hidden)return;
 const summaryModel=input==='files'?(trackMap?.modelStatus||($('cancelAnalysis').hidden?'waiting':'analyzing')):modelClient.status;const summaryRow=input==='files'?trackMap?.modelRows?.at(-1):modelRows.at(-1);setText('modelSummary',!$('modelAnalysis').checked?'off':summaryRow?.active?.length?summaryRow.active.length+' models ready':String(summaryModel||'waiting').slice(0,36));
 if($('analysisDetails').open||$('musicDebug').open){const ml=modelAtAudible(eventPosition());const names=(a,n=3)=>(a||[]).filter(v=>v.p>.12).slice(0,n).map(v=>v.name+' '+Math.round(v.p*100)+'%').join(', ');const latestModel=input==='files'&&trackMap?trackMap.modelRows?.at(-1):modelRows.at(-1);const modelStatus=input==='files'?(trackMap?.modelStatus||($('cancelAnalysis').hidden?'waiting':'analyzing file')):modelClient.status;const audibleNames=(ml?.active||[]).join(', ');setText('debugModel',!$('modelAnalysis').checked?'Models: off':ml?'Models active: '+(audibleNames||'no valid output')+' · '+Math.round(ml.ms||0)+' ms'+(Object.keys(ml.errors||{}).length?' · partial fallback':''):latestModel?.active?.length?'Models ready: '+latestModel.active.join(', ')+' · waiting for audible window':'Models: '+modelStatus);setText('debugInstrument',ml?'Instrument estimates: '+(names(ml.instruments)||'uncertain')+(ml.voice?.length?' · '+names(ml.voice,1):'')+(()=>{const a=instrumentPresence(eventPosition()).filter(x=>x.active);return a.length?' · sustained: '+a.map(x=>x.name).join(', '):'';})():'Instrument estimates: waiting');setText('debugCharacter',ml?'Character: '+(names(ml.moods)||names(ml.tags)||'uncertain')+(ml.style?.length?' · '+names(ml.style,1):''):'Character: waiting');setText('debugModelTempo',ml?.tempo?.length?'Neural tempo candidates: '+ml.tempo.slice(0,3).map(x=>x.bpm+' BPM ('+Math.round(x.p*100)+'%)').join(', '):'Neural tempo: waiting');setText('debugModelErrors',ml&&Object.keys(ml.errors||{}).length?'Model errors: '+Object.entries(ml.errors).map(([k,v])=>k+': '+v).join(' · '):'');const evidence=outputSection();setText('scoreEvidence',`Chord confidence ${Math.round((evidence.chord?.confidence||0)*100)}% · texture ${Math.round((evidence.texture||0)*100)}% · rhythm confidence ${Math.round((audibleGrid?.confidence||0)*100)}%`);}const forecast=upcomingEvents().find(e=>e.t>=eventPosition()&&e.t<eventPosition()+30&&['section','harmony','instrument-in','instrument-out','layer-in','layer-out','rise','fall','drop','buildup','resolution'].includes(e.type)&&e.strength>=.58);setText('analysisForecast',forecast?'Next cue: '+forecast.type.replaceAll('-',' ')+(forecast.instrument?' · '+forecast.instrument:'')+' in '+Math.max(0,forecast.t-eventPosition()).toFixed(1)+'s':'');if(!$('musicDebug').open)return;const vp=visualPalette;setText('debugPalette',`Palette: ${vp?.label||'scene'}`);
 const swatches=$('paletteSwatches');[...swatches.children].forEach((el,i)=>{const c=vp?.colors?.[i];el.style.backgroundColor=c?`rgb(${c.map(v=>Math.round(v)).join(',')})`:'';});
 const mg=musicalGroove(),pos=eventPosition(),future=upcomingEvents().find(e=>e.type==='section'&&e.t>pos),layer=upcomingEvents().find(e=>e.type.startsWith('layer-')&&e.t>=pos),candidate=musical.modelAt(eventMap()?.models,pos);setText('debugLayers',`Spectral onsets: ${candidate?.onsets??'acquiring'}${candidate?' · grid fit '+Math.round(candidate.fit*100)+'%':''} · FFT ${spectralMs.toFixed(1)}ms · grid ${gridMs.toFixed(1)}ms · dropped ${(droppedPCM/(ctx?.sampleRate||48000)).toFixed(2)}s${layer?' · '+layer.type+' band '+(layer.band+1)+' in '+(layer.t-pos).toFixed(1)+'s':''}`);setText('debugEvents',mg?`Timeline: ${Math.round(mg.bpm)} BPM · ${mg.meter?mg.meter+' beats/bar (estimate) · beat '+mg.beatInBar:'meter uncertain'} · confidence ${Math.round(mg.confidence*100)}%${mg.held?' · holding grid':mg.phaseRefined?' · PCM-aligned intervals':mg.measured?' · measured intervals':' · estimated grid'} · meter ${Math.round(mg.meterConfidence*100)}%${future?' · next section '+(future.t-pos).toFixed(1)+'s':''}`:`Timeline: rhythm uncertain${future?' · next section '+(future.t-pos).toFixed(1)+'s':''}`);
 setText('debugGroove',locked?`Groove: beat ${audibleGrid.beat} · phrase ${Math.round(audibleGrid.phrase*100)}% · ${Math.round(audibleGrid.bpm)} BPM`:running?`Groove: acquiring · ${Math.round(groove.confidence*100)}% confidence`:'Groove: no audio');
 setText('debugNative',`Native beat tracker: ${input==='files'&&trackMap?'full-track':nativeStatus}${nativeMs?' · '+Math.round(nativeMs)+' ms/window':''} · ${mg?.native?'native ticks':'spectral grid'}${outputSection().chord?.confidence>.25?' · chord estimate '+['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][outputSection().chord.root]+' '+outputSection().chord.mode:''}`);const k=outputSection().key;setText('debugMIR',`Structure: novelty ${Math.round((sectionState.structureNovelty||0)*100)}% · recurrence ${Math.round((sectionState.recurrence||0)*100)}% · periodicity ${Math.round((sectionState.periodicity||0)*100)}% · tension ${Math.round((sectionState.tension||0)*100)}%${k?.confidence>.35?' · key estimate '+['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][k.tonic]+' '+k.mode:''}`+pitchDiagnosticText());setText('debugStrength',`Reactive strength: ${Math.round(reactiveStrength*100)}%`);const eq=sectionState.eq||[];[...$('eqShape').children].forEach((el,i)=>el.style.setProperty('--eq',Math.round(100*clamp(eq[i]||0))+'%'));
 const native=lookaheadSeconds?published?.section?.essentia:freshDeep(now);setText('debugEssentia',`Essentia: ${$('deepAnalysis').checked?deepStatus:'live analysis off'}${native?' · '+Math.round(deepMs)+' ms · '+native.peaks+' peaks · dissonance '+(Number.isFinite(native.dissonance)?native.dissonance.toFixed(3)+'/0.5':'unavailable'):''}`);setText('debugEngine',`Analyzer: ${analysisEngine}${running?' · clock '+audioClock.toFixed(2)+'s · packet '+(packetAgeMs==null?'n/a':Math.round(packetAgeMs)+'ms')+' · output clock lag '+Math.round(Math.max(0,ctx.currentTime-audibleContextTime(now))*1000)+'ms · switches '+analysisSwitches+' · analysis '+analysisMs.toFixed(1)+'ms · spectral restarts '+spectralRecoveries+' · attack evidence '+(visualGroove()?.rhythmicEvidence?'confirmed':'waiting'):''}${running&&!signal?' · quiet':''}${input==='files'&&trackMap?' · full-track map':''}`);setText('debugSection',`Section: ${outputSection().state} · ${sectionState.reason} · ${sectionState.profiles} learned · ${sectionState.lock>.65?'rhythmic':'freeform'} · harmonic ${Math.round((sectionState.harmonic||0)*100)}%${trackEvent?' · '+trackEvent.reason:''} · ${Math.round(sectionState.db??-90)} dBFS · EQ novelty ${Math.round((sectionState.timbreNovelty||0)*100)}%${sectionState.rise>.18?' · dynamic lift +'+Math.round(sectionState.riseDb)+' dB':''}${sectionState.texture>.18?' · new spectral band '+(sectionState.textureBand+1)+'/12':''}`);
}
function analyze(){
 const now=performance.now();checkSpectralWorker(now);let dt=clamp((now-last)/1000,.005,.25);last=now;
 let phaseEvidence=null,hitEvidence=[null,null,null],target=[0,0,0];rawBands=[0,0,0]; const attack=[.045,.035,.025],release=[.42,.32,.20];
 transient=transient.map((v,i)=>v*Math.exp(-dt/[.16,.105,.07][i]));
 const running=!!(analyser&&ctx?.state==='running'&&((input==='files'&&!mediaWaiting&&!audio.seeking&&!audio.paused&&!audio.ended&&audio.currentSrc&&audio.readyState>=2)||((input==='tab'||input==='mic'||input==='device')&&inputStream?.getAudioTracks().some(t=>t.readyState==='live'&&(lookaheadSeconds>0||t.enabled&&!t.muted)))));
 // Clock follows the audio context, not requestAnimationFrame. Freshness checks both receipt and capture time.
 if(running){audioClock=ctx.currentTime;if(input==='files'){const pos=audio.currentTime;if(lastMediaPosition!==null&&Math.abs((pos-lastMediaPosition)-(audioClock-lastMediaClock)*(audio.playbackRate||1))>.35){resetMeters();audioClock=ctx.currentTime;if(localTrackKey)announceTrack(localTrackKey,'local timeline discontinuity',Math.round(pos*1000));}lastMediaPosition=pos;lastMediaClock=audioClock;}if(previousAudioClock!==null)dt=clamp(audioClock-previousAudioClock,.005,.25);previousAudioClock=audioClock;}else previousAudioClock=null;
 descriptorTime=running?audioClock:null;
 packetAgeMs=running&&workletPacket&&Number.isFinite(workletPacket.audioTime)?Math.max(0,(audioClock-workletPacket.audioTime)*1000):null;
 const fresh=running&&workletPacket&&now-workletTime<250&&packetAgeMs!==null&&packetAgeMs<300;
 const wasWorklet=workletSelected;
 if(!running){workletSelected=false;workletRecovery=0;}
 else if(workletSelected){if(!workletPacket||now-workletTime>850||packetAgeMs>850){workletSelected=false;workletRecovery=0;beatSpectrum=null;analysisFrames=0;}}
 else if(fresh&&workletPacket.packetId!==workletLastSerial){workletLastSerial=workletPacket.packetId;if(++workletRecovery>=3){workletSelected=true;workletRecovery=0;}}
 else if(!fresh)workletRecovery=0;
 if(running&&wasWorklet!==workletSelected){analysisSwitches++;fallbackEvidence=[null,null,null];fallbackRmsMean=fallbackRmsPrevious=0;}
 analysisEngine=running?'analyser fallback':'idle';
 if(running&&workletSelected&&workletPacket){
  analysisEngine='audio worklet';let q=workletPacket,clock=ctx.currentTime;
  descriptorTime=Number.isFinite(q.audioTime)?Math.min(clock,q.audioTime):clock;
  rawBands=(q.rms||[0,0,0]).slice();
  const age=Number.isFinite(q.audioTime)?Math.max(0,clock-q.audioTime):Math.max(0,now-workletTime)/1000;
  target=q.level.slice();transient=q.pulse.slice();hitEvidence=(q.evidence||[]).map(h=>h&&h.t<=descriptorTime+.005&&descriptorTime-h.t<=1.8?h:null);
  const locked=q.confidence>.56&&q.period>0,elapsed=((q.sinceKick||0)+age)/Math.max(.1,q.period||.5),beat=(q.beatCount||0)+(locked?Math.floor(elapsed):0),beatPhase=locked?elapsed%1:Math.min(1,elapsed);
  groove={bpm:q.period>0?60/q.period:0,confidence:q.confidence||0,phrase:(beat%16+beatPhase)/16,beat,phase:beatPhase};if(locked&&age<.15&&Number.isFinite(q.sinceKick)){const stamp=input==='files'?AudioTimeline.captureTime(descriptorTime,audio.currentTime,clock,audio.playbackRate||1):descriptorTime;const rate=input==='files'?(audio.playbackRate||1):1;phaseEvidence={origin:stamp-q.sinceKick*rate,period:q.period*rate,confidence:q.confidence,evidenceEnd:stamp};}
 }
 else if(running){
  let lowHit=false;analysisFrames++; analyser.getFloatFrequencyData(frequency);analyser.getFloatTimeDomainData(timeData);
  let rms=0;for(const v of timeData)rms+=v*v;const rmsValue=Math.sqrt(rms/timeData.length),gate=clamp(rmsValue/.012),broadRise=rmsValue>=Math.max(.008,fallbackRmsMean*1.5)&&rmsValue-fallbackRmsPrevious>=Math.max(.002,fallbackRmsMean*.12);
  const bin=ctx.sampleRate/analyser.fftSize;if(!beatSpectrum)beatSpectrum=new Float32Array(frequency.length);
  const ranges=[[35,170],[170,2400],[2400,12000]];
  for(let i=0;i<3;i++){
   const lo=Math.max(1,Math.ceil(ranges[i][0]/bin)),hi=Math.min(frequency.length,Math.ceil(ranges[i][1]/bin));let energy=0,flux=0;
   for(let j=lo;j<hi;j++){const x=Math.pow(10,Math.max(-120,frequency[j])/20);energy+=x*x;flux+=Math.max(0,x-beatSpectrum[j]);beatSpectrum[j]=x;}
   const size=Math.max(1,hi-lo),amp=Math.sqrt(energy/size);flux/=size;
   rawBands[i]=amp;peak[i]=Math.max(amp,peak[i]*Math.exp(-dt/3),[.012,.004,.0015][i]);const level=clamp(amp/peak[i])*gate;target[i]=level;
   const avg=fluxAverage[i],dev=fluxDeviation[i],rise=Math.max(0,level-bandPrior[i]);const strong=flux>avg+Math.max([.0007,.0002,.00009][i],dev*[1.5,1.7,1.6][i]);
   const threshold=[.14,.12,.10][i];const interval=[175,125,85][i];
   if(analysisFrames>3&&gate>.10&&level>threshold&&now-bandAt[i]>interval&&(strong||(rise>[.16,.19,.24][i]&&level>bandMean[i]+.10))){bandAt[i]=now;if(i===0)lowHit=true;transient[i]=clamp(.48+rise*1.8+(flux/(avg+dev+.0001))*.045,.4,1);if(amp>=[.0025,.002,.0015][i]&&strong&&rise>=.12&&rmsValue>=.008&&(broadRise||(rise>=.30&&flux>avg+3*dev&&amp>=peak[i]*.65)))fallbackEvidence[i]={t:audioClock,strength:transient[i]};}
   fluxAverage[i]+=(flux-avg)*(1-Math.exp(-dt/.9));fluxDeviation[i]+=(Math.abs(flux-avg)-dev)*(1-Math.exp(-dt/1.2));bandMean[i]+=(level-bandMean[i])*(1-Math.exp(-dt/.6));bandPrior[i]=level;
  }
  fallbackRmsMean+=(rmsValue-fallbackRmsMean)*(1-Math.exp(-dt/.10));fallbackRmsPrevious=rmsValue;groove=fallbackGroove(now,lowHit);hitEvidence=fallbackEvidence.slice();
 }
 if(!running){target=[0,0,0];transient=[0,0,0];if(!lookaheadSeconds)timeline.clear();}
 levels=levels.map((v,i)=>v+(target[i]-v)*(1-Math.exp(-dt/(target[i]>v?attack[i]:release[i]))));
 const gain=1; // store unscaled features; the response control acts at presentation time
 const energize=v=>clamp(Math.pow(Math.max(0,v),1.05)*gain);
 if(!running){groove=emptyGroove();fallbackHits=[];fallbackConfidence=0;fallbackPeriod=0;fallbackBeat=0;fallbackOrigin=0;}
 sourceState=running&&lookaheadSeconds===0?(input==='files'?'local':input):'idle';
 // Actual detected accents only: do not manufacture kicks from the estimated tempo.
 const desired=[...transient.map(v=>clamp(v)),energize(levels[1])];
 rhythm=rhythm.map((v,i)=>desired[i]>=v?desired[i]:Math.max(desired[i],v*Math.exp(-dt/[.12,.09,.06,.36][i])));
 latest=[...levels.map(energize),rhythm[0]];
 if(gain===0||!running){rhythm=[0,0,0,0];latest=[0,0,0,0];}
 reactiveStrength=clamp(.55*latest[0]+.38*latest[1]+.24*latest[2]);
 if(running){if(now-featureClock>=100){featureClock=now;analyser.getFloatFrequencyData(frequency);analyser.getFloatTimeDomainData(timeData);let sumRms=0;for(const v of timeData)sumRms+=v*v;featureRms=Math.sqrt(sumRms/timeData.length);const mag=Float32Array.from(frequency,v=>Math.pow(10,Math.max(-120,v)/20));capturePitchStudy(mag,ctx.sampleRate/analyser.fftSize,featureRms,ctx.currentTime-analyser.fftSize/(2*ctx.sampleRate));submitDeep(mag,now);features=window.SplatEssentia.fuse(window.SplatSpectrumFeatures(mag,ctx.sampleRate/analyser.fftSize),freshDeep(now));}sectionState=sectionTracker.push({dt,raw:rawBands,bands:target,pulses:transient,groove,features,loudness:featureRms});const multi=sectionTracker.mir.groove;if(multi.bpm>0&&multi.confidence>Math.max(.48,groove.confidence+.06))groove={...multi};sectionState={...sectionState,periodicity:Math.max(sectionState.periodicity||0,groove.bpm>0?groove.confidence:0)};const native=freshDeep(now);if(native){sectionState={...sectionState,essentia:native};const nativeKey=tonalEvidence&&native.key?{...native.key,confidence:(native.key.confidence||0)*(sectionState.keyEvidence||0)}:native.key;if(!(input==='files'&&trackMap)&&nativeKey?.confidence>.42&&nativeKey.confidence>(sectionState.key?.confidence||0)*.85)sectionState.key=nativeKey;}}else if(sectionState.state!=='waiting'){sectionTracker.reset();sectionState=sectionTracker.snapshot();}
 if(running&&(input!=='files'||!trackMap))updateEventMap(analysisPosition(),featureRms>.002);
 // Capture every descriptor on the *incoming* clock, then publish only the descriptor aligned to audible PCM.
 if(running&&Number.isFinite(descriptorTime)){
  // Quiet/gapped input suppresses short-term cues but does not destroy the queued audible history.
  const signal=Math.max(0,...rawBands,featureRms||0);quietSeconds=signal<.0004?quietSeconds+dt:0;
  const quiet=quietSeconds>.45||sectionState.silence;
  timeline.push({t:descriptorTime,bands:quiet?[0,0,0,0]:latest.slice(),rhythm:quiet?[0,0,0,0]:rhythm.slice(),groove:quiet?emptyGroove():{...groove},phaseEvidence:quiet?null:phaseEvidence,evidence:quiet?[]:hitEvidence,section:structuredClone(quiet?{...sectionState,silence:true}:sectionState)});
 }else quietSeconds=0;
 if(lookaheadSeconds>0&&running){
  audibleClock=audibleContextTime(now)-lookaheadSeconds;published=timeline.at(audibleClock,.30);
  const remaining=Math.max(0,bufferStart-audibleClock);bufferStatus=AudioTimeline.ready(audibleContextTime(now),bufferStart,lookaheadSeconds)?'playing':'filling';
  if(bufferStatus==='playing'){sourceState=input;if(!bufferAnnounced){bufferAnnounced=true;track={...track,playing:true};announceTrack(input+':'+captureEpoch,'buffered playback started');emitTrack();}}
  if(now-lastMeter>=125){$('liveStatus').textContent=remaining>0?'Buffering music · '+Math.ceil(remaining)+'s remaining':'Buffered '+input+' audio · '+lookaheadSeconds+'s lookahead';$('sourceGateText').textContent=remaining>0?'Buffering music · '+Math.ceil(remaining)+'s remaining.':'';}
 }
 if(now-lastMeter>=125){const age=published?Math.max(0,audibleClock-published.t):null;setText('debugBuffer',lookaheadSeconds?'Buffer: '+bufferStatus+' · '+lookaheadSeconds+'s · input '+audioClock.toFixed(2)+'s · audible '+Math.max(0,audibleClock).toFixed(2)+'s · feature age '+(age===null?'waiting':Math.round(age*1000)+'ms')+(capturePolicy?' · suppression '+capturePolicy.suppression+' · self-audio exclusion '+capturePolicy.exclusion:''):'Buffer: '+(bufferReason||'live / uploaded audio')+(capturePolicy?' · suppression '+capturePolicy.suppression+' · self-audio exclusion '+capturePolicy.exclusion:''));}
 // Keep the display cadence independent of the rendering cadence.
 handleAudibleBoundary();if(now-lastMeter>=125){lastMeter=now;const meter=outputBands(),pulse=outputRhythm();['bass','mid','treble'].forEach((k,i)=>$(k).style.setProperty('--level',Math.round(Math.max(meter[i],pulse[i]*.9)*100)+'%'));if(now-lastDiagnosticUI>=250){lastDiagnosticUI=now;updateDiagnostics(running,responseGain(),now);}}

}


function metronomeReset(){for(const n of metronomeNodes){try{n.stop();}catch{}}metronomeNodes=[];lastClickTime=-Infinity;}
function scheduleMetronome(){if(!$('metronome').checked||!transportActive()||!['tab','local'].includes(sourceState)||input==='tab'&&!monitorGain){if(metronomeNodes.length)metronomeReset();return;}const t=eventPosition(),g=musicalGroove();if(!g||g.confidence<.45||!Number.isFinite(g.nextBeatTime))return;const dt=(g.nextBeatTime-t)/(input==='files'?(audio.playbackRate||1):1);if(dt<.02||dt>.17)return;const transport=ctx.currentTime,lag=Math.max(0,transport-audibleContextTime(performance.now()));const when=transport+Math.max(.005,dt-lag);if(when-lastClickTime<.12)return;lastClickTime=when;const osc=ctx.createOscillator(),gain=ctx.createGain();osc.frequency.value=g.meter&&g.beatInBar===g.meter?1100:750;gain.gain.setValueAtTime(0,when);gain.gain.linearRampToValueAtTime(.045,when+.003);gain.gain.exponentialRampToValueAtTime(.0001,when+.045);osc.connect(gain);gain.connect(ctx.destination);osc.start(when);osc.stop(when+.05);metronomeNodes.push(osc);osc.onended=()=>{osc.disconnect();gain.disconnect();metronomeNodes=metronomeNodes.filter(n=>n!==osc);};}

function sample(){return outputBands();}
let analysisRetryAt=0;
function recoverAnalysis(now){
 // A transient analyser error does not flush the native delay line. Preserve
 // its already timestamped descriptors, but retire analysis workers and cues.
 const queued=lookaheadSeconds>0&&inputStream&&monitorGain&&['filling','playing'].includes(bufferStatus)?timeline.frames:null;
 const previousClock=audioClock;
 // These completed rows describe the same PCM still in the native delay line.
 // Retire pending workers/generations, not the already measured audible history.
 const history=queued?{eventRows,eventModels,nativeModels,liveLayers,liveStructureEvents,liveSegments,liveContext,liveCuts,liveBoundaries,modelRows,modelEvents,liveInstrumentFrames,lastAudibleCut,lastBoundarySerial}:null;
 resetMeters({recovering:true});
 if(queued){({eventRows,eventModels,nativeModels,liveLayers,liveStructureEvents,liveSegments,liveContext,liveCuts,liveBoundaries,modelRows,modelEvents,liveInstrumentFrames,lastAudibleCut,lastBoundarySerial}=history);timeline.frames=queued;sourceState=bufferStatus==='playing'?input:'idle';audioClock=previousClock;audibleClock=audibleContextTime(now)-lookaheadSeconds;published=timeline.at(audibleClock,.30);}
}
setInterval(()=>{if(rendererRetired)return;if(performance.now()>=analysisRetryAt&&performance.now()-last>=24){const start=performance.now();try{analyze();scheduleMetronome();}catch(e){console.warn('Audio analysis recovery',e);analysisRetryAt=performance.now()+2000;recoverAnalysis(performance.now());}analysisMs=performance.now()-start;}},32);
// Release capture and pending work on navigation, including BFCache entry.
window.addEventListener('pagehide',()=>{captureEpoch++;const pendingAnalysis=!$('cancelAnalysis').hidden;analysisCancel?.();$('cancelAnalysis').hidden=true;if(pendingAnalysis)$('audioStatus').textContent='Analysis canceled. Choose a file again to restart.';stopStream();audio.pause();resetMeters();});
window.addEventListener('pageshow',e=>{if(e.persisted){last=performance.now();$('liveStatus').textContent='Reconnect audio to resume.';}});
function setMode(next){mode=next;if(next==='live'&&!$('cancelAnalysis').hidden){captureEpoch++;analysisCancel?.();$('cancelAnalysis').hidden=true;$('audioStatus').textContent='Analysis canceled. Choose a file again to restart.';}}
setMode('live');$('modelAnalysis').onchange=()=>{modelReadTime=-Infinity;cachedEventTime=-Infinity;grooveCacheTime=-Infinity;if(!$('modelAnalysis').checked){modelClient.cancel();modelRows=[];modelEvents=[];liveInstrumentFrames=[];}else{modelRetryAt=-Infinity;modelFailures=0;lastModelEnd=-Infinity;}};$('metronome').onchange=()=>{if(!$('metronome').checked)metronomeReset();}; $('response').oninput=()=>$('responseOut').value=$('response').value;
})();
