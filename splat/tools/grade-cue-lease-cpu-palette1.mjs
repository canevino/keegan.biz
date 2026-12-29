/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Local independent verifier of the version-2 CPU receipt. Never proves GPU/display/audible timing.
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
const finite=x=>typeof x==='number'&&Number.isFinite(x),int=x=>Number.isSafeInteger(x)&&x>=0;
const optics=new Set([7,27,28]),families=new Set(['portrait','ensemble','celestial','spatial','cloud','peel','geometry','optics','subject','object']);
const kinds=new Set(['drop','buildup','resolution','section','rise','harmony','instrument-in','instrument-out','layer-in','layer-out','fall']);
const scenes=new Set(['head','room','portrait','interior']);
const need=(v,s)=>{if(!v)throw Error(s);};
const own=(o,k)=>Object.hasOwn(o,k),bool=v=>typeof v==='boolean';
function cue(c,tagged=false){if(c===null)return;need(c&&kinds.has(c.type)&&finite(c.t)&&c.key===c.type+':'+Math.round(c.t*2)&&Array.isArray(c.families)&&c.families.length>0&&c.families.length<=10&&c.families.every(x=>families.has(x)),'cue identity');if(tagged)need([null,true,false].includes(c.familyFit)&&finite(c.offsetSeconds)&&Math.abs(c.offsetSeconds)<=1.600001,'cue classification');}
function plan(p){if(p===null)return;need(p&&int(p.id)&&families.has(p.family)&&(p.variant===null||int(p.variant))&&finite(p.dominance)&&p.dominance>=0&&p.dominance<=1&&bool(p.cueUntraced),'plan identity');cue(p.cue,true);need(!p.cue||p.cue.familyFit===null||p.cue.familyFit===p.cue.families.includes(p.family),'cue family mismatch');need(!(p.cue&&p.cueUntraced),'contradictory cue metadata');}
const same=(a,b)=>a?.id===b?.id&&a?.family===b?.family&&a?.variant===b?.variant&&(a?.cue?.key??null)===(b?.cue?.key??null);
export function grade(r){
 try{
  need(r&&r.version===2&&r.build==='review-next1-cuelease-review2-eyeupload1-measured1-residence1-palette1'&&r.nativeAcceptance===false&&['audio','silent'].includes(r.mode)&&Array.isArray(r.rows)&&r.rows.length<=16000,'unsupported receipt version/build');
  need(['captured','incomplete','recording','armed','idle'].includes(r.status),'receipt status');
  const leases=new Map(),firstByCue=new Map();let draws=0,qualifiedFrames=0,maxRafGapMs=0,previous=null;
  const rows=r.rows;
  for(const row of rows){
   need(row&&finite(row.raf)&&row.raf>=0&&(row.time===null||finite(row.time)&&row.time>=0)&&scenes.has(row.scene)&&int(row.sceneEpoch)&&['planned','musicPresent','enabled','available','busy','hardSettled','settled','spatialReady'].every(k=>bool(row[k])),'frame schema');
   if(previous){need(row.raf>previous.raf&&(!(finite(previous.time)&&finite(row.time))||row.time>=previous.time-.002),'frame ordering');maxRafGapMs=Math.max(maxRafGapMs,row.raf-previous.raf);}
   need(r.mode==='audio'?finite(row.time)&&row.time<=112.05:row.time===null&&!row.musicPresent,'transport mode');
   for(const p of [row.before,row.chosen,row.plan])plan(p);
   need(!previous||same(previous.plan,row.before),'unexplained lease continuity change');
   need(row.plan===null||same(row.plan,row.chosen),'accepted plan not chosen');
   cue(row.pendingBefore);cue(row.pendingAfter);need(own(row,'decisionPriorWeight'),'missing prior weight receipt');
   const newDecision=row.chosen&&row.chosen.id!==row.before?.id;
   if(newDecision){
    const c=row.chosen;need(!leases.has(c.id)&&!c.cueUntraced,'reused/untraced decision');need(row.decisionPriorWeight===null||finite(row.decisionPriorWeight)&&row.decisionPriorWeight>=0,'invalid prior weight');
    if(c.cue)need(finite(row.time)&&Math.abs(row.time-c.cue.t-c.cue.offsetSeconds)<.000001,'cue decision clock');
    const accepted=row.plan?.id===c.id;need(!accepted||same(row.plan,c),'accepted decision mismatch');
    leases.set(c.id,{plan:c,accepted,ready:row.enabled&&row.available&&!row.busy&&row.hardSettled&&row.settled,priorWeight:row.decisionPriorWeight,sceneEpoch:row.sceneEpoch,raf:row.raf,time:row.time,queueObserved:row.pendingBefore?.key===c.cue?.key&&!!c.cue,first:null});
   }else need(row.decisionPriorWeight===null,'prior weight on nondecision frame');
   if(r.mode==='silent')need(!row.pendingBefore&&!row.pendingAfter&&![row.before,row.chosen,row.plan].some(p=>p?.cue||p?.cueUntraced),'audio cue in silent Watch');
   const p=row.plan,d=row.draw;
   if(d!==null){draws++;need(d&&finite(d.submitted)&&d.submitted>=row.raf&&int(d.visible)&&d.visible>0&&d.sceneEpoch===row.sceneEpoch&&d.clockUncertaintyMs===null&&['qualified','sortUploadIdentity','ready','contextLost','sceneChanging','recovery'].every(k=>bool(d[k]))&&(d.sortSeq===null||int(d.sortSeq)),'draw schema');
    const decision=p&&leases.get(p.id);need(d.decisionRaf===(decision?.raf??null),'decision RAF mismatch');
    let qualifies=false;
    if(d.post!==null){const q=d.post;need(p&&q&&optics.has(q.id)&&finite(q.target)&&q.target>=0&&finite(q.weight)&&q.weight>=0,'post draw schema');
     qualifies=!!(row.planned&&row.enabled&&p.family==='optics'&&p.variant===q.id&&p.cue?.familyFit===true&&decision?.accepted&&same(decision.plan,p)&&decision.ready&&decision.sceneEpoch===row.sceneEpoch&&finite(decision.priorWeight)&&decision.priorWeight<=.001&&d.ready&&d.sortUploadIdentity&&!d.contextLost&&!d.sceneChanging&&!d.recovery&&int(d.sortSeq)&&q.weight>.001&&q.target>.001);
    }
    need(d.qualified===qualifies,'reported qualification not independently reproducible');
    if(qualifies){qualifiedFrames++;if(!decision.first){const first={leaseId:p.id,cue:p.cue.key,effect:p.variant,queueObservedBeforeDecision:decision.queueObserved,decisionAudioOffsetMs:(decision.time-p.cue.t)*1000,firstCpuFrameAudioOffsetMs:(row.time-p.cue.t)*1000,rafToCpuSubmitMs:d.submitted-row.raf,clockUncertaintyMs:null};decision.first=first;if(!firstByCue.has(p.cue.key))firstByCue.set(p.cue.key,first);}}
   }
   previous=row;
  }
  const classifications={};for(const d of leases.values()){
   const p=d.plan,k=!p.cue?'no classified cue':p.cue.familyFit!==true?'wrong family or unclassified direct':!d.accepted?'rejected lease':!d.ready?'unavailable at decision':p.family!=='optics'||!optics.has(p.variant)?'executor not covered':!finite(d.priorWeight)?'prior weight unavailable':d.priorWeight>.001?'carried effect weight':d.first?'first CPU submission observed':'no qualifying CPU submission';classifications[k]=(classifications[k]||0)+1;
  }
  const spanMs=rows.length?rows.at(-1).raf-rows[0].raf:0;
  const coverage=r.status==='captured'&&draws>0&&maxRafGapMs<=150&&spanMs<=180000&&(r.mode==='audio'?rows[0]?.time<1.5&&rows.at(-1)?.time>=111.5:spanMs>=19500);
  const outcome=!coverage?'HOLD_CAPTURE_COVERAGE':r.mode==='silent'?'PASS_SILENT_CPU_SCOPE_ONLY':firstByCue.size?'PASS_TAGGED_CPU_SCOPE_ONLY':'HOLD_NO_QUALIFIED_CPU_SUBMISSION';
  return {outcome,version:r.version,mode:r.mode,rows:rows.length,draws,spanMs,maxRafGapMs,leaseCount:leases.size,classifications,qualifiedFrames,uniqueQualifiedCues:firstByCue.size,firstSubmissions:[...firstByCue.values()],nativeAcceptance:false,warning:'Structural cue receipt, not per-beat matching. CPU submission only; GPU/display/audible timing and physical onset remain unverified. No track content or title is examined.'};
 }catch(e){return {outcome:'HOLD_MALFORMED_RECEIPT',reason:e.message,nativeAcceptance:false};}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){try{const p=process.argv[2];if(!p||fs.statSync(p).size>25000000)throw Error('missing or oversized receipt');const r=grade(JSON.parse(fs.readFileSync(p,'utf8')));console.log(JSON.stringify(r,null,2));process.exitCode=r.outcome.startsWith('PASS_')?0:1;}catch(e){console.log(JSON.stringify({outcome:'HOLD_MALFORMED_RECEIPT',reason:e.message,nativeAcceptance:false}));process.exitCode=1;}}
