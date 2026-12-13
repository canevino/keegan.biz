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
 if(accept){if(!state)state={period:nominal,origin:g.beatTime,confidence:g.confidence,native:!!g.native};else{const ref=state.origin+Math.round((g.beatTime-state.origin)/state.period)*state.period,error=g.beatTime-ref;state.origin=ref+clamp(error,-.12,.12)*(1-Math.exp(-dt/.6));state.period+=(nominal-state.period)*(1-Math.exp(-dt/1.25));state.confidence=g.confidence;state.native=!!g.native;}
 if(!g.held)evidence=Math.min(t,Number.isFinite(g.evidenceEnd)?g.evidenceEnd:t);
 const exact=(g.native||g.measured)&&!g.held&&g.confidence>=.50&&g.beatTime<=t+.004&&g.nextBeatTime>t&&g.nextBeatTime-g.beatTime>=.20&&g.nextBeatTime-g.beatTime<=1.9;
 // Lock a measured interval for its lifetime: a competing overlapping worker window must not restart the beat.
 if(exact&&(!interval||t>=interval.next-.001||g.beatTime>=interval.next-.035||Math.abs(interval.at-g.beatTime)<.02&&Math.abs(interval.next-g.nextBeatTime)<.02)){
  if(!interval||t>=interval.next-.001||g.beatTime>=interval.next-.035){interval={at:g.beatTime,next:g.nextBeatTime,native:!!g.native};state.origin=g.beatTime;}
 }
 if(g.meter>=2&&g.meter<=12&&g.meterConfidence>=.55&&!g.held){const origin=g.beatTime-(Math.max(1,g.beatInBar||1)-1)*nominal;if(!bar||bar.meter!==g.meter)bar={meter:g.meter,origin,confidence:g.meterConfidence,at:t,votes:0,voteBeat:g.beatTime};else{const expected=mod(Math.round((g.beatTime-bar.origin)/nominal),bar.meter)+1;if(Math.abs(g.beatTime-bar.voteBeat)>.15){bar.voteBeat=g.beatTime;if(expected!==g.beatInBar){bar.votes++;if(bar.votes>=3){bar.origin=origin;bar.votes=0;}}else bar.votes=0;}bar.at=t;bar.confidence=g.meterConfidence;}}
 }}
 if(!state||t-evidence>2.5){state=null;interval=null;bar=null;previousBeat=null;challenge=null;evidence=-Infinity;return null;}if(bar&&t-bar.at>3)bar=null;
 const held=t-evidence>.35||!!g?.held,confidence=state.confidence*(held?Math.max(0,1-(t-evidence)*.34):1);let at,next,measured=false,native=false;
 if(interval&&t>=interval.at-.004&&t<interval.next){at=interval.at;next=interval.next;measured=true;native=interval.native;}else{if(interval){state.origin=interval.next;interval=null;}const n=Math.floor((t-state.origin)/state.period+1e-8);at=state.origin+n*state.period;next=at+state.period;}
 if(previousBeat===null){previousBeat=at;}else if(at-previousBeat>Math.max(.10,state.period*.38)){beatSerial+=Math.max(1,Math.round((at-previousBeat)/state.period));previousBeat=at;}
 const phase=clamp((t-at)/Math.max(.05,next-at),0,.999999),m=bar?.meter||0;const exactMeter=measured&&valid&&g.meter===m&&Math.abs(g.beatTime-at)<.04;const beatInBar=m?(exactMeter?g.beatInBar:mod(Math.round((at-bar.origin)/state.period),m)+1):0;const barBeat=m?Math.round((at-bar.origin)/state.period):0;
 return {bpm:60/state.period,period:next-at,nominalPeriod:state.period,confidence,phase,beatTime:at,nextBeatTime:next,beat:beatSerial,meter:m,meterConfidence:bar?.confidence||0,beatInBar,phrase:m?(mod(barBeat-(barBeat%m)+(beatInBar-1),m*4)+phase)/(m*4):0,held,measured,native};
 }};}
root.SplatAudibleGrid={create};if(typeof module!=='undefined')module.exports=root.SplatAudibleGrid;
})(globalThis);
