/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
/* Shared onset-grid and accent analysis. Estimates meter in tactus beats, not a notated denominator. */
(function(root){'use strict';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const STEP=.02;
function grid(rows,prior=null){
 if(rows.length<80||rows.at(-1).t-rows[0].t<7)return null;
 const start=rows[0].t,end=rows.at(-1).t,n=Math.floor((end-start)/STEP)+1;if(n>5000)return null;
 const keys=['onset','low','mid','high'],raw=keys.map(()=>new Float64Array(n));
 for(const r of rows){const j=Math.round((r.t-start)/STEP);if(j>=0&&j<n)keys.forEach((k,i)=>{raw[i][j]=Math.max(raw[i][j],r[k]||0);});}
 const streams=raw.map(v=>{const sorted=Array.from(v).sort((a,b)=>a-b),floor=sorted[Math.floor(n*.60)],hi=sorted[Math.floor(n*.97)],x=new Float64Array(n);let sum=0;for(let i=0;i<n;i++){sum+=v[i];if(i>=25)sum-=v[i-25];const avg=sum/Math.min(i+1,25);x[i]=Math.max(0,v[i]-Math.max(floor,avg*.9));}let max=0;for(const a of x)max=Math.max(max,a);const scale=Math.max(hi-floor,max*.20,1e-6);return Float64Array.from(x,a=>Math.min(2,a/scale));});
 const x=Float64Array.from(streams[0],(v,i)=>Math.max(v,.80*streams[1][i],.66*streams[2][i],.45*streams[3][i]));const smooth=Float64Array.from(x,(v,i)=>v*.46+(x[i-1]||0)*.24+(x[i+1]||0)*.24+(x[i-2]||0)*.03+(x[i+2]||0)*.03);
 const peakList=[];for(let i=2;i<n-2;i++)if(x[i]>.13&&x[i]>=x[i-1]&&x[i]>x[i+1]&&x[i]>=x[i-2]&&x[i]>=x[i+2]){if(peakList.length&&i-peakList.at(-1).i<4){if(x[i]>peakList.at(-1).a)peakList[peakList.length-1]={i,a:x[i]};}else peakList.push({i,a:x[i]});}
 if(peakList.length<9)return null;const total=peakList.reduce((s,p)=>s+p.a,0);const mean=smooth.reduce((s,v)=>s+v,0)/n;
 function corr(l){let a=0,b=0,c=0;for(let i=l;i<n;i++){let u=smooth[i]-mean,v=smooth[i-l]-mean;a+=u*v;b+=u*u;c+=v*v;}return a/Math.sqrt(Math.max(1e-12,b*c));}
 const scores=[];for(let l=12;l<=78;l++){let c=corr(l);scores.push({l,c,score:c+.22*Math.max(0,corr(l*2))+.10*Math.max(0,corr(l*3))-.035*Math.abs(Math.log2(60/(l*STEP)/112))});}
 let best=null,candidates=[];for(const candidate of scores.filter((v,i)=>v.c>=(scores[i-1]?.c??-1)&&v.c>=(scores[i+1]?.c??-1)).sort((a,b)=>b.score-a.score).slice(0,12)){if(candidate.c<.075)continue;for(let d=-.7;d<=.71;d+=.14){let period=(candidate.l+d)*STEP;if(period<.26)continue;let bestPhase=0,bestFit=0;const bins=Math.max(22,Math.round(period/.012)),delta=period/bins,hist=new Float64Array(bins),kernel=new Float64Array(bins);for(const o of peakList){const x=((o.i*STEP/period)%1)*bins,j=Math.floor(x),f=x-j;hist[j]+=o.a*(1-f);hist[(j+1)%bins]+=o.a*f;}for(let j=0;j<bins;j++){const e=Math.min(j,bins-j)*delta;kernel[j]=Math.exp(-.5*(e/.055)**2);}for(let j=0;j<bins;j++){let sum=0;for(let k=0;k<bins;k++)sum+=hist[k]*kernel[(k-j+bins)%bins];if(sum>bestFit){bestFit=sum;bestPhase=j*delta;}}const fit=bestFit/total;let hits=0,count=0;for(let t=bestPhase;t<end-start;t+=period){let j=Math.round(t/STEP),v=0;for(let k=-3;k<=3;k++)v=Math.max(v,x[j+k]||0);hits+=v>.15?1:0;count++;}const coverage=hits/Math.max(1,count);const bpm=60/period, continuity=prior&&Math.abs(Math.log2(bpm/prior.bpm))<.055?.13*prior.confidence:0;const rank=candidate.score+.68*fit+.26*coverage+continuity;const item={...candidate,period,phase:bestPhase,rank,fit,coverage};candidates.push(item);if(!best||rank>best.rank)best=item;}}
 // Prefer a supported tactus over a bar-length alias when the shorter lattice explains far more actual onsets.
 if(best){const tactus=candidates.filter(v=>{const ratio=best.period/v.period,k=Math.round(ratio);return k>=2&&k<=4&&Math.abs(ratio-k)<.06&&v.coverage>=.78&&v.fit>best.fit+.20&&v.c>.35&&v.rank>=best.rank-.16&&v.period>=.31&&v.period<=.82;}).sort((a,b)=>b.rank-a.rank)[0];if(tactus)best=tactus;}
 if(!best||best.c<.10||best.fit<.36||best.coverage<.43)return null;let period=best.period,origin=start+best.phase;const confidence=clamp(.48*best.c+.33*best.fit+.19*best.coverage);if(confidence<.36)return null;
 // Refine a candidate lattice against actual onset timestamps, without letting offbeats reset its phase.
 const observations=[];for(let t=origin;t<=end;t+=period){let j=Math.round((t-start)/STEP),chosen=-1,weight=0;for(let k=-Math.round(period*.17/STEP);k<=Math.round(period*.17/STEP);k++){const z=j+k;if(z<2||z>=n-2)continue;const v=(.65*streams[1][z]+.25*streams[2][z]+.10*x[z])*Math.exp(-.5*(k*STEP/(period*.12))**2);if(v>weight){weight=v;chosen=z;}}if(chosen>=0&&weight>.13){const left=x[chosen-1],mid=x[chosen],right=x[chosen+1],sub=clamp(.5*(left-right)/(Math.min(-1e-8,left-2*mid+right)),-.5,.5);observations.push({k:Math.round((t-origin)/period),t:start+(chosen+sub)*STEP,w:Math.min(1,weight)});}}
 if(observations.length>=8){let sw=0,sx=0,sy=0,sxx=0,sxy=0;for(const o of observations){sw+=o.w;sx+=o.w*o.k;sy+=o.w*o.t;sxx+=o.w*o.k*o.k;sxy+=o.w*o.k*o.t;}const denom=sw*sxx-sx*sx;if(denom>1e-6){const fitted=(sw*sxy-sx*sy)/denom;if(Math.abs(fitted/period-1)<.015){const fittedOrigin=(sy-fitted*sx)/sw;origin+=clamp(fittedOrigin-origin,-.065,.065);period=fitted;}}}
 const beats=[];for(let t=origin;t<=end;t+=period){let j=Math.round((t-start)/STEP);if(j<4||j>n-5)continue;let a=0,b=0;for(let k=-3;k<=3;k++){a=Math.max(a,x[j+k]);b=Math.max(b,streams[1][j+k]);}beats.push({t,a:.40*a+.60*b});}
 const avg=beats.reduce((s,b)=>s+b.a,0)/Math.max(1,beats.length),sd=Math.sqrt(beats.reduce((s,b)=>s+(b.a-avg)**2,0)/Math.max(1,beats.length));let meters=[];
 if(sd>Math.max(.04,avg*.10))for(const m of [2,3,4,5,6,7]){if(beats.length<m*3)continue;for(let p=0;p<m;p++){const a=beats.filter((_,i)=>i%m===p).map(b=>b.a),b=beats.filter((_,i)=>i%m!==p).map(b=>b.a),ma=a.reduce((s,v)=>s+v,0)/a.length,mb=b.reduce((s,v)=>s+v,0)/b.length;const consistency=a.filter(v=>v>avg).length/a.length;meters.push({m,p,score:clamp((ma-mb)/(sd*Math.sqrt(m-1)+1e-8))*consistency*Math.min(1,a.length/4)});}}
 meters.sort((a,b)=>b.score-a.score);const m=meters[0],runner=meters.find(v=>v.m!==m?.m),meterConfidence=m?clamp(m.score*.8+Math.max(0,m.score-(runner?.score||0))*.5):0;return {start,end,period,bpm:60/period,origin,confidence,meter:meterConfidence>.50?m.m:0,meterConfidence,downbeat:meterConfidence>.50?beats[0].t+m.p*period:origin,fit:best.fit,coverage:best.coverage,onsets:peakList.length,anchors:observations.map(o=>({t:o.t,w:o.w}))};
}
// Sustained spectral-band entrances/exits, not instrument identification. Use future samples to validate.
function layers(rows){if(rows.length<100)return [];const start=rows[0].t,end=rows.at(-1).t,step=.25,n=Math.floor((end-start)/step)+1,p=Array.from({length:n},()=>Array(8).fill(0)),count=new Uint32Array(n);for(const r of rows){if(!r.power)continue;const j=Math.floor((r.t-start)/step);if(j<0||j>=n)continue;count[j]++;for(let k=0;k<8;k++)p[j][k]+=r.power[k]||0;}for(let j=0;j<n;j++)p[j]=p[j].map(v=>v/Math.max(1,count[j]));let out=[];for(let j=9;j<n-10;j++){let a=Array(8).fill(0),b=Array(8).fill(0);for(let i=1;i<=8;i++)for(let k=0;k<8;k++){a[k]+=p[j-i][k]/8;b[k]+=p[j+i][k]/8;}const ta=a.reduce((s,v)=>s+v,0),tb=b.reduce((s,v)=>s+v,0);if(Math.max(ta,tb)<1e-6)continue;let best=null;for(let k=0;k<8;k++){let relA=a[k]/Math.max(ta,1e-9),relB=b[k]/Math.max(tb,1e-9),db=10*Math.log10((b[k]+1e-8)/(a[k]+1e-8)),change=relB-relA;if(Math.abs(db)<5||Math.abs(change)<.085||Math.sign(db)!==Math.sign(change))continue;const strength=clamp(Math.abs(change)*2.8+Math.abs(db)*.025);if(!best||strength>best.strength)best={t:start+j*step,type:change>0?'layer-in':'layer-out',band:k,strength};}if(best){ // locate the actual edge within the comparison window, not its leading shoulder
 let edge=j,edgeScore=0;const k=best.band,sign=best.type==='layer-in'?1:-1;for(let z=Math.max(2,j-8);z<=Math.min(n-3,j+8);z++){const before=(p[z-2][k]+p[z-1][k])/2,after=(p[z][k]+p[z+1][k])/2;const jump=sign*(after-before);if(jump>edgeScore){edgeScore=jump;edge=z;}}best.t=start+edge*step;const prev=out.at(-1);if(prev&&best.t-prev.t<3){if(best.strength>prev.strength)out[out.length-1]=best;}else out.push(best);}}return out;}
// Keep pulse phase independent of uncertain meter and require sustained evidence for tempo changes.
const meterMod=(x,m)=>(x%m+m)%m;
// A same-numerator rephase has a separate evidence challenger. It cannot move the pulse lattice.
function createGridTracker(){let stable=null,challenger=null,votes=0,lastEvidence=-Infinity,meterVotes=0,meterCandidate=0,phaseProposal=null;return {get prior(){return stable;},update(candidate,end){
 if(!Number.isFinite(end))return stable?{...stable,held:true}:null;
 if(stable&&end<=lastEvidence){phaseProposal=null;return {...stable,held:true};}
 const fresh=candidate&&candidate.confidence>=.40&&candidate.coverage>=.43;
 if(!fresh){phaseProposal=null;if(stable&&end-lastEvidence<=8)return {...stable,end,confidence:stable.confidence*Math.max(.72,1-(end-lastEvidence)*.035),held:true};stable=null;challenger=null;votes=0;meterVotes=0;meterCandidate=0;return null;}
 if(stable&&Math.abs(candidate.bpm/stable.bpm-1)>.055){phaseProposal=null;if(challenger&&Math.abs(candidate.bpm/challenger.bpm-1)<.04)votes++;else votes=1;challenger=candidate;if(votes<3&&end-lastEvidence<=10)return {...stable,end,confidence:stable.confidence*.84,held:true};stable=null;meterVotes=0;meterCandidate=0;}
 challenger=null;votes=0;lastEvidence=end;
 const prev=stable;let period=candidate.period,origin=candidate.origin;
 if(prev){const ref=(candidate.start+candidate.end)/2,oldBeat=Math.round((ref-prev.origin)/prev.period),oldTime=prev.origin+oldBeat*prev.period,newTime=candidate.origin+Math.round((oldTime-candidate.origin)/candidate.period)*candidate.period;period=prev.period*.72+candidate.period*.28;const correction=clamp((newTime-oldTime)*.70,-.060,.060);origin=oldTime+correction-oldBeat*period;}
 if(candidate.meter&&candidate.meterConfidence>=.55){if(candidate.meter===meterCandidate)meterVotes++;else{meterCandidate=candidate.meter;meterVotes=1;}}else {meterVotes=Math.max(0,meterVotes-1);if(!meterVotes)meterCandidate=0;}
 const meter=meterVotes>=2?meterCandidate:0;let downbeat=origin,meterPhase=prev?.meter===meter?prev.meterPhase:null;
 if(meter){
  const ref=prev?.meter===meter?prev.downbeat:candidate.downbeat;downbeat=origin+Math.round((ref-origin)/period)*period;
  // Candidate windows overlap; require genuinely advancing, strong, corroborated evidence.
  const strong=!candidate.held&&prev?.meter===meter&&candidate.meter===meter&&candidate.meterConfidence>=.70&&candidate.confidence>=.68&&candidate.coverage>=.70&&candidate.fit>=.60&&Number.isInteger(candidate.onsets)&&candidate.onsets>=meter*3&&Number.isFinite(candidate.start)&&Number.isFinite(candidate.end)&&Math.abs(candidate.end-end)<.15&&candidate.end-candidate.start>=meter*period*3-.20&&Number.isFinite(candidate.downbeat)&&candidate.downbeat>=Math.max(0,candidate.start-60)&&candidate.downbeat<=candidate.end&&Math.abs(candidate.period/period-1)<.025;
  // Do not stack another revision while any current analysis window still spans the last activation.
  if(strong&&(!meterPhase||candidate.start>=meterPhase.applyAt-.05)){
   const near=candidate.downbeat+Math.round((end-candidate.downbeat)/(candidate.period*meter))*candidate.period*meter;
   const q=(near-origin)/period,k=Math.round(q),oldK=Math.round((downbeat-origin)/period),shift=meterMod(k-oldK,meter);
   if(Math.abs(q-k)>.12||!shift)phaseProposal=null;
   else{
    const spacing=Math.max(1.9,.70*meter*period);
    if(!phaseProposal||phaseProposal.shift!==shift||phaseProposal.meter!==meter||end-phaseProposal.last>Math.max(12,spacing*3))phaseProposal={shift,meter,votes:1,first:end,last:end};
    else if(end-phaseProposal.last>=spacing-.001){phaseProposal.votes++;phaseProposal.last=end;}
    if(phaseProposal.votes>=3&&end-phaseProposal.first>=2*spacing-.01){
     const signed=shift>meter/2?shift-meter:shift,before=downbeat,after=origin+(oldK+signed)*period;
     // First subsequent pulse, not the current partial interval, can present the new count.
     const applyAt=origin+(Math.floor((end-origin)/period+1e-7)+1)*period;
     const beforeBars=Math.floor((end-before)/(period*meter)+1e-7),afterBars=Math.floor((end-after)/(period*meter)+1e-7);
     meterPhase={meter,period,confirmedAt:end,applyAt,before,after,beforeNear:before+beforeBars*meter*period,afterNear:after+afterBars*meter*period,beforeBars,afterBars};
     downbeat=after;phaseProposal=null;
    }
   }
  }else phaseProposal=null;
 }else phaseProposal=null;
 // Keep the same confirmed revision, but refresh its near-anchor on the current accepted lattice.
 // Native windows later in the recording can then map to real ticks without extrapolating from an old bar.
 if(meterPhase&&meterPhase===prev?.meterPhase){
  const shift=Math.round((meterPhase.after-meterPhase.before)/meterPhase.period),after=downbeat,before=after-shift*period;
  const beforeBars=Math.floor((end-before)/(period*meter)+1e-7),afterBars=Math.floor((end-after)/(period*meter)+1e-7);
  meterPhase={...meterPhase,period,before,after,beforeNear:before+beforeBars*meter*period,afterNear:after+afterBars*meter*period,beforeBars,afterBars};
 }
 stable={...candidate,period,bpm:60/period,origin,meter,downbeat,held:false};if(meterPhase)stable.meterPhase=meterPhase;return stable;
 }};}
function beatTime(model,k){const predicted=model.origin+k*model.period,anchors=model.anchors||[];let lo=0,hi=anchors.length;while(lo<hi){const m=(lo+hi)>>1;if(anchors[m].t<predicted)lo=m+1;else hi=m;}let best=null,d=model.period*.14;for(let i=Math.max(0,lo-2);i<Math.min(anchors.length,lo+2);i++){const a=anchors[i],diff=Math.abs(a.t-predicted);if(diff<d&&a.w>.18){best=a;d=diff;}}return best?predicted+(best.t-predicted)*.78:predicted;}
// Evaluate only phase revisions whose confirmed timestamp AND next full pulse have arrived.
// Near anchors prevent long-track period drift; the stored bar-offset preserves the existing phrase index.
function phaseIndex(model,change,after,ticks=null){
 if(!change||change.meter!==model.meter||!Number.isFinite(change.period)||Math.abs(change.period/model.period-1)>.055)return null;
 const near=after?change.afterNear:change.beforeNear,bars=after?change.afterBars:change.beforeBars;
 if(!Number.isFinite(near)||!Number.isInteger(bars))return null;
 if(ticks){
  let lo=0,hi=ticks.length;while(lo<hi){const mid=(lo+hi)>>1;if(ticks[mid]<near)lo=mid+1;else hi=mid;}
  const k=[lo-1,lo].filter(i=>i>=0&&i<ticks.length).sort((a,b)=>Math.abs(ticks[a]-near)-Math.abs(ticks[b]-near))[0];
  return Number.isInteger(k)&&Math.abs(ticks[k]-near)<=.17*model.period?k-bars*change.meter:null;
 }
 const q=(near-model.origin)/model.period,k=Math.round(q);
 return Math.abs(q-k)<=.17?k-bars*change.meter:null;
}
function presentMeterPhase(model,t,at,origin,ticks=null){
 const fallback=meter=>meter?Math.round((model.downbeat-origin)/model.period):0,change=model.meterPhase,m=model.meter||0;
 if(!change)return {offset:fallback(m),meter:m};
 if(change.meter!==m||!Number.isFinite(change.confirmedAt)||change.confirmedAt<0||!Number.isFinite(change.applyAt)||change.applyAt<=change.confirmedAt||change.applyAt-change.confirmedAt>1.9||!Number.isFinite(change.before)||!Number.isFinite(change.after))return {offset:Number.isFinite(change.before)?Math.round((change.before-origin)/model.period):0,meter:Number.isFinite(change.before)?m:0};
 const old=phaseIndex(model,change,false,ticks),next=phaseIndex(model,change,true,ticks);
 const active=!model.held&&t>=change.applyAt&&at>=change.applyAt-.0001&&t>=change.confirmedAt;
 if(old===null||next===null)return {offset:m?Math.round((change.before-origin)/model.period):0,meter:m};
 return {offset:active?next:old,meter:m,...(active?{meterPhase:change}:{})};
}
function grooveAt(model,t){if(!model||!Number.isFinite(t))return null;if(model.native&&model.ticks?.length>1){const ticks=model.ticks;let lo=0,hi=ticks.length;while(lo<hi){const mid=(lo+hi)>>1;if(ticks[mid]<=t)lo=mid+1;else hi=mid;}const k=lo-1;if(k>=0&&k<ticks.length-1){const at=ticks[k],next=ticks[k+1],phase=clamp((t-at)/(next-at),0,.999999),phaseState=presentMeterPhase(model,t,at,ticks[0],ticks),m=phaseState.meter,offset=phaseState.offset,barBeat=k-offset;return {...(phaseState.meterPhase?{meterPhase:phaseState.meterPhase}:{}),bpm:model.bpm,confidence:model.confidence,beat:k,phase,meter:m,meterConfidence:model.meterConfidence,beatInBar:m?((barBeat%m)+m)%m+1:0,bar:m?Math.floor(barBeat/m):null,phrase:m?(((barBeat%(m*4))+m*4)%(m*4)+phase)/(m*4):0,period:next-at,nominalPeriod:model.period,measured:true,evidenceEnd:model.end,origin:ticks[0],beatTime:at,nextBeatTime:next,offset,native:true};}}const f=(t-model.origin)/model.period;let beat=Math.floor(f),at=beatTime(model,beat),next=beatTime(model,beat+1);if(t<at){beat--;next=at;at=beatTime(model,beat);}else if(t>=next){beat++;at=next;next=beatTime(model,beat+1);}const phase=clamp((t-at)/Math.max(.05,next-at),0,.999999),phaseState=presentMeterPhase(model,t,at,model.origin),m=phaseState.meter,offset=phaseState.offset,barBeat=beat-offset;return {...(phaseState.meterPhase?{meterPhase:phaseState.meterPhase}:{}),bpm:model.bpm,confidence:model.confidence,beat,phase,meter:m,meterConfidence:model.meterConfidence,beatInBar:m?((barBeat%m)+m)%m+1:0,bar:m?Math.floor(barBeat/m):null,phrase:m?(((barBeat%(m*4))+m*4)%(m*4)+phase)/(m*4):0,period:next-at,nominalPeriod:model.period,measured:!model.held&&Math.abs(at-(model.origin+beat*model.period))>.002&&Math.abs(next-(model.origin+(beat+1)*model.period))>.002,evidenceEnd:model.end,origin:model.origin,beatTime:at,nextBeatTime:next,offset,held:!!model.held};}
function modelAt(models,t,tempoPrior=null){if(!models?.length)return null;const candidates=models.filter(m=>t>=m.start-1&&t<=m.end+1&&m.confidence>=.32&&(!m.native||t>=m.ticks[0]&&t<m.ticks.at(-1)));let best=null,rank=-Infinity;for(const m of candidates){const g=grooveAt(m,t);if(!g)continue;const prior=tempoPrior?.filter(v=>Math.abs(v.bpm/m.bpm-1)<.045).reduce((a,b)=>Math.max(a,b.p),0)||0;let agreement=0;for(const q of candidates){if(q===m||q.native===m.native||Math.abs(q.bpm/m.bpm-1)>.05)continue;const h=grooveAt(q,t);if(!h)continue;const d=Math.abs(g.beatTime-h.beatTime),phase=Math.min(d,Math.abs(d-g.period));agreement=Math.max(agreement,q.confidence*Math.exp(-phase/.11));}const margin=Math.max(0,Math.min(t-m.start,m.end-t));const score=m.confidence*2.1+agreement*.75+prior*.45+Math.min(1,margin/8)*.18-(m.held?.30:0)+(m.native?.13:0)-Math.abs(t-(m.start+m.end)/2)*.009;if(score>rank){rank=score;best={...m,agreement};}}if(best&&best.confidence<.47&&best.agreement<.35)return null;
 if(best){
  // A higher-ranked overlapping old window may not revoke a confirmed compatible phase.
  const confirmed=candidates.filter(x=>!x.held).map(x=>x.meterPhase).filter(x=>x&&x.meter===best.meter&&x.confirmedAt<=t&&x.applyAt<=t&&phaseIndex(best,x,false,best.native?best.ticks:null)!==null&&phaseIndex(best,x,true,best.native?best.ticks:null)!==null).sort((a,b)=>b.applyAt-a.applyAt)[0];
  if(confirmed&&(!best.meterPhase||confirmed.applyAt>best.meterPhase.applyAt))best={...best,downbeat:confirmed.after,meterPhase:confirmed};
 }
 return best;}
function build(rows,duration,boundaries=[]){const models=[],tracker=createGridTracker();let lo=0,hi=0;for(let start=0;start<duration;start+=8){while(lo<rows.length&&rows[lo].t<start)lo++;while(hi<rows.length&&rows[hi].t<Math.min(duration,start+32))hi++;const window=rows.slice(lo,hi);const m=tracker.update(grid(window,tracker.prior),window.at(-1)?.t??start);if(m)models.push(m);if(start+32>=duration)break;}return {models,boundaries:boundaries.filter(b=>b.t>0),layers:layers(rows),duration};}
function events(map,t,horizon=30,audibleGrid=undefined){const out=[];if(!map)return out;for(const v of map.structureEvents||[])if(v.t>=t-.25&&v.t<=t+horizon)out.push(v);for(const l of map.layers||[])if(l.t>=t-.2&&l.t<=t+horizon)out.push(l);for(const b of map.boundaries||[])if(b.t>=t-.1&&b.t<=t+horizon)out.push({t:b.t,type:'section',strength:b.novelty||.5,id:b.id});if(audibleGrid!==undefined){const g=audibleGrid;if(g&&g.confidence>=.45){const limit=Math.min(horizon,g.held?2:8),period=g.nominalPeriod||g.period;let at=g.beatTime,next=g.nextBeatTime,measured=!!g.measured,nextMeasured=!!g.measured;const m=modelAt(map.models,t),observed=grooveAt(m,t);const aligned=observed&&Math.abs(observed.beatTime-g.beatTime)<.09&&Math.abs(observed.nextBeatTime-g.nextBeatTime)<.12&&!g.held;for(let k=0;k<Math.min(180,Math.ceil(limit/Math.max(.23,period))+5);k++){if(at>t+limit)break;const down=!!g.meter&&g.meterConfidence>=.55&&g.beatInBar>=1&&((g.beatInBar-1+k)%g.meter===0);if(at>=t-.1)out.push({t:at,type:down?'downbeat':'beat',strength:down?.85:.45,confidence:g.confidence*(k>1&&!measured?.80:1),measured});at=next;measured=nextMeasured;const future=aligned&&at<m.end?grooveAt(m,at+.002):null;const valid=future&&Math.abs(future.beatTime-at)<.08&&future.nextBeatTime>at+.15;next=valid?future.nextBeatTime:at+period;nextMeasured=!!(valid&&future.measured);}}return out.sort((a,b)=>a.t-b.t);}const m=modelAt(map.models,t);if(m&&m.confidence>=.40){const g=grooveAt(m,t);for(let k=0;k<Math.min(180,Math.ceil(horizon/m.period)+2);k++){const beat=g.beat+k,at=m.native&&m.ticks[beat]!=null?m.ticks[beat]:beatTime(m,beat);if(at<t-.1||at>t+horizon)continue;const barBeat=beat-g.offset,down=m.meter&&((barBeat%m.meter)+m.meter)%m.meter===0;out.push({t:at,type:down?'downbeat':'beat',strength:down?.85:.45,confidence:m.confidence,bar:down?Math.floor(barBeat/m.meter):null,phraseStart:!!down&&Math.floor(barBeat/m.meter)%4===0});}}return out.sort((a,b)=>a.t-b.t);}
root.SplatMusicalEvents={grid,grooveAt,modelAt,build,events,layers,createGridTracker};if(typeof module!=='undefined')module.exports=root.SplatMusicalEvents;
})(globalThis);
