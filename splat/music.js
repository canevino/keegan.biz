(()=>{'use strict';
const $=id=>document.getElementById(id),audio=$('audio');
let mode='local',input='files',files=[],index=-1,url=null;
let ctx=null,analyser=null,frequency=null,timeData=null,levels=[0,0,0],peak=[.08,.03,.01],last=performance.now(),bassMean=0,onset=0;
let worklet=null,workletPacket=null,workletTime=0,workletHistory=[],contextInit=null;
let mediaElementSource=null,streamSource=null,inputStream=null,silentSink=null; let beatAt=-Infinity,beatMean=0,beatDev=.02,priorBass=0,fluxMean=.02,priorSpectrum=null,latest=[0,0,0,0],lastMeter=0,captureEpoch=0;
let beatSpectrum=null,analysisFrames=0,fluxAverage=[0,0,0],fluxDeviation=[.0002,.0002,.0002];let rhythm=[0,0,0,0],transient=[0,0,0],bandPrior=[0,0,0],bandMean=[0,0,0],bandDev=[.02,.02,.02],bandAt=[-Infinity,-Infinity,-Infinity];
let groove={bpm:0,confidence:0,phrase:0,beat:0};let track=null,token=null,refresh=null,expires=0,timer=null,epoch=0,inFlight=false;
let artPalette=null,paletteTicket=0,artURL=null,spotifyTrack=null,artState='none',spotifyUpdated=0,spotifyMissing=0;
const spotifyClock=new window.SplatTrackClock();let trackEvent=null,trackEventSerial=0,localTrackKey='',lastLocalAnnounced='';
let trackMap=null,trackMapIndex=0,featureClock=0,features=null,analysisWorker=null;let featureRms;
let deepWorker=null,deepStatus="not started",deepBusy=false,deepLast=0,deepResult=null,deepReceived=0,deepMs=0,deepStarted=0;
function startDeep(){if(deepWorker||deepStatus==="unavailable")return;try{const w=new Worker("essentia-worker.js?v=77");deepWorker=w;deepStatus="loading";deepStarted=performance.now();w.onmessage=e=>{if(deepWorker!==w)return;const m=e.data;if(m.type==="ready"){deepStatus="ready";return;}if(m.type==="unavailable"){deepStatus="unavailable";deepBusy=false;w.terminate();deepWorker=null;return;}deepBusy=false;if(m.generation!==analysisGeneration)return;if(m.type==="result"){deepResult=m.result;deepReceived=performance.now();deepMs=m.ms;deepStatus="active";}else if(m.type==="error"){deepResult=null;deepStatus="fallback";}};w.onerror=()=>{if(deepWorker===w){deepStatus="unavailable";deepBusy=false;deepWorker=null;w.terminate();}};}catch{deepStatus="unavailable";}}
function submitDeep(mag,now){if(!$('deepAnalysis').checked)return;startDeep();if(deepWorker&&((deepStatus==="loading"&&now-deepStarted>15000)||(deepBusy&&now-deepLast>5000))){deepWorker.terminate();deepWorker=null;deepBusy=false;deepResult=null;deepStatus="unavailable";}if(!deepWorker||deepStatus==="loading"||deepBusy||now-deepLast<400)return;deepLast=now;deepBusy=true;const copy=mag.slice();deepWorker.postMessage({type:"analyze",generation:analysisGeneration,mag:copy,rate:ctx.sampleRate},[copy.buffer]);}
function freshDeep(now){return $('deepAnalysis').checked&&deepResult&&now-deepReceived<1800?deepResult:null;}const analyzedFiles=new WeakMap();
let sectionTracker=new window.SplatSectionTracker(),sectionState=sectionTracker.snapshot(),delayNode=null,lookaheadSeconds=0,rawBands=[0,0,0];
let analysisGeneration=0,sourceState='idle',analysisEngine='idle',reactiveStrength=0,visualPalette=null,fallbackHits=[],fallbackPeriod=0,fallbackConfidence=0,fallbackBeat=0,fallbackOrigin=0;
const emptyGroove=()=>({bpm:0,confidence:0,phrase:0,beat:0,phase:0});
const prefix='splat.spotify.';
const store={get:k=>{try{return sessionStorage.getItem(prefix+k)}catch{return null}},set:(k,v)=>{try{sessionStorage.setItem(prefix+k,v)}catch{}},del:k=>{try{sessionStorage.removeItem(prefix+k)}catch{}}};
const redirect=location.origin+location.pathname.replace(/index\.html$/,'').replace(/\/?$/,'/');
$('redirectUri').textContent=redirect;
let client=[store.get('client'),window.SPLAT_CONFIG?.spotifyClientId].find(v=>/^[a-f0-9]{32}$/i.test(v||''))||'';$('clientId').value=client;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const status=s=>$('spotifyStatus').textContent=s;
function luminance(c){return .2126*c[0]+.7152*c[1]+.0722*c[2];}
function saturation(c){const max=Math.max(c[0],c[1],c[2]),min=Math.min(c[0],c[1],c[2]);return max? (max-min)/max : 0;}
function mixColor(a,b,t){return a.map((v,i)=>Math.round(v+(b[i]-v)*t));}
function samePalette(a,b){return JSON.stringify(a)===JSON.stringify(b);}
function setArtPalette(next){
  if(next && (!next.colors || next.colors.length<3)) next=null;
  if((!next && !artPalette) || (next && artPalette && samePalette(next,artPalette))) return;
  artPalette=next;
  window.dispatchEvent(new CustomEvent('roompalette',{detail:artPalette}));
}
async function derivePalette(url){
  if(url&&url===artURL)return;artURL=url;const ticket=++paletteTicket;
  setArtPalette(null);artState=url?'loading':'none';
  if(!url)return;
  const img=new Image();
  img.crossOrigin='anonymous';
  img.decoding='async';
  const loaded=new Promise((res,rej)=>{img.onload=()=>res();img.onerror=()=>rej(Error('palette image failed'));});
  img.src=url;
  try{await loaded;}catch{if(ticket===paletteTicket){artState='unavailable';setArtPalette(null);}return;}
  if(ticket!==paletteTicket) return;
  const w=48,h=48;
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const cx=canvas.getContext('2d',{willReadFrequently:true});
  let data;try{cx.drawImage(img,0,0,w,h);data=cx.getImageData(0,0,w,h).data;}catch(e){if(ticket===paletteTicket){artState='unavailable';setArtPalette(null);}return;}
  const pts=[];
  for(let i=0;i<data.length;i+=16){
    const a=data[i+3]/255;if(a<.95) continue;
    const c=[data[i],data[i+1],data[i+2]];
    const lum=luminance(c), sat=saturation(c);
    if(lum<6 || lum>248) continue;
    pts.push({c,lum,sat,w:.2+sat*1.6+(1-Math.abs(lum/255-.5)*2)*.7});
  }
  if(pts.length<12){artState='unavailable';setArtPalette(null);return;}
  const seeds=[pts.reduce((a,b)=>a.w>b.w?a:b).c, pts.reduce((a,b)=>a.lum<b.lum?a:b).c, pts.reduce((a,b)=>a.lum>b.lum?a:b).c, pts[Math.floor(pts.length*.37)].c, pts[Math.floor(pts.length*.71)].c].map(c=>c.slice());
  let centers=seeds.slice(0,5);
  for(let iter=0;iter<8;iter++){
    const bins=centers.map(()=>({sum:[0,0,0],w:0}));
    for(const p of pts){
      let bi=0,bd=1e9;
      for(let i=0;i<centers.length;i++){
        const d=(p.c[0]-centers[i][0])**2+(p.c[1]-centers[i][1])**2+(p.c[2]-centers[i][2])**2;
        if(d<bd){bd=d;bi=i;}
      }
      bins[bi].sum[0]+=p.c[0]*p.w;bins[bi].sum[1]+=p.c[1]*p.w;bins[bi].sum[2]+=p.c[2]*p.w;bins[bi].w+=p.w;
    }
    centers=centers.map((c,i)=>bins[i].w?bins[i].sum.map(v=>Math.round(v/bins[i].w)):c);
  }
  const clusters=centers.map((c,i)=>{let wsum=0,sat=0,lum=0;for(const p of pts){let bi=0,bd=1e9;for(let j=0;j<centers.length;j++){const d=(p.c[0]-centers[j][0])**2+(p.c[1]-centers[j][1])**2+(p.c[2]-centers[j][2])**2;if(d<bd){bd=d;bi=j;}}if(bi===i){wsum+=p.w;sat+=p.sat*p.w;lum+=p.lum*p.w;}}return {c,w:wsum,sat:wsum?sat/wsum:0,lum:wsum?lum/wsum:0};}).filter(x=>x.w>.8);
  if(!clusters.length){artState='unavailable';setArtPalette(null);return;}
  const dominant=clusters.slice().sort((a,b)=>b.w-a.w)[0].c;
  const accent=clusters.slice().sort((a,b)=>(b.sat*0.9+b.w*0.1)-(a.sat*0.9+a.w*0.1))[0].c;
  const highlight=clusters.slice().sort((a,b)=>(b.lum+b.sat*55)-(a.lum+a.sat*55))[0].c;
  const shadow=clusters.slice().sort((a,b)=>(a.lum-a.sat*25)-(b.lum-b.sat*25))[0].c;
  const colors=[mixColor(dominant,accent,.22), mixColor(accent,highlight,.12), mixColor(highlight,dominant,.18)];
  const bg=mixColor(shadow,[6,7,11],.45);
  if(ticket===paletteTicket){artState='ready';setArtPalette({colors,bg});}
}

function spotifyActive(){return !!(spotifyTrack?.playing&&Date.now()-spotifyUpdated<35000);}
function activeTrack(){if(input==='tab'&&spotifyActive())return spotifyTrack;return track?.playing?track:spotifyActive()?spotifyTrack:track||spotifyTrack;}
function announceTrack(key,reason,position=null){trackEvent={serial:++trackEventSerial,key,reason,position};window.dispatchEvent(new CustomEvent('roomtrackchange',{detail:trackEvent}));}
function emitTrack(){ const shown=activeTrack();$('trackStatus').textContent=shown?(shown.playing?'Playing · ':'Paused · ')+shown.title:''; window.dispatchEvent(new Event('roomtrack')); }
window.roomMusic={get track(){return activeTrack()},get trackEvent(){return trackEvent},get spotifyTrack(){return spotifyTrack},get mode(){return mode},get input(){return input},get rhythm(){return rhythm},get groove(){return $('react').checked&&Number($('response').value)>0?groove:emptyGroove()},get palette(){return spotifyActive()&&(input==='tab'||sourceState==='spotify')?artPalette:null},get source(){return sourceState},get reactiveStrength(){return reactiveStrength},get section(){return $('react').checked&&Number($('response').value)>0?sectionState:{state:'waiting',serial:0,id:0,lock:0,energy:0,brightness:.5,density:0}},get lookahead(){return lookaheadSeconds},get metadataActive(){return spotifyActive()},setVisualPalette(colors,label){visualPalette={colors,label};},sample};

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
  try{if(ctx.audioWorklet){await ctx.audioWorklet.addModule('audio-worklet.js?v=77');worklet=new AudioWorkletNode(ctx,'splat-rhythm');worklet.connect(silentSink);worklet.port.postMessage({type:'reset',generation:analysisGeneration});worklet.port.onmessage=e=>{if(e.data.generation!==analysisGeneration)return;workletPacket=e.data;workletTime=performance.now();workletHistory.push(e.data);if(workletHistory.length>520)workletHistory.shift();};}}catch(e){console.warn('Using analyser fallback',e);}
  return ctx;
}
async function connectElement(){
  await ensureContext();
  if(!mediaElementSource){ mediaElementSource=ctx.createMediaElementSource(audio); mediaElementSource.connect(analyser); if(worklet)mediaElementSource.connect(worklet); mediaElementSource.connect(ctx.destination); }
  if(ctx.state!=='running') await ctx.resume();
}
async function connectStream(stream, label, ticket){
  try{await ensureContext();}catch(e){stream.getTracks().forEach(t=>t.stop());throw e;}
  if(ticket!==captureEpoch){stream.getTracks().forEach(t=>t.stop());return;}
  stopStream(); audio.pause(); resetMeters();
  inputStream=stream; try{streamSource=ctx.createMediaStreamSource(stream);streamSource.connect(analyser);if(worklet)streamSource.connect(worklet);if(ctx.state!=='running')await ctx.resume();}catch(e){stopStream();throw e;}
  if(ticket!==captureEpoch||inputStream!==stream){if(inputStream===stream)stopStream();else stream.getTracks().forEach(t=>t.stop());return;}
  input=label; $('stopInput').disabled=false; $('liveStatus').textContent=label==='tab'?'Tab audio active.':'Microphone active.';
  track={title:label==='tab'?'Tab audio':'Microphone',artist:'Live input',playing:true,source:label,art:''};if(label==='tab'&&spotifyActive()&&spotifyTrack?.id){announceTrack('spotify:'+spotifyTrack.id,'tab analysis started',spotifyTrack.position);}else announceTrack(label+':'+captureEpoch,'live input started');emitTrack();
  stream.getTracks().forEach(t=>t.onended=()=>{if(inputStream===stream)stopStream();});
}
function stopStream(){if(delayNode){try{delayNode.disconnect()}catch{}delayNode=null;}lookaheadSeconds=0; if(inputStream)resetMeters(); if(streamSource){try{streamSource.disconnect()}catch{} streamSource=null;} if(inputStream){inputStream.getTracks().forEach(t=>t.stop()); inputStream=null;} if(input!=='files'){ input='files'; $('stopInput').disabled=true; if(index<0){track=null; emitTrack();} else updateLocal(); $('liveStatus').textContent='Live input stopped.'; $('audioStatus').textContent=''; }}
function resetMeters(){deepResult=null;deepReceived=0;deepLast=0;featureClock=0;features=null;featureRms=undefined;sectionTracker.reset();sectionState=sectionTracker.snapshot();rawBands=[0,0,0];workletPacket=null;workletTime=0;workletHistory=[];groove=emptyGroove();analysisGeneration++;worklet?.port.postMessage({type:'reset',generation:analysisGeneration});fallbackHits=[];fallbackPeriod=0;fallbackConfidence=0;fallbackBeat=0;fallbackOrigin=0;reactiveStrength=0;analysisFrames=0;beatSpectrum=null;fluxAverage=[0,0,0];fluxDeviation=[.0002,.0002,.0002]; peak=[.08,.03,.01]; levels=[0,0,0]; bassMean=0; onset=0;beatAt=-Infinity;beatMean=0;beatDev=.02;priorBass=0;fluxMean=.02;priorSpectrum=null;latest=[0,0,0,0];rhythm=[0,0,0,0];transient=[0,0,0];bandPrior=[0,0,0];bandMean=[0,0,0];bandDev=[.02,.02,.02];bandAt=[-Infinity,-Infinity,-Infinity]; }
function updateLocal(){ const playing=input==='files'&&index>=0&&!audio.paused&&!audio.ended; track=input==='tab'||input==='mic'?track:index>=0?{title:files[index].name.replace(/\.[^.]+$/,''),artist:'Local audio',playing,source:'local',art:''}:null; emitTrack(); $('previous').disabled=index<=0; $('next').disabled=index<0||index>=files.length-1; $('clearAudio').disabled=index<0; [...$('queue').querySelectorAll('button')].forEach((b,i)=>b.setAttribute('aria-current',String(i===index))); }
function queue(){ const list=$('queue'); audio.hidden=!files.length;$('queueControls').hidden=!files.length;list.hidden=files.length<2;list.replaceChildren(); files.forEach((f,i)=>{const li=document.createElement('li'),b=document.createElement('button'); b.textContent=f.name; b.onclick=()=>load(i,true); li.append(b); list.append(li);}); updateLocal(); }
async function analyzeFile(file,ticket){if(analyzedFiles.has(file))return analyzedFiles.get(file);const data=await ctx.decodeAudioData(await file.arrayBuffer());if(ticket!==captureEpoch)return null;const rate=24000,length=Math.ceil(data.duration*rate),samples=new Float32Array(length),ratio=data.sampleRate/rate,channels=Array.from({length:data.numberOfChannels},(_,i)=>data.getChannelData(i));for(let i=0;i<length;i++){const lo=Math.floor(i*ratio),hi=Math.min(data.length,Math.floor((i+1)*ratio));let sum=0;for(let j=lo;j<hi;j++)for(const ch of channels)sum+=ch[j];samples[i]=sum/Math.max(1,(hi-lo)*channels.length);}return new Promise((resolve,reject)=>{const w=new Worker('track-analysis.js?v=77');analysisWorker=w;const done=()=>{w.terminate();if(analysisWorker===w)analysisWorker=null;};w.onerror=e=>{done();reject(Error(e.message));};w.onmessage=e=>{if(ticket!==captureEpoch){done();resolve(null);return;}if(e.data.progress!=null){$('audioStatus').textContent=`Analyzing track · ${Math.round(e.data.progress*100)}%`;return;}done();if(e.data.error){reject(Error(e.data.error));return;}analyzedFiles.set(file,e.data);resolve(e.data);};w.postMessage({samples,rate},[samples.buffer]);});}
async function load(i,play){if(i<0||i>=files.length)return;const ticket=++captureEpoch;stopStream();audio.pause();if(url)URL.revokeObjectURL(url);audio.removeAttribute('src');audio.load();index=i;const file=files[i];localTrackKey='local:'+file.name+':'+file.size+':'+file.lastModified;lastLocalAnnounced='';trackMap=null;trackMapIndex=0;resetMeters();updateLocal();$('audioStatus').textContent='Analyzing track before playback…';try{await connectElement();const map=await analyzeFile(file,ticket);if(ticket!==captureEpoch)return;trackMap=map;}catch(e){if(ticket===captureEpoch)$('audioStatus').textContent='Advance analysis unavailable; using live analysis.';}if(ticket!==captureEpoch||input!=='files')return;url=URL.createObjectURL(file);audio.src=url;trackMapIndex=0;if(trackMap)$('audioStatus').textContent='Track analyzed · visual sections prepared'+(trackMap.essentiaFrames?' · Essentia':'')+'.';if(play){try{await audio.play();}catch(e){$('audioStatus').textContent='Press play to start. '+e.message;}}}


$('audioFile').onchange=()=>{const added=[...$('audioFile').files]; if(!added.length) return; setMode('local'); files=added; index=-1; queue(); load(0,true); $('audioFile').value='';};
$('previous').onclick=()=>load(index-1,true); $('next').onclick=()=>load(index+1,true); $('clearAudio').onclick=()=>{if(input==='files'){captureEpoch++;resetMeters();}audio.pause(); audio.removeAttribute('src'); audio.load(); if(url) URL.revokeObjectURL(url); url=null; files=[]; index=-1;localTrackKey='';lastLocalAnnounced=''; queue(); $('audioStatus').textContent='';};
audio.addEventListener('play',()=>{if(localTrackKey&&lastLocalAnnounced!==localTrackKey){lastLocalAnnounced=localTrackKey;announceTrack(localTrackKey,'local track started',Math.round(audio.currentTime*1000));}captureEpoch++;if(input!=='files')stopStream();connectElement().catch(e=>$('audioStatus').textContent=e.message); updateLocal();});
audio.addEventListener('pause',()=>{if(input==='files')resetMeters();updateLocal();}); audio.addEventListener('ended',()=>{ if(index+1<files.length) load(index+1,true); else updateLocal(); }); audio.addEventListener('error',()=>{$('audioStatus').textContent='Could not play this file. Try MP3, WAV, AAC, FLAC, or Ogg.'; updateLocal();});
// Use native browser playback, never duplicate or buffer the captured Spotify signal.
$('tabAudio').onclick=async()=>{try{setMode('live');const ticket=++captureEpoch;if(!navigator.mediaDevices?.getDisplayMedia)throw Error('Tab capture is unavailable in this browser. Try local audio.');const s=await navigator.mediaDevices.getDisplayMedia({video:true,audio:{suppressLocalAudioPlayback:false,echoCancellation:false,noiseSuppression:false,autoGainControl:false},selfBrowserSurface:'exclude'});if(ticket!==captureEpoch){s.getTracks().forEach(t=>t.stop());return;}const a=s.getAudioTracks()[0];if(!a){s.getTracks().forEach(t=>t.stop());throw Error('Share a browser tab and enable audio.');}await connectStream(s,'tab',ticket);if(ticket===captureEpoch&&inputStream===s){if(a.getSettings?.().suppressLocalAudioPlayback===true){delayNode=ctx.createGain();delayNode.gain.value=1;streamSource.connect(delayNode);delayNode.connect(ctx.destination);$('liveStatus').textContent='Tab audio active · undelayed monitor (browser suppressed original).';}else $('liveStatus').textContent='Tab audio active · native playback, analysis only.';}}catch(e){$('liveStatus').textContent=e.message||'Could not capture tab audio.';}};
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
 const actual=running?(input==='files'?'Local audio':input==='tab'?'Tab audio':'Microphone'):null;
 const activeArt=spotifyActive()&&(input==='tab'||!running);const signal=Math.max(...levels,...transient)>.015;
 sourceState=actual?(input==='files'?'local':input):activeArt?'spotify':'idle';
 const reason=actual?(gain===0?'response off':signal?'reactive':'waiting for signal'):activeArt?(artPalette?'artwork only':'metadata only'):'autonomous';
 const artNote=actual&&activeArt&&artPalette&&input==='tab'?' + Spotify artwork (account)':'';
 setText('activeSource',actual?`${actual} · ${reason}${artNote}`:activeArt?`Spotify · ${reason}`:spotifyTrack?.playing?'Autonomous · Spotify data stale':input!=='files'?'Autonomous · live input unavailable':index>=0&&audio.paused?'Autonomous · local audio paused':'Autonomous · no audio');
 $('tabAudio').setAttribute('aria-pressed',String(input==='tab'));$('micAudio').setAttribute('aria-pressed',String(input==='mic'));
 $('audioStatus').hidden=!$('audioStatus').textContent;
 const locked=running&&groove.confidence>.65&&groove.bpm>0;
 setText('tempoStatus',locked?`${Math.round(groove.bpm)} BPM · ${Math.round(groove.confidence*100)}% confidence${gain===0?' · response off':''}`:running?(signal?'Listening for rhythm':'Waiting for signal'):activeArt?'No beat data · metadata only':'No audio signal');
 if(!$('musicDebug').open||$('musicPanel').hidden)return;
 const vp=visualPalette;setText('debugPalette',`Palette: ${vp?.label||'not yet rendered'} · artwork ${activeArt?artState:'inactive'}`);
 const swatches=$('paletteSwatches');[...swatches.children].forEach((el,i)=>{const c=vp?.colors?.[i];el.style.backgroundColor=c?`rgb(${c.map(v=>Math.round(v)).join(',')})`:'';});
 setText('debugGroove',locked?`Groove: beat ${groove.beat} · phrase ${Math.round(groove.phrase*100)}% · ${Math.round(groove.bpm)} BPM`:running?`Groove: acquiring · ${Math.round(groove.confidence*100)}% confidence`:'Groove: no audio');
 const k=sectionState.key;setText('debugMIR',`Structure: novelty ${Math.round((sectionState.structureNovelty||0)*100)}% · recurrence ${Math.round((sectionState.recurrence||0)*100)}% · periodicity ${Math.round((sectionState.periodicity||0)*100)}% · tension ${Math.round((sectionState.tension||0)*100)}%${k?.confidence>.35?' · key estimate '+['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][k.tonic]+' '+k.mode:''}`);setText('debugStrength',`Reactive strength: ${Math.round(reactiveStrength*100)}%`);const eq=sectionState.eq||[];[...$('eqShape').children].forEach((el,i)=>el.style.setProperty('--eq',Math.round(100*clamp(eq[i]||0))+'%'));
 setText('debugEssentia',`Essentia: ${$('deepAnalysis').checked?deepStatus:'live analysis off'}${deepStatus==='active'&&freshDeep(now)?' · '+Math.round(deepMs)+' ms · '+deepResult.peaks+' peaks · dissonance '+Math.round(deepResult.dissonance*100)+'%':''}`);setText('debugEngine',`Analyzer: ${analysisEngine}${running&&!signal?' · quiet':''}${input==='files'&&trackMap?' · full-track map':''}`);setText('debugSection',`Section: ${sectionState.state} · ${sectionState.reason} · ${sectionState.profiles} learned · ${sectionState.lock>.65?'rhythmic':'freeform'} · harmonic ${Math.round((sectionState.harmonic||0)*100)}%${trackEvent?' · '+trackEvent.reason:''} · ${Math.round(sectionState.db??-90)} dBFS · EQ novelty ${Math.round((sectionState.timbreNovelty||0)*100)}%${sectionState.rise>.18?' · dynamic lift +'+Math.round(sectionState.riseDb)+' dB':''}${sectionState.texture>.18?' · new spectral band '+(sectionState.textureBand+1)+'/12':''}`);
}
function analyze(){
 const now=performance.now(),dt=clamp((now-last)/1000,.005,.25);last=now;
 let target=[0,0,0];rawBands=[0,0,0]; const attack=[.045,.035,.025],release=[.42,.32,.20];
 transient=transient.map((v,i)=>v*Math.exp(-dt/[.16,.105,.07][i]));
 const running=!!(analyser&&ctx?.state==='running'&&((input==='files'&&!audio.paused&&!audio.ended&&audio.currentSrc&&audio.readyState>=2)||((input==='tab'||input==='mic')&&inputStream?.getAudioTracks().some(t=>t.readyState==='live'&&!t.muted&&t.enabled))));
 analysisEngine=running?'analyser fallback':'idle';
 if(running&&workletPacket&&now-workletTime<250){
  analysisEngine='audio worklet';let q=workletPacket,clock=ctx.currentTime;
  if(input==='files'&&typeof ctx.getOutputTimestamp==='function'){
   const stamp=ctx.getOutputTimestamp();if(stamp&&stamp.contextTime>0&&stamp.performanceTime>0){const audible=stamp.contextTime+(now-stamp.performanceTime)/1000;if(Number.isFinite(audible)&&audible>0&&Math.abs(clock-audible)<.6){clock=Math.min(clock,audible);for(let i=workletHistory.length-1;i>=0;i--){const packet=workletHistory[i];if(packet.audioTime<=clock){q=packet;break;}}}}
  }
  if(lookaheadSeconds>0){clock=ctx.currentTime-lookaheadSeconds;q=workletHistory.slice().reverse().find(packet=>packet.audioTime<=clock)||{...workletPacket,level:[0,0,0],pulse:[0,0,0],confidence:0,period:0,beatCount:0,sinceKick:0,audioTime:clock};}
  rawBands=(workletPacket.rms||[0,0,0]).slice();
  const age=Number.isFinite(q.audioTime)?Math.max(0,clock-q.audioTime):Math.max(0,now-workletTime)/1000;
  target=q.level.slice();transient=q.pulse.map((v,i)=>v*Math.exp(-age/[.16,.12,.085][i]));
  const locked=q.confidence>.65&&q.period>0,elapsed=((q.sinceKick||0)+age)/Math.max(.1,q.period||.5),beat=(q.beatCount||0)+(locked?Math.floor(elapsed):0),beatPhase=locked?elapsed%1:Math.min(1,elapsed);
  groove={bpm:locked?60/q.period:0,confidence:q.confidence||0,phrase:(beat%16+beatPhase)/16,beat,phase:beatPhase};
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
 const gain=$('react').checked?Number($('response').value)/100:0;
 const energize=v=>clamp(Math.pow(Math.max(0,v),1.05)*gain);
 if(!running){groove=emptyGroove();fallbackHits=[];fallbackConfidence=0;fallbackPeriod=0;fallbackBeat=0;fallbackOrigin=0;}
 sourceState=running?(input==='files'?'local':input):spotifyActive()?'spotify':'idle';
 // Actual detected accents only: do not manufacture kicks from the estimated tempo.
 const desired=[...transient.map(v=>clamp(v*gain)),energize(levels[1])];
 rhythm=rhythm.map((v,i)=>desired[i]>=v?desired[i]:Math.max(desired[i],v*Math.exp(-dt/[.12,.09,.06,.36][i])));
 latest=[...levels.map(energize),rhythm[0]];
 if(gain===0||!running){rhythm=[0,0,0,0];latest=[0,0,0,0];}
 reactiveStrength=clamp(.55*latest[0]+.38*latest[1]+.24*latest[2]);
 if(running&&gain>0){if(now-featureClock>=100){featureClock=now;analyser.getFloatFrequencyData(frequency);analyser.getFloatTimeDomainData(timeData);let sumRms=0;for(const v of timeData)sumRms+=v*v;featureRms=Math.sqrt(sumRms/timeData.length);const mag=Float32Array.from(frequency,v=>Math.pow(10,Math.max(-120,v)/20));submitDeep(mag,now);features=window.SplatEssentia.fuse(window.SplatSpectrumFeatures(mag,ctx.sampleRate/analyser.fftSize),freshDeep(now));}const ahead=lookaheadSeconds>0&&workletPacket;const q=ahead?workletPacket:null;sectionState=sectionTracker.push({dt,raw:rawBands,bands:q?q.level:target,pulses:q?q.pulse:transient,groove:q?{confidence:q.confidence,bpm:q.period?60/q.period:0}:groove,features,loudness:featureRms});const multi=sectionTracker.mir.groove;if(groove.confidence<.58&&multi.confidence>.67)groove={...multi};if(input==='files'&&trackMap?.frames?.length){const frames=trackMap.frames,pos=audio.currentTime;while(trackMapIndex>0&&frames[trackMapIndex].t>pos)trackMapIndex--;while(trackMapIndex+1<frames.length&&frames[trackMapIndex+1].t<=pos)trackMapIndex++;const offline=frames[trackMapIndex];if(offline.serial>0)sectionState={...offline,...sectionTracker.detail.snapshot(),key:sectionState.key,tension:sectionState.tension,superFlux:sectionState.superFlux,periodicity:sectionState.periodicity,tempoProfile:sectionState.tempoProfile,rolloff:sectionState.rolloff,spread:sectionState.spread,sharpness:sectionState.sharpness,spectralTexture:sectionState.spectralTexture,lock:sectionState.lock};}const native=freshDeep(now);if(native){sectionState={...sectionState,essentia:native};if(native.key?.confidence>.42&&native.key.confidence>(sectionState.key?.confidence||0)*.85)sectionState.key=native.key;}}else if(sectionState.state!=='waiting'){sectionTracker.reset();sectionState=sectionTracker.snapshot();}
 // Keep the display cadence independent of the rendering cadence.
 if(now-lastMeter>=125){lastMeter=now;['bass','mid','treble'].forEach((k,i)=>$(k).style.setProperty('--level',Math.round(Math.max(levels[i],transient[i]*.9)*100)+'%'));updateDiagnostics(running,gain,now);}

}

function sample(){if(performance.now()-last>8)analyze();return latest;}
setInterval(()=>{if(performance.now()-last>24)analyze();},32);
function setMode(next){mode=next;for(const [key,section,button] of [['local','local','localMode'],['live','liveInput','liveMode'],['spotify','spotify','spotifyMode']]){$(section).hidden=next!==key;$(button).setAttribute('aria-pressed',String(next===key));}if(next==='spotify'&&token&&!inFlight&&!timer)poll();}
$('localMode').onclick=()=>setMode('local'); $('liveMode').onclick=()=>setMode('live'); $('spotifyMode').onclick=()=>setMode('spotify'); $('response').oninput=()=>$('responseOut').value=$('response').value;

const rand=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>v.toString(16).padStart(2,'0')).join('');
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
$('connectForm').onsubmit=async e=>{e.preventDefault();try{client=$('clientId').value.trim();if(!/^[a-f0-9]{32}$/i.test(client))throw Error('Enter the 32-character public client ID.');if(!crypto.subtle)throw Error('Spotify connection requires HTTPS or localhost.');const verifier=rand(48),state=rand(24);for(const [k,v] of Object.entries({client,verifier,state,redirect}))store.set(k,v);const challenge=b64(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier)));location.assign('https://accounts.spotify.com/authorize?'+new URLSearchParams({client_id:client,response_type:'code',redirect_uri:redirect,state,scope:'user-read-currently-playing',code_challenge_method:'S256',code_challenge:challenge}));}catch(e){status(e.message);}};
async function exchange(params,run){ const r=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({...params,client_id:client})}); const j=await r.json(); if(!r.ok||!j.access_token) throw Error(j.error_description||j.error||'Authorization failed'); if(run!==epoch) return false; token=j.access_token; refresh=j.refresh_token||refresh; expires=Date.now()+Number(j.expires_in)*1000;if(refresh)store.set('refresh',refresh); return true; }
function disconnect(msg='Disconnected.'){ epoch++; inFlight=false; clearTimeout(timer); token=refresh=null; expires=0;paletteTicket++;artURL=null;spotifyTrack=null;spotifyUpdated=0;spotifyClock.clear();spotifyMissing=0;artState='none';setArtPalette(null); for(const k of ['verifier','state','redirect','refresh'])store.del(k); $('disconnect').hidden=true; $('nowPlaying').hidden=true; $('connectForm').hidden=false;emitTrack();status(msg); }
$('disconnect').onclick=()=>disconnect();
function showSpotify(j){ const now=Date.now(),item=j?.item;if(!item?.external_urls?.spotify){if(spotifyTrack&&++spotifyMissing<2)return;spotifyTrack=null;paletteTicket++;artURL=null;artState='none';setArtPalette(null); $('nowPlaying').hidden=true; status('Connected. Play something in Spotify.'); emitTrack(); return; } spotifyMissing=0;spotifyUpdated=now;const previousSpotify=spotifyTrack;const id=item.id||item.uri||item.external_urls.spotify;const observation=spotifyClock.observe({key:'spotify:'+id,position:j.progress_ms,duration:item.duration_ms,playing:j.is_playing},Date.now());spotifyTrack={id,position:Number.isFinite(j.progress_ms)?j.progress_ms:null,duration:item.duration_ms||null,title:item.name||'Unknown track',artist:item.artists?.map(x=>x.name).join(', ')||item.show?.name||'',playing:!!j.is_playing,source:'spotify',art:item.album?.images?.[0]?.url||item.images?.[0]?.url||'',url:item.external_urls.spotify}; if(observation&&(input==='tab'||(input==='files'&&(index<0||audio.paused||audio.ended)))){if(input==='tab')resetMeters();announceTrack(observation.key,observation.reason,observation.position);}else if(!previousSpotify?.playing&&spotifyTrack.playing&&input==='tab'&&trackEvent?.key!=='spotify:'+id){resetMeters();announceTrack('spotify:'+id,'Spotify playback started',spotifyTrack.position);} $('nowArt').hidden=!spotifyTrack.art; if(spotifyTrack.art){ $('nowArt').src=spotifyTrack.art; derivePalette(spotifyTrack.art); } else { $('nowArt').removeAttribute('src'); paletteTicket++;artURL=null;artState='none';setArtPalette(null); } $('nowLink').href=spotifyTrack.url; $('nowTitle').textContent=spotifyTrack.title; $('nowArtist').textContent=spotifyTrack.artist; $('nowState').textContent=spotifyTrack.playing?'Playing on Spotify':'Paused on Spotify'; $('nowPlaying').hidden=false; $('disconnect').hidden=false; $('connectForm').hidden=true;status('Spotify connected.'); emitTrack(); }
async function poll(){ if(!token||inFlight) return; const run=epoch; inFlight=true; let delay=4000; try{ if(Date.now()+30000>expires){ if(!refresh) throw Error('Reconnect Spotify.'); if(!await exchange({grant_type:'refresh_token',refresh_token:refresh},run)) return; } const r=await fetch('https://api.spotify.com/v1/me/player/currently-playing',{headers:{Authorization:'Bearer '+token},cache:'no-store'}); if(run!==epoch) return; if(r.status===204){showSpotify(null);delay=spotifyTrack?2500:7000;} else if(r.status===429){ delay=Math.max(15000,(Number(r.headers.get('Retry-After'))||30)*1000); status('Spotify rate limit. Retrying.'); } else if(r.status===401){ expires=0; delay=3000; } else if(r.status===403){ disconnect('Spotify denied access. Check the app allowlist and account requirements.'); return; } else if(!r.ok) throw Error('Spotify HTTP '+r.status); else {const j=await r.json();if(run===epoch){showSpotify(j);delay=spotifyClock.pollDelay();}} } catch(e){ if(run!==epoch) return; if(/invalid.grant|Reconnect/i.test(e.message)){ disconnect(e.message); return; } status(e.message); delay=30000; } finally { if(run===epoch){ inFlight=false; clearTimeout(timer); if(token) timer=setTimeout(poll, document.hidden?Math.max(delay,60000):delay); } } }
async function callback(){ const q=new URLSearchParams(location.search); if(!q.has('code')&&!q.has('error')) return; history.replaceState(null,'',location.pathname+location.hash); setMode('spotify'); window.dispatchEvent(new Event('openmusic')); const verifier=store.get('verifier'),state=store.get('state'),uri=store.get('redirect'); for(const k of ['verifier','state','redirect']) store.del(k); if(q.has('error')){ status('Authorization cancelled: '+q.get('error')); return; } if(!verifier || state!==q.get('state') || uri!==redirect){ status('Authorization state mismatch. Connect again.'); return; } try{ const run=epoch; if(await exchange({grant_type:'authorization_code',code:q.get('code'),redirect_uri:uri,code_verifier:verifier},run)){ $('disconnect').hidden=false; $('connectForm').hidden=true;poll(); } } catch(e){ status(e.message); } }
document.addEventListener('visibilitychange',()=>{ if(!document.hidden && token && !inFlight){ clearTimeout(timer); poll(); } });
setTimeout(async()=>{if(new URLSearchParams(location.search).has('code')||new URLSearchParams(location.search).has('error')){await callback();return;}const saved=store.get('refresh');if(saved&&client){refresh=saved;token='refresh-pending';expires=0;$('connectForm').hidden=true;$('disconnect').hidden=false;status('Restoring Spotify session…');poll();}else if(client){status('Client ID ready. Connect once to enable artwork.');}},0);
})();
