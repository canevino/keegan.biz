/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Actual source handlers with mock permissions, media and audio graph; no real playback.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..')),baseline=process.argv.includes('--baseline');
const read=(root,f)=>fs.readFileSync(path.join(root,f),'utf8');
function target(){const handlers={};return {addEventListener(k,f){(handlers[k]??=[]).push(f);},dispatchEvent(e){for(const f of handlers[e.type]||[])f(e);},emit(k,e={}){this.dispatchEvent({type:k,...e});}};}
function runtime(root,{failWorklet=false}={}){
 let now=100000,stamp=null,timer=0;const nodes=[],workers=[],timers=new Map(),logs=[];
 const el=()=>Object.assign(target(),{style:{setProperty(){}},classList:{toggle(){},add(){},remove(){}},dataset:{},options:[],children:[],value:'0',checked:false,hidden:true,disabled:false,paused:true,ended:false,seeking:false,currentTime:0,currentSrc:'fixture.wav',playbackRate:1,readyState:4,querySelectorAll:()=>[],querySelector:()=>el(),setAttribute(){},removeAttribute(){},replaceChildren(){},append(){},add(o){this.options.push(o);},pause(){this.paused=true;},load(){this.ended=false;},async play(){this.paused=false;this.ended=false;this.emit('play');}});
 const els=new Map(),$=id=>{if(!els.has(id))els.set(id,el());return els.get(id);};
 $('react').checked=true;$('response').value='100';$('bufferDuration').value='90';$('syncOffset').value='0';
 const document=Object.assign(target(),{getElementById:$,querySelectorAll:()=>[],querySelector:()=>el(),createElement:el,hidden:false});
 function node(kind){const n={kind,connections:new Set(),gain:{value:1},delayTime:{value:0},connect(dest){this.connections.add(dest);return dest;},disconnect(dest){if(dest)this.connections.delete(dest);else this.connections.clear();}};nodes.push(n);return n;}
 class AudioContext{constructor(){this.state='running';this.destination=node('destination');this.currentTime=5;this.sampleRate=48000;this.baseLatency=.01;this.outputLatency=.01;this.audioWorklet={addModule:async()=>{}};}getOutputTimestamp(){return stamp;}createAnalyser(){return {...node('analyser'),frequencyBinCount:4096,getFloatFrequencyData:a=>a.fill(-80),getFloatTimeDomainData:a=>a.fill(0)};}createGain(){return node('gain');}createDelay(){return node('delay');}createMediaStreamSource(){return node('stream');}createMediaElementSource(){return node('media');}decodeAudioData(){return Promise.resolve({duration:.01,sampleRate:24000,numberOfChannels:1,length:240,getChannelData:()=>new Float32Array(240)});}resume(){this.state='running';return Promise.resolve();}close(){this.state='closed';return Promise.resolve();}}
 class AudioWorkletNode{constructor(){Object.assign(this,node('worklet'));this.messages=[];this.port={postMessage:m=>this.messages.push(m),onmessage:null};if(failWorklet)this.connect=()=>{throw Error('injected worklet connection failure');};}}
 class Worker{constructor(url){this.url=url;this.sent=[];this.terminated=false;workers.push(this);}postMessage(m){if(this.terminated)throw Error('dead worker');this.sent.push(m);if(this.url.startsWith('track-analysis.js'))queueMicrotask(()=>this.onmessage?.({data:{boundaries:[],eventMap:{models:[]}}}));}terminate(){this.terminated=true;}}
 const sandbox={document,AudioContext,AudioWorkletNode,Worker,URL,URLSearchParams,AbortController,structuredClone,TextEncoder,TextDecoder,performance:{now:()=>now},console:{log(){},warn(...x){logs.push(x);},error(...x){logs.push(x);}},Event:class{constructor(type){this.type=type;}},CustomEvent:class{constructor(type,o){this.type=type;this.detail=o?.detail;}},setInterval:()=>++timer,clearInterval(){},setTimeout:(fn,ms)=>{timers.set(++timer,{fn,ms});return timer;},clearTimeout:id=>timers.delete(id),navigator:{mediaDevices:{}}};Object.assign(sandbox,target());sandbox.window=sandbox;const c=vm.createContext(sandbox);const run=s=>vm.runInContext(s,c);
 for(const f of ['mir.js','structure.js','essentia-adapter.js','audio-timeline.js','musical-events.js','music-structure.js','musical-context.js','audible-grid.js','model-client.js','model-timeline.js'])run(read(root,f));
 if(!baseline)run(read(root,'device-audio.js'));
 // Observation/control hooks are added only in this VM, never to production source.
 run(read(root,'music.js').replace(/\}\)\(\);\s*$/,`globalThis.audioProbe={ensureContext,connectElement,connectStream,stopStream,resetMeters,recoverAnalysis,recoverRhythmWorker,ensureRhythmWorker,outputFeatures,eventPosition,musicalGroove,suspendMedia,resumeMedia,submitDeep,analyze,ticket:()=>++captureEpoch,
 seedQueue:f=>{files=f;index=0;input="files";audio.paused=false;audio.ended=false;},state:()=>({index,captureEpoch,inputStream,bufferStatus,ctx,mediaElementSource,streamSource,monitorGain,delayNode,lookaheadSeconds,input,worklet,workletPacket,analysisGeneration,epoch:typeof workletEpoch==='undefined'?null:workletEpoch,analysisRetryAt,eventRows:eventRows.length,eventModels:eventModels.length,timeline:timeline.frames.length,spectralPending,rhythmWorker,deepWorker,deepStatus,sourceState}),
 seedMap:m=>{resetMeters();trackMap=m;input='files';mediaWaiting=false;sourceState='local';audio.paused=false;audio.ended=false;localTrackKey='fixture';announceTrack(localTrackKey,'fixture');},frame:f=>timeline.push(f),retryAt:t=>analysisRetryAt=t,
 seedHistory:()=>{bufferStatus='playing';sourceState=input;timeline.push({t:0,bands:[.4,.3,.2,0],rhythm:[.4,0,0,0],section:{silence:false},evidence:[{t:0,strength:.8}]});eventRows=[{t:0,accent:[.4,0,0]}];eventModels=[{start:0,end:10,bpm:120,origin:0,period:.5,confidence:.8}];}};})();`));
 return {sandbox,p:sandbox.audioProbe,m:sandbox.roomMusic,$,nodes,workers,logs,clock:(context,media,wall,s)=>{now=wall;stamp=s;sandbox.audioProbe.state().ctx.currentTime=context;$('audio').currentTime=media;},get now(){return now;}};
}
function stream(settings={}){const t={readyState:'live',enabled:true,muted:false,stops:0,getSettings:()=>settings,stop(){this.stops++;this.readyState='ended';}};return {t,getTracks:()=>[t],getAudioTracks:()=>[t],getVideoTracks:()=>[]};}
function paths(node,dest,seen=new Set()){if(!node||seen.has(node)||node.kind==='gain'&&node.gain.value===0)return 0;if(node===dest)return 1;return [...(node.connections||[])].reduce((n,x)=>n+paths(x,dest,new Set([...seen,node])),0);}
const safe={suppressLocalAudioPlayback:true,restrictOwnAudio:true};

const flush=async()=>{for(let i=0;i<80;i++)await Promise.resolve();};
function files(){return ['first.wav','second.wav'].map(name=>Object.assign(new Blob([new Uint8Array(480)]),{name,lastModified:0}));}
function prompt(r,label){let grant,deny;const pending=new Promise((a,b)=>{grant=a;deny=b;});r.sandbox.navigator.mediaDevices.getDisplayMedia=()=>pending;r.sandbox.navigator.mediaDevices.getUserMedia=()=>pending;const done=r.$({tab:'tabAudio',device:'deviceAudio',mic:'micAudio'}[label]).onclick();return {grant,deny,done};}
function end(r){r.$('audio').ended=true;r.$('audio').paused=true;r.$('audio').emit('ended');}
async function fresh(){const r=runtime(root);for(const id of ['tabAudio','deviceAudio','micAudio','audioFile'])r.$(id).disabled=true;await r.$('tabAudio').onclick();assert.equal(r.p.state().inputStream,null);r.m.rendererReady();assert.equal(r.$('tabAudio').disabled,false);await r.p.connectElement();r.p.seedQueue(files());r.$('bufferAudio').checked=true;r.$('bufferDuration').value='30';return r;}
(async()=>{
 for(const label of ['tab','device','mic']){
  let r=await fresh(),q=prompt(r,label);end(r);await flush();const s=stream(safe);q.grant(s);await q.done;await flush();
  if(baseline){assert.equal(s.t.stops,1);assert.equal(r.p.state().inputStream,null);console.log(label,'baseline race reproduced: granted stream stopped, index',r.p.state().index);continue;}
  assert.equal(r.p.state().inputStream,s);assert.equal(s.t.stops,0);assert.equal(r.p.state().index,0);end(r);await flush();assert.equal(r.p.state().inputStream,s);r.$('stopInput').onclick();assert.equal(s.t.stops,1);
  r=await fresh();q=prompt(r,label);end(r);await flush();q.deny(Object.assign(Error('denied'),{name:'NotAllowedError'}));await q.done;await flush();assert.equal(r.p.state().index,1);assert.equal(r.p.state().inputStream,null);assert.equal(r.$('audio').paused,false);assert.match(r.$('liveStatus').textContent,/denied|permission|allow/i);
  r=await fresh();q=prompt(r,label);end(r);r.$('stopInput').onclick();const late=stream(safe);q.grant(late);await q.done;await flush();assert.equal(late.t.stops,1);assert.equal(r.p.state().index,0);assert.equal(r.p.state().inputStream,null);
  r=await fresh();q=prompt(r,label);end(r);const newer=prompt(r,'mic');const stale=stream(safe);q.grant(stale);await q.done;assert.equal(stale.t.stops,1);const winner=stream(safe);newer.grant(winner);await newer.done;assert.equal(r.p.state().inputStream,winner);r.$('stopInput').onclick();
  r=await fresh();q=prompt(r,label);end(r);r.$('next').onclick();await flush();const superseded=stream(safe);q.grant(superseded);await q.done;assert.equal(superseded.t.stops,1);assert.equal(r.p.state().index,1);assert.equal(r.p.state().inputStream,null);
  r=await fresh();q=prompt(r,label);end(r);r.$('stopInput').onclick();q.deny(Object.assign(Error('denied'),{name:'NotAllowedError'}));await q.done;await flush();assert.equal(r.p.state().index,0);assert.match(r.$('liveStatus').textContent,/Capture stopped/);
  r=await fresh();q=prompt(r,label);end(r);const last=prompt(r,'device');last.deny(Object.assign(Error('denied'),{name:'NotAllowedError'}));await last.done;await flush();assert.equal(r.p.state().index,1);const oldGrant=stream(safe);q.grant(oldGrant);await q.done;assert.equal(oldGrant.t.stops,1);assert.equal(r.p.state().inputStream,null);assert.equal(r.p.state().index,1);
  console.log(label,'grant, denial, stop/late grant or denial, newer grant or denial, explicit next, stale ended PASS');
 }
 for(const [label,surface] of [['tab','monitor'],['device','browser']]){const r=await fresh(),q=prompt(r,label),wrong=stream(safe);const video={stops:0,getSettings:()=>({displaySurface:surface}),stop(){this.stops++}};wrong.getVideoTracks=()=>[video];wrong.getTracks=()=>[wrong.t,video];q.grant(wrong);await q.done;await flush();assert.equal(r.p.state().inputStream,null);assert.equal(wrong.t.stops,1);assert.equal(video.stops,1);}console.log('wrong tab/device display surface retires both tracks PASS');
 if(!baseline){
  for(const seconds of [15,30,60,90]){
   for(const settings of [{},{suppressLocalAudioPlayback:true},{suppressLocalAudioPlayback:false,restrictOwnAudio:true}]){
    const r=await fresh();r.$('bufferDuration').value=String(seconds);
    const q=prompt(r,'device'),st=stream(settings);q.grant(st);await q.done;
    const {ctx,delayNode,streamSource}=r.p.state();
    assert.equal(r.m.lookahead,seconds);
    assert.equal(r.m.analysis.capturePolicy.route,'replay');
    assert.equal(paths(streamSource,ctx.destination),0);
    const start=ctx.currentTime;
    r.clock(start+seconds-.5,0,100000+1000*(seconds-.5));r.p.analyze();
    await r.$('playBuffer').onclick();
    assert.equal(r.m.buffer.state,'filling');assert.equal(st.t.stops,0);
    r.clock(start+seconds+.5,0,100000+1000*(seconds+.5));r.p.analyze();
    assert.equal(r.m.buffer.state,'ready');assert.equal(r.m.source,'idle');
    assert.equal(paths(delayNode,ctx.destination),0);
    await r.$('playBuffer').onclick();
    assert.equal(st.t.stops,1);assert.equal(r.m.source,'device');
    assert.equal(paths(delayNode,ctx.destination),1);assert.equal(paths(streamSource,ctx.destination),0);
    assert(Math.abs(r.m.eventClock-(start+.5))<.1);
    r.clock(start+2*seconds+1,0,100000+1000*(2*seconds+1));r.p.analyze();
    assert.equal(r.m.buffer.state,'idle');assert.equal(r.p.state().timeline,0);
    assert.equal(paths(delayNode,ctx.destination),0);
   }
  }
  console.log('Device buffer: 12 unsupported sharing combinations, isolated replay and expiry PASS');
 }
 const r=await fresh();end(r);await flush();assert.equal(r.p.state().index,1);assert.equal(r.$('audio').paused,false);console.log('ordinary auto advance PASS');
 const b=await fresh();const s=stream(safe);await b.p.connectStream(s,'tab',b.p.ticket(),true);const old=b.p.state();b.p.seedHistory();assert.equal(old.lookaheadSeconds,30);assert.equal(paths(old.streamSource,old.ctx.destination),1);s.t.readyState='ended';s.t.onended();assert.equal(paths(old.streamSource,old.ctx.destination),0);assert.equal(b.p.state().timeline,0);console.log('ended source: simulated monitor disconnect and descriptor discard confirmed; physical tail not measured');
})().catch(e=>{console.error(e);process.exitCode=1;});
