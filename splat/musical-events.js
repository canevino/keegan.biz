/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
/* Shared onset-grid and accent analysis. Estimates meter in tactus beats, not a notated denominator. */
(function(root){'use strict';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const STEP=.025;
function grid(rows){
 if(rows.length<40||rows.at(-1).t-rows[0].t<7)return null;
 const start=rows[0].t,end=rows.at(-1).t,n=Math.floor((end-start)/STEP)+1,x=new Float64Array(n),low=new Float64Array(n);
 // Deposit detected onset energy on a regular grid, without duplicating pulses across time bins.
 for(const r of rows){const j=Math.round((r.t-start)/STEP);if(j>=0&&j<n){x[j]=Math.max(x[j],r.onset||0);low[j]=Math.max(low[j],r.low||0);}}
 let peak=0,energy=0;for(const v of x){peak=Math.max(peak,v);energy+=v*v;}if(peak<.025||energy<.015)return null;
 const mean=x.reduce((s,v)=>s+v,0)/n;
 function corr(l){let a=0,b=0,c=0;for(let i=l;i<n;i++){const u=x[i]-mean,v=x[i-l]-mean;a+=u*v;b+=u*u;c+=v*v;}return a/Math.sqrt(Math.max(1e-12,b*c));}
 const scores=[];for(let l=11;l<=60;l++){const c=corr(l),harm=l*2<n/2?corr(l*2):0;scores.push({l,c,score:c+.18*Math.max(0,harm)-.025*Math.abs(Math.log2(60/(l*STEP)/110))});}
 const peaks=scores.filter((v,i)=>v.c>=(scores[i-1]?.c??-1)&&v.c>=(scores[i+1]?.c??-1)).sort((a,b)=>b.score-a.score).slice(0,10);
 const total=x.reduce((s,v)=>s+v,0);let best=null;
 for(const candidate of peaks){if(candidate.c<.18)continue;const l=candidate.l,cm=corr(l-1),cp=corr(l+1),den=cm-2*candidate.c+cp,delta=Math.abs(den)>1e-6?clamp(.5*(cm-cp)/den,-.5,.5):0,period=(l+delta)*STEP;let bestPhase=0,bestSum=-1;for(let p=0;p<period;p+=STEP/2){let sum=0;for(let j=0;j<n;j++)if(x[j]>0){const k=(j*STEP-p)/period,d=Math.abs(k-Math.round(k))*period;sum+=x[j]*Math.exp(-.5*(d/.055)**2);}if(sum>bestSum){bestSum=sum;bestPhase=p;}}
 const fit=bestSum/Math.max(1e-9,total),rank=candidate.score+.65*fit;if(!best||rank>best.rank)best={...candidate,period,phase:bestPhase,rank,fit};}
 if(!best||best.c<.20)return null;
 const period=best.period,origin=start+best.phase,beats=[];for(let t=origin;t<=end;t+=period){if(t<start+.06||t>end-.06)continue;let a=0,b=0;const j=Math.round((t-start)/STEP);for(let i=Math.max(0,j-3);i<=Math.min(n-1,j+3);i++){a=Math.max(a,x[i]);b=Math.max(b,low[i]);}beats.push({t,a:.62*a+.38*b});}
 const count=beats.filter(b=>b.a>peak*.10).length,coverage=count/Math.max(1,beats.length);const confidence=clamp(.72*best.c+.28*coverage);if(confidence<.36)return null;
 // Accent consistency across repeated groups. Unaccented beats cannot establish a meter.
 const avg=beats.reduce((s,b)=>s+b.a,0)/Math.max(1,beats.length),variance=beats.reduce((s,b)=>s+(b.a-avg)**2,0)/Math.max(1,beats.length),sd=Math.sqrt(variance);let meters=[];
 if(sd>Math.max(.015,avg*.10))for(const m of [2,3,4,5,6,7]){if(beats.length<m*3)continue;for(let p=0;p<m;p++){const accents=beats.filter((_,i)=>i%m===p).map(b=>b.a);const rest=beats.filter((_,i)=>i%m!==p).map(b=>b.a);const ma=accents.reduce((s,v)=>s+v,0)/accents.length,mr=rest.reduce((s,v)=>s+v,0)/rest.length;const consistency=accents.filter(a=>a>avg).length/accents.length;const separation=clamp((ma-mr)/(sd*Math.sqrt(m-1)+1e-8));meters.push({m,p,score:separation*consistency*Math.min(1,accents.length/4)});}}
 meters.sort((a,b)=>b.score-a.score);const m=meters[0],runner=meters.find(v=>v.m!==m?.m);const meterConfidence=m?clamp(m.score*.8+Math.max(0,m.score-(runner?.score||0))*.5):0;
 const first=beats[0]?.t??origin,downbeat= m&&meterConfidence>.50?first+m.p*period:origin;
 return {start,end,period,bpm:60/period,origin,confidence,meter:meterConfidence>.50?m.m:0,meterConfidence,downbeat};
}
function grooveAt(model,t){if(!model||!Number.isFinite(t))return null;const f=(t-(model.meter?model.downbeat:model.origin))/model.period,beat=Math.floor(f),phase=f-beat,m=model.meter;return {bpm:model.bpm,confidence:model.confidence,beat,phase,meter:m,meterConfidence:model.meterConfidence,beatInBar:m?((beat%m)+m)%m+1:0,bar:m?Math.floor(beat/m):null,phrase:m?(((beat%(m*4))+m*4)%(m*4)+phase)/(m*4):0,period:model.period,origin:model.meter?model.downbeat:model.origin};}
function modelAt(models,t){if(!models?.length)return null;let best=null,d=Infinity;for(const m of models){const dist=Math.abs(t-(m.start+m.end)/2);if(dist<d){d=dist;best=m;}}return best&&t>=best.start-2&&t<=best.end+2?best:null;}
function build(rows,duration,boundaries=[]){const models=[];let lo=0,hi=0;for(let start=0;start<duration;start+=8){while(lo<rows.length&&rows[lo].t<start)lo++;while(hi<rows.length&&rows[hi].t<Math.min(duration,start+32))hi++;const window=rows.slice(lo,hi);const m=grid(window);if(m)models.push(m);if(start+32>=duration)break;}return {models,boundaries:boundaries.filter(b=>b.t>0),duration};}
function events(map,t,horizon=30){const out=[];if(!map)return out;for(const b of map.boundaries||[])if(b.t>=t-.1&&b.t<=t+horizon)out.push({t:b.t,type:'section',strength:b.novelty||.5,id:b.id});const m=modelAt(map.models,t);if(m&&m.confidence>=.52){const g=grooveAt(m,t);for(let k=0;k<Math.min(180,Math.ceil(horizon/m.period)+2);k++){const beat=g.beat+k,at=g.origin+beat*m.period;if(at<t-.1||at>t+horizon)continue;const down=m.meter&&((beat%m.meter)+m.meter)%m.meter===0;out.push({t:at,type:down?'downbeat':'beat',strength:down?.85:.45,confidence:m.confidence,bar:down?Math.floor(beat/m.meter):null,phraseStart:!!down&&Math.floor(beat/m.meter)%4===0});}}return out.sort((a,b)=>a.t-b.t);}
root.SplatMusicalEvents={grid,grooveAt,modelAt,build,events};if(typeof module!=='undefined')module.exports=root.SplatMusicalEvents;
})(globalThis);
