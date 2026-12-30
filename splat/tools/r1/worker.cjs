const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=__dirname+'/../../',base='https://example.invalid/splat/';
const read=f=>fs.readFileSync(root+f,'utf8');
const scene=read('engine/review-next1-scene.js');
async function run(script,which,bad=''){
 const url=base+script+'?v=r1-fixture';
 let resolve;const done=new Promise(r=>resolve=r);
 const ctx=vm.createContext({AbortController,AbortSignal,TextDecoder,Response,URL,Blob,DecompressionStream,TransformStream,crypto,performance,setTimeout,clearTimeout,console,location:{href:url},
 fetch:async u=>{const file=new URL(u,base).pathname.slice(7);const buf=fs.readFileSync(root+file);if(file.endsWith(bad)&&bad)buf[0]^=1;return new Response(buf)},
 postMessage:m=>{if(['data','error'].includes(m.type))resolve(m)}});
 ctx.importScripts=(...paths)=>paths.forEach(f=>vm.runInContext(read(f.split('?')[0]),ctx,{filename:f}));
 ctx.importScripts(script);
 const v=which==='v39'?'v39':'v33',api=ctx.SplatR1;
 const head=await api.read('head-manifest.json'),room=await api.read(v==='v39'?'manifest-room-v39-main.json':'manifest.json'),objects=await api.read('object-manifest.json');
 const files=(which==='head'?head.files:which==='ball'?objects.files.slice(0,1):[...room.files,...objects.files,...head.files]).map(f=>({
 file:base+'assets/'+f.file+'?v='+f.sha256.slice(0,12),sha256:f.sha256,bytes:f.bytes,head:f.file==='maverick-head.spz',count:f.count,group:f.group,
 normalFile:f.file==='maverick-head.spz'?base+'assets/maverick-head-normals.bin?v=1c11638bfd371788':null,additive:f.group===3,windowBacking:f.synthetic==='window-light-backing',
 roomABVerified:script.includes('room-')&&room.files.includes(f),layers:f.layer_ids||room.source_layers.flatMap((l,i)=>f.file==='v33-part-'+l.part+'-'+l.group+'.spz'?[{id:i+1,count:l.count}]:[])}));
 const identity=api.identity(files,5,1,v,url);
 assert.throws(()=>api.identity([{...files[0],group:10}],5,1,v,url));
 ctx.onmessage({data:{type:'load',files,epoch:5,serial:1,variant:v,recovery:true}});
 const m=await done;
 if(bad){assert.match(m.error,/SHA/);console.log('rejected',bad);return}
 assert.equal(m.type,'data',m.error);assert(api.verifyLoadReceipt(identity,m.receipt));assert(api.verifyWorkerRuntime(m.receipt,url));assert(!api.verifyWorkerRuntime({...m.receipt,workerURL:base+'wrong.js?v=r1-fixture'},url));assert(!api.verifyWorkerRuntime({...m.receipt,cacheEpoch:'stale'},url));assert(!api.verifyWorkerRuntime(m.receipt,url.replace('r1-fixture','r1-other')));const {workerURL,cacheEpoch,...oldReceipt}=m.receipt;assert(!api.verifyWorkerRuntime(oldReceipt,url));assert.equal(m.n,identity.total);
 console.log(script,which,m.n,'verified');
}
const upload=scene.slice(scene.indexOf('function uploadIds('),scene.indexOf('// A paired-eye'));
const check=new Function('assert',upload+`
let idBuffer={},idUploadBuffers=[],idUploadIndex=0,idCapacity=[0,0],error=0;
const gl={NO_ERROR:0,isContextLost:()=>false,getError:()=>error,createBuffer:()=>({}),bindBuffer(){},bufferData(){},bufferSubData(){}};
const list=new Uint32Array([1,2]);uploadIds(list);const good=idBuffer;
gl.bufferSubData=()=>error=1;assert.throws(()=>uploadIds(list));assert.equal(idBuffer,good);assert.equal(idUploadIndex,1);assert.equal(idCapacity[0],0);
`);check(assert);
(async()=>{
 await run('r1-worker.js','head');await run('review-next1-load-worker.js','ball');
 await run('review-next1-load-worker.js','head','normals.bin');await run('review-next1-load-worker.js','ball','soccer-ball.spz');
 await run('review-next1-load-worker.js','full');await run('review-next1-room-load-worker.js','v39');
})().catch(e=>{console.error(e);process.exitCode=1});
