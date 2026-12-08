/* Dedicated synchronous WebAssembly worker. Nothing is connected to audio output. */
let engine=null, failure=null, generation=-1;
try{
 // The published 0.1.3 embedded-WASM build expects a CommonJS-style exports object.
 self.exports={};
 importScripts('vendor/essentia/essentia-wasm.umd.js','vendor/essentia/essentia.js-core.umd.min.js','essentia-adapter.js?v=77');
 engine=SplatEssentia.create(self.exports.EssentiaWASM,self.Essentia);
 postMessage({type:'ready',version:engine.version});
}catch(e){failure=String(e);postMessage({type:'unavailable',error:failure});}
onmessage=e=>{const m=e.data;if(m.type!=='analyze')return;try{if(!engine)throw Error(failure||'Essentia unavailable');if(generation!==m.generation){generation=m.generation;engine.reset();}const start=performance.now(),result=engine.analyze(m.mag,m.rate);postMessage({type:'result',generation:m.generation,result,ms:performance.now()-start});}catch(e){postMessage({type:'error',generation:m.generation,error:String(e)});}};
