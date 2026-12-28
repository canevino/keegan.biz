/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Explicit opt-in CPU receipt only. No media/title/location data, no GPU completion claim.
const families=new Set(['portrait','ensemble','celestial','spatial','cloud','peel','geometry','optics','subject','object']);
const kinds=new Set(['drop','buildup','resolution','section','rise','harmony','instrument-in','instrument-out','layer-in','layer-out','fall']);
const scenes=new Set(['head','room','portrait','interior']);
const optics=new Set([7,27,28]);
const num=v=>typeof v==='number'&&Number.isFinite(v),integer=v=>Number.isSafeInteger(v)&&v>=0;
const need=(yes,reason)=>{if(!yes)throw Error(reason);};
function cleanCue(c){
 if(c==null)return null;
 need(kinds.has(c.type)&&typeof c.key==='string'&&c.key.match(/^[a-z-]+:-?\d+$/)&&num(c.t)&&c.key===c.type+':'+Math.round(c.t*2)&&Array.isArray(c.families)&&c.families.length>0&&c.families.length<=10&&c.families.every(x=>families.has(x)),'cue schema');
 return {type:c.type,key:c.key,t:c.t,families:c.families.slice()};
}
function cleanPlan(p){
 if(p==null)return null;
 need(integer(p.id)&&families.has(p.family)&&num(p.dominance)&&p.dominance>=0&&p.dominance<=1,'lease schema');
 let cue=null;
 if(p.cueEvidence!=null){
  const e=p.cueEvidence;
  need(kinds.has(e.type)&&[true,false,null].includes(e.familyFit)&&num(e.offsetSeconds)&&Array.isArray(e.expectedFamilies)&&e.expectedFamilies.every(x=>families.has(x)),'cue evidence');
  if(e.traceKey!=null||e.traceTime!=null){cue=cleanCue({type:e.type,key:e.traceKey,t:e.traceTime,families:e.expectedFamilies});
   need(e.familyFit===null||e.familyFit===cue.families.includes(p.family),'mismatched family fit');
   cue={...cue,familyFit:e.familyFit,offsetSeconds:e.offsetSeconds};}
 }
 return {id:p.id,family:p.family,variant:integer(p.variant)?p.variant:null,dominance:p.dominance,cue,cueUntraced:p.cueEvidence!=null&&!cue};
}
export function createCueLeaseTrace({maxRows=16000,wallMs=180000}={}){
 need(integer(maxRows)&&maxRows>0&&maxRows<=16000&&num(wallMs)&&wallMs>0&&wallMs<=180000,'limits');
 let status='idle',reason='',mode=null,start=null,armedAt=null,session=0,rows=[],last=null,owner=null,epoch=null,sourceSerial=null,leasePrior=new Map();
 function stop(reasonCode,complete=false){if(status==='armed'||status==='recording'){status=complete?'captured':'incomplete';reason=reasonCode;}return false;}
 function guard(fn){try{return fn()}catch(_){return stop('malformed or missing capture fields');}}
 return {
  get status(){return status;},get active(){return status==='armed'||status==='recording';},get session(){return session;},
  arm(which,at){if(this.active||!['audio','silent'].includes(which)||!num(at))return false;mode=which;armedAt=at;start=null;status='armed';reason='';session++;rows=[];last=null;owner=null;epoch=sourceSerial=null;leasePrior.clear();return true;},
  observe(f){if(!this.active)return false;return guard(()=>{
   need(num(f.raf)&&f.raf>=0&&f.raf-armedAt<=wallMs&&rows.length<maxRows,'limit');
   need(['local','idle'].includes(f.source)&&typeof f.musicPresent==='boolean'&&typeof f.planned==='boolean'&&typeof f.jump==='boolean'&&typeof f.paused==='boolean'&&typeof f.manual==='boolean'&&typeof f.reduced==='boolean','transport fields');
   if(f.paused||f.manual||f.reduced)return stop('paused, manual or reduced');
   if(status==='armed'){
    if(mode==='audio'&&f.source==='idle')return false;
    if(mode==='audio'&&(!num(f.time)||f.time<0||f.time>=1.5))return stop('late audio capture');
    if(mode==='silent'&&(f.source!=='idle'||f.musicPresent||num(f.time)))return stop('silent mode has audio');
    status='recording';start=f.raf;owner=f.owner;epoch=f.epoch;sourceSerial=f.serial;
   }
   need(f.owner===owner&&f.epoch===epoch&&f.serial===sourceSerial&&(!last||!f.jump),'transport or director changed');
   if(mode==='audio'){need(f.source==='local'&&num(f.time)&&num(f.duration)&&Math.abs(f.duration-112)<=.05&&f.rate===1&&f.offset===0,'fixture');}
   else need(f.source==='idle'&&!f.musicPresent&&!num(f.time),'silent audio appeared');
   if(last)need(f.raf>last.raf&&(!num(f.time)||!num(last.time)||f.time>=last.time-.002),'ordering');
   need(integer(f.sceneEpoch)&&scenes.has(f.scene)&&typeof f.enabled==='boolean'&&typeof f.available==='boolean'&&typeof f.busy==='boolean'&&typeof f.hardSettled==='boolean'&&typeof f.settled==='boolean'&&typeof f.spatialReady==='boolean','readiness schema');
   const plan=cleanPlan(f.plan),prior=cleanPlan(f.before),chosen=cleanPlan(f.chosen);let decisionPriorWeight=null;
   if(chosen&&(!prior||chosen.id!==prior.id)){
    need(!chosen.cueUntraced&&(num(f.priorWeight)&&f.priorWeight>=0||f.priorWeight==null),'prior effect or untraced new cue');
    need(!leasePrior.has(chosen.id),'reused lease identity');
    if(plan?.id===chosen.id)need(plan.family===chosen.family&&plan.variant===chosen.variant&&(plan.cue?.key??null)===(chosen.cue?.key??null),'inconsistent accepted lease identity');
    decisionPriorWeight=f.priorWeight??null;
    if(chosen.cue)need(num(f.time)&&Math.abs(f.time-chosen.cue.t-chosen.cue.offsetSeconds)<.000001&&Math.abs(chosen.cue.offsetSeconds)<=1.600001,'cue time identity');
    if(leasePrior.size>=2048)return stop('lease cap');
    leasePrior.set(chosen.id,{priorWeight:decisionPriorWeight,decisionRaf:f.raf,accepted:plan?.id===chosen.id,sceneEpoch:f.sceneEpoch,decisionReady:f.enabled&&f.available&&!f.busy&&f.hardSettled&&f.settled});
   }
   last={raf:f.raf,time:num(f.time)?f.time:null,planned:f.planned,musicPresent:f.musicPresent,scene:f.scene,sceneEpoch:f.sceneEpoch,enabled:f.enabled,available:f.available,busy:f.busy,hardSettled:f.hardSettled,settled:f.settled,spatialReady:f.spatialReady,pendingBefore:cleanCue(f.pendingBefore),pendingAfter:cleanCue(f.pendingAfter),before:prior,chosen,plan,decisionPriorWeight,draw:null};
   rows.push(last);
   return true;
  });},
  submit(f){if(status!=='recording')return false;return guard(()=>{
   need(last&&f.raf===last.raf&&!last.draw&&num(f.submitted)&&f.submitted>=f.raf&&integer(f.sceneEpoch)&&integer(f.visible)&&f.visible>0,'submit identity');
   const plan=cleanPlan(f.plan);need((plan?.id??null)===(last.plan?.id??null)&&(plan?.family??null)===(last.plan?.family??null)&&(plan?.variant??null)===(last.plan?.variant??null)&&(plan?.cue?.key??null)===(last.plan?.cue?.key??null)&&f.sceneEpoch===last.sceneEpoch,'different decision or scene epoch');
   need(typeof f.ready==='boolean'&&typeof f.sortUploadIdentity==='boolean'&&typeof f.contextLost==='boolean'&&typeof f.sceneChanging==='boolean'&&typeof f.recovery==='boolean','draw gate');
   const post=f.post;
   let qualified=false,why='family or executor unclassified';
   const d=plan&&leasePrior.get(plan.id);
   if(post!=null){
    need(post.raf===f.raf&&post.leaseId===plan?.id&&optics.has(post.id)&&num(post.weight)&&num(post.target)&&post.weight>=0&&post.target>=0,'post identity');
    qualified=!!(last.planned&&last.enabled&&plan.family==='optics'&&plan.variant===post.id&&plan.cue?.familyFit===true&&d?.accepted&&d.decisionReady&&d.sceneEpoch===f.sceneEpoch&&num(d.priorWeight)&&d.priorWeight<=.001&&f.ready&&f.sortUploadIdentity&&!f.contextLost&&!f.sceneChanging&&!f.recovery&&integer(f.sortSeq)&&post.weight>.001&&post.target>.001);
    why=qualified?'matching nonmanual baseFx CPU submission only':'unavailable, carried weight, unmatched cue or unproven executor';
   }
   last.draw={submitted:f.submitted,visible:f.visible,sceneEpoch:f.sceneEpoch,sortSeq:integer(f.sortSeq)?f.sortSeq:null,sortUploadIdentity:f.sortUploadIdentity,ready:f.ready,contextLost:f.contextLost,sceneChanging:f.sceneChanging,recovery:f.recovery,post:post?{id:post.id,weight:post.weight,target:post.target}:null,qualified,reason:why,decisionRaf:d?.decisionRaf??null,clockUncertaintyMs:null};
   return true;
  });},
  finished(at,ended=false){if(status!=='recording')return stop('no recorded draws');const actual=rows.filter(r=>r.draw).length;const ok=actual>0&&num(at)&&(mode==='silent'?at-start>=20000:ended&&last?.time>=111.5);return stop(ok?'bounded capture complete':'incomplete capture',ok);},
  stop,report(){return {version:2,status,reason,mode,rows:JSON.parse(JSON.stringify(rows)),nativeAcceptance:false,warning:'CPU submission only; exact sink pixel, GPU completion and audible/display timing are not established.'};}
 };
}
export function installCueLeaseTrace({doc=document,win=window,build}={}){
 const host=doc.getElementById('musicDebug'),media=doc.getElementById('audio');if(!host||!media)return null;
 const c=createCueLeaseTrace(),a=doc.createElement('button'),s=doc.createElement('button'),save=doc.createElement('button'),label=doc.createElement('p');let timer=null;
 for(const b of [a,s,save])b.type='button';a.textContent='Arm tagged audio';s.textContent='Arm silent Watch';save.textContent='Save tagged CPU trace';host.append(a,s,save,label);
 const update=()=>{const r=c.report();label.textContent=r.status==='armed'?'Awaiting '+r.mode+' capture':r.status==='recording'?'Capturing tagged CPU frames only':r.reason||'Opt-in diagnostic, not pixel timing';a.disabled=s.disabled=c.active;save.disabled=c.active||r.status==='idle';if(!c.active&&timer!==null){win.clearTimeout(timer);timer=null;}};
 const stop=reason=>{c.stop(reason);update();};
 const arm=mode=>{if(!media.paused&&!media.ended)return;if(c.arm(mode,win.performance.now())){timer=win.setTimeout(()=>{c.finished(win.performance.now(),false);update();},mode==='silent'?21000:180000);update();}};
 a.onclick=()=>arm('audio');s.onclick=()=>arm('silent');
 save.onclick=()=>{const url=win.URL.createObjectURL(new win.Blob([JSON.stringify({build,...c.report()})],{type:'application/json'})),link=doc.createElement('a');link.href=url;link.download='splat-cue-lease-cpu.json';link.click();win.setTimeout(()=>win.URL.revokeObjectURL(url),1000);};
 doc.addEventListener('visibilitychange',()=>{if(doc.hidden&&c.active)stop('tab hidden');});
 doc.getElementById('view')?.addEventListener('webglcontextlost',()=>{if(c.active)stop('graphics context lost');});
 media.addEventListener('ended',()=>{if(c.active){c.finished(win.performance.now(),true);update();}});
 for(const e of ['seeking','ratechange','error'])media.addEventListener(e,()=>{if(c.active)stop('media discontinuity');});
 update();return {get active(){return c.active;},get session(){return c.session;},observe(f){if(!c.active)return;const before=c.status;c.observe(f);if(!c.active||before!==c.status)update();},submit(f){if(c.active){c.submit(f);if(!c.active)update();}},stop};
}
