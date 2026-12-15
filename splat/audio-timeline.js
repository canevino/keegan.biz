/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
(function(root){'use strict';
class AudioTimeline {
 constructor(delay=30){this.delay=delay;this.clear();}
 clear(){this.frames=[];}
 push(frame){const last=this.frames.at(-1);if(!Number.isFinite(frame.t)||last&&frame.t<=last.t)return;this.frames.push(frame);while(this.frames.length>2&&(this.frames[1].t<frame.t-this.delay-35||this.frames.length>12000))this.frames.shift();}
 at(t,maxAge=Infinity){if(!Number.isFinite(t))return null;let lo=0,hi=this.frames.length;while(lo<hi){const m=(lo+hi)>>1;if(this.frames[m].t<=t)lo=m+1;else hi=m;}return lo&&t-this.frames[lo-1].t<=maxAge?this.frames[lo-1]:null;}
 forecast(t,offsets){return offsets.map(offset=>({offset,frame:this.at(t+offset)})).filter(v=>v.frame&&Math.abs(v.frame.t-t-v.offset)<.25).map(v=>({offset:v.offset,t:v.frame.t,bands:v.frame.bands.slice(),groove:{...v.frame.groove},section:{...v.frame.section}}));}
 static route(label,requested,settings={}){if(label==='mic')return 'live';if(settings.suppressLocalAudioPlayback!==true)return 'live';if(label==='device'&&settings.restrictOwnAudio!==true)return 'unsafe';return requested?'buffer':'monitor';}
 static describe(label,requested,settings={}){const route=this.route(label,requested,settings);const suppression=settings.suppressLocalAudioPlayback===true?'confirmed':settings.suppressLocalAudioPlayback===false?'off':'unreported';const exclusion=settings.restrictOwnAudio===true?'confirmed':settings.restrictOwnAudio===false?'off':'unreported';return {route,suppression,exclusion,reason:label==='mic'?'Microphone: analysis only; no monitoring.':route==='unsafe'?'Browser suppressed original sound but did not confirm self-audio exclusion. Capture stopped to avoid feedback. Reconnect with buffering off, or use tab/upload.':route==='live'?(requested?'Buffer unavailable: playback suppression '+suppression+'. Analysis only; original source must remain audible.':'Analysis only; original source must remain audible.'):(route==='buffer'?'Native delayed playback':'Native monitoring')};}
 // Context timestamps describe samples reaching the output, not JS receipt time.
 static outputTime(clock,stamp,now,baseLatency=0,outputLatency=0){clock=Math.max(0,Number.isFinite(clock)?clock:0);if(Number.isFinite(stamp?.contextTime)&&stamp.contextTime>0&&Number.isFinite(stamp.performanceTime)&&stamp.performanceTime>0){const age=(now-stamp.performanceTime)/1000,t=stamp.contextTime+age;if(age>=-.05&&age<.6&&t>=clock-1&&t<=clock+.08)return Math.max(0,Math.min(clock,t));}const latency=Math.min(1,Math.max(0,baseLatency||0)+Math.max(0,outputLatency||0));return Math.max(0,clock-latency);}
 static createOutputClock(){let last=null,lastClock=null,lastNow=null,lag=null,identity=null;return {reset(){last=lastClock=lastNow=lag=null;identity=null;},update(clock,stamp,now,baseLatency=0,outputLatency=0,context=null){
  clock=Math.max(0,Number.isFinite(clock)?clock:0);now=Number.isFinite(now)?now:0;if(identity===context&&lastNow!==null)now=Math.max(lastNow,now);const measured=Number.isFinite(stamp?.contextTime)&&stamp.contextTime>0&&Number.isFinite(stamp?.performanceTime)&&stamp.performanceTime>0&&(now-stamp.performanceTime)/1000>=-.05&&(now-stamp.performanceTime)/1000<.6&&stamp.contextTime+(now-stamp.performanceTime)/1000>=clock-1&&stamp.contextTime+(now-stamp.performanceTime)/1000<=clock+.08;
  const direct=AudioTimeline.outputTime(clock,stamp,now,baseLatency,outputLatency);
  if(identity!==context||lastClock===null||clock<lastClock){last=null;lag=null;identity=context;}
  if(measured){lag=Math.max(0,clock-direct);}
  const target=!measured&&lag!==null?Math.max(0,clock-lag):direct;
  // Hold the last measured lag through missing stamps; re-anchor on valid measurements or a new context. Slew corrections in clock time.
  const dt=lastClock===null?0:Math.max(0,clock-lastClock),prediction=last===null?target:last+dt,step=dt*.5;
  const output=last===null?target:Math.max(last,Math.min(clock,prediction+Math.max(-step,Math.min(step,target-prediction))));
  last=output;lastClock=clock;lastNow=now;return output;
 }};}
 static position({clock=0,output=clock,media=null,rate=1,delay=0,monitor=false,offset=0}={}){const t=media!==null?media-Math.max(0,clock-output)*rate:monitor?output-delay:clock;return t+offset;}
 static captureTime(packet,media,clock,rate=1){return media+(packet-clock)*rate;}
 static ready(output,start,delay){return Number.isFinite(output)&&output>=start+delay;}
 static errorMessage(e){return e?.name==='NotAllowedError'||e?.name==='PermissionDeniedError'?'Capture not granted (denied, canceled, or blocked by browser policy). Choose a source again or upload audio.':e?.name==='NotReadableError'?'The browser could not read that audio source. Check OS sharing permission or try another source.':e?.name==='NotFoundError'?'No compatible capture source found. Try tab audio or uploaded audio.':e?.message||'Capture unavailable.';}
}
root.SplatAudioTimeline=AudioTimeline;if(typeof module!=='undefined')module.exports=AudioTimeline;
})(globalThis);
