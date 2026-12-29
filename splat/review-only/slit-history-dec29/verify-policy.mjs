import {SLIT_LAYERS,slitHistoryProfile,slitEnvelope,createSlitHistoryController,slitSelectAge} from './slit-study.mjs';
let checks=0;const assert=(ok,msg)=>{checks++;if(!ok)throw Error(msg);};
for(let w=8;w<=8192;w+=137)for(let h=8;h<=8192;h+=131){const r=slitHistoryProfile(w,h);assert(r.width<=512&&r.height<=320&&r.layers===8&&r.bytes<=5242880,'resource bound');assert(r.width<=Math.max(1,w/2)&&r.height<=Math.max(1,h/2),'history downsample');}
for(const d of [[0,0],[8193,100],[100,8193],[10.5,20],[NaN,10]])assert(slitHistoryProfile(...d)===null,'bad source size');
for(let i=0;i<=3600;i++){const age=i/100,a=slitEnvelope(age);assert(a>=0&&a<=1,'amount');if(age<=3||age>=33)assert(a===0,'clean in/out');if(age>=8&&age<=26)assert(a===1,'peak');}
for(const f of [24,30,60,120]){const o={},r=createSlitHistoryController();assert(r.begin(o),'owner');let captures=0,last=-Infinity;
 for(let n=0;n<f*10;n++){const t=n/f,g=r.offer({owner:o,seq:n,time:t,verified:true,discontinuity:false});
  assert(g.kind!=='hold','continuous actual time');if(g.kind==='capture'){assert(t-last>=.125-1e-8,'cadence');last=t;captures++;assert(r.plan(o)===null,'pending cannot render');assert(r.commit(g.ticket,true),'actual capture committed');}
  const p=r.plan(o);if(p){assert(p.count<=8&&new Set(p.layers).size===p.layers.length,'ring bounded unique slots');assert(p.ages.every((x,i)=>x>=0&&x<=1&&(i===0||x>=p.ages[i-1])),'timestamp ages');assert(p.seq===n,'current frame owner');assert(r.plan({})===null,'foreign owner cannot render');
    for(let s=0;s<12;s++){let target=.12+.70*s/11,i=slitSelectAge(p.ages,target);if(i>=0){assert(p.ages[i]>=.02&&Math.abs(p.ages[i]-target)<.105,'nearest actual age');assert(p.ages.every(x=>x<.02||Math.abs(x-target)>=Math.abs(p.ages[i]-target)-1e-9),'closest, not ordinal');}}
  }
 }
 assert(captures>55&&captures<=80,'eight Hz ceiling');r.reset();assert(r.plan(o)===null,'reset excludes stale data');
}
function seeded(){const o={},r=createSlitHistoryController();r.begin(o);for(let n=0;n<4;n++){const g=r.offer({owner:o,seq:n,time:n*.125,verified:true,discontinuity:false});assert(r.commit(g.ticket,true),'seed');}assert(r.plan(o)?.count===4,'seeded');return {r,o};}
const invalid=[
 x=>({...x,owner:{}}),x=>({...x,verified:false}),x=>({...x,seq:3}),x=>({...x,time:.375}),x=>({...x,time:1}),x=>({...x,time:NaN}),x=>({...x,discontinuity:true}),x=>({...x,discontinuity:undefined}),x=>({...x,time:-1})];
for(const f of invalid){const {r,o}=seeded();assert(r.offer(f({owner:o,seq:4,time:.5,verified:true,discontinuity:false})).kind==='hold','guard rejects');assert(r.plan(o)===null,'guard clears history');}
for(const test of ['failure','foreign-ticket','missing-commit']){const {r,o}=seeded(),g=r.offer({owner:o,seq:4,time:.5,verified:true,discontinuity:false});assert(g.kind==='capture','ticket');if(test==='failure')assert(!r.commit(g.ticket,false),'failed write');if(test==='foreign-ticket')assert(!r.commit({...g.ticket},true),'forged ticket');if(test==='missing-commit')assert(r.offer({owner:o,seq:5,time:.625,verified:true,discontinuity:false}).kind==='hold','pending lost');assert(r.plan(o)===null,'old ring invalidated');}
console.log(JSON.stringify({checks,native:false,historyBytesMax:5242880}));
