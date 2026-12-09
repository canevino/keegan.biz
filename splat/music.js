/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis.
 * Modified 2026-12-08 (V80). SPDX-License-Identifier: AGPL-3.0-only
 * See LICENSE.txt and source.html. No warranty. */
(()=>{'use strict';
const $=id=>document.getElementById(id),audio=$('audio');
let mode='live',input='files',files=[],index=-1,url=null;
let ctx=null,analyser=null,frequency=null,timeData=null,levels=[0,0,0],peak=[.08,.03,.01],last=performance.now(),bassMean=0,onset=0;
let worklet=null,workletPacket=null,workletTime=0,workletHistory=[],contextInit=null;
let workletSelected=false,workletRecovery=0,workletLastSerial=-1,analysisSwitches=0,audioClock=0,previousAudioClock=null,packetAgeMs=null,analysisMs=0,deepAudioTime=null;
let mediaElementSource=null,streamSource=null,inputStream=null,silentSink=null; let beatAt=-Infinity,beatMean=0,beatDev=.02,priorBass=0,fluxMean=.02,priorSpectrum=null,latest=[0,0,0,0],lastMeter=0,captureEpoch=0;
let beatSpectrum=null,analysisFrames=0,fluxAverage=[0,0,0],fluxDeviation=[.0002,.0002,.0002];let rhythm=[0,0,0,0],transient=[0,0,0],bandPrior=[0,0,0],bandMean=[0,0,0],bandDev=[.02,.02,.02],bandAt=[-Infinity,-Infinity,-Infinity];
let groove={bpm:0,confidence:0,phrase:0,beat:0};let track=null;
let trackEvent=null,trackEventSerial=0,localTrackKey='',lastLocalAnnounced='';
let trackMap=null,trackMapIndex=0,featureClock=0,features=null,analysisWorker=null,analysisCancel=null;let featureRms;
let deepWorker=null,deepStatus="not started",deepBusy=false,deepLast=0,deepResult=null,deepReceived=0,deepMs=0,deepStarted=0;
function startDeep(){if(deepWorker||deepStatus==="unavailable")return;try{const w=new Worker("essentia-worker.js?v=84");deepWorker=w;deepStatus="loading";deepStarted=performance.now();w.onmessage=e=>{if(deepWorker!==w)return;const m=e.data;if(m.type==="ready"){deepStatus="ready";return;}if(m.type==="unavailable"){deepStatus="unavailable";deepBusy=false;w.terminate();deepWorker=null;return;}deepBusy=false;if(m.generation!==analysisGeneration)return;if(m.type==="result"){deepResult=m.result;deepReceived=performance.now();deepAudioTime=m.audioTime;deepMs=m.ms;deepStatus="active";}else if(m.type==="error"){deepResult=null;deepStatus="fallback";}};w.onerror=()=>{if(deepWorker===w){deepStatus="unavailable";deepBusy=false;deepWorker=null;w.terminate();}};}catch{deepStatus="unavailable";}}
function submitDeep(mag,now){if(!$('deepAnalysis').checked)return;startDeep();if(deepWorker&&((deepStatus==="loading"&&now-deepStarted>15000)||(deepBusy&&now-deepLast>5000))){deepWorker.terminate();deepWorker=null;deepBusy=false;deepResult=null;deepStatus="unavailable";}if(!deepWorker||deepStatus==="loading"||deepBusy||now-deepLast<800)return;deepLast=now;deepBusy=true;const copy=mag.slice();deepWorker.postMessage({type:"analyze",generation:analysisGeneration,mag:copy,rate:ctx.sampleRate,audioTime:ctx.currentTime},[copy.buffer]);}
function freshDeep(now){return $('deepAnalysis').checked&&deepResult&&now-deepReceived<1800&&Number.isFinite(deepAudioTime)&&ctx.currentTime-deepAudioTime<2?deepResult:null;}const analyzedFiles=new WeakMap();
let sectionTracker=new window.SplatSectionTracker(),sectionState=sectionTracker.snapshot(),delayNode=null,lookaheadSeconds=0,rawBands=[0,0,0];
// PCM stays in the native DelayNode; only timestamped musical descriptors are queued here.
const timeline=new window.SplatAudioTimeline(60);
const bufferDuration=()=>[15,30,60].includes(Number($('bufferDuration').value))?Number($('bufferDuration').value):60;
const audibleGridTracker=window.SplatAudibleGrid.create();const musical=window.SplatMusicalEvents;let eventRows=[],eventModels=[],liveLayers=[],rhythmWorker=null,rhythmBusy=false,rhythmSent=0,spectralMs=0,gridMs=0,droppedPCM=0,fluxScale=[.008,.008,.008],lastGridAt=-Infinity,lastEventAt=-Infinity,previousPulse=[0,0,0],liveBoundaries=[],lastBoundarySerial=null;
let metronomeNodes=[],lastClickTime=-Infinity;
const modelClient=new window.SplatModelClient('model-worker.js?v=84');let modelRows=[],modelEvents=[],lastModelEnd=-Infinity,modelFailed=false;
let nativeWorker=null,nativeBusy=false,nativeChunks=[],nativeEnd=0,nativeLast=-Infinity,nativeMs=0,nativeStatus="waiting",nativeModels=[],liveStructureEvents=[],liveSegments=[],motifMemory=[],motifSerial=0;
let bufferStart=0,bufferStatus='idle',bufferReason='',audibleClock=0,published=null,bufferAnnounced=false,monitorGain=null;
const responseGain=()=>$('react').checked?Number($('response').value)/100:0;
const waitingSection=()=>({state:'waiting',serial:0,id:0,lock:0,energy:0,brightness:.5,density:0});
function audibleContextTime(now){const clock=ctx?.currentTime||0;const stamp=ctx?.getOutputTimestamp?.();if(stamp?.contextTime>0&&stamp.performanceTime>0){const t=stamp.contextTime+(now-stamp.performanceTime)/1000;if(Number.isFinite(t)&&Math.abs(clock-t)<.6)return Math.min(clock,t);}return Math.max(0,clock-(ctx?.outputLatency||0));}
function outputFeatures(){return lookaheadSeconds>0?published:null;}
function outputBands(){return (lookaheadSeconds>0?(published?.bands||[0,0,0,0]):latest).map(v=>clamp(v*responseGain()));}
function spectralAccent(t){let lo=0,hi=eventRows.length;while(lo<hi){const m=(lo+hi)>>1;if(eventRows[m].t<=t)lo=m+1;else hi=m;}const a=[0,0,0];for(let i=lo-1;i>=0&&eventRows[i].t>=t-.18;i--){const r=eventRows[i],decay=Math.exp(-(t-r.t)/.065);for(let k=0;k<3;k++)a[k]=Math.max(a[k],(r.accent?.[k]||0)*decay);}return a;}
function outputRhythm(){const base=lookaheadSeconds>0?(published?.rhythm||[0,0,0,0]):rhythm;const measured=input==='files'?[]:spectralAccent(eventPosition());return base.map((v,i)=>clamp((i<3?Math.max(v*.60,measured[i]||0):v)*responseGain()));}
function eventPosition(){const t=input==='files'?audio.currentTime:lookaheadSeconds>0?audibleContextTime(performance.now())-lookaheadSeconds:ctx?.currentTime??audioClock;return Math.max(0,t+Number($('syncOffset').value||0)/1000);}
function eventMap(){const map=input==='files'?trackMap?.eventMap:{models:[...eventModels,...nativeModels],boundaries:liveBoundaries,layers:liveLayers,structureEvents:liveStructureEvents.concat(modelEvents),segments:liveSegments};return map&&!$('modelAnalysis').checked?{...map,structureEvents:(map.structureEvents||[]).filter(e=>!e.type.startsWith('instrument-'))}:map;}
function musicalGroove(){if(!['local','tab','mic','device'].includes(sourceState)||(lookaheadSeconds>0?published?.section:sectionState)?.silence){audibleGridTracker.reset();return null;}const t=eventPosition(),m=musical.modelAt(eventMap()?.models,t,modelAtAudible(t)?.tempo);const g=musical.grooveAt(m,t);return audibleGridTracker.update(g,t);}
function outputGroove(){return responseGain()>0?(musicalGroove()||emptyGroove()):emptyGroove();}
let cachedEvents=[],cachedEventTime=-Infinity,cachedEventGeneration=-1;function upcomingEvents(){if(responseGain()<=0||sourceState==='idle')return [];const t=eventPosition();if(cachedEventGeneration!==analysisGeneration||Math.abs(t-cachedEventTime)>.030){cachedEventGeneration=analysisGeneration;cachedEventTime=t;cachedEvents=musical.events(eventMap(),t,lookaheadSeconds>0?Math.max(1,lookaheadSeconds-1):input==='files'?30:1);}return cachedEvents;}
function ingestSpectral(rows){for(const r of rows||[]){if(!Number.isFinite(r.t)||r.t<0||r.t<=(eventRows.at(-1)?.t??-Infinity))continue;const v=[r.low,r.mid,r.high];r.accent=v.map((x,i)=>{fluxScale[i]=Math.max(.001,fluxScale[i]*.996,x*.6);return clamp((x/fluxScale[i]-.30)*.72);});eventRows.push(r);}const end=eventRows.at(-1)?.t??0;while(eventRows.length&&eventRows[0].t<end-100)eventRows.shift();}
function ensureRhythmWorker(){if(rhythmWorker)return rhythmWorker;const w=new Worker('rhythm-worker.js?v=84');rhythmWorker=w;w.onmessage=e=>{const r=e.data;if(w!==rhythmWorker||r.generation!==analysisGeneration)return;if(r.type==='spectral'){spectralMs=r.ms;try{if(input!=='files')ingestSpectral(r.rows);}finally{if(r.pcm)worklet?.port.postMessage({type:'recycle',generation:r.generation,pcm:r.pcm},[r.pcm.buffer]);}return;}rhythmBusy=false;gridMs=r.ms||0;if(r.model){eventModels.push(r.model);while(eventModels.length&&eventModels[0].end<audioClock-115)eventModels.shift();if(eventModels.length>64)eventModels.shift();}for(const v of r.layers||[]){const old=liveLayers.find(x=>x.band===v.band&&x.type===v.type&&Math.abs(x.t-v.t)<2.5);if(!old)liveLayers.push(v);}liveLayers=liveLayers.filter(v=>v.t>audioClock-85).sort((a,b)=>a.t-b.t);for(const v of r.structure?.events||[]){if(!liveStructureEvents.some(x=>x.type===v.type&&Math.abs(x.t-v.t)<(v.type==='section'?8:4)))liveStructureEvents.push(v);}liveStructureEvents=liveStructureEvents.filter(v=>v.t>audioClock-110).sort((a,b)=>a.t-b.t);liveSegments=(r.structure?.segments||[]).map(seg=>{const d=(a,b)=>a.reduce((n,x,i)=>n+Math.abs(x-b[i]),0)/2;const old=motifMemory.find(x=>Math.abs(x.db-seg.db)<7&&d(x.p,seg.p)<.12&&seg.c.some(v=>v>0)&&d(x.c,seg.c)<.18);if(old)return {...seg,motifId:old.motifId};const next={...seg,motifId:++motifSerial};motifMemory.push(next);if(motifMemory.length>48)motifMemory.shift();return next;});};w.onerror=()=>{if(w!==rhythmWorker)return;w.terminate();rhythmWorker=null;rhythmBusy=false;worklet?.port.postMessage({type:'reset',generation:analysisGeneration});};return w;}
function modelAtAudible(t){if(!$('modelAnalysis').checked)return null;return SplatModelTimeline.nearest(input==='files'?trackMap?.modelRows:modelRows,t);}
function maybeModels(rate,end){if(!$('modelAnalysis').checked||modelFailed||nativeBusy||modelClient.busy||($('deepAnalysis').checked&&nativeLast===-Infinity)||end-lastModelEnd<12||nativeChunks.length<2||end-nativeChunks[0].start<12)return;
 const first=nativeChunks[0].start, count=nativeChunks.reduce((n,c)=>n+c.pcm.length,0),pcm=new Float32Array(count);let j=0;for(const c of nativeChunks){pcm.set(c.pcm,j);j+=c.pcm.length;}
 const gen=analysisGeneration;lastModelEnd=end;modelClient.run(pcm,rate,first,{tempo:true,character:true}).then(r=>{if(gen!==analysisGeneration)return;if(!r||!r.active?.length){modelFailed=true;return;}modelRows.push(r);modelRows=modelRows.filter(v=>v.end>audioClock-160).slice(-18);SplatModelTimeline.labelMotifs(modelRows);modelEvents=SplatModelTimeline.build(modelRows);if(!r.tempo?.length&&!r.embedding&&!r.tags?.length)modelFailed=true;});}
function collectNative(packet){
 if((!$('deepAnalysis').checked&&!$('modelAnalysis').checked)||input==='files'||!ctx||!packet.pcm?.length)return;
 const rate=ctx.sampleRate,start=packet.start,end=start+packet.pcm.length/rate;
 if(!Number.isFinite(start))return;if(nativeChunks.length&&Math.abs(start-nativeEnd)>.004)nativeChunks=[];nativeEnd=end;nativeChunks.push({start,pcm:packet.pcm.slice()});
 while(nativeChunks.length>1&&nativeChunks[1].start<end-18)nativeChunks.shift();
 maybeModels(rate,end);if(!$('deepAnalysis').checked)return;
 if(nativeBusy&&end-nativeLast>25){nativeWorker?.terminate();nativeWorker=null;nativeBusy=false;nativeStatus='timeout';}
 if(nativeBusy||modelClient.busy||end-nativeLast<(nativeMs>3000?26:14)||end-nativeChunks[0].start<12)return;
 const count=nativeChunks.reduce((n,c)=>n+c.pcm.length,0),pcm=new Float32Array(count);let k=0;for(const c of nativeChunks){pcm.set(c.pcm,k);k+=c.pcm.length;}
 try{if(!nativeWorker){const w=new Worker('native-rhythm-worker.js?v=84');nativeWorker=w;w.onmessage=e=>{if(w!==nativeWorker)return;const r=e.data;if(r.type==='unavailable'){nativeStatus='unavailable';nativeBusy=false;w.terminate();nativeWorker=null;return;}if(r.generation!==analysisGeneration)return;nativeBusy=false;nativeMs=r.ms||0;nativeStatus=r.type==='error'?'fallback':r.model?'ready':'uncertain';if(r.model){const m=r.model,custom=musical.modelAt(eventModels,(m.start+m.end)/2);if(custom&&Math.abs(custom.bpm/m.bpm-1)<.05&&custom.meter&&custom.meterConfidence>.55){m.meter=custom.meter;m.meterConfidence=custom.meterConfidence;m.downbeat=custom.downbeat;}if(m.confidence>=.64||custom&&Math.abs(custom.bpm/m.bpm-1)<.05){nativeModels.push(m);nativeModels=nativeModels.filter(x=>x.end>audioClock-115).slice(-12);}}};w.onerror=()=>{if(w===nativeWorker){nativeStatus='fallback';nativeBusy=false;nativeWorker=null;w.terminate();}};}
 nativeBusy=true;nativeLast=end;nativeStatus='analyzing';nativeWorker.postMessage({pcm,rate,start:nativeChunks[0].start,generation:analysisGeneration},[pcm.buffer]);}catch(e){nativeBusy=false;nativeStatus='fallback';}
}
function relayPCM(packet){const {pcm,generation}=packet;droppedPCM=packet.dropped||0;if(input==='files'){worklet?.port.postMessage({type:'recycle',generation,pcm},[pcm.buffer]);return;}try{collectNative(packet);ensureRhythmWorker().postMessage(packet,[pcm.buffer]);}catch(e){if(pcm.byteLength)worklet?.port.postMessage({type:'recycle',generation,pcm},[pcm.buffer]);}}
function updateEventMap(t,signal){if(t-lastEventAt<.02)return;lastEventAt=t;
 if(!workletSelected&&(!eventRows.length||t-eventRows.at(-1).t>.2)){const pulse=transient.map((v,i)=>Math.max(0,v-previousPulse[i]*.87));previousPulse=transient.slice();ingestSpectral([{t,onset:signal?Math.max(pulse[0],pulse[1]*.82,pulse[2]*.56):0,low:pulse[0],mid:pulse[1],high:pulse[2]}]);}
 if(t-lastGridAt>=(bufferStatus==='filling'?2:3)&&eventRows.length>230&&!rhythmBusy){lastGridAt=t;try{const w=ensureRhythmWorker();rhythmBusy=true;rhythmSent=t;w.postMessage({generation:analysisGeneration,rows:eventRows.filter(r=>r.t>=t-Math.max(24,Math.min(75,lookaheadSeconds+12)))});}catch(e){rhythmBusy=false;}}
 if(rhythmBusy&&t-rhythmSent>8){rhythmWorker?.terminate();rhythmWorker=null;rhythmBusy=false;worklet?.port.postMessage({type:'reset',generation:analysisGeneration});}
 const serial=sectionState.serial;if(serial&&serial!==lastBoundarySerial){if(lastBoundarySerial!==null&&!sectionState.silence&&(!liveBoundaries.length||t-liveBoundaries.at(-1).t>=6))liveBoundaries.push({t,id:sectionState.id,novelty:sectionState.structureNovelty||sectionState.novelty||.4});lastBoundarySerial=serial;}while(liveBoundaries.length&&liveBoundaries[0].t<t-100)liveBoundaries.shift();}
function outputSection(){if(responseGain()<=0)return waitingSection();const s=lookaheadSeconds>0?(published?.section||waitingSection()):sectionState;const db=Number.isFinite(s.db)?s.db:-90,t=eventPosition(),segments=eventMap()?.segments||[],seg=segments.find(x=>t>=x.t&&t<x.end);return {...s,dynamic:clamp((db+46)/38),chord:seg?.chord||null,motifId:modelAtAudible(t)?.motifId??(seg?(seg.motifId??seg.id):null),returning:!!seg?.returning};}
let analysisGeneration=0,sourceState='idle',analysisEngine='idle',reactiveStrength=0,visualPalette=null,fallbackHits=[],fallbackPeriod=0,fallbackConfidence=0,fallbackBeat=0,fallbackOrigin=0;
const emptyGroove=()=>({bpm:0,confidence:0,phrase:0,beat:0,phase:0});
// Remove credentials left by the retired account connection. No external requests.
try { for(let i=sessionStorage.length-1;i>=0;i--){const key=sessionStorage.key(i);if(key?.startsWith('splat.'+'spotify'+'.'))sessionStorage.removeItem(key);} } catch {}
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
function activeTrack(){return track;}
function announceTrack(key,reason,position=null){trackEvent={serial:++trackEventSerial,key,reason,position};window.dispatchEvent(new CustomEvent('roomtrackchange',{detail:trackEvent}));}
function emitTrack(){ const shown=activeTrack();$('trackStatus').textContent=shown?(shown.playing?'Playing · ':'Paused · ')+shown.title:''; window.dispatchEvent(new Event('roomtrack')); }
window.roomMusic={get model(){return modelAtAudible(eventPosition())},get musicalCharacter(){return SplatModelTimeline.character(modelAtAudible(eventPosition()))},get track(){return activeTrack()},get trackEvent(){return trackEvent},get mode(){return mode},get input(){return input},get rhythm(){return outputRhythm()},get groove(){return outputGroove()},get beatGrid(){return musicalGroove()},get source(){return sourceState},get reactiveStrength(){const b=outputBands();return clamp(.55*b[0]+.38*b[1]+.24*b[2])},get section(){return outputSection()},get clock(){return lookaheadSeconds>0?audibleClock:audioClock},get forecast(){if(lookaheadSeconds>0&&published)return timeline.forecast(audibleClock,[5,10,20,29,45,59].filter(t=>t<lookaheadSeconds));if(input==='files'&&trackMap?.frames)return [5,10,20,29].map(offset=>{const f=trackMap.frames[Math.min(trackMap.frames.length-1,Math.floor((audio.currentTime+offset)*2))];return {offset,t:f.t,section:f};}).filter(f=>f.t>=audio.currentTime);return [];},get events(){return upcomingEvents()},get eventClock(){return eventPosition()},get buffer(){return {state:bufferStatus,delay:lookaheadSeconds,remaining:Math.max(0,bufferStart+lookaheadSeconds-audibleContextTime(performance.now())),inputClock:audioClock,audibleClock,featureAge:published?audibleClock-published.t:null,reason:bufferReason}},get analysis(){return {engine:analysisEngine,packetAgeMs,switches:analysisSwitches,analysisMs,generation:analysisGeneration}},get lookahead(){return lookaheadSeconds},setVisualPalette(colors,label){visualPalette={colors,label};},sample};

function ensureContext(){
  if(contextInit) return contextInit;
  contextInit=initContext().catch(e=>{contextInit=null;throw e;});return contextInit;
}
async function initContext(){
  if(ctx) return ctx;
  const C=window.AudioContext||window.webkitAudioContext;
  if(!C) throw Error('Audio analysis is not supported in this browser.');
  ctx=new C();
  analyser=ctx.createAnalyser(); analyser.fftSize=8192; analyser.smoothingTimeConstant=.05; silentSink=ctx.createGain();silentSink.gain.value=0;analyser.connect(silentSink);silentSink.connect(ctx.destination);
  frequency=new Float32Array(analyser.frequencyBinCount); timeData=new Float32Array(analyser.fftSize);
  try{if(ctx.audioWorklet){await ctx.audioWorklet.addModule('audio-worklet.js?v=84');worklet=new AudioWorkletNode(ctx,'splat-rhythm');worklet.connect(silentSink);worklet.port.postMessage({type:'reset',generation:analysisGeneration});worklet.port.onmessage=e=>{if(e.data.generation!==analysisGeneration)return;if(e.data.type==='pcm'){relayPCM(e.data);return;}workletPacket=e.data;workletTime=performance.now();workletHistory.push(e.data);if(workletHistory.length>1600)workletHistory.shift();};}}catch(e){console.warn('Using analyser fallback',e);}
  return ctx;
}
async function connectElement(){
  await ensureContext();
  if(!mediaElementSource){ mediaElementSource=ctx.createMediaElementSource(audio); mediaElementSource.connect(analyser); if(worklet)mediaElementSource.connect(worklet); mediaElementSource.connect(ctx.destination); }
  if(ctx.state!=='running') await ctx.resume();
}
async function connectStream(stream, label, ticket, requested=false){
  try{await ensureContext();}catch(e){stream.getTracks().forEach(t=>t.stop());throw e;}
  if(ticket!==captureEpoch){stream.getTracks().forEach(t=>t.stop());return;}
  analysisCancel?.();stopStream(); audio.pause(); resetMeters();
  inputStream=stream; try{streamSource=ctx.createMediaStreamSource(stream);streamSource.connect(analyser);if(worklet)streamSource.connect(worklet);if(ctx.state!=='running')await ctx.resume();}catch(e){stopStream();throw e;}
  if(ticket!==captureEpoch||inputStream!==stream){if(inputStream===stream)stopStream();else stream.getTracks().forEach(t=>t.stop());return;}
  input=label; $('stopInput').disabled=false; $('bufferAudio').disabled=true;$('bufferDuration').disabled=true;
  const settings=stream.getAudioTracks()[0]?.getSettings?.()||{};
  const route=window.SplatAudioTimeline.route(label,requested,settings);
  if(route==='unsafe'){stopStream();throw Error('Device audio cannot be safely replayed: the browser has not confirmed feedback exclusion. Uncheck buffered playback and reconnect for live analysis.');}
  bufferReason=label==='device'?'Device audio: analysis only (original playback retained).':route==='live'&&requested?'Browser did not confirm local audio suppression; live analysis only.':'';
  try{if(route==='buffer'||route==='monitor'){
    monitorGain=ctx.createGain();monitorGain.gain.value=1;
    if(route==='buffer'){const seconds=bufferDuration();timeline.delay=seconds;delayNode=ctx.createDelay(seconds+1);delayNode.delayTime.value=seconds;streamSource.connect(delayNode);delayNode.connect(monitorGain);lookaheadSeconds=seconds;bufferStart=ctx.currentTime;bufferStatus='filling';timeline.clear();}else{streamSource.connect(monitorGain);bufferStatus='live';}
    monitorGain.connect(ctx.destination);
  }else bufferStatus='live';}catch(e){stopStream();throw e;}
  $('liveStatus').textContent=lookaheadSeconds?'Buffering music · '+lookaheadSeconds+' seconds':bufferReason||'Live audio active.';
  track={title:label==='tab'?'Tab audio':label==='device'?'Device audio':'Microphone',artist:'Live input',playing:!lookaheadSeconds,source:label,art:''};if(!lookaheadSeconds){announceTrack(label+':'+captureEpoch,'live input started');bufferAnnounced=true;}emitTrack();
  stream.getTracks().forEach(t=>t.onended=()=>{if(inputStream===stream)stopStream();});
}
function stopStream(){if(monitorGain){try{monitorGain.gain.value=0;monitorGain.disconnect()}catch{}monitorGain=null;}timeline.clear();published=null;bufferStart=0;bufferStatus='idle';bufferReason='';bufferAnnounced=false;audibleClock=0;sourceState='idle';$('bufferAudio').disabled=false;$('bufferDuration').disabled=false;$('sourceGateText').textContent='Connect music to begin.';if(delayNode){try{delayNode.disconnect()}catch{}delayNode=null;}lookaheadSeconds=0; if(inputStream)resetMeters(); if(streamSource){try{streamSource.disconnect()}catch{} streamSource=null;} if(inputStream){inputStream.getTracks().forEach(t=>t.stop()); inputStream=null;} if(input!=='files'){ input='files'; $('stopInput').disabled=true; if(index<0){track=null; emitTrack();} else updateLocal(); $('liveStatus').textContent='Live input stopped.'; $('audioStatus').textContent=''; }}
function resetMeters(){audibleGridTracker.reset();modelClient.cancel();modelRows=[];modelEvents=[];lastModelEnd=-Infinity;modelFailed=false;metronomeReset();nativeWorker?.terminate();nativeWorker=null;nativeBusy=false;nativeChunks=[];nativeEnd=0;nativeLast=-Infinity;nativeMs=0;nativeStatus="waiting";nativeModels=[];liveStructureEvents=[];liveSegments=[];motifMemory=[];motifSerial=0;rhythmWorker?.terminate();rhythmWorker=null;rhythmBusy=false;spectralMs=0;gridMs=0;droppedPCM=0;liveLayers=[];fluxScale=[.008,.008,.008];eventRows=[];eventModels=[];lastGridAt=-Infinity;lastEventAt=-Infinity;previousPulse=[0,0,0];liveBoundaries=[];lastBoundarySerial=null;timeline.clear();published=null;workletSelected=false;workletRecovery=0;workletLastSerial=-1;analysisSwitches=0;previousAudioClock=null;audioClock=0;packetAgeMs=null;deepAudioTime=null;deepResult=null;deepReceived=0;deepLast=0;featureClock=0;features=null;featureRms=undefined;sectionTracker.reset();sectionState=sectionTracker.snapshot();rawBands=[0,0,0];workletPacket=null;workletTime=0;workletHistory=[];groove=emptyGroove();analysisGeneration++;worklet?.port.postMessage({type:'reset',generation:analysisGeneration});fallbackHits=[];fallbackPeriod=0;fallbackConfidence=0;fallbackBeat=0;fallbackOrigin=0;reactiveStrength=0;analysisFrames=0;beatSpectrum=null;fluxAverage=[0,0,0];fluxDeviation=[.0002,.0002,.0002]; peak=[.08,.03,.01]; levels=[0,0,0]; bassMean=0; onset=0;beatAt=-Infinity;beatMean=0;beatDev=.02;priorBass=0;fluxMean=.02;priorSpectrum=null;latest=[0,0,0,0];rhythm=[0,0,0,0];transient=[0,0,0];bandPrior=[0,0,0];bandMean=[0,0,0];bandDev=[.02,.02,.02];bandAt=[-Infinity,-Infinity,-Infinity]; }
function updateLocal(){ const playing=input==='files'&&index>=0&&!audio.paused&&!audio.ended; track=input==='tab'||input==='mic'||input==='device'?track:index>=0?{title:files[index].name.replace(/\.[^.]+$/,''),artist:'Local audio',playing,source:'local',art:''}:null; emitTrack(); $('previous').disabled=index<=0; $('next').disabled=index<0||index>=files.length-1; $('clearAudio').disabled=index<0; [...$('queue').querySelectorAll('button')].forEach((b,i)=>b.setAttribute('aria-current',String(i===index))); }
function queue(){ const list=$('queue'); audio.hidden=!files.length;$('queueControls').hidden=!files.length;list.hidden=files.length<2;list.replaceChildren(); files.forEach((f,i)=>{const li=document.createElement('li'),b=document.createElement('button'); b.textContent=f.name; b.onclick=()=>load(i,true); li.append(b); list.append(li);}); updateLocal(); }
async function analyzeFile(file,ticket){if(analyzedFiles.has(file)&&(!$('modelAnalysis').checked||analyzedFiles.get(file).modelRows?.length))return analyzedFiles.get(file);const data=await ctx.decodeAudioData(await file.arrayBuffer());if(ticket!==captureEpoch)return null;const rate=24000,length=Math.ceil(data.duration*rate),samples=new Float32Array(length),ratio=data.sampleRate/rate,channels=Array.from({length:data.numberOfChannels},(_,i)=>data.getChannelData(i));for(let i=0;i<length;i++){const lo=Math.floor(i*ratio),hi=Math.min(data.length,Math.floor((i+1)*ratio));let sum=0;for(let j=lo;j<hi;j++)for(const ch of channels)sum+=ch[j];samples[i]=sum/Math.max(1,(hi-lo)*channels.length);}return new Promise((resolve,reject)=>{const w=new Worker('track-analysis.js?v=84');analysisWorker=w;const done=()=>{w.terminate();if(analysisWorker===w){analysisWorker=null;analysisCancel=null;}};analysisCancel=()=>{done();resolve(null);};w.onerror=e=>{done();reject(Error(e.message));};w.onmessage=e=>{if(ticket!==captureEpoch){done();resolve(null);return;}if(e.data.progress!=null){$('audioStatus').textContent=`${e.data.stage||'Analyzing track'} · ${Math.round(e.data.progress*100)}%`;return;}done();if(e.data.error){reject(Error(e.data.error));return;}analyzedFiles.set(file,e.data);resolve(e.data);};w.postMessage({samples,rate,models:$('modelAnalysis').checked},[samples.buffer]);});}
async function load(i,play){if(i<0||i>=files.length)return;const ticket=++captureEpoch;analysisCancel?.();stopStream();audio.pause();if(url)URL.revokeObjectURL(url);audio.removeAttribute('src');audio.load();index=i;const file=files[i];localTrackKey='local:'+file.name+':'+file.size+':'+file.lastModified;lastLocalAnnounced='';trackMap=null;trackMapIndex=0;resetMeters();updateLocal();$('audioStatus').textContent='Analyzing track before playback…';$('cancelAnalysis').hidden=false;try{await connectElement();const map=await analyzeFile(file,ticket);if(ticket!==captureEpoch)return;trackMap=map;}catch(e){if(ticket===captureEpoch)$('audioStatus').textContent='Advance analysis unavailable; using live analysis.';}if(ticket!==captureEpoch||input!=='files')return;$('cancelAnalysis').hidden=true;url=URL.createObjectURL(file);audio.src=url;trackMapIndex=0;if(trackMap)$('audioStatus').textContent='Track analyzed · '+(trackMap.eventMap?.models.length||0)+' rhythm windows · '+trackMap.boundaries.length+' sections'+(trackMap.essentiaFrames?' · Essentia':'')+'.';if(play){try{await audio.play();}catch(e){$('audioStatus').textContent='Press play to start. '+e.message;}}}


$('cancelAnalysis').onclick=()=>{captureEpoch++;analysisCancel?.();$('cancelAnalysis').hidden=true;trackMap=null;resetMeters();$('audioStatus').textContent='Analysis canceled. Choose a file again to restart.';};
$('audioFile').onchange=()=>{const added=[...$('audioFile').files]; if(!added.length) return; setMode('local'); files=added; index=-1; queue(); load(0,true); $('audioFile').value='';};
$('previous').onclick=()=>load(index-1,true); $('next').onclick=()=>load(index+1,true); $('clearAudio').onclick=()=>{if(input==='files'){captureEpoch++;analysisCancel?.();resetMeters();}$('cancelAnalysis').hidden=true;trackMap=null;audio.pause(); audio.removeAttribute('src'); audio.load(); if(url) URL.revokeObjectURL(url); url=null; files=[]; index=-1;localTrackKey='';lastLocalAnnounced=''; queue(); $('audioStatus').textContent='';};
audio.addEventListener('play',()=>{if(localTrackKey&&lastLocalAnnounced!==localTrackKey){lastLocalAnnounced=localTrackKey;announceTrack(localTrackKey,'local track started',Math.round(audio.currentTime*1000));}captureEpoch++;if(input!=='files')stopStream();connectElement().catch(e=>$('audioStatus').textContent=e.message); updateLocal();});
audio.addEventListener('seeking',()=>{if(input==='files'){resetMeters();trackMapIndex=0;if(localTrackKey)announceTrack(localTrackKey,'local seek',Math.round(audio.currentTime*1000));}});
audio.addEventListener('pause',()=>{if(input==='files')resetMeters();updateLocal();}); audio.addEventListener('ended',()=>{ if(index+1<files.length) load(index+1,true); else updateLocal(); }); audio.addEventListener('error',()=>{$('audioStatus').textContent='Could not play this file. Try MP3, WAV, AAC, FLAC, or Ogg.'; updateLocal();});
// Request suppression, but never replay system audio without a confirmed safe route.
async function captureDisplay(label){const requested=label==='tab'&&$('bufferAudio').checked;setMode('live');const ticket=++captureEpoch;let stream=null;
 try{if(inputStream)stopStream();if(!navigator.mediaDevices?.getDisplayMedia)throw Error('Screen audio capture is unavailable. Try uploaded audio.');
 const tab=label==='tab';stream=await navigator.mediaDevices.getDisplayMedia({video:{displaySurface:tab?'browser':'monitor'},audio:{suppressLocalAudioPlayback:requested,restrictOwnAudio:true,echoCancellation:false,noiseSuppression:false,autoGainControl:false},systemAudio:tab?'exclude':'include',selfBrowserSurface:'exclude'});
 if(ticket!==captureEpoch){stream.getTracks().forEach(t=>t.stop());return;}
 const surface=stream.getVideoTracks()[0]?.getSettings?.().displaySurface;
 if(surface&&surface!==(tab?'browser':'monitor'))throw Error(tab?'Choose a browser tab and share its audio.':'Choose Entire Screen and share system audio.');
 if(!stream.getAudioTracks().length)throw Error('No audio track was shared. Enable audio sharing or choose another source.');
 await connectStream(stream,label,ticket,requested);
 }catch(e){if(stream&&inputStream!==stream)stream.getTracks().forEach(t=>t.stop());if(ticket===captureEpoch)$('liveStatus').textContent=e.message||'Capture unavailable.';}}
$('tabAudio').onclick=()=>captureDisplay('tab');$('deviceAudio').onclick=()=>captureDisplay('device');
$('micAudio').onclick=async()=>{ try{ setMode('live');const ticket=++captureEpoch; if(!navigator.mediaDevices?.getUserMedia)throw Error('Microphone access is unavailable. Open the page over HTTPS.');const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}}); if(ticket!==captureEpoch){s.getTracks().forEach(t=>t.stop());return;}await connectStream(s,'mic',ticket); }catch(e){ $('liveStatus').textContent=e.message||'Could not access the microphone.'; } };
$('stopInput').onclick=()=>{captureEpoch++;stopStream();resetMeters();};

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
 const reason=gain===0?'response off':signal?'active':'no signal';
 setText('activeSource',actual?`${actual} · ${bufferStatus==='filling'?'buffering':reason}`:index>=0&&audio.paused?'Audio paused':'No audio');
 $('tabAudio').setAttribute('aria-pressed',String(input==='tab'));$('micAudio').setAttribute('aria-pressed',String(input==='mic'));$('deviceAudio').setAttribute('aria-pressed',String(input==='device'));
 $('audioStatus').hidden=!$('audioStatus').textContent;
 const audibleGrid=musicalGroove();const locked=running&&bufferStatus!=='filling'&&audibleGrid?.confidence>=.40&&audibleGrid.bpm>0;
 setText('tempoStatus',locked?`${Math.round(audibleGrid.bpm)} BPM${gain===0?' · response off':''}`:running?(signal?'Finding rhythm':'No signal'):'No signal');
 if(!$('musicDebug').open||$('musicPanel').hidden)return;
 const ml=modelAtAudible(eventPosition());const names=(a,n=3)=>(a||[]).filter(v=>v.p>.12).slice(0,n).map(v=>v.name+' '+Math.round(v.p*100)+'%').join(', ');setText('debugModel',!$('modelAnalysis').checked?'Models: off':(ml?'Models: '+(ml.active||[]).join(', ')+' · '+Math.round(ml.ms||0)+' ms':input==='files'?'Models: '+(trackMap?.modelStatus||'waiting'):('Models: '+modelClient.status)));setText('debugInstrument',ml?'Instrument estimates: '+(names(ml.instruments)||'uncertain')+(ml.voice?.length?' · '+names(ml.voice,1):''):'Instrument estimates: waiting');setText('debugCharacter',ml?'Character: '+(names(ml.moods)||names(ml.tags)||'uncertain')+(ml.style?.length?' · '+names(ml.style,1):''):'Character: waiting');setText('debugModelTempo',ml?.tempo?.length?'Neural tempo candidates: '+ml.tempo.slice(0,3).map(x=>x.bpm+' BPM ('+Math.round(x.p*100)+'%)').join(', '):'Neural tempo: waiting');setText('debugModelErrors',ml&&Object.keys(ml.errors||{}).length?'Model errors: '+Object.entries(ml.errors).map(([k,v])=>k+': '+v).join(' · '):'');const vp=visualPalette;setText('debugPalette',`Palette: ${vp?.label||'scene'}`);
 const swatches=$('paletteSwatches');[...swatches.children].forEach((el,i)=>{const c=vp?.colors?.[i];el.style.backgroundColor=c?`rgb(${c.map(v=>Math.round(v)).join(',')})`:'';});
 const mg=musicalGroove(),pos=eventPosition(),future=upcomingEvents().find(e=>e.type==='section'&&e.t>pos),layer=upcomingEvents().find(e=>e.type.startsWith('layer-')&&e.t>=pos),candidate=musical.modelAt(eventMap()?.models,pos);setText('debugLayers',`Spectral onsets: ${candidate?.onsets??'acquiring'}${candidate?' · grid fit '+Math.round(candidate.fit*100)+'%':''} · FFT ${spectralMs.toFixed(1)}ms · grid ${gridMs.toFixed(1)}ms · dropped ${(droppedPCM/(ctx?.sampleRate||48000)).toFixed(2)}s${layer?' · '+layer.type+' band '+(layer.band+1)+' in '+(layer.t-pos).toFixed(1)+'s':''}`);setText('debugEvents',mg?`Timeline: ${Math.round(mg.bpm)} BPM · ${mg.meter?mg.meter+' beats/bar (estimate) · beat '+mg.beatInBar:'meter uncertain'} · confidence ${Math.round(mg.confidence*100)}%${mg.held?' · holding grid':''} · meter ${Math.round(mg.meterConfidence*100)}%${future?' · next section '+(future.t-pos).toFixed(1)+'s':''}`:`Timeline: rhythm uncertain${future?' · next section '+(future.t-pos).toFixed(1)+'s':''}`);
 setText('debugGroove',locked?`Groove: beat ${audibleGrid.beat} · phrase ${Math.round(audibleGrid.phrase*100)}% · ${Math.round(audibleGrid.bpm)} BPM`:running?`Groove: acquiring · ${Math.round(groove.confidence*100)}% confidence`:'Groove: no audio');
 setText('debugNative',`Native beat tracker: ${input==='files'&&trackMap?'full-track':nativeStatus}${nativeMs?' · '+Math.round(nativeMs)+' ms/window':''} · ${mg?.native?'native ticks':'spectral grid'}${outputSection().chord?.confidence>.25?' · chord estimate '+['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][outputSection().chord.root]+' '+outputSection().chord.mode:''}`);const k=outputSection().key;setText('debugMIR',`Structure: novelty ${Math.round((sectionState.structureNovelty||0)*100)}% · recurrence ${Math.round((sectionState.recurrence||0)*100)}% · periodicity ${Math.round((sectionState.periodicity||0)*100)}% · tension ${Math.round((sectionState.tension||0)*100)}%${k?.confidence>.35?' · key estimate '+['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][k.tonic]+' '+k.mode:''}`);setText('debugStrength',`Reactive strength: ${Math.round(reactiveStrength*100)}%`);const eq=sectionState.eq||[];[...$('eqShape').children].forEach((el,i)=>el.style.setProperty('--eq',Math.round(100*clamp(eq[i]||0))+'%'));
 const native=lookaheadSeconds?published?.section?.essentia:freshDeep(now);setText('debugEssentia',`Essentia: ${$('deepAnalysis').checked?deepStatus:'live analysis off'}${native?' · '+Math.round(deepMs)+' ms · '+native.peaks+' peaks · dissonance '+(Number.isFinite(native.dissonance)?native.dissonance.toFixed(3)+'/0.5':'unavailable'):''}`);setText('debugEngine',`Analyzer: ${analysisEngine}${running?' · clock '+audioClock.toFixed(2)+'s · packet '+(packetAgeMs==null?'n/a':Math.round(packetAgeMs)+'ms')+' · switches '+analysisSwitches+' · analysis '+analysisMs.toFixed(1)+'ms':''}${running&&!signal?' · quiet':''}${input==='files'&&trackMap?' · full-track map':''}`);setText('debugSection',`Section: ${outputSection().state} · ${sectionState.reason} · ${sectionState.profiles} learned · ${sectionState.lock>.65?'rhythmic':'freeform'} · harmonic ${Math.round((sectionState.harmonic||0)*100)}%${trackEvent?' · '+trackEvent.reason:''} · ${Math.round(sectionState.db??-90)} dBFS · EQ novelty ${Math.round((sectionState.timbreNovelty||0)*100)}%${sectionState.rise>.18?' · dynamic lift +'+Math.round(sectionState.riseDb)+' dB':''}${sectionState.texture>.18?' · new spectral band '+(sectionState.textureBand+1)+'/12':''}`);
}
function analyze(){
 const now=performance.now();let dt=clamp((now-last)/1000,.005,.25);last=now;
 let target=[0,0,0];rawBands=[0,0,0]; const attack=[.045,.035,.025],release=[.42,.32,.20];
 transient=transient.map((v,i)=>v*Math.exp(-dt/[.16,.105,.07][i]));
 const running=!!(analyser&&ctx?.state==='running'&&((input==='files'&&!audio.paused&&!audio.ended&&audio.currentSrc&&audio.readyState>=2)||((input==='tab'||input==='mic'||input==='device')&&inputStream?.getAudioTracks().some(t=>t.readyState==='live'&&(lookaheadSeconds>0||!t.muted)&&t.enabled))));
 // Clock follows the audio context, not requestAnimationFrame. Freshness checks both receipt and capture time.
 if(running){audioClock=ctx.currentTime;if(previousAudioClock!==null)dt=clamp(audioClock-previousAudioClock,.005,.25);previousAudioClock=audioClock;}else previousAudioClock=null;
 packetAgeMs=running&&workletPacket&&Number.isFinite(workletPacket.audioTime)?Math.max(0,(audioClock-workletPacket.audioTime)*1000):null;
 const fresh=running&&workletPacket&&now-workletTime<250&&packetAgeMs!==null&&packetAgeMs<300;
 const wasWorklet=workletSelected;
 if(!running){workletSelected=false;workletRecovery=0;}
 else if(workletSelected){if(!workletPacket||now-workletTime>850||packetAgeMs>850){workletSelected=false;workletRecovery=0;beatSpectrum=null;analysisFrames=0;}}
 else if(fresh&&workletPacket.packetId!==workletLastSerial){workletLastSerial=workletPacket.packetId;if(++workletRecovery>=3){workletSelected=true;workletRecovery=0;}}
 else if(!fresh)workletRecovery=0;
 if(running&&wasWorklet!==workletSelected)analysisSwitches++;
 analysisEngine=running?'analyser fallback':'idle';
 if(running&&workletSelected&&workletPacket){
  analysisEngine='audio worklet';let q=workletPacket,clock=ctx.currentTime;
  if(input==='files'&&typeof ctx.getOutputTimestamp==='function'){
   const stamp=ctx.getOutputTimestamp();if(stamp&&stamp.contextTime>0&&stamp.performanceTime>0){const audible=stamp.contextTime+(now-stamp.performanceTime)/1000;if(Number.isFinite(audible)&&audible>0&&Math.abs(clock-audible)<.6){clock=Math.min(clock,audible);for(let i=workletHistory.length-1;i>=0;i--){const packet=workletHistory[i];if(packet.audioTime<=clock){q=packet;break;}}}}
  }
  rawBands=(q.rms||[0,0,0]).slice();
  const age=Number.isFinite(q.audioTime)?Math.max(0,clock-q.audioTime):Math.max(0,now-workletTime)/1000;
  target=q.level.slice();transient=q.pulse.map((v,i)=>v*Math.exp(-age/[.16,.12,.085][i]));
  const locked=q.confidence>.56&&q.period>0,elapsed=((q.sinceKick||0)+age)/Math.max(.1,q.period||.5),beat=(q.beatCount||0)+(locked?Math.floor(elapsed):0),beatPhase=locked?elapsed%1:Math.min(1,elapsed);
  groove={bpm:q.period>0?60/q.period:0,confidence:q.confidence||0,phrase:(beat%16+beatPhase)/16,beat,phase:beatPhase};
 }
 else if(running){
  let lowHit=false;analysisFrames++; analyser.getFloatFrequencyData(frequency);analyser.getFloatTimeDomainData(timeData);
  let rms=0;for(const v of timeData)rms+=v*v;const gate=clamp(Math.sqrt(rms/timeData.length)/.012);
  const bin=ctx.sampleRate/analyser.fftSize;if(!beatSpectrum)beatSpectrum=new Float32Array(frequency.length);
  const ranges=[[35,170],[170,2400],[2400,12000]];
  for(let i=0;i<3;i++){
   const lo=Math.max(1,Math.ceil(ranges[i][0]/bin)),hi=Math.min(frequency.length,Math.ceil(ranges[i][1]/bin));let energy=0,flux=0;
   for(let j=lo;j<hi;j++){const x=Math.pow(10,Math.max(-120,frequency[j])/20);energy+=x*x;flux+=Math.max(0,x-beatSpectrum[j]);beatSpectrum[j]=x;}
   const size=Math.max(1,hi-lo),amp=Math.sqrt(energy/size);flux/=size;
   rawBands[i]=amp;peak[i]=Math.max(amp,peak[i]*Math.exp(-dt/3),[.012,.004,.0015][i]);const level=clamp(amp/peak[i])*gate;target[i]=level;
   const avg=fluxAverage[i],dev=fluxDeviation[i],rise=Math.max(0,level-bandPrior[i]);const strong=flux>avg+Math.max([.0007,.0002,.00009][i],dev*[1.5,1.7,1.6][i]);
   const threshold=[.14,.12,.10][i];const interval=[175,125,85][i];
   if(analysisFrames>3&&gate>.10&&level>threshold&&now-bandAt[i]>interval&&(strong||(rise>[.16,.19,.24][i]&&level>bandMean[i]+.10))){bandAt[i]=now;if(i===0)lowHit=true;transient[i]=clamp(.48+rise*1.8+(flux/(avg+dev+.0001))*.045,.4,1);}
   fluxAverage[i]+=(flux-avg)*(1-Math.exp(-dt/.9));fluxDeviation[i]+=(Math.abs(flux-avg)-dev)*(1-Math.exp(-dt/1.2));bandMean[i]+=(level-bandMean[i])*(1-Math.exp(-dt/.6));bandPrior[i]=level;
  }
  groove=fallbackGroove(now,lowHit);
 }
 if(!running){target=[0,0,0];transient=[0,0,0];}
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
 if(running){if(now-featureClock>=100){featureClock=now;analyser.getFloatFrequencyData(frequency);analyser.getFloatTimeDomainData(timeData);let sumRms=0;for(const v of timeData)sumRms+=v*v;featureRms=Math.sqrt(sumRms/timeData.length);const mag=Float32Array.from(frequency,v=>Math.pow(10,Math.max(-120,v)/20));submitDeep(mag,now);features=window.SplatEssentia.fuse(window.SplatSpectrumFeatures(mag,ctx.sampleRate/analyser.fftSize),freshDeep(now));}sectionState=sectionTracker.push({dt,raw:rawBands,bands:target,pulses:transient,groove,features,loudness:featureRms});const multi=sectionTracker.mir.groove;if(multi.bpm>0&&multi.confidence>Math.max(.48,groove.confidence+.06))groove={...multi};sectionState={...sectionState,periodicity:Math.max(sectionState.periodicity||0,groove.bpm>0?groove.confidence:0)};if(input==='files'&&trackMap?.frames?.length){const frames=trackMap.frames,pos=audio.currentTime;while(trackMapIndex>0&&frames[trackMapIndex].t>pos)trackMapIndex--;while(trackMapIndex+1<frames.length&&frames[trackMapIndex+1].t<=pos)trackMapIndex++;const offline=frames[trackMapIndex];if(offline.serial>0)sectionState={...offline,...sectionTracker.detail.snapshot(),key:sectionState.key,tension:sectionState.tension,superFlux:sectionState.superFlux,periodicity:sectionState.periodicity,tempoProfile:sectionState.tempoProfile,rolloff:sectionState.rolloff,spread:sectionState.spread,sharpness:sectionState.sharpness,spectralTexture:sectionState.spectralTexture,lock:sectionState.lock};}const native=freshDeep(now);if(native){sectionState={...sectionState,essentia:native};if(native.key?.confidence>.42&&native.key.confidence>(sectionState.key?.confidence||0)*.85)sectionState.key=native.key;}}else if(sectionState.state!=='waiting'){sectionTracker.reset();sectionState=sectionTracker.snapshot();}
 if(running&&input!=='files')updateEventMap(audioClock,featureRms>.002);
 // Capture every descriptor on the *incoming* clock, then publish only the descriptor aligned to audible PCM.
 if(lookaheadSeconds>0&&running){
  timeline.push({t:audioClock,bands:latest.slice(),rhythm:rhythm.slice(),groove:{...groove},section:structuredClone(sectionState)});
  audibleClock=audibleContextTime(now)-lookaheadSeconds;published=timeline.at(audibleClock);
  const remaining=Math.max(0,bufferStart-audibleClock);bufferStatus=remaining>0?'filling':'playing';
  if(bufferStatus==='playing'){sourceState=input;if(!bufferAnnounced){bufferAnnounced=true;track={...track,playing:true};announceTrack(input+':'+captureEpoch,'buffered playback started');emitTrack();}}
  if(now-lastMeter>=125){$('liveStatus').textContent=remaining>0?'Buffering music · '+Math.ceil(remaining)+'s remaining':'Buffered '+input+' audio · '+lookaheadSeconds+'s lookahead';$('sourceGateText').textContent=remaining>0?'Buffering music · '+Math.ceil(remaining)+'s remaining.':'Connect music to begin.';}
 }
 if(now-lastMeter>=125){const age=published?Math.max(0,audibleClock-published.t):null;setText('debugBuffer',lookaheadSeconds?'Buffer: '+bufferStatus+' · '+lookaheadSeconds+'s · input '+audioClock.toFixed(2)+'s · audible '+Math.max(0,audibleClock).toFixed(2)+'s · feature age '+(age===null?'waiting':Math.round(age*1000)+'ms'):'Buffer: '+(bufferReason||'live / uploaded audio'));}
 // Keep the display cadence independent of the rendering cadence.
 if(now-lastMeter>=125){lastMeter=now;const meter=outputBands(),pulse=outputRhythm();['bass','mid','treble'].forEach((k,i)=>$(k).style.setProperty('--level',Math.round(Math.max(meter[i],pulse[i]*.9)*100)+'%'));updateDiagnostics(running,responseGain(),now);}

}


function metronomeReset(){for(const n of metronomeNodes){try{n.stop();}catch{}}metronomeNodes=[];lastClickTime=-Infinity;}
function scheduleMetronome(){if(!$('metronome').checked||!ctx||ctx.state!=='running'||!['tab','local'].includes(sourceState)){if(metronomeNodes.length)metronomeReset();return;}const t=eventPosition(),g=musicalGroove();if(!g||g.confidence<.45||!Number.isFinite(g.nextBeatTime))return;const dt=g.nextBeatTime-t;if(dt<.02||dt>.17)return;const transport=ctx.currentTime,lag=Math.max(0,transport-audibleContextTime(performance.now()));const when=transport+Math.max(.005,dt-lag);if(when-lastClickTime<.12)return;lastClickTime=when;const osc=ctx.createOscillator(),gain=ctx.createGain();osc.frequency.value=g.meter&&g.beatInBar===g.meter?1100:750;gain.gain.setValueAtTime(0,when);gain.gain.linearRampToValueAtTime(.045,when+.003);gain.gain.exponentialRampToValueAtTime(.0001,when+.045);osc.connect(gain);gain.connect(ctx.destination);osc.start(when);osc.stop(when+.05);metronomeNodes.push(osc);osc.onended=()=>{osc.disconnect();gain.disconnect();metronomeNodes=metronomeNodes.filter(n=>n!==osc);};}

function sample(){return outputBands();}
setInterval(()=>{if(performance.now()-last>=24){const start=performance.now();analyze();scheduleMetronome();analysisMs=performance.now()-start;}},32);
function setMode(next){mode=next;if(next==='live'&&!$('cancelAnalysis').hidden){captureEpoch++;analysisCancel?.();$('cancelAnalysis').hidden=true;}for(const [key,section,button] of [['local','local','localMode'],['live','liveInput','liveMode']]){$(section).hidden=next!==key;$(button).setAttribute('aria-pressed',String(next===key));}}
setMode('live');$('modelAnalysis').onchange=()=>{if(!$('modelAnalysis').checked){modelClient.cancel();modelRows=[];modelEvents=[];}else{modelFailed=false;lastModelEnd=-Infinity;}};$('metronome').onchange=()=>{if(!$('metronome').checked)metronomeReset();};$('localMode').onclick=()=>setMode('local'); $('liveMode').onclick=()=>setMode('live'); $('response').oninput=()=>$('responseOut').value=$('response').value;
})();
