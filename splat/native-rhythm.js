/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
(function(root){'use strict';
const median=a=>{const b=a.slice().sort((x,y)=>x-y);return b[Math.floor(b.length/2)]||0;};
function analyze(api,pcm,rate,start=0){
 const target=44100, len=Math.floor(pcm.length*target/rate);if(len<target*8||len>target*32)return null;
 const x=new Float32Array(len);let power=0;for(let i=0;i<len;i++){const p=i*rate/target,j=Math.floor(p),f=p-j;x[i]=(pcm[j]||0)*(1-f)+(pcm[j+1]||0)*f;power+=x[i]*x[i];}if(power/len<1e-7)return null;
 let v,r;try{v=api.arrayToVector(x);r=api.RhythmExtractor2013(v,208,'multifeature',55);const ticks=Array.from(api.vectorToArray(r.ticks),t=>start+t).filter(Number.isFinite);const gaps=ticks.slice(1).map((t,i)=>t-ticks[i]).filter(d=>d>.27&&d<1.2);if(gaps.length<8)return null;const period=median(gaps),dev=median(gaps.map(g=>Math.abs(g-period)));const confidence=Math.max(0,Math.min(.95,(r.confidence||0)/5.32))*(1-Math.min(.6,dev/period*3));if(confidence<.40)return null;return {start,end:start+pcm.length/rate,origin:ticks[0],period,bpm:60/period,confidence,coverage:Math.min(1,ticks.length*period/(pcm.length/rate)),fit:1-dev/period,meter:0,meterConfidence:0,downbeat:ticks[0],native:true,ticks,anchors:[],nativeConfidence:r.confidence};}finally{if(r)for(const a of Object.values(r))a?.delete?.();v?.delete?.();}
}
root.SplatNativeRhythm={analyze};if(typeof module!=='undefined')module.exports=root.SplatNativeRhythm;
})(globalThis);
