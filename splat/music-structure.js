/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
/* Low-cost, local descriptor-based musical change detection; not trained instrument classification. */
(function(root){'use strict';const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));const sum=a=>a.reduce((s,x)=>s+x,0);const norm=a=>{const n=sum(a)||1;return a.map(x=>x/n);};const dist=(a,b)=>sum(a.map((x,i)=>Math.abs(x-b[i])))/2;
function chord(c){if(sum(c)<1e-7)return null;const n=norm(c),scores=[];for(let root=0;root<12;root++)for(const mode of ['major','minor']){const a=[root,(root+(mode==='major'?4:3))%12,(root+7)%12];scores.push({root,mode,score:n[a[0]]*.95+n[a[1]]+n[a[2]]*.9});}scores.sort((a,b)=>b.score-a.score);let s=scores[0];return {...s,confidence:clamp((s.score-.40)*2)*clamp((s.score-scores[1].score)*9)};}
// Optional offline descriptor recurrence: preserve the time order of eight phase cells.
// Never infer a repeated motif from a partial, silent or sparse segment.
function orderedSignature(f,lo,hi){
 const whole=f.slice(lo,hi),valid=whole.filter(x=>x.valid&&x.db>-65&&sum(x.p)>1e-7);
 if(whole.length<16||whole.length>120||valid.length/whole.length<.875)return null;
 const meanDb=sum(valid.map(x=>x.db))/valid.length,meanFlux=sum(valid.map(x=>x.flux))/valid.length;
 const cells=[];
 for(let k=0;k<8;k++){
  const rows=whole.slice(Math.floor(k*whole.length/8),Math.floor((k+1)*whole.length/8)).filter(x=>x.valid&&x.db>-65&&sum(x.p)>1e-7);
  if(!rows.length)return null;
  const mean=v=>sum(rows.map(v))/rows.length;
  cells.push({p:norm(Array.from({length:8},(_,i)=>mean(x=>x.p[i]))),c:norm(Array.from({length:12},(_,i)=>mean(x=>x.c[i]))),db:clamp((mean(x=>x.db)-meanDb)/12,-1,1),flux:Math.min(2,mean(x=>x.flux)/Math.max(.01,meanFlux))});
 }
 return {length:whole.length,cells};
}
function orderedDistance(a,b){
 if(!a||!b||Math.min(a.length,b.length)/Math.max(a.length,b.length)<.8)return Infinity;
 const costs=a.cells.map((x,i)=>{const y=b.cells[i],tonal=Math.max(...x.c)>.16&&Math.max(...y.c)>.16;
 return (tonal?.65:.85)*dist(x.p,y.p)+(tonal?.20*dist(x.c,y.c):0)+.10*Math.min(1,Math.abs(x.flux-y.flux))+.05*Math.min(1,Math.abs(x.db-y.db));});
 const score=sum(costs)/8;
 return score<=.10&&costs.filter(x=>x<=.14).length>=6?score:Infinity;
}
function analyze(rows,{orderedMotifs=false}={}){if(rows.length<60)return {events:[],segments:[]};const start=rows[0].t,step=.5,n=Math.min(16000,Math.floor((rows.at(-1).t-start)/step)+1),bins=Array.from({length:n},()=>({p:Array(8).fill(0),c:Array(12).fill(0),flux:0,n:0}));for(const r of rows){if(!r.power)continue;const b=bins[Math.floor((r.t-start)/step)];if(!b)continue;b.n++;b.flux+=r.onset||0;for(let k=0;k<8;k++)b.p[k]+=r.power[k]||0;for(let k=0;k<12;k++)b.c[k]+=r.chroma?.[k]||0;}
const f=bins.map(b=>({p:norm(b.p),c:norm(b.c),db:10*Math.log10(Math.max(1e-12,sum(b.p)/Math.max(1,b.n))),flux:b.flux/Math.max(1,b.n),valid:b.n>0}));const avg=(i,j)=>{let p=Array(8).fill(0),c=Array(12).fill(0),db=0,flux=0,n=0;for(let k=i;k<j;k++){const x=f[k];if(!x?.valid)continue;n++;p=p.map((v,l)=>v+x.p[l]);c=c.map((v,l)=>v+x.c[l]);db+=x.db;flux+=x.flux;}return {p:norm(p),c:norm(c),db:db/Math.max(1,n),flux:flux/Math.max(1,n),n};};
const candidates=[];for(let j=6;j<n-6;j++){const a=avg(j-6,j),b=avg(j,j+6);if(a.n<5||b.n<5||Math.max(a.db,b.db)<-65)continue;const spectral=dist(a.p,b.p),harmonic=sum(a.c)&&sum(b.c)?dist(a.c,b.c):0,db=b.db-a.db,percussion=Math.abs(b.flux-a.flux)/(Math.max(a.flux,b.flux,1e-4));const novelty=.55*spectral+.30*harmonic+.15*percussion;let edge=j,bestEdge=-1;for(let k=Math.max(2,j-3);k<=Math.min(n-2,j+3);k++){const l=avg(k-2,k),r=avg(k,k+2);if(l.n<2||r.n<2)continue;const score=.65*dist(l.p,r.p)+.35*dist(l.c,r.c)+.12*Math.min(1,Math.abs(l.db-r.db)/12);if(score>bestEdge){edge=k;bestEdge=score;}}const t=start+edge*step;const ca=chord(a.c),cb=chord(b.c);if(novelty>.22)candidates.push({t,type:'section',strength:clamp(novelty*2.7),novelty:clamp(novelty*2.7)});if(Math.abs(db)>5&&spectral<.45)candidates.push({t,type:db>0?'rise':'fall',strength:clamp(Math.abs(db)/12)});if(harmonic>.30&&ca?.confidence>.20&&cb?.confidence>.20&&(ca.root!==cb.root||ca.mode!==cb.mode))candidates.push({t,type:'harmony',strength:clamp(harmonic*1.6),chord:cb});}
// Multi-second dynamics and texture corroborate a drop; do not classify one loud sample as a section.
 for(let j=12;j<n-6;j++){const before=avg(j-8,j),after=avg(j,j+6),lead=avg(j-12,j-8);if(before.n<7||after.n<5||lead.n<2||after.db<-55)continue;
 const lift=after.db-before.db,fluxRatio=(after.flux+1e-5)/(before.flux+1e-5),bassGain=(after.p[0]+after.p[1])-(before.p[0]+before.p[1]);
 const sustained=f.slice(j,j+6).filter(x=>x.valid&&x.db>before.db+3).length;
 if(lift>4.0&&sustained>=4&&fluxRatio>1.22&&(bassGain>.055||dist(before.p,after.p)>.15)){let edge=j,score=-Infinity;for(let k=j-2;k<=j+2;k++){const a=avg(k-2,k),b=avg(k,k+2),v=(b.db-a.db)/10+dist(a.p,b.p)+(b.flux-a.flux)/Math.max(.001,b.flux,a.flux);if(v>score){score=v;edge=k;}}const t=start+edge*step;candidates.push({t,type:'drop',strength:clamp(.60+lift/30+Math.max(0,bassGain)*.4),estimated:true,confirmedAt:start+(j+6)*step});
 if(before.db-lead.db>1.8||before.flux>lead.flux*1.35)candidates.push({t:Math.max(start,t-4),type:'buildup',strength:clamp(.57+Math.max(0,before.db-lead.db)/20),estimated:true,confirmedAt:start+(j+6)*step});}
 }
 const events=[];for(const e of candidates.sort((a,b)=>b.strength-a.strength)){if(!events.some(x=>x.type===e.type&&Math.abs(x.t-e.t)<(e.type==='section'?10:e.type==='drop'||e.type==='buildup'?9:5)))events.push(e);}events.sort((a,b)=>a.t-b.t);const segments=[],representatives=[];const edges=[start,...events.filter(e=>e.type==='section').map(e=>e.t),start+n*step];for(let i=0;i<edges.length-1;i++){const a=avg(Math.max(0,Math.round((edges[i]-start)/step)),Math.round((edges[i+1]-start)/step));if(a.n<4)continue;let prior=null;if(orderedMotifs){const sig=orderedSignature(f,Math.max(0,Math.round((edges[i]-start)/step)),Math.round((edges[i+1]-start)/step));if(sig){let best=Infinity;for(const r of representatives){const d=orderedDistance(sig,r.sig);if(d<best){best=d;prior=r;}}if(!prior)representatives.push({id:i+1,sig});}}else prior=segments.find(x=>Math.abs(x.db-a.db)<7&&dist(x.p,a.p)<.12&&sum(a.c)>0&&dist(x.c,a.c)<.18);segments.push({t:edges[i],end:edges[i+1],id:prior?.id??i+1,returning:!!prior,...a,chord:chord(a.c)});}return {events,segments};}
root.SplatMusicStructure={analyze,chord};if(typeof module!=='undefined')module.exports=root.SplatMusicStructure;
})(globalThis);
