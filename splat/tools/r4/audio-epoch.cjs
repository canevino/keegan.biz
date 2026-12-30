/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Actual complete synthetic FFT worker + controller extracted ownership mocks. No audible native test.
const {execFileSync}=require('node:child_process'),{readFileSync}=require('node:fs'),{join}=require('node:path');
const root=execFileSync('git',['rev-parse','--show-toplevel'],{encoding:'utf8'}).trim();
const workerPaths=['splat/rhythm-worker.js','splat/review-next1-rhythm-worker.js'];
const controllerPaths=['splat/music.js','splat/review-next1-music.js'];
const workerBefore=workerPaths.map(path=>execFileSync('git',['show','a0b878834c0acc928015c233cf6f8fa0e2f5501a:'+path],{cwd:root,encoding:'utf8'}));
const workerAfter=workerPaths.map(path=>readFileSync(join(root,path),'utf8'));
const controllerAfter=controllerPaths.map(path=>readFileSync(join(root,path),'utf8'));
function worker(s){let out=[],created=0;const musical={createGridTracker(){const id=++created;return {prior:null,update(){return {id}}}},grid(){return {}},layers(){return []}};const f=new Function('importScripts','SplatMusicalEvents','SplatMusicStructure','SplatMusicalContext','postMessage','performance','let onmessage;\n'+s+'\nreturn onmessage;')(()=>{},musical,{analyze(){return {}}},{analyze(){return {}}},m=>out.push(m),{now:()=>0});return {send:m=>{f({data:m});return out.pop()}}}
const tone=rate=>Float32Array.from({length:4096},(_,j)=>Math.sin(2*Math.PI*1000*j/rate)),silent=()=>new Float32Array(4096),pow=r=>r.rows.reduce((n,x)=>n+x.power.reduce((a,b)=>a+b,0),0);let n=0;const A=(ok,msg)=>{if(!ok)throw Error(msg);n++};
for(let i=0;i<2;i++){let original=worker(workerBefore[i]),fixed=worker(workerAfter[i]),m={generation:7,epoch:1,rate:48000,start:0,requestId:12};for(const w of [original,fixed])w.send({...m,pcm:tone(48000)});let q={...m,epoch:2,start:4096/48000,requestId:13,pcm:silent()},a=original.send(q),b=fixed.send(q);A(a.rows.length===4&&pow(a)>0,'old residual');A(b.rows.length===1&&pow(b)===0&&b.requestId===13&&b.epoch===2,'fresh epoch');let c=fixed.send({...q,start:8192/48000,requestId:14,pcm:silent()});A(c.rows.length===4&&pow(c)===0,'same epoch');let d=fixed.send({...q,start:12288/48000,generation:8,requestId:15,pcm:silent()});A(d.rows.length===1&&d.generation===8&&d.requestId===15,'generation');let e=fixed.send({...q,generation:8,start:16384/48000,rate:44100,requestId:16,pcm:silent()});A(e.rows.length===1,'rate');let f=fixed.send({...q,generation:8,start:1,rate:44100,requestId:17,pcm:silent()});A(f.rows.length===1,'gap');let g=fixed.send({generation:8,epoch:2,requestId:21,rows:[{t:1}]});let h=fixed.send({generation:8,epoch:3,requestId:22,rows:[{t:2}]});A(g.type==='grid'&&g.epoch===2&&g.requestId===21,'grid identity');A(h.model.id!==g.model.id&&h.epoch===3&&h.requestId===22,'grid epoch reset');}
function controller(s){
 const decl=s.slice(s.indexOf('let eventRows='),s.indexOf('const modelClient='));
 const ensure=s.slice(s.indexOf('function ensureRhythmWorker'),s.indexOf('function analysisPosition'));
 const relay=s.slice(s.indexOf('function relayPCM'),s.indexOf('function offlineAt'));
 const setup=`let now=100,analysisGeneration=7,workletEpoch=1,input='tab',trackMap=null,mediaWaiting=false,localPCMOffset=null;let audio={paused:false,seeking:false,ended:false,playbackRate:1,currentTime:0},ctx={currentTime:0};let workletSelected=true,workletRecovery=0,workletLastSerial=-1,workletPacket=null,workletTime=0;let events=[],workers=[],ingested=[],nativeCount=0,failNext=false;const performance={now:()=>now},worklet={port:{postMessage:m=>events.push(m)}};class Worker{constructor(){this.messages=[];this.terminated=false;workers.push(this)}postMessage(m){if(failNext){failNext=false;throw Error('mock post fail')}this.messages.push(m)}terminate(){this.terminated=true}};let cachedEventTime=0,grooveCacheTime=0,liveStructureEvents=[],liveCuts=[],liveContext=[],motifMemory=[],motifSerial=0,liveSegments=[],lookaheadSeconds=0;const contextAnalysis={mergeEvents:x=>x},analysisPosition=()=>0,eventPosition=()=>0,refreshModelPresence=()=>{};const collectNative=p=>nativeCount++,ingestSpectral=r=>ingested.push(...r);let transient=[0,0,0],bufferStatus='idle',sectionState={serial:0};`;
 const api=`return {pcm(over={}){relayPCM({generation:analysisGeneration,epoch:workletEpoch,pcm:new Float32Array(4096),start:0,rate:48000,...over});},ack(wIndex,msgIndex,over={}){let w=workers[wIndex],m=w.messages[msgIndex];w.onmessage({data:{type:'spectral',generation:m.generation,epoch:m.epoch,requestId:m.requestId,pcm:new Float32Array(4096),rows:[{t:msgIndex}],ms:1,...over}})},gridAck(wIndex,msgIndex,over={}){let w=workers[wIndex],m=w.messages[msgIndex];w.onmessage({data:{type:'grid',generation:m.generation,epoch:m.epoch,requestId:m.requestId,ms:1,...over}})},grid(t){workletSelected=true;eventRows=Array.from({length:231},(_,i)=>({t:i/10}));updateEventMap(t,true);},reset(newGen=false){if(newGen)analysisGeneration++;resetWorklet()},mode(v){input=v},audio(v){Object.assign(audio,v)},track(v){trackMap=v},waiting(v){mediaWaiting=v},fail(){failNext=true},time(v){now=v},watch(){checkSpectralWorker(now)},info(){return {spectralPending,ids:[...spectralRequests],gridRequestId,busy:rhythmBusy,epoch:workletEpoch,gen:analysisGeneration,workerCount:workers.length,workerMessages:workers.map(w=>w.messages.map(m=>({requestId:m.requestId,type:m.type??(m.rows?'grid':'pcm'),generation:m.generation,epoch:m.epoch}))),terminated:workers.map(w=>w.terminated),recycles:events.filter(m=>m.type==='recycle').length,resets:events.filter(m=>m.type==='reset').length,ingested:ingested.length,progress:spectralProgress,retry:spectralRetryAt,nativeCount}}};`;
 return new Function(setup+decl+ensure+relay+api)();
}
let count=0;const assert=(ok,label)=>{if(!ok)throw Error(label);count++};
for(const s of controllerAfter){let h=controller(s);h.pcm();h.pcm();let p=h.info();assert(p.spectralPending===2&&p.ids.join()==='1,2','two pending');
 h.ack(0,0);p=h.info();assert(p.spectralPending===1&&p.recycles===1&&p.ingested===1,'valid ack');
 h.ack(0,0);p=h.info();assert(p.spectralPending===1&&p.recycles===1&&p.ingested===1,'duplicate rejected');
 h.ack(0,1,{epoch:0});h.ack(0,1,{generation:6});h.ack(0,1,{requestId:999});h.ack(0,1,{pcm:null});p=h.info();assert(p.spectralPending===1&&p.recycles===1&&p.ingested===1,'wrong identity/malformed remain pending');
 h.reset();p=h.info();assert(p.spectralPending===0&&p.ids.length===0&&p.epoch===2&&p.gen===7&&p.terminated[0]&&p.resets===1,'same gen reset');
 h.pcm();p=h.info();assert(p.ids[0]===3&&p.workerCount===2,'monotonic after reset');
 h.ack(0,1);p=h.info();assert(p.spectralPending===1&&p.recycles===1,'retired worker ignored');
 h.ack(1,0);p=h.info();assert(p.spectralPending===0&&p.recycles===2&&p.ingested===2,'new valid');
 h.pcm({epoch:undefined});h.pcm({generation:6});p=h.info();assert(p.workerMessages[1].length===1&&p.recycles===2,'missing/stale input no retag/recycle');
 h.grid(30);p=h.info();assert(p.busy&&p.gridRequestId===4,'grid request identity');
 h.gridAck(1,1);p=h.info();assert(!p.busy&&p.gridRequestId===null,'grid current cleared');
 h.grid(34);p=h.info();assert(p.busy&&p.gridRequestId===5,'new grid');
 h.gridAck(1,1);h.gridAck(1,2,{epoch:1});p=h.info();assert(p.busy&&p.gridRequestId===5,'stale/duplicate grid does not clear busy');
 h.gridAck(1,2);assert(!h.info().busy,'grid completion');
 h.mode('files');h.audio({seeking:true});h.pcm();p=h.info();assert(p.recycles===3&&p.spectralPending===0,'seek PCM recycled current epoch without send');
 h.audio({seeking:false,playbackRate:1.25});h.pcm();assert(h.info().recycles===4,'rate PCM blocked');
 h.audio({playbackRate:1});h.track({});h.pcm();assert(h.info().recycles===5,'offline track map blocked');
 h.track(null);h.mode('tab');h.audio({paused:true});h.reset(true);h.pcm();p=h.info();assert(p.gen===8&&p.epoch===3&&p.workerCount===3&&p.spectralPending===1,'capture generation reset/new capture independent of local paused');
 h.ack(1,2);p=h.info();assert(p.spectralPending===1&&p.recycles===5,'old transition callback');
 h.time(4000);h.watch();p=h.info();assert(p.spectralPending===0&&p.ids.length===0&&p.epoch===4&&p.retry===6000&&p.terminated[2],'watchdog clears');
 h.pcm();assert(h.info().recycles===6&&h.info().workerCount===3,'backoff current buffer return');
 h.time(6100);h.fail();h.pcm();p=h.info();assert(p.spectralPending===0&&p.ids.length===0&&p.epoch===5&&p.retry===8100&&p.terminated[3]&&p.recycles===7,'post failure recycles and resets');}

if(n!==16||count!==44)throw Error('missing controls');console.log({worker:n,controller:count,native:'HOLD'});
