/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
(function(root){'use strict';
class ModelClient {
 constructor(url){this.url=url;this.worker=null;this.busy=false;this.status='waiting';this.seq=0;this.pending=null;}
 cancel(){this.seq++;if(this.worker)this.worker.terminate();this.worker=null;this.busy=false;if(this.pending)this.pending(null);this.pending=null;this.status='waiting';}
 run(pcm,rate,start,options={},timeout=45000){if(this.busy)return Promise.resolve(null);let w;try{w=this.worker||(this.worker=new Worker(this.url));}catch(e){this.status='unavailable: '+e.message;return Promise.resolve(null);}this.busy=true;this.status='analyzing';const generation=++this.seq;return new Promise(resolve=>{let timer;const finish=(r,status)=>{clearTimeout(timer);if(generation!==this.seq){resolve(null);return;}this.pending=null;this.busy=false;this.status=status;resolve(r);};this.pending=()=>{clearTimeout(timer);resolve(null);};timer=setTimeout(()=>{w.terminate();this.worker=null;finish(null,'timed out; signal analysis retained');},timeout);w.onerror=e=>{w.terminate();this.worker=null;finish(null,'unavailable: '+(e.message||'worker error'));};w.onmessage=e=>{const m=e.data;if(m.generation!==generation)return;if(m.type==='result'){const r=m.result,ok=!!r.active?.length&&['tempo','instruments','voice','moods','tags','embedding'].some(k=>r[k]?.length>0);finish(r,ok?'active':'unavailable: '+Object.values(r.errors||{})[0]);}else finish(null,'unavailable: '+m.error);};try{w.postMessage({pcm,rate,start,options,generation},[pcm.buffer]);}catch(e){finish(null,'unavailable: '+e.message);}});}
}
root.SplatModelClient=ModelClient;
})(globalThis);
