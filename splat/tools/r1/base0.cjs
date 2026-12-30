const assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const src=execFileSync('git',['show','5179f1598621bb90188b9fd0d1363bcf0acbbf91:splat/engine/sorter.js'],{encoding:'utf8'});const hash=execFileSync('git',['hash-object','--stdin'],{input:src,encoding:'utf8'}).trim();assert.equal(hash,'74301fd46d329a8765e672216e05a34638f82689');
function once(s,a,b){assert.equal(s.split(a).length,2);return s.replace(a,b)}
const patched=once(once(src,'budget:fullBudget,mask','budget:requestedBudget,mask'),'phase=0}=m;','phase=0}=m;\n const fullBudget=Number.isSafeInteger(requestedBudget)&&requestedBudget>=0?Math.min(requestedBudget,ids.length,keys.length):0;');
function run(src,cap,budget){let receipt;const state={positions:new Float32Array([0,0,2,.01,0,0,2,.01]),groups:new Uint8Array(2),subjects:new Uint8Array([1,1]),headIds:new Uint32Array([0,1]),headSampleIds:new Uint32Array([0,1]),baseHeadIds:new Uint32Array(),extraIds:new Uint32Array(),rankedBase:new Uint32Array(),repairIds:new Uint32Array(),windowIds:new Uint32Array(),objectIds:[],counts:new Uint32Array(65536),offsets:new Uint32Array(65536),ids:new Uint32Array(cap),keys:new Uint16Array(cap),clamp:(v,l,h)=>Math.max(l,Math.min(h,v)),rnd:()=>.5,postMessage:x=>{receipt=x},globalThis:{SplatGeometry:{identity:[1,0,0,0,1,0,0,0,1],roomSupport:()=>0}}};const m={eye:[0,0,0],right:[1,0,0],up:[0,1,0],forward:[0,0,1],tanX:1,tanY:1,budget,mask:[true],seq:1,sceneMix:[1,0,1,1],headCopies:Array.from({length:3},()=>({opacity:1}))};new Function(...Object.keys(state),'m',src+'\nsort(m);')(...Object.values(state),m);return {visible:receipt.visible,ids:Array.from(receipt.ids)};}
const want=(src,c,b,ids)=>assert.deepEqual(run(src,c,b),{visible:ids.length,ids});
want(src,2,8,[0,1,0,0,0,0,0,0]);want(patched,2,8,[0,1]);const valid=[0,1,16777216,16777217,33554432,33554433,50331648,50331649];want(src,8,8,valid);want(patched,8,8,valid);want(src,8,2,[0,1]);want(patched,8,2,[0,1]);for(const b of [0,-1,1.5,NaN,Infinity])want(patched,2,b,[]);console.log('F1 11 assertions PASS; source',hash);


const candidate=require('fs').readFileSync('splat/engine/sorter.js','utf8');
want(candidate,2,8,[0,1]);want(candidate,8,8,valid);want(candidate,8,2,[0,1]);
for(const b of [0,-1,1.5,NaN,Infinity])want(candidate,2,b,[]);
assert.throws(()=>run(candidate.replace('checkPoint(i,key);ids[n]=core','checkPoint(16777216,key);ids[n]=core'),2,8),/Invalid sorter emission/);
console.log('candidate capacity + overflow PASS');
