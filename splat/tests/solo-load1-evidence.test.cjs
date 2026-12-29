/* Splat standalone build receipt controls, source bytes only. No browser/network. */
const fs=require('node:fs'),path=require('node:path'),{webcrypto}=require('node:crypto');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f));
const manifest=JSON.parse(read('solo-load1-build-manifest.json')),objectManifest=JSON.parse(read('assets/object-manifest.json'));
const script=read('solo-load1-build-evidence.js').toString('utf8');
const origin='https://keegan.biz',base=origin+'/splat/';
const routes=['ball','gira','cheese','sponge'];
let checks=0;const check=(v,m)=>{checks++;if(!v)throw Error(m)};
(async()=>{
 for(const route of routes){
  const fetched=[],window={},document={baseURI:base,getElementById:()=>({addEventListener:()=>{},textContent:''})},location={origin,pathname:'/splat/'+route+'/'};
  const fetch=async (u,opts)=>{
   const p=u.replace(base,'').split('?')[0];fetched.push({p,cache:opts?.cache});
   if(p==='solo-load1-build-manifest.json')return {ok:true,json:async()=>manifest};
   const b=read(p);return {ok:true,status:200,url:u,headers:{get:()=>null},arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
  };
  Function('window','document','location','URL','fetch','crypto','AbortSignal','performance',script)(window,document,location,URL,fetch,webcrypto,{timeout:()=>null},{getEntriesByType:()=>[]});
  check(fetched.length===0,'no startup requests');
  const h=window.splatBuildEvidence,pin=manifest.soloReceipts[route],f=objectManifest.files.find(x=>x.group===pin.group);
  h.scene(manifest.build,route);h.manifest({room:{files:[]},head:{files:[]},objects:{files:[f]}});h.soloReceipt({...pin,geometryEpoch:1,sortSequence:11,recovering:false});
  const r=await h.verify();
  check(r.sceneBuild===manifest.build&&r.expectedBuild===manifest.build,'build');check(r.effectiveManifestMatch&&r.soloReceiptMatch,'route plus receipt');
  check(r.files.length===50&&r.files.every(x=>x.cachedMatch&&x.freshMatch),'50 digest pairs');
  check(fetched.length===101,'only on-demand requests');check(fetched.filter(x=>/\/index.html$/.test(x.p)).every(x=>x.p===route+'/index.html'),'only route HTML');
  check(!fetched.some(x=>/\.spz$/.test(x.p)),'no duplicate scan downloads');
  h.soloReceipt({...pin,slug:'facej',geometryEpoch:1,sortSequence:11,recovering:true});check(!(await h.verify()).soloReceiptMatch,'wrong receipt rejected');
  h.soloReceipt(null);check(!(await h.verify()).soloReceiptMatch,'cleared receipt rejected');
 }
 console.log('PASS: '+checks+' route-specific build receipt checks; no actual network or pixel proof.');
})().catch(e=>{console.error(e);process.exitCode=1;});
