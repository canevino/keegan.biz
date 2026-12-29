/* Splat standalone prop loader source-only controls. Synthetic SPZ, no real scan render. */
const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const src=read('solo-load1-worker.js').replace(/^importScripts\(.*\);\n/gm,'');
const scene=read('engine/scene-solo-load1.js'),decoder=read('engine/decoder.js');
const receipt=Function(scene.slice(scene.indexOf('function checkedSoloReceipt('),scene.indexOf('function startGeometryWorker('))+'\nreturn checkedSoloReceipt')();
const manifest=JSON.parse(read('assets/object-manifest.json')).files;
const routes=['ball','gira','cheese','sponge'],origin='https://keegan.biz';
const spec=f=>({...f,file:origin+'/splat/assets/'+f.file+'?v='+f.sha256.slice(0,12),layers:[],head:false,additive:false,normalFile:null,windowBacking:false});
const mock=Function('out','requests','options','origin',`
const self={location:{origin}};let onmessage,postMessage=(m,t)=>out.push(m),fetchGeometry=async()=>{throw Error('legacy fetch')};
const createGeometryDownload=({tell})=>async f=>{requests.push(f);tell({type:'download',loaded:10,attempt:1});if(options.badDigest)throw Error('Compressed SHA mismatch');return new Uint8Array([9]);};
async function decode(files,recovery){await fetchGeometry(options.wrongRequest?'unknown':files[0].file);postMessage({type:'progress',value:75});postMessage({type:'data',n:options.badCount?files[0].count+1:files[0].count,...(recovery?{}:{positions:new Float32Array(4)})},[]);}
function sort(m){postMessage({type:'sort',seq:m.seq});}
${src}
return m=>onmessage({data:m});`);
const actual=Function('out','requests','origin','fixture',`
let onmessage;const self={location:{origin}};let postMessage=(m,t)=>out.push(m);const console={info:()=>{},warn:()=>{}};
const createGeometryDownload=()=>async f=>{requests.push(f);return fixture;};
${decoder}
${src}
return m=>onmessage({data:m});`);
const settle=async()=>{for(let i=0;i<10;i++)await Promise.resolve()};
const fakeSPZ=n=>{const b=new Uint8Array(16+n*19),d=new DataView(b.buffer);d.setUint32(0,0x5053474e,true);d.setUint32(4,2,true);d.setUint32(8,n,true);b[13]=10;return b;};
let checks=0;const check=(v,m)=>{checks++;if(!v)throw Error(m);};
(async()=>{
 for(let i=0;i<routes.length;i++){
  const route={slug:routes[i],group:manifest[i].group},f=spec(manifest[i]);
  for(const recovery of [false,true]){
   const out=[],requests=[],send=mock(out,requests,{},origin);
   send({type:'load',files:[f],recovery,soloSlug:route.slug});await settle();
   check(requests.length===1,'one transfer');check(requests[0].roomABVerified===true,'digest gate');check(requests[0].sha256===f.sha256,'pin');check(requests[0].bytes===f.bytes,'bytes');
   const m=out.find(x=>x.type==='data');check(receipt(m,[f],route),'receipt');
   check(out.some(x=>x.type==='download'),'progress');check(!out.some(x=>x.type==='error'),'no error');
   for(const k of ['slug','group','count','bytes','sha256'])check(!receipt({...m,soloReceipt:{...m.soloReceipt,[k]:null}},[f],route),'bad receipt '+k);
   send({type:'sort',seq:20});check(out.some(x=>x.type==='sort'),'sort');
   send({type:'load',files:[f],soloSlug:route.slug});check(out.some(x=>x.type==='error'),'repeated load');
  }
  const bad=[['file',origin+'/splat/assets/maverick-head.spz?v=wrong'],['file',f.file.replace(origin,'https://elsewhere.example')],['file',f.file+'&extra=1'],['group',0],['count',f.count-1],['bytes',f.bytes+1],['sha256','0'.repeat(64)],['head',true],['additive',true],['normalFile','unexpected'],['windowBacking',true],['layers',[{id:1,count:1}]]];
  for(const [k,v] of bad){
   const out=[],requests=[],send=mock(out,requests,{},origin);
   send({type:'load',files:[{...f,[k]:v}],soloSlug:route.slug});await settle();
   check(requests.length===0,'no bad fetch');check(out.some(x=>x.type==='error'),'fail bad pin');check(!out.some(x=>x.type==='data'),'no bad data');
  }
  for(const options of [{badDigest:true},{badCount:true},{wrongRequest:true}]){
   const out=[],requests=[],send=mock(out,requests,options,origin);
   send({type:'load',files:[f],soloSlug:route.slug});await settle();check(out.some(x=>x.type==='error'),'bad decode');check(!out.some(x=>x.type==='data'),'no unverified data');
  }
  const out=[],requests=[],send=mock(out,requests,{},origin);
  send({type:'sort',seq:1});check(out.some(x=>x.type==='error'),'sort before load');check(!requests.length,'no request');
 }
 {
  const out=[],requests=[],send=mock(out,requests,{},origin);
  send({type:'load',files:[spec(manifest[0])],soloSlug:'facej'});await settle();
  check(!requests.length&&out.some(x=>x.type==='error'),'face route refused');
 }
 check(read('engine/scene.js').includes("new Worker('worker.js?v=84.55.9-sponge1')"),'baseline old worker');
 check(scene.includes('solo-load1-worker.js'),'candidate worker');
 check(scene.includes('if(!current())return;try{const m=e.data;'),'existing worker identity guard');
 check(scene.includes('checkedSoloReceipt(m,geometryFiles,solo)'),'data receipt before init');
 const f=spec(manifest.find(x=>x.group===13));
 for(const recovery of [false,true]){
  const out=[],requests=[];actual(out,requests,origin,fakeSPZ(f.count))({type:'load',files:[f],soloSlug:'cheese',recovery});await settle();
  const data=out.find(x=>x.type==='data');check(data&&data.n===f.count,'actual exact count');
  check(data.soloReceipt.slug==='cheese'&&data.soloReceipt.sha256===f.sha256,'actual identity');
  check(requests.length===1&&requests[0].roomABVerified,'pinned fetch');check(!out.some(x=>x.type==='error'),'no decoder error');
  if(!recovery){check(data.positions.length===4*f.count,'texture dimensions');check(data.attr.every((v,i)=>i%4!==3||v===13),'every prop group, no head');}
  else check(!data.positions,'recovery no GPU textures');
 }
 {
  const out=[],requests=[];actual(out,requests,origin,fakeSPZ(f.count-1))({type:'load',files:[f],soloSlug:'cheese'});await settle();
  check(!out.some(x=>x.type==='data')&&out.some(x=>x.type==='error'&&x.error.includes('point count mismatch')),'actual decoder rejects wrong count');
 }
 console.log('PASS: '+checks+' source-only checks; mock transfers and synthetic decoder, not real scan/native');
})().catch(e=>{console.error(e);process.exitCode=1;});
