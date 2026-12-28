/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Advanced diagnostic only. Actual corroborated pulse-accent cycles, never a notated meter.
const clamp=x=>Math.max(0,Math.min(1,x));
const odd=new Set([5,7,9,11]);
export function estimateAccentCycle(beats){
 const values=beats.slice(-52);if(values.length<20||values.some(v=>v?.length!==3||v.some(x=>!Number.isFinite(x)||x<0||x>1)))return null;
 const n=values.length,mean=[0,0,0];
 for(const v of values)for(let k=0;k<3;k++)mean[k]+=v[k]/n;
 let total=0;for(const v of values)for(let k=0;k<3;k++)total+=(v[k]-mean[k])**2;
 if(Math.sqrt(total/(n*3))<.065)return null; // unaccented or constant attack profiles
 const candidates=[];
 for(let m=2;m<=12;m++){
  if(n<m*4)continue;
  const phase=Array.from({length:m},()=>[0,0,0]),count=Array(m).fill(0);
  for(let i=0;i<n;i++){count[i%m]++;for(let k=0;k<3;k++)phase[i%m][k]+=values[i][k];}
  for(let j=0;j<m;j++)for(let k=0;k<3;k++)phase[j][k]/=count[j];
  let within=0;const errors=[];for(let i=0;i<n;i++){let d=0;for(let k=0;k<3;k++)d+=(values[i][k]-phase[i%m][k])**2;within+=d;errors.push(Math.sqrt(d/3));}
  const fit=clamp(1-within/total);
  if(fit<.90||errors.filter(x=>x<=.12).length<n*.93)continue;
  candidates.push({pulses:m,strength:fit});
 }
 if(!candidates.length)return null;
 // Prefer the fundamental cycle, not a repeated multiple of the same profile.
 const peak=Math.max(...candidates.map(x=>x.strength)),best=candidates.filter(x=>x.strength>=peak-.025).sort((a,b)=>a.pulses-b.pulses)[0];
 if(!odd.has(best.pulses))return null;
 if(candidates.some(x=>x.pulses!==best.pulses&&x.pulses%best.pulses!==0&&best.pulses%x.pulses!==0&&x.strength>best.strength-.055))return null;
 return best;
}
export function createAccentCycleDiagnostic(){
 let source=null,serial=null,lastTime=null,pending=null,history=[],prior=null,result=null,stale=0;
 function clearCycle(){pending=null;history=[];prior=result=null;}
 function reset(){clearCycle();source=serial=lastTime=null;stale=0;return null;}
 function finish(){if(!pending)return;history.push(pending.accent.slice());if(history.length>52)history.shift();const match=estimateAccentCycle(history);if(!match){prior=result=null;return;}const votes=prior?.pulses===match.pulses?prior.votes+1:1;prior={...match,votes};result=votes>=3?{...match,observedPulses:history.length}:null;}
 return {reset,update(sample,clock,enabled=true,wallDt=0){
  if(!enabled||!Number.isFinite(wallDt)||wallDt<0||wallDt>.30||!sample||!['local','tab','mic','device'].includes(sample.source)||!Number.isFinite(sample.time)||sample.time<0)return reset();
  const t=sample.time;
  if(lastTime===null||clock?.jump||source!==sample.source||serial!==sample.serial||t<lastTime||t-lastTime>.70){reset();lastTime=t;source=sample.source;serial=sample.serial;return null;}
  if(t===lastTime){stale+=wallDt;return stale>.15?reset():result;}stale=0;lastTime=t;
  // A held estimate between confirmed attacks is not another beat. Clear after missed pulse.
  if(pending&&t-pending.at>pending.period*1.35+.10)clearCycle();
  const g=sample.grid,period=g?.nominalPeriod||g?.period,age=t-g?.attackTime;
  if(!g||g.rhythmicEvidence!==true||g.held||!Number.isFinite(g.confidence)||g.confidence<.55||!Number.isFinite(period)||period<.23||period>1.65||!Number.isFinite(g.attackTime)||age<-.000001||age>.075||!Number.isInteger(g.beat)||g.beat<1||!Number.isFinite(g.beatTime)||Math.abs(g.beatTime-g.attackTime)>.06||!Array.isArray(sample.accent)||sample.accent.length!==3||sample.accent.some(x=>!Number.isFinite(x)||x<0||x>1))return result;
  // The existing transport uses SplatAudibleGrid.hitEnvelope exp(-age/.045).
  // Only compensate its early decay; the result is an observed spectral accent proxy.
  const accent=sample.accent.map(x=>clamp(x*Math.exp(Math.max(0,age)/.045)));
  if(Math.max(...accent)<.08)return result;
  if(pending&&g.beat===pending.beat){
   if(Math.abs(g.attackTime-pending.at)>.012){clearCycle();return null;}
   pending.accent=pending.accent.map((v,i)=>Math.max(v,accent[i]));return result;
  }
  if(pending){
   const gap=g.attackTime-pending.at;
   if(g.beat!==pending.beat+1||Math.abs(period/pending.period-1)>.085||Math.abs(gap/pending.period-1)>.12)clearCycle();
   else finish();
  }
  pending={beat:g.beat,at:g.attackTime,period,accent};
  return result;
 }};
}
export function accentCycleText(x){return x?'Accent cycle: '+x.pulses+' observed pulses / '+Math.round(x.strength*100)+'% pattern match (not a time signature)':'Accent cycle: unconfirmed';}
