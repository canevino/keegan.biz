const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),{gzipSync}=require('node:zlib'),{createHash}=require('node:crypto');
const root=path.join(__dirname,'..');
function spz(n,degree){
 const b=Buffer.alloc(16+n*(19+[0,9,24,45][degree]));b.writeUInt32LE(0x5053474e);b.writeUInt32LE(2,4);b.writeUInt32LE(n,8);b[12]=degree;b[13]=12;
 for(let j=16;j<b.length;j++)b[j]=(j*13)%71;
 return gzipSync(b);
}
const assets={'fixture-room.spz':spz(7,1),'fixture-fixture.spz':spz(5,0)};
const specs=Object.entries(assets).map(([file,b],i)=>({file,count:i?5:7,group:i?6:0,layers:[],roomABVerified:true,bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')}));
const contextFor=(worker,pinned,files)=>{
 let resolve,reject;const events=[],done=new Promise((r,j)=>{resolve=r;reject=j});
 const scope={console,ArrayBuffer,Uint8Array,Float32Array,Uint32Array,Uint16Array,Int32Array,DataView,Math,performance,setTimeout,clearTimeout,AbortController,AbortSignal,TransformStream,ReadableStream,Response,Blob,DecompressionStream,crypto,fetch:async file=>new Response(assets[file]),postMessage(m){events.push(m);if(m.type==='data')resolve(m);if(m.type==='error')reject(Error(m.error));}};
 vm.createContext(scope);scope.importScripts=(...names)=>{for(const name of names){const filename=name.split('?')[0];vm.runInContext(fs.readFileSync(path.join(root,filename),'utf8'),scope,{filename});}};
 vm.runInContext(fs.readFileSync(path.join(root,worker),'utf8'),scope,{filename:worker});scope.onmessage({data:{type:'load',files:files||specs}});
 return {events,done};
};
(async()=>{
 for(const [old,next] of [['worker.js','review-next1-load-worker.js'],['review-next1-room-ab-worker.js','review-next1-room-load-worker.js']]){
  const a=contextFor(old),b=contextFor(next);const [before,after]=await Promise.all([a.done,b.done]);
  assert.equal(before.n,12);assert.equal(after.n,before.n);
  for(const k of ['positions','attr','sh'])assert.deepEqual([...after[k]],[...before[k]]);
  if(before.roomReceipts)assert.equal(JSON.stringify(after.roomReceipts),JSON.stringify(before.roomReceipts));
  assert.ok(b.events.some(e=>e.type==='download'&&e.loaded>0));
  assert.equal(JSON.stringify(b.events.filter(e=>e.type==='progress')),JSON.stringify(a.events.filter(e=>e.type==='progress')));
  console.log('PASS exact decoded buffers/receipts/progress: '+next);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
