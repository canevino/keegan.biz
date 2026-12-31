/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis.
 * Modified 2026-12-08 (V79). SPDX-License-Identifier: AGPL-3.0-only
 * See LICENSE.txt and source.html. No warranty. */
/* Dedicated synchronous WebAssembly worker. Nothing is connected to audio output. */
let engine=null, failure=null, generation=-1;
try{
 // The pinned embedded-WASM build expects a CommonJS-style exports object.
 self.exports={};
 importScripts('vendor/essentia/essentia-wasm.umd.js?v=84.10','vendor/essentia/essentia.js-core.umd.js?v=84.10','mir.js?v=solstice33','essentia-adapter.js?v=solstice29');
 engine=SplatEssentia.create(self.exports.EssentiaWASM,self.Essentia);
 postMessage({type:'ready',version:engine.version});
}catch(e){failure=String(e);postMessage({type:'unavailable',error:failure});}
onmessage=e=>{const m=e.data;if(m.type!=='analyze')return;try{if(!engine)throw Error(failure||'Essentia unavailable');if(generation!==m.generation){generation=m.generation;engine.reset();}const start=performance.now(),result=engine.analyze(m.mag,m.rate);postMessage({type:'result',generation:m.generation,audioTime:m.audioTime,result,ms:performance.now()-start});}catch(e){postMessage({type:'error',generation:m.generation,error:String(e)});}};
