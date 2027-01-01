/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Isolated upload resampling/downmix and output clock regression. No native audio or renderer.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.resolve(process.argv[2]||path.join(__dirname,'..'));
const baseline=process.argv[3]&&path.resolve(process.argv[3]);
async function trial(root,rate,kind){
 const source=fs.readFileSync(path.join(root,'music.js'),'utf8').split(/\r?\n/).find(l=>l.startsWith('async function analyzeFile('));assert(source);
 const n=rate,left=Float32Array.from({length:n},(_,i)=>kind==='dc'?.25:kind==='silence'?0:.4*Math.sin(2*Math.PI*440*i/rate));
 const channels=kind==='mono'?[left]:[left,Float32Array.from(left,x=>kind==='opposite'?-x:kind==='partial'?-x*.95:kind==='oneSilent'?0:x)];let captured;
 const context={orderedMotifs:false,tonalEvidence:false,captureEpoch:1,analyzedFiles:new Map(),$:()=>({checked:false}),ctx:{decodeAudioData:async()=>({sampleRate:rate,duration:1,length:n,numberOfChannels:channels.length,getChannelData:i=>channels[i]})},analysisWorker:null,analysisCancel:null,setTimeout,clearTimeout,Worker:class{terminate(){}postMessage(m){captured=m.samples;assert.equal(m.rate,24000);queueMicrotask(()=>this.onmessage({data:{ok:true}}));}}};
 vm.createContext(context);vm.runInContext(source,context);await context.analyzeFile({arrayBuffer:async()=>new ArrayBuffer(0)},1);assert.equal(captured.length,24000);assert(captured.every(Number.isFinite));return {rate,kind,rms:Math.sqrt(captured.reduce((a,x)=>a+x*x,0)/captured.length),zeroSamples:captured.filter(x=>x===0).length,samples:captured};
}
function clock(root){const T=require(path.join(root,'audio-timeline.js')),C=T.createOutputClock(),id={},short=[],long=[],recovered=[];let previous=-1,regressions=0;
 for(let i=0;i<2400;i++){const t=i/120,c=5+t,lag=.075+t*.0015,wall=100000+t*1000,missing=t>=4&&t<4.5||t>=10&&t<12.5,stamp=missing?null:{contextTime:c-lag,performanceTime:wall};const value=C.update(c,stamp,wall,.01,.01,id);if(value<previous-1e-7)regressions++;assert(value<=c+1e-8);previous=value;const error=Math.abs(value-(c-lag))*1000;if(t>=4&&t<4.5)short.push(error);if(t>=11&&t<12.5)long.push(error);if(t>=13&&t<14)recovered.push(error);}
 const pause=C.update(25,null,121000,.01,.01,id);assert.equal(C.update(25,null,125000,.01,.01,id),pause);assert.equal(C.update(1,{contextTime:.8,performanceTime:126000},126000,.01,.01,{}),.8);C.reset();assert(Math.abs(C.update(2,null,127000,.01,.02,id)-1.97)<1e-9);return {regressions,shortMaxMs:Math.max(...short),longMaxMs:Math.max(...long),recoveredMaxMs:Math.max(...recovered)};
}
(async()=>{const rows=[];for(const rate of [8000,16000,24000,44100,48000,96000])for(const kind of ['mono','same','opposite','partial','oneSilent','dc','silence']){const a=await trial(root,rate,kind);if(kind==='silence')assert.equal(a.rms,0);else if(kind==='dc'){assert(Math.abs(a.rms-.25)<1e-7);assert.equal(a.zeroSamples,0);}else if(kind==='oneSilent')assert(a.rms>.13&&a.rms<.15);else assert(a.rms>.26&&a.rms<.30);const {samples,...report}=a;rows.push(report);}
 const after=clock(root);assert.equal(after.regressions,0);assert(after.shortMaxMs<2);assert(after.longMaxMs<4);assert(after.recoveredMaxMs<2);
 if(baseline){const b=await trial(baseline,48000,'opposite'),c=await trial(baseline,16000,'same');assert.equal(b.rms,0);assert(c.zeroSamples>=8000);const same=await trial(root,48000,'same'),old=await trial(baseline,48000,'same');assert.deepEqual(Array.from(same.samples),Array.from(old.samples));console.log('baseline',JSON.stringify({oppositeRms:b.rms,lowRateZeroSamples:c.zeroSamples,clock:clock(baseline)}));}
 console.log('candidate resampling',JSON.stringify(rows));console.log('candidate clock',JSON.stringify(after));console.log('PASS 42 upload cases, clock outage/pause/reset, normal 48 kHz parity when baseline supplied');})().catch(e=>{console.error(e);process.exitCode=1;});
