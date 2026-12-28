/* Splat visualizer: Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only. */
'use strict';
// Used only by the Advanced geometry workers. A slow but active transfer may
// continue; a stalled or exhausted transfer must fail. No asset is substituted.
function createGeometryDownload({
 fetchAsset=fetch, tell=postMessage, idleMs=45000, hardMs=900000,
 now=()=>performance.now(), setTimer=setTimeout, clearTimer=clearTimeout,
 sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
}={}){
 return async function download(f) {
  const spec=typeof f==='string'?{file:f}:f;
  const file=spec.file, deadline=now()+hardMs;
  let last;
  for(let attempt=0;attempt<3 && now()<deadline;attempt++){
   const controller=new AbortController(); let idleTimer, hardTimer, loaded=0, lastNotice=-Infinity;
   const abort=reason=>controller.abort(new Error(reason));
   const armIdle=()=>{clearTimer(idleTimer);idleTimer=setTimer(()=>abort('Geometry transfer stalled'),idleMs);};
   const remaining=deadline-now();
   hardTimer=setTimer(()=>abort('Geometry transfer exceeded time limit'),Math.max(1,remaining));
   armIdle();
   try {
    const response=await fetchAsset(file,{...(attempt?{cache:'reload'}:{}),signal:controller.signal});
    if(!response.ok)throw Error('HTTP '+response.status);
    if(!response.body)throw Error('Missing geometry response body');
    armIdle();
    const tracked=response.body.pipeThrough(new TransformStream({
     transform(chunk,output){
      if(chunk.byteLength){
       loaded+=chunk.byteLength;
       if(spec.roomABVerified&&loaded>spec.bytes)throw Error('Compressed byte count mismatch');
       armIdle();
       if(now()-lastNotice>=1000){
        lastNotice=now();tell({type:'download',loaded,attempt:attempt+1});
       }
      }
      output.enqueue(chunk);
     },
     flush(){
      clearTimer(idleTimer);
      if(loaded>0)tell({type:'download',loaded,attempt:attempt+1});
     }
    }));
    let stream=tracked;
    if(spec.roomABVerified){
     const raw=await new Response(tracked).arrayBuffer();
     if(raw.byteLength!==spec.bytes)throw Error('Compressed byte count mismatch');
     const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),x=>x.toString(16).padStart(2,'0')).join('');
     if(actual!==spec.sha256)throw Error('Compressed SHA mismatch');
     stream=new Blob([raw]).stream();
    }
    const decoded=new Uint8Array(await new Response(stream.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    if(controller.signal.aborted)throw controller.signal.reason;
    return decoded;
   }catch(error){
    last=controller.signal.aborted?controller.signal.reason:error;
    if(!controller.signal.aborted)controller.abort();
   }finally{
    clearTimer(idleTimer);clearTimer(hardTimer);
   }
   if(attempt<2&&now()<deadline)await sleep(Math.min(250*(attempt+1),Math.max(0,deadline-now())));
  }
  throw Error('Scene asset '+file+': '+(last?.message||'Geometry transfer exceeded time limit'));
 };
}
