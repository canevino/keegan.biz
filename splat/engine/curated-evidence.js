/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Local opted-in curated capture. Actual checked main renderer only; no network upload or native acceptance flag.
export function createCuratedEvidence(plan,route,{clock=()=>performance.now(),id=()=>crypto.randomUUID(),capture=canvas=>canvas.toDataURL('image/png')}={}){
 const run={id:id(),route,events:[],invalid:[]},owners=new WeakMap(),registered=new Set(),captured=new Set();let serial=0,ownerSerial=0,lastFrame=null,pngChars=0;
 const invalidate=reason=>{if(run.invalid.length<32&&!run.invalid.includes(reason))run.invalid.push(reason);};
 function add(kind,data={}){if(run.events.length>=200000){invalidate('event cap');return null;}const e={kind,...data,run:run.id,ord:++serial,at:clock()};run.events.push(e);return e;}
 function ownerOf(w){if(!w||typeof w!=='object')throw Error('worker owner');if(!owners.has(w))owners.set(w,++ownerSerial);return owners.get(w);}
 function upload(t,active){try{const owner=ownerOf(active.owner),key=owner+':'+active.serial;if(!registered.has(key)){registered.add(key);add('load',{owner,load:active.serial,epoch:active.epoch,assets:JSON.parse(JSON.stringify(active.identity.rows)),manifest:active.identity.manifestSHA256});}if(t.load!==active||t.worker!==undefined&&t.worker!==active.owner||t.epoch!==active.epoch||t.serial!==active.serial)throw Error('upload owner');add('upload',{owner,load:active.serial,epoch:t.epoch,generation:t.generation,request:t.seq,visible:t.count,uploadOK:true});lastFrame=null;}catch(e){invalidate('upload receipt error');}}
 function retire(){add('retire');lastFrame=null;}
 function pause(){lastFrame=null;}
 function canTick(index){return !!lastFrame&&lastFrame.chapter===index+1&&clock()-lastFrame.at<=500;}
 function frame(t,state,meta,canvas){try{
  const chapter=state.index+1,d=plan.chapters[state.index].step.duration,age=Math.min(d,state.age);
  const e=add('frame',{owner:ownerOf(t.load.owner),load:t.serial,epoch:t.epoch,generation:t.generation,request:t.seq,visible:t.count,uploadOK:true,drawOK:true,frame:meta.frame,chapter,age,rawAge:state.age,width:canvas.width,height:canvas.height,mode:meta.mode,intentional:meta.intentional,contextLost:meta.contextLost,optical:meta.optical??null,scene:meta.scene,subject:meta.subject,passage:meta.passage,requestedFx:meta.requestedFx});
  lastFrame=e;if(!e||meta.contextLost||!meta.captureAllowed)return;const p=age/d,phase=p>=.05&&p<=.08?'before':p>=.50&&p<=.65?'peak':p>=.95&&p<=1?'recovery':null,key=chapter+':'+phase;if(!phase||captured.has(key))return;const wanted=phase==='peak'?'effect':'source',o=e.optical;if(o&&(!o.raw||o.outcome!==(o.id===48&&wanted==='effect'?'history-pass':wanted)))return;
  const start=clock(),url=capture(canvas);if(!url.startsWith('data:image/png;base64,'))throw Error('PNG capture');const png=url.slice(22);if(png.length>4*Math.ceil(8*1024*1024/3)||pngChars+png.length>4*Math.ceil(128*1024*1024/3))throw Error('PNG capture capacity');pngChars+=png.length;
  add('capture',{frame:e.frame,chapter,phase,captureId:serial+1,contextLost:meta.glLost(),png,captureMs:clock()-start});captured.add(key);
 }catch(e){invalidate('frame/capture error');}}
 function tick(before,after,dt,paused,hidden){if(!before||!after||!before.running||before.finished)return;const chapter=before.index+1,d=plan.chapters[before.index]?.step.duration;if(!Number.isFinite(d))return invalidate('chapter index');const from=Math.min(before.age,d),to=after.index===before.index?Math.min(after.age,d):after.index===before.index+1&&after.entry?d:NaN;if(!Number.isFinite(from)||!Number.isFinite(to)||to<from)return invalidate('seek or clock discontinuity');if(to===from)return;if(!lastFrame||lastFrame.chapter!==chapter||!Number.isFinite(dt)||to-from>Math.max(0,Math.min(.2,dt))+1e-6||paused||hidden)return invalidate('unowned clock advancement');add('tick',{frame:lastFrame.frame,chapter,from,to,paused,hidden});}
 async function evidence(){const snapshot=JSON.parse(JSON.stringify(run));for(const e of snapshot.events)if(e.kind==='capture'){const b=Uint8Array.from(atob(e.png),c=>c.charCodeAt(0)),digest=new Uint8Array(await crypto.subtle.digest('SHA-256',b));e.sha256=Array.from(digest,n=>n.toString(16).padStart(2,'0')).join('');}return snapshot;}
 return {upload,retire,pause,canTick,frame,tick,invalidate,evidence};
}
