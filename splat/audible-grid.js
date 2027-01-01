/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
/* One audible clock. Preserve observed intervals; fall back to a slowly corrected lattice. */
(function(root){'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const mod=(x,m)=>((x%m)+m)%m;
function create(){let state=null,last=-Infinity,evidence=-Infinity,challenge=null,challengeAt=0,interval=null,bar=null,beatSerial=0,previousBeat=null;
 function reset(){state=null;last=evidence=-Infinity;challenge=null;interval=null;bar=null;beatSerial=0;previousBeat=null;}
 return {reset,update(g,t){if(!Number.isFinite(t))return null;if(t<last-.06||t-last>8)reset();const dt=clamp(t-last,0,.25);last=t;
 const nominal=g?.nominalPeriod||g?.period;
 const valid=g&&g.confidence>=.40&&nominal>=.23&&nominal<=1.65&&Number.isFinite(g.beatTime)&&Number.isFinite(g.nextBeatTime)&&g.nextBeatTime>g.beatTime;
 if(valid){let accept=true;if(state&&Math.abs(nominal/state.period-1)>.085){if(!challenge||Math.abs(challenge.period/nominal-1)>.05){challenge={period:nominal};challengeAt=t;}if(t-challengeAt<2.5||g.confidence<.49){const contiguous=!!(g.native||g.measured)&&!g.held&&g.confidence>=.66&&g.beatTime<=t+.004&&g.nextBeatTime>t&&(!interval||g.beatTime>=interval.next-.035||t>=interval.next-.001);accept=contiguous;}else{state=null;interval=null;bar=null;}}else challenge=null;
 if(accept){if(!state)state={period:nominal,origin:g.beatTime,confidence:g.confidence,native:!!g.native,pulseDerived:!!g.pulseDerived};else{const ref=state.origin+Math.round((g.beatTime-state.origin)/state.period)*state.period,error=g.beatTime-ref;state.origin=ref+clamp(error,-.12,.12)*(1-Math.exp(-dt/.6));state.period+=(nominal-state.period)*(1-Math.exp(-dt/1.25));state.confidence=g.confidence;state.native=!!g.native;state.pulseDerived=!!g.pulseDerived;}
 if(!g.held)evidence=Math.min(t,Number.isFinite(g.evidenceEnd)?g.evidenceEnd:t);
 const exact=(g.native||g.measured)&&!g.held&&g.confidence>=.50&&g.beatTime<=t+.004&&g.nextBeatTime>t&&g.nextBeatTime-g.beatTime>=.20&&g.nextBeatTime-g.beatTime<=1.9;
 // Lock a measured interval for its lifetime: a competing overlapping worker window must not restart the beat.
 if(exact&&(!interval||t>=interval.next-.001||g.beatTime>=interval.next-.035||Math.abs(interval.at-g.beatTime)<.02&&Math.abs(interval.next-g.nextBeatTime)<.02)){
  if(!interval||t>=interval.next-.001||g.beatTime>=interval.next-.035){interval={at:g.beatTime,next:g.nextBeatTime,native:!!g.native};state.origin=g.beatTime;}
 }
 if(g.pulseDerived)bar=null;
 if(g.meter>=2&&g.meter<=12&&g.meterConfidence>=.55&&!g.held){const origin=g.beatTime-(Math.max(1,g.beatInBar||1)-1)*nominal;if(!bar||bar.meter!==g.meter)bar={meter:g.meter,origin,confidence:g.meterConfidence,at:t,votes:0,voteBeat:g.beatTime};else{const expected=mod(Math.round((g.beatTime-bar.origin)/nominal),bar.meter)+1;if(Math.abs(g.beatTime-bar.voteBeat)>.15){bar.voteBeat=g.beatTime;if(expected!==g.beatInBar){bar.votes++;if(bar.votes>=3){bar.origin=origin;bar.votes=0;}}else bar.votes=0;}bar.at=t;bar.confidence=g.meterConfidence;}}
 }}
 if(!state||t-evidence>2.5){state=null;interval=null;bar=null;previousBeat=null;challenge=null;evidence=-Infinity;return null;}if(bar&&t-bar.at>3)bar=null;
 const held=t-evidence>.35||!!g?.held,confidence=state.confidence*(held?Math.max(0,1-(t-evidence)*.34):1);let at,next,measured=false,native=false;
 if(interval&&t>=interval.at-.004&&t<interval.next){at=interval.at;next=interval.next;measured=true;native=interval.native;}else{if(interval){state.origin=interval.next;interval=null;}const n=Math.floor((t-state.origin)/state.period+1e-8);at=state.origin+n*state.period;next=at+state.period;}
 if(previousBeat===null){previousBeat=at;}else if(at-previousBeat>Math.max(.10,state.period*.38)){beatSerial+=Math.max(1,Math.round((at-previousBeat)/state.period));previousBeat=at;}
 const phase=clamp((t-at)/Math.max(.05,next-at),0,.999999),m=bar?.meter||0;const exactMeter=measured&&valid&&g.meter===m&&Math.abs(g.beatTime-at)<.04;const beatInBar=m?(exactMeter?g.beatInBar:mod(Math.round((at-bar.origin)/state.period),m)+1):0;const barBeat=m?Math.round((at-bar.origin)/state.period):0;
 return {bpm:60/state.period,period:next-at,nominalPeriod:state.period,confidence,phase,beatTime:at,nextBeatTime:next,beat:beatSerial,meter:m,meterConfidence:bar?.confidence||0,beatInBar,phrase:m?(mod(barBeat-(barBeat%m)+(beatInBar-1),m*4)+phase)/(m*4):0,held,measured,native,pulseDerived:!!state.pulseDerived};
 }};}
// Independent time-domain attack evidence, rather than a fixed shift of an FFT grid.
// Five millisecond blocks bound localization error; the first crossing refines the edge.
function attacks(samples,rate){
 if(!samples?.length||!Number.isFinite(rate)||rate<=0)return [];
 const hop=Math.max(1,Math.round(rate*.005)),out=[];let avg=0,prev=0,last=-Infinity;
 for(let i=0;i<samples.length;i+=hop){const end=Math.min(samples.length,i+hop);let sum=0;for(let j=i;j<end;j++)sum+=samples[j]*samples[j];const rms=Math.sqrt(sum/(end-i)),t=i/rate;
  // Absolute energy prevents normalization of low-level noise into full-scale hits.
  // Relative rise rejects steady loud material; the long musical features are unaffected.
  if(t-last>=.09&&rms>=.008&&rms-avg>=.006&&rms>=avg*1.9&&rms>=prev*1.35){
   const edge=Math.max(.002,avg*2.5,rms*.10);let j=i;while(j<end-1&&Math.abs(samples[j])<edge)j++;
   const at=j/rate;out.push({t:at,strength:clamp((rms-avg)/.035,.25,1)});last=at;
  }
  avg+=(rms-avg)*(1-Math.exp(-hop/rate/.10));prev=rms;
 }return out;
}
function nearestAttack(list,t,radius,latest=Infinity){if(!list?.length||!Number.isFinite(t))return null;let lo=0,hi=list.length;while(lo<hi){const m=(lo+hi)>>1;if(list[m].t<t&&list[m].t<=latest)lo=m+1;else hi=m;}let best=null,d=radius+1e-9;for(let i=Math.max(0,lo-1);i<Math.min(list.length,lo+1);i++){const a=list[i],v=Math.abs(a.t-t);if(a.t<=latest&&a.strength>=.25&&v<d){d=v;best=a;}}return best;}
function recentAttack(list,t,age=.18){if(!list?.length)return null;let lo=0,hi=list.length;while(lo<hi){const m=(lo+hi)>>1;if(list[m].t<=t+1e-7)lo=m+1;else hi=m;}const a=list[lo-1];return a&&a.strength>=.25&&t-a.t<=age?a:null;}
// Local alignment of observed attacks. Tempo, model ranking and confidence estimation stay intact.
// Require a supported interval, not a single offbeat. Do not extrapolate the PCM shift.
function align(g,t,list){
 if(!g||g.held||g.confidence<.5||!list?.length)return g;
 const p=g.nominalPeriod||g.period;if(!(p>=.23&&p<=1.65))return g;
 const raw=[g.beatTime-p,g.beatTime,g.nextBeatTime,g.nextBeatTime+p],radius=Math.min(.095,p*.20),hits=raw.map(x=>nearestAttack(list,x,radius));
 const supported=hits.map((a,i)=>!!a&&[i-1,i+1].some(j=>hits[j]&&Math.abs(Math.abs(hits[j].t-a.t)-Math.abs(raw[j]-raw[i]))<=p*.18));
 const times=raw.map((x,i)=>supported[i]?hits[i].t:x);
 if(times.some((v,i)=>i&&v-times[i-1]<p*.55))return g;
 let k=0;while(k<times.length-2&&times[k+1]<=t+1e-7)k++;
 const at=times[k],next=times[k+1],shift=k-1;if(!(next>at)||t<at-.005||t>=next+.005)return g;
 const m=g.meter||0,beatInBar=m?mod((g.beatInBar||1)-1+shift,m)+1:0,phase=clamp((t-at)/(next-at),0,.999999);
 return {...g,beatTime:at,nextBeatTime:next,period:next-at,phase,beat:Math.max(0,(g.beat||0)+shift),beatInBar,phrase:m?mod((g.phrase||0)+(shift+phase-g.phase)/(m*4),1):0,phaseRefined:supported[k]||supported[k+1]};
}
// Buffered PCM can corroborate a local pulse on both sides of the audible clock.
// Require a run of observed intervals, never guess the downbeat or choose a half/double tempo.
function consecutivePulse(list,t){
 const hits=[];for(const h of list||[]){if(!Number.isFinite(h.t)||h.strength<.25)continue;if(!hits.length||h.t-hits.at(-1)>.070)hits.push(h.t);}
 let k=-1;while(k+1<hits.length&&hits[k+1]<=t+1e-7)k++;if(k<0||k+1>=hits.length)return null;
 const at=hits[k],next=hits[k+1],p=next-at;if(p<.30||p>.90)return null;
 const tolerance=Math.max(.018,p*.07);let lo=k,hi=k+1;
 while(lo>0&&Math.abs(hits[lo]-hits[lo-1]-p)<=tolerance)lo--;
 while(hi+1<hits.length&&Math.abs(hits[hi+1]-hits[hi]-p)<=tolerance)hi++;
 const n=hi-lo;if(n<5)return null;const gaps=hits.slice(lo+1,hi+1).map((v,i)=>v-hits[lo+i]).sort((a,b)=>a-b),period=gaps[Math.floor(gaps.length/2)],dev=gaps.reduce((sum,v)=>sum+Math.abs(v-period),0)/n;
 if(dev>period*.045)return null;
 return {beatTime:at,nextBeatTime:next,period:next-at,nominalPeriod:period,confidence:clamp(.66+.08*(1-dev/tolerance),.66,.74),count:n};
}
// Look for a repeated run around two real attacks. Extra subdivisions do
// not disqualify the beat. A missing beat is allowed outside the current
// interval only. Never fill an audible gap with a synthetic attack.
function supportedPulse(hits,t){
 const clean=consecutivePulse(hits,t);
 if(clean)return clean;
 if(hits.length<6)return null;
 let winner=null,score=0;
 for(let i=0;i<hits.length;i++){
  const a=hits[i];
  if(a.t>t+1e-7)break;
  if(a.t<t-.9||a.strength<.25)continue;
  for(let j=i+1;j<hits.length;j++){
   const b=hits[j],p=b.t-a.t;
   if(p>.9)break;
   if(p<.30||b.t<=t+1e-7||b.strength<.25)continue;
   const tolerance=Math.min(.043,p*.072),periods=[p];
   let strength=a.strength+b.strength,missed=0,deviation=0;
   for(const sign of [-1,1]){
    let previous=sign===1?b:a;
    for(let step=1;step<=5;step++){
     const at=(sign===1?b.t:a.t)+sign*step*p;
     if(at<hits[0].t-tolerance||at>hits.at(-1).t+tolerance)break;
     const h=nearestAttack(hits,at,tolerance);
     if(!h){if(missed++)break;previous=null;continue}
     if(previous)periods.push(Math.abs(h.t-previous.t));
     strength+=h.strength;deviation+=Math.abs(h.t-at)/tolerance;previous=h;
    }
   }
   if(periods.length<5)continue;
   const weight=strength-.30*deviation-.4*missed;
   if(weight<=score)continue;
   score=weight;
   const median=periods.sort((a,b)=>a-b)[periods.length>>1];
   winner={beatTime:a.t,nextBeatTime:b.t,period:p,nominalPeriod:median,
    confidence:clamp(.72-deviation*.02,.60,.72),count:periods.length};
  }
 }
 return winner;
}
function bufferedPulse(list,t){
 if(!Number.isFinite(t)||!list?.length)return null;
 const hits=list.filter(h=>Number.isFinite(h.t)&&h.strength>=.25&&Math.abs(t-h.t)<=3.5);
 // A regular kick should survive an interleaved hi-hat or syncopated snare.
 const low=hits.filter(h=>h.band===0);
 return supportedPulse(low,t)||supportedPulse(hits,t);
}
function preferBufferedPulse(g,pulse,t){
 if(!pulse)return g;const p=g?.nominalPeriod||g?.period,ratio=p?pulse.nominalPeriod/p:1;
 if(g&&(ratio<.65||ratio>1.5))return g;
 if(g&&!g.held&&g.confidence>=.5&&Math.abs(ratio-1)<=.085)return g;
 if(g?.confidence>=.80&&!g.held&&pulse.count<6)return g;
 // Distinct local tempo, or no reliable model: label pulse-only and leave meter unknown.
 return {...pulse,bpm:60/pulse.nominalPeriod,phase:clamp((t-pulse.beatTime)/pulse.period,0,.999999),meter:0,meterConfidence:0,beatInBar:0,phrase:0,beat:0,held:false,measured:true,native:false,evidenceEnd:pulse.nextBeatTime,pulseDerived:true};
}
// Present a fast pulse only if the audible beat is corroborated by a real recent attack.
// Keep the estimated BPM/phase separately available for diagnostics and future semantic cues.
function gate(g,t,list){if(!g)return null;const p=g.nominalPeriod||g.period,a=nearestAttack(list,g.beatTime,Math.min(.12,p*.24),t+1e-7);
 const supported=!!a&&a.t<=t+1e-7&&t-a.t<=Math.min(1.8,p*1.15)&&!g.held&&g.confidence>=.50;
 if(!supported)return {...g,estimatedConfidence:g.confidence,confidence:Math.min(.39,g.confidence),held:true,rhythmicEvidence:false};
 // Live evidence is causal: its approximate timestamp can anchor this pulse,
 // not rewrite the estimated future grid or the underlying tempo model.
 const at=a.t,next=g.nextBeatTime,period=next-at;
 const phase=period>.05&&t<next?clamp((t-at)/period,0,.999999):g.phase;
 return {...g,...(period>.05&&t<next?{beatTime:at,period,phase,phrase:g.meter?mod((g.phrase||0)+(phase-g.phase)/(g.meter*4),1):0}:{}),attackTime:at,rhythmicEvidence:true};}
// The audible lattice can revise its index near a model handoff. Visual events
// have their own monotonically increasing serial, keyed to confirmed attacks.
function createPresentation(){let last=null,serial=0,lastAttack=-Infinity,lastBeat=-Infinity;function reset(){last=null;serial=0;lastAttack=lastBeat=-Infinity;}return {reset,update(g,t,list){
 if(!Number.isFinite(t))return null;if(last!==null&&(t<last-.06||t-last>8))reset();last=last===null?t:Math.max(last,t);
 const v=gate(g,t,list);if(!v)return null;
 const span=Math.max(.08,(v.nominalPeriod||v.period)*.38);
 if(v.rhythmicEvidence&&t-v.attackTime<=.10&&v.attackTime>lastAttack+span&&v.beatTime>lastBeat+span){serial++;lastAttack=v.attackTime;lastBeat=v.beatTime;}
 return {...v,beat:serial};
 }};}
function hitEnvelope(hit,t){const age=t-(hit?.t??-Infinity);return age>=-1e-7&&age<=.10&&hit.strength>=.25?hit.strength*Math.exp(-Math.max(0,age)/.045):0;}
root.SplatAudibleGrid={create,attacks,nearestAttack,recentAttack,align,gate,hitEnvelope,createPresentation,bufferedPulse,preferBufferedPulse};if(typeof module!=='undefined')module.exports=root.SplatAudibleGrid;
})(globalThis);
