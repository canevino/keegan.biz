/* Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
// Structural evidence validator. External current runtime provenance and native human acceptance remain independent.
import {createHash} from 'node:crypto';
import {inflateSync} from 'node:zlib';
const D=[30,30,30,30,32,32,32,22,28,36,36,30,28,110,25,25,60,65,30];
const optics={5:44,6:45,7:45,10:48,11:46},styles={6:'ascii',7:'emoji'};
const hash=x=>createHash('sha256').update(x).digest('hex');
const sha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const finite=Number.isFinite,integer=x=>Number.isSafeInteger(x)&&x>=0;
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const same=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const tuple=x=>[x.owner,x.load,x.generation,x.epoch,x.request];
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
function opticalAmount(id,age){return id===44||id===45?ease((age-4)/5)*ease((27-age)/6):id===46?ease((age-3)/5)*ease((31-age)/6):ease((age-3)/3)*ease((31-age)/5)}
function opticalValid(n,p,age){const id=optics[n];if(!id)return true;const a=opticalAmount(id,age),on=a>(id===44?.001:0);return p?.id===id&&p.raw===true&&finite(p.amount)&&Math.abs(p.amount-a)<1e-6&&p.outcome===(on?(id===48?'history-pass':'effect'):'source')&&(!styles[n]||p.style===styles[n]);}
const MAX_PNG=8*1024*1024,PNG_TOTAL=128*1024*1024;
const crcTable=Uint32Array.from({length:256},(_,b)=>{let c=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);return c>>>0;});
function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
function dimensions(w,h){return integer(w)&&integer(h)&&w>0&&h>0&&w<=4096&&h<=4096&&w*h<=8388608;}
export function pngBytes(encoded,width,height,remaining=PNG_TOTAL){
 if(!Number.isSafeInteger(remaining)||remaining<0||!dimensions(width,height)||typeof encoded!=='string'||encoded.length<32||encoded.length>4*Math.ceil(MAX_PNG/3)||encoded.length>4*Math.ceil(remaining/3)||encoded.length%4||remaining<0)throw Error('PNG base64 bounds');
 const b=Buffer.from(encoded,'base64');if(b.length>MAX_PNG||b.length>remaining||b.toString('base64')!==encoded||b.toString('hex',0,8)!=='89504e470d0a1a0a')throw Error('PNG bytes');
 let at=8,n=0,channels=0,ended=false,sawData=false,closedData=false;const data=[];
 while(at<b.length){if(++n>1024||at+12>b.length)throw Error('PNG chunk');const len=b.readUInt32BE(at),end=at+12+len;if(end>b.length||len>MAX_PNG)throw Error('PNG chunk length');const type=b.toString('ascii',at+4,at+8),body=b.subarray(at+8,at+8+len);if(!/^[A-Za-z]{4}$/.test(type)||crc32(b.subarray(at+4,at+8+len))!==b.readUInt32BE(at+8+len))throw Error('PNG CRC');
 if(n===1){if(type!=='IHDR'||len!==13||body.readUInt32BE(0)!==width||body.readUInt32BE(4)!==height||body[8]!==8||![2,6].includes(body[9])||body[10]||body[11]||body[12])throw Error('PNG IHDR');channels=body[9]===6?4:3;}
 else if(type==='IHDR')throw Error('duplicate IHDR');
 else if(type==='IDAT'){if(closedData||!channels)throw Error('PNG IDAT order');sawData=true;data.push(body);}
 else{if(sawData)closedData=true;if(type==='IEND'){if(len!==0||!sawData||end!==b.length)throw Error('PNG IEND');ended=true;}else if(type[0]===type[0].toUpperCase())throw Error('Unknown critical chunk');}
 at=end;if(ended)break;
 }
 if(!ended||at!==b.length||!sawData||!channels)throw Error('PNG incomplete');const stride=width*channels+1,expected=stride*height,compressed=Buffer.concat(data);const result=inflateSync(compressed,{maxOutputLength:expected,info:true});if(result.buffer.length!==expected||result.engine.bytesWritten!==compressed.length)throw Error('PNG deflate');for(let i=0;i<expected;i+=stride)if(result.buffer[i]>4)throw Error('PNG filter');return b;
}
function validate(plan,run,provenance){
 const errors=[],ok=(b,s)=>{if(!b)errors.push(s);return b;};
 if(!ok(Array.isArray(plan?.chapters)&&same(plan.chapters.map(c=>[c.id,c.duration]),D.map((x,i)=>[i+1,x])),'PLAN_19_711'))return {status:'FAIL',errors,native:'HOLD'};
 ok(plan.chapters.every(c=>c.allowBlackout===false||(c.id===18&&c.allowBlackout===true)),'PLAN_BLACKOUT');
 ok(typeof run?.id==='string'&&run.id.length>0&&run.route===plan.route&&provenance?.run===run.id,'RUN_ROUTE');
 ok(/^[a-f0-9]{40}$/.test(plan.source||'')&&provenance?.source===plan.source&&sha(plan.renderer)&&provenance?.renderer===plan.renderer&&sha(plan.worker)&&sha(plan.manifest)&&sha(plan.archive)&&sha(provenance?.releaseReceipt)&&sha(plan.releaseReceipt)&&provenance.releaseReceipt===plan.releaseReceipt,'RELEASE_IDENTITY');
 const runtime=plan.runtimeURLs;ok(runtime&&typeof runtime.cacheEpoch==='string'&&['sceneModuleURL','buildEvidenceScriptURL','evidenceModuleURL'].every(k=>typeof runtime[k]==='string'&&run.runtime?.[k]===runtime[k]&&new URL(runtime[k]).searchParams.get('v')===runtime.cacheEpoch)&&typeof runtime.workerURL==='string'&&new URL(runtime.workerURL).searchParams.get('v')===runtime.cacheEpoch,'EXECUTING_URL_IDENTITY');
 ok(same(plan.registry?.core,Array.from({length:43},(_,i)=>i))&&same(plan.registry?.combos,['Datamosh / RGB / fragments','Directional sorting / linewarp','Recursive folds / refraction','Glyphs / dither','Blur / bloom','Conflict study: threshold / negative','Conflict study: glyph / halftone','Conflict study: datamosh / sorting','Conflict study: folds / lens']),'REGISTRY_PLAN');
 if(!ok(Array.isArray(run.events)&&run.events.length<=200000&&!run.invalid?.length,'RUN_INVALID'))return {status:'FAIL',errors,native:'HOLD'};
 const loads=new Map(),frames=new Map(),caps=new Map(),ages=D.map(()=>0);let active=null,lastOrd=0,lastAt=-Infinity,lastFrame=-1,lastTickAt=-Infinity,currentChapter=1,firstTickAt=null,lastTick=null,pngTotal=0;
 for(const e of run.events){
  if(!ok(e.run===run.id&&integer(e.ord)&&e.ord===lastOrd+1&&finite(e.at)&&e.at>=lastAt,'EVENT_ORDER'))continue;
  lastOrd=e.ord;lastAt=e.at;
  if(e.kind==='load'){
   ok(typeof e.owner==='number'&&integer(e.load)&&integer(e.epoch)&&!loads.has(e.owner+':'+e.load)&&provenance?.workers?.[e.owner]===plan.worker&&same(plan.assetRows,e.assets)&&e.manifest===plan.manifest&&e.workerURL===runtime?.workerURL&&e.cacheEpoch===runtime?.cacheEpoch,'LOAD_IDENTITY');loads.set(e.owner+':'+e.load,e);active=null;
  }else if(e.kind==='retire')active=null;
  else if(e.kind==='upload'){
   const l=loads.get(e.owner+':'+e.load);ok(l&&l.epoch===e.epoch&&integer(e.generation)&&integer(e.request)&&integer(e.visible)&&e.visible>0&&e.uploadOK===true,'UPLOAD_RECEIPT');if(active)ok(e.request>active.request&&e.generation>=active.generation,'UPLOAD_ORDER');active=e;
  }else if(e.kind==='frame'){
   const valid=active&&same(tuple(e),tuple(active))&&e.visible===active.visible&&e.uploadOK===true&&e.drawOK===true&&e.contextLost===false&&integer(e.frame)&&e.frame>lastFrame&&integer(e.chapter)&&e.chapter>=1&&e.chapter<=19&&finite(e.age)&&e.age>=0&&e.age<=D[e.chapter-1]+.2&&finite(e.rawAge)&&e.rawAge>=e.age&&Math.abs(e.age-Math.min(e.rawAge,D[e.chapter-1]))<1e-6&&dimensions(e.width,e.height);
   ok(valid,'FRAME_OWNER');if(!valid)continue;lastFrame=e.frame;frames.set(e.frame,e);
   if(e.mode==='blackout')ok(plan.chapters[e.chapter-1].allowBlackout===true&&e.intentional===true,'BLACKOUT');else ok(e.visible>0,'ZERO_VISIBLE');
  }else if(e.kind==='tick'){
   const f=frames.get(e.frame),n=e.chapter;
   if(!ok(f&&active&&same(tuple(f),tuple(active))&&n===currentChapter&&f.chapter===n&&e.at-f.at<=500&&e.at>=f.at&&finite(e.from)&&finite(e.to)&&e.to>e.from&&e.to<=D[n-1]+1e-6&&Math.abs(e.from-ages[n-1])<1e-5&&e.to-e.from<=.200001&&f.age<=e.from+1e-6&&e.paused===false&&e.hidden===false&&e.at>=lastTickAt,'TICK'))continue;
   ok(opticalValid(n,f.optical,f.age)&&(!optics[n]||((opticalAmount(optics[n],e.from)>(optics[n]===44?.001:0))===(f.optical.outcome!=='source'))),'OPTICAL_TICK');
   if(lastTickAt!==-Infinity)ok((e.to-e.from)*1000<=e.at-lastTickAt+3,'TIME_RATE');firstTickAt??=e.at;lastTickAt=e.at;lastTick=e;ages[n-1]=e.to;if(Math.abs(e.to-D[n-1])<1e-5)currentChapter++;
  }else if(e.kind==='capture'){
   const f=frames.get(e.frame),key=e.chapter+':'+e.phase,n=e.chapter,frac=f?.age/D[n-1],range={before:[.02,.08],peak:[.40,.65],recovery:[.90,1]}[e.phase];
   if(!ok(f&&active&&same(tuple(f),tuple(active))&&f.chapter===n&&e.captureId===e.ord&&e.at-f.at>=0&&e.at-f.at<=1000&&e.contextLost===false&&range&&frac>=range[0]&&frac<=range[1]&&!caps.has(key),'CAPTURE_SCOPE'))continue;
   if(optics[n]){const wanted=e.phase==='peak'?'effect':'source',p=f.optical;ok(p?.id===optics[n]&&p.raw===true&&p.outcome===(n===10&&wanted==='effect'?'history-pass':wanted)&&finite(p.amount)&&(wanted==='effect'?p.amount>0:p.amount<=.001)&&(!styles[n]||p.style===styles[n]),'OPTICAL_PHASE');ok(opticalValid(n,f.optical,f.age),'OPTICAL_AMOUNT');}
   try{const bytes=pngBytes(e.png,f.width,f.height,PNG_TOTAL-pngTotal);pngTotal+=bytes.length;ok(sha(e.sha256)&&hash(bytes)===e.sha256,'PIXEL_HASH');}catch{ok(false,'PNG_INVALID');}caps.set(key,e);
  }else ok(false,'UNKNOWN_EVENT');
 }
 ok(ages.every((x,i)=>Math.abs(x-D[i])<1e-5)&&currentChapter===20&&lastTick&&lastTick.at-firstTickAt>=710800,'CHAPTER_DURATION_INCOMPLETE');
 ok(caps.size===57&&D.every((_,i)=>['before','peak','recovery'].every(p=>caps.has((i+1)+':'+p))),'CAPTURE_COVERAGE');
 const verdicts=provenance?.verdicts||[];ok(verdicts.length===19&&new Set(verdicts.map(v=>v.chapter)).size===19&&D.every((_,i)=>verdicts.some(v=>v.chapter===i+1&&v.visual==='PASS'&&typeof v.reviewer==='string'&&v.reviewer.trim()&&typeof v.notes==='string'&&v.notes.trim()&&same(v.captures,['before','peak','recovery'].map(p=>caps.get((i+1)+':'+p)?.sha256)))),'VISUAL_VERDICTS');
 return {status:errors.length?'FAIL':'CURATED_STRUCTURAL_PASS',errors:[...new Set(errors)],registry:'HOLD: separate 52-test receipts required',native:'HOLD: external acceptance required'};
}
export function validateCurated(plan,run,provenance){try{return validate(plan,run,provenance);}catch{return {status:'FAIL',errors:['MALFORMED_EVIDENCE'],native:'HOLD'};}}
