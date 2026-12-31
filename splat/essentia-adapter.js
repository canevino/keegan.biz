/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis.
 * Modified 2026-12-08 (V79). SPDX-License-Identifier: AGPL-3.0-only
 * See LICENSE.txt and source.html. No warranty. */
/* Original integration adapter, not a replacement implementation of Essentia algorithms. */
(function(root){'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(v)?v:a));
const norm=a=>{const n=a.reduce((s,x)=>s+Math.max(0,x),0)||1;return a.map(x=>Math.max(0,x)/n)};
function create(WASM,Essentia){
 const keyEstimate=root.SplatMIR?.keyEstimate||(typeof module!=='undefined'?require('./mir.js').keyEstimate:null);
 const api=new Essentia(WASM), state={chroma:Array(12).fill(0),count:0};
 function analyze(mag,rate){
  const maxHz=Math.min(10000,rate*.48), size=mag.length*2; // supplied half spectrum excludes Nyquist
  const input=new Float32Array(mag.length+1);input.set(mag);let peak=0;for(let i=1;i<input.length;i++)peak=Math.max(peak,input[i]);
  // Analyser dB conversion floors live digital silence at 1e-6 magnitude.
  if(peak<=1.00001e-6)return null;
  const allocated=[];const own=v=>{if(v&&typeof v.delete==='function')allocated.push(v);return v;};
  const take=o=>{for(const v of Object.values(o))own(v);return o;};
  const arr=v=>v?.size()>0?Array.from(api.vectorToArray(v),x=>Number.isFinite(x)?x:0):[];
  try{
   const v=own(api.arrayToVector(input));
   const m=take(api.MFCC(v,2,maxHz,input.length,0,'dbamp',40,'unit_sum',24,13,rate));
   const g=take(api.GFCC(v,2,maxHz,input.length,'dbamp',40,24,13,rate));
   const c=take(api.SpectralContrast(v,size,maxHz,40,.4,6,rate));
   const p=take(api.SpectralPeaks(v,Math.max(1e-8,peak*.018),Math.min(5000,maxHz),80,45,'frequency',rate));
   let chroma=null,key=null,dissonance=0,inharmonicity=0;
   if(p.frequencies.size()>0){
    const h=take(api.HPCP(p.frequencies,p.magnitudes,true,500,0,Math.min(5000,maxHz),false,40,false,'unitSum',440,rate,12));
    const a=arr(h.hpcp); // Essentia indexes A first; visual engine indexes C first.
    if(a.length===12&&a.some(x=>x>0)){chroma=norm(Array.from({length:12},(_,i)=>a[(i+3)%12]));const alpha=state.count===0?1:.085;state.count++;state.chroma=state.chroma.map((x,i)=>x+(a[i]-x)*alpha);if(state.count>=8&&keyEstimate){const k=api.Key(own(api.arrayToVector(state.chroma)),4,12,'krumhansl');const pitch={'C':0,'C#':1,'Db':1,'D':2,'D#':3,'Eb':3,'E':4,'F':5,'F#':6,'Gb':6,'G':7,'G#':8,'Ab':8,'A':9,'A#':10,'Bb':10,'B':11}[k.key];const ref=keyEstimate(norm(Array.from({length:12},(_,i)=>state.chroma[(i+3)%12])));/* Vendored Key relative-strength varies with absolute transposition; no confidence from it. The existing pitch-class matcher supplies an independent agreement/margin gate. */if(pitch!==undefined&&ref?.tonic===pitch&&ref.mode===k.scale)key={tonic:pitch,mode:k.scale,confidence:Math.min(clamp(k.strength),clamp(ref.confidence))};}}
    if(p.frequencies.size()>1){dissonance=clamp(api.Dissonance(p.frequencies,p.magnitudes).dissonance);inharmonicity=clamp(api.Inharmonicity(p.frequencies,p.magnitudes).inharmonicity);}
   }
   return {chroma,key,mfcc:arr(m.mfcc).slice(1,9).map(x=>clamp(x/100,-3,3)),gfcc:arr(g.gfcc).slice(1,9).map(x=>clamp(x/100,-3,3)),contrast:arr(c.spectralContrast).map(x=>clamp(-x)),dissonance,inharmonicity,peaks:p.frequencies.size(),version:api.version};
  }finally{for(let i=allocated.length-1;i>=0;i--)allocated[i].delete();}
 }
 return {analyze,reset(){state.chroma.fill(0);state.count=0;},version:api.version};
}
function fuse(base,native){if(!native)return base;const mix=(a,b,w)=>a.map((x,i)=>x*(1-w)+(b[i]??x)*w);return {...base,chroma:native.chroma?.length===12?norm(mix(base.chroma,native.chroma,.45)):base.chroma,mfcc:native.mfcc?.length===8?mix(base.mfcc,native.gfcc?.length===8?mix(native.mfcc,native.gfcc,.25):native.mfcc,.30):base.mfcc,contrast:native.contrast?.length===6?mix(base.contrast,native.contrast,.35):base.contrast,essentia:native};}
root.SplatEssentia={create,fuse};if(typeof module!=='undefined')module.exports=root.SplatEssentia;
})(globalThis);
