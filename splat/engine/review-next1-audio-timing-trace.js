/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Explicit, local, opt-in fixture measurement. CPU submission, not GPU display or physical sound.
const finite=x=>Number.isFinite(x)?x:null;
const vec=(v,n)=>Array.from({length:n},(_,i)=>finite(v?.[i]));
export const audioTimingFields=Object.freeze(['rafMs','submittedMs','audibleSeconds','mediaSeconds','beatSerial','attackSeconds','beatSeconds','nextBeatSeconds','bpm','confidence','held','rhythmicEvidence','jump','scene','headOpacity','roomOpacity','intro','transition','responseEnabled','fixtureHits','lightAudio','geometryRhythm','beatAccent','visible']);
export function createAudioTimingCapture({duration=112,firstCue=2,lastCue=109.725,limit=16000,wallLimit=140000}={}){
 let status='idle',reason='',rows=[],start=null,serial=null,epoch=null,previous=null,startedAt=null,maxGap=0;
 function stop(why,complete=false){if(status==='armed'||status==='recording'){status=complete?'captured':'incomplete';reason=why;}}
 return {
  arm(at){if(!Number.isFinite(at)||status==='armed'||status==='recording')return false;status='armed';reason='';rows=[];start=serial=epoch=previous=null;startedAt=at;maxGap=0;return true;},
  get status(){return status;},
  get active(){return status==='armed'||status==='recording';},
  record(f){
   if(status!=='armed'&&status!=='recording')return false;
   if(f.hidden||f.paused||f.reduced||f.manual||f.guided||f.responseEnabled===false){stop('hidden, paused, reduced-motion, manual/guided or response disabled');return false;}
   if(!Number.isFinite(f.rafMs)||!Number.isFinite(f.submittedMs)||f.submittedMs<f.rafMs){stop('invalid draw clock');return false;}
   if(f.source!=='local'||!Number.isFinite(f.audibleSeconds)){
    if(status==='recording')stop('local transport interrupted');return false;
   }
   if(!Number.isFinite(f.duration)||Math.abs(f.duration-duration)>.05||f.rate!==1||f.syncOffset!==0){stop('wrong fixture duration, playback rate or sync offset');return false;}
   if(f.serial==null||typeof f.epoch!=='string'||!f.epoch){stop('missing transport identity');return false;}
   if(status==='armed'){
    if(f.audibleSeconds<0||f.audibleSeconds>=firstCue-.5){stop('started too late');return false;}
    status='recording';start=f.submittedMs;serial=f.serial;epoch=f.epoch;
   }else if(f.serial!==serial||f.epoch!==epoch||f.jump||f.audibleSeconds<previous.audibleSeconds-.002||f.submittedMs<=previous.submittedMs){stop('transport discontinuity or invalid ordering');return false;}
   if(f.submittedMs-start>wallLimit||rows.length>=limit){stop('capture limit');return false;}
   if(previous)maxGap=Math.max(maxGap,f.rafMs-previous.rafMs);
   const g=f.grid||{};
   rows.push([f.rafMs,f.submittedMs,f.audibleSeconds,finite(f.mediaSeconds),finite(g.beat),finite(g.attackTime),finite(g.beatTime),finite(g.nextBeatTime),finite(g.bpm),finite(g.confidence),!!g.held,!!g.rhythmicEvidence,!!f.jump,String(f.scene),finite(f.headOpacity),finite(f.roomOpacity),!!f.intro,!!f.transition,!!f.responseEnabled,vec(f.fixtureHits,3),vec(f.lightAudio,4),vec(f.geometryRhythm,4),finite(f.beatAccent),finite(f.visible)]);
   previous={audibleSeconds:f.audibleSeconds,submittedMs:f.submittedMs,rafMs:f.rafMs};
   return true;
  },
  finish(at,mediaEnded){if(status!=='recording'){stop('no submitted audio frames');return;}if(!Number.isFinite(at)||at-start>wallLimit){stop('capture limit');return;}const end=previous?.audibleSeconds??-1;stop(mediaEnded&&end>=duration-.5&&rows[0][2]<firstCue-.5?'full fixture submitted':'ended before complete fixture evidence',!!mediaEnded&&end>=duration-.5&&rows[0][2]<firstCue-.5);},
  stop,report(){return {version:1,status,reason,expected:{duration,firstCue,lastCue},startedAt,fields:audioTimingFields.slice(),rows:rows.map(r=>r.map(v=>Array.isArray(v)?v.slice():v)),maxRafGapMs:maxGap,warning:'CPU submissions and estimated audible clock only. No speaker, displayed pixel or GPU completion proof. Captured is not a timing pass.'};}
 };
}
export function installAudioTimingTrace({doc=document,win=window,build}={}){
 const host=doc.getElementById('musicDebug'),media=doc.getElementById('audio');if(!host||!media)return null;
 const c=createAudioTimingCapture(),button=doc.createElement('button'),save=doc.createElement('button'),label=doc.createElement('p');button.type=save.type='button';button.textContent='Arm 112s audio test';save.textContent='Save timing report';label.textContent='Choose Watch automatically. Arm before playing the 112-second click fixture at its original speed. Keep this tab visible.';host.append(button,save,label);let timer=null;
 const update=()=>{const s=c.report();label.textContent=s.status==='idle'?'Choose Watch automatically, then arm before playing the fixture.':s.status==='armed'?'Armed. Play the fixture from the start.':s.status==='recording'?'Recording submitted frames…':s.reason+' · '+s.rows.length+' frames. Save report.';button.disabled=c.active;save.disabled=c.active||s.status==='idle';if(!c.active&&timer!==null){win.clearTimeout(timer);timer=null;}};
 const stop=reason=>{if(c.active){c.stop(reason);update();}};button.onclick=()=>{if(!media.paused&&!media.ended){label.textContent='Pause and return to the beginning first.';return;}if(c.arm(win.performance.now())){timer=win.setTimeout(()=>stop('capture wall-clock limit'),180000);update();}};
 save.onclick=()=>{const data={build,...c.report()};const url=win.URL.createObjectURL(new win.Blob([JSON.stringify(data)],{type:'application/json'})),a=doc.createElement('a');a.href=url;a.download='splat-112s-audio-timing.json';a.click();win.setTimeout(()=>win.URL.revokeObjectURL(url),1000);};
 media.addEventListener('ended',()=>{if(c.active){c.finish(win.performance.now(),media.ended);update();}});media.addEventListener('seeking',()=>stop('media seek'));media.addEventListener('ratechange',()=>stop('media rate changed'));media.addEventListener('error',()=>stop('media error'));media.addEventListener('pause',()=>{if(c.active&&!media.ended&&c.status==='recording')stop('media paused');});doc.addEventListener('visibilitychange',()=>{if(doc.hidden)stop('tab hidden');});doc.getElementById('view')?.addEventListener('webglcontextlost',()=>stop('graphics context lost'));
 update();
 return {get active(){return c.active;},record(f){if(!c.active)return;const before=c.status;c.record({...f,mediaSeconds:media.currentTime,duration:media.duration,rate:media.playbackRate,syncOffset:Number(doc.getElementById('syncOffset')?.value??0),hidden:doc.hidden});if(before!==c.status)update();},stop};
}
