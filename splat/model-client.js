/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
(function(root){'use strict';
class ModelClient {
 constructor(url){this.url=url;this.worker=null;this.busy=false;this.status='waiting';this.seq=0;this.pending=null;}
 cancel(){this.seq++;const pending=this.pending;this.pending=null;this.worker?.terminate();this.worker=null;this.busy=false;pending?.();this.status='waiting';}
 run(pcm,rate,start,options={},timeout=45000){
  if(this.busy)return Promise.resolve(null);let w;try{w=this.worker||(this.worker=new Worker(this.url));}catch(e){this.status='unavailable: '+e.message;return Promise.resolve(null);}
  this.busy=true;this.status='analyzing';const generation=++this.seq;
  return new Promise(resolve=>{let timer,settled=false;
   const finish=(r,status,retire=false)=>{if(settled)return;settled=true;clearTimeout(timer);if(generation!==this.seq||this.worker!==w){resolve(null);return;}
    w.onmessage=w.onerror=w.onmessageerror=null;if(retire){w.terminate();this.worker=null;}this.pending=null;this.busy=false;this.status=status;resolve(r);};
   this.pending=()=>finish(null,'waiting');timer=setTimeout(()=>finish(null,'timed out; signal analysis retained',true),timeout);
   w.onerror=e=>finish(null,'unavailable: '+(e.message||'worker error'),true);
   w.onmessageerror=()=>finish(null,'unavailable: invalid worker message',true);
   w.onmessage=e=>{const m=e.data;if(!m||m.generation!==generation)return;if(m.type==='result'&&m.result&&typeof m.result==='object'){const r=m.result,ok=!!r.active?.length&&['tempo','instruments','voice','moods','tags','embedding'].some(k=>r[k]?.length>0);finish(r,ok?'active':'unavailable: '+(Object.values(r.errors||{})[0]||'no model output'));}else finish(null,'unavailable: '+(m.error||'invalid result'),true);};
   try{w.postMessage({pcm,rate,start,options,generation},[pcm.buffer]);}catch(e){finish(null,'unavailable: '+e.message,true);}
  });
 }
}
root.SplatModelClient=ModelClient;
})(globalThis);
