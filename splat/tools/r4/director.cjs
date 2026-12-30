/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Full actual pure-module seeded regression. No rendered/audio acceptance.
const {execFileSync}=require('node:child_process'),{readFileSync}=require('node:fs'),{join}=require('node:path');
const root=execFileSync('git',['rev-parse','--show-toplevel'],{encoding:'utf8'}).trim();
const files=['composition.js','review-next1-auto1-composition-cuelease2.js','review-next1-auto1-composition-palette1.js'].map(x=>'splat/engine/'+x);
const before=files.map(path=>execFileSync('git',['show','c5d73491e270eab16c0764f8c4d9b3051bd9466a:'+path],{cwd:root,encoding:'utf8'}));
const after=files.map(path=>readFileSync(join(root,path),'utf8'));
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
function make(s,name='createCompositionDirector'){return new Function(s.replace(/^export /gm,'')+'\nreturn '+name+';')()}
function rng(){let v=12345;return ()=>((v=(Math.imul(v,1664525)+1013904223)>>>0)/4294967296)}
const base={scene:'head',enabled:true,available:true,hardSettled:true,settled:true,maxCopies:4,canNavigate:true,spatialReady:true,cloudReady:true,track:'fixture'};
function run(s,mode,planned=false){const d=planned?make(s,'createPlannedCompositionDirector')(12345):make(s)(rng()),trace=[],leases=[];let last=null,count=0;for(let i=0;i<600;i++){const t=i*.1;const story=mode==='rolling'?{major:{type:'buildup',strength:.8,t:t+1}}:mode==='fixed'?{major:{type:'buildup',strength:.8,t:1}}:{};if(planned)story.energy=.42;const p=d.update(.1,{...base,time:t,story,musicPresent:planned});trace.push(p?JSON.parse(JSON.stringify(p)):null);if(p){count++;if(last!==p.id){leases.push([+t.toFixed(1),p.family,p.variant,p.cue]);last=p.id;}}}return {trace,leases,count};}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
for(let i=0;i<3;i++){const a=before[i],b=after[i],old=run(a,'rolling'),now=run(b,'rolling');assert(old.count===0,'baseline');assert(now.count===515&&same(now.leases,[[2.5,'object','portrait','subject evolution'],[40.5,'geometry',1,'evolution']]),'candidate');for(const m of ['fixed','none'])assert(same(run(a,m).trace,run(b,m).trace),m);assert(same(run(b,'rolling'),now),'repeat');const policy=s=>s.split('\n').filter(x=>x.includes('clock-lastSpatial>15')||x.includes('clock-plannedLastSubjectStart'));assert(same(policy(a),policy(b)),'policy');if(i){const po=run(a,'rolling',true),pn=run(b,'rolling',true);assert(po.count===0&&pn.count===511,'planned');for(const m of ['fixed','none'])assert(same(run(a,m,true).trace,run(b,m,true).trace),'planned '+m);}}
console.log('R4 all three generic and two planned full-module parity PASS; native HOLD');
