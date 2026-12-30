const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),{gzipSync}=require('node:zlib'),{createHash}=require('node:crypto');
const root=path.join(__dirname,'..');
// Exercise the registered, authenticated Ball instead of an unregistered synthetic file.
const base="https://keegan.biz/splat/",file=base+"assets/soccer-ball.spz?v=560ee57b2f72";
const bytes=fs.readFileSync(path.join(root,"assets/soccer-ball.spz"));
const assets={[file]:bytes};
const specs=[{file,bytes:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex"),group:11,count:198265,layers:[],head:false,additive:false,windowBacking:false,normalFile:null}];
const contextFor=(worker,pinned,files)=>{
 let resolve,reject;const events=[],done=new Promise((r,j)=>{resolve=r;reject=j});
 const scope={location:{href:base+worker+"?v=worker-test"},URL,console,ArrayBuffer,Uint8Array,Float32Array,Uint32Array,Uint16Array,Int32Array,DataView,Math,performance,setTimeout,clearTimeout,AbortController,AbortSignal,TransformStream,ReadableStream,Response,Blob,DecompressionStream,crypto,fetch:async file=>new Response(assets[file]),postMessage(m){events.push(m);if(m.type==='data')resolve(m);if(m.type==='error')reject(Error(m.error));}};
 vm.createContext(scope);scope.importScripts=(...names)=>{for(const name of names){const filename=name.split('?')[0];vm.runInContext(fs.readFileSync(path.join(root,filename),'utf8'),scope,{filename});}};
 vm.runInContext(fs.readFileSync(path.join(root,worker),'utf8'),scope,{filename:worker});scope.onmessage({data:{type:'load',epoch:1,serial:1,variant:'v33',files:files||specs}});
 return {events,done};
};
(async()=>{
 for(const [old,next] of [['worker.js','review-next1-load-worker.js'],['review-next1-room-ab-worker.js','review-next1-room-load-worker.js']]){
  const a=contextFor(old),b=contextFor(next);const [before,after]=await Promise.all([a.done,b.done]);
  assert.equal(before.n,198265);assert.equal(after.n,before.n);
  for(const k of ['positions','attr','sh'])assert.deepEqual(Buffer.from(after[k].buffer),Buffer.from(before[k].buffer));
  if(before.roomReceipts)assert.equal(JSON.stringify(after.roomReceipts),JSON.stringify(before.roomReceipts));
  assert.ok(b.events.some(e=>e.type==='download'&&e.loaded>0));
  assert.equal(JSON.stringify(b.events.filter(e=>e.type==='progress')),JSON.stringify(a.events.filter(e=>e.type==='progress')));
  console.log('PASS exact decoded buffers/receipts/progress: '+next);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
