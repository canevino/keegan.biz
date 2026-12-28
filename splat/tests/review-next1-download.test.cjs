const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const runtime={fetch,postMessage:()=>{},performance,setTimeout,clearTimeout,AbortController,TransformStream,Response,Blob,DecompressionStream,crypto};vm.createContext(runtime);vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../engine/review-next1-download.js'),'utf8'),runtime);const {createGeometryDownload}=runtime;
const {gzipSync}=require('node:zlib');
const {createHash,randomBytes}=require('node:crypto');
const http=require('node:http');
(async()=>{
 const payload=randomBytes(4000), zipped=gzipSync(payload);
 const hash=createHash('sha256').update(zipped).digest('hex');
 let hits={}, notices=[], cacheOptions=[];
 const server=http.createServer((req,res)=>{
  const k=req.url; hits[k]=(hits[k]||0)+1;
  if(k==='/retry'&&hits[k]===1){res.writeHead(503);res.end();return;}
  if(k==='/headers'){setTimeout(()=>res.end(zipped),600);return;}
  res.writeHead(200,{'Content-Type':'application/octet-stream'});
  if(k==='/corrupt'){res.end(Buffer.from('not gzip'));return;}
  if(k==='/stall'){res.write(zipped.subarray(0,100));return;}
  if(k==='/slow'||k==='/forever'){
   let offset=0;const timer=setInterval(()=>{
    if(k==='/forever'){res.write(Buffer.of(1));return;}
    if(offset>=zipped.length){clearInterval(timer);res.end();return;}
    res.write(zipped.subarray(offset,offset+=600));
   },35);res.on('close',()=>clearInterval(timer));return;
  }
  res.end(zipped);
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 const url=k=>base+k;
 const load=(extra={})=>createGeometryDownload({idleMs:120,hardMs:1200,tell:v=>notices.push(v),sleep:async()=>{},fetchAsset:(u,o)=>{cacheOptions.push(o.cache);return fetch(u,o)},...extra});
 try{
  assert.deepEqual(Buffer.from(await load()(url('/normal'))),payload);
  assert.ok(notices.some(n=>n.loaded>0&&n.type==='download'));
  const t=performance.now(); assert.deepEqual(Buffer.from(await load()(url('/slow'))),payload); assert.ok(performance.now()-t>120);
  assert.deepEqual(Buffer.from(await load()({file:url('/pinned'),roomABVerified:true,bytes:zipped.length,sha256:hash})),payload);
  await assert.rejects(load()({file:url('/bad-sha'),roomABVerified:true,bytes:zipped.length,sha256:'0'.repeat(64)}),/Compressed SHA mismatch/);
  await assert.rejects(load()({file:url('/short'),roomABVerified:true,bytes:zipped.length+1,sha256:hash}),/Compressed byte count mismatch/);
  await assert.rejects(load()({file:url('/long'),roomABVerified:true,bytes:zipped.length-1,sha256:hash}),/Compressed byte count mismatch/);
  assert.deepEqual(Buffer.from(await load()(url('/retry'))),payload);assert.equal(hits['/retry'],2);assert.ok(cacheOptions.includes('reload'));
  await assert.rejects(load()(url('/corrupt')),/Scene asset/); assert.equal(hits['/corrupt'],3);
  await assert.rejects(load()(url('/stall')),/Geometry transfer stalled/);assert.equal(hits['/stall'],3);
  await assert.rejects(load()(url('/headers')),/Geometry transfer stalled/);assert.equal(hits['/headers'],3);
  const cap=performance.now();await assert.rejects(load({hardMs:220})(url('/forever')),/Geometry transfer exceeded time limit/); assert.ok(performance.now()-cap<500);
  const pair=await Promise.all([load()(url('/slow')),load()(url('/normal'))]); assert.ok(pair.every(x=>Buffer.from(x).equals(payload)));
  console.log('PASS: normal, progressive slow > idle timeout, pinned hash, wrong hash, short/long count, retries/cache, corrupt gzip, body stall, headers stall, overall cap, concurrent assets; '+notices.length+' progress events');
 }finally{server.closeAllConnections();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
