/* Splat visualizer — Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only */
importScripts('engine/geometry-kernel.js?v=84.54.3','engine/decoder.js?v=84.55.9-sponge1','engine/sorter.js?v=84.54.3');
importScripts('engine/review-next1-download.js?v=84.55.14-ink1-review-next1-ui2-knit2-auto1-mix16-codec-owner1-load1');
// Dedicated public prop loader. Exact pins from the existing object manifest.
// No head/room fallback; only the originally selected standalone asset.
const soloPins=Object.freeze({
  "ball": {
    "file": "soccer-ball.spz",
    "group": 11,
    "count": 198265,
    "bytes": 3390275,
    "sha256": "560ee57b2f72fe5732efe127ed5f260d118197ec5298ea027cbbf5e4beeeade1"
  },
  "gira": {
    "file": "gira-can.spz",
    "group": 12,
    "count": 134403,
    "bytes": 2334115,
    "sha256": "d5a95c1f904f77d0090c5c0d87a5b3d13e81040f186232f75d5694abc84b5532"
  },
  "cheese": {
    "file": "cheese-v4.spz",
    "group": 13,
    "count": 62082,
    "bytes": 1068115,
    "sha256": "8d7c5d61dd759c49575c1f805a3f12e676d7c52fe030f5fac640622b89f8deb3"
  },
  "sponge": {
    "file": "sponge-v13.spz",
    "group": 14,
    "count": 71038,
    "bytes": 1381013,
    "sha256": "775cf33855760ae5def7afc5553a17e78df48b772f404316ececac445dc4c0b1"
  }
});
const send=postMessage.bind(self),downloadSolo=createGeometryDownload({tell:send});
let selected=null,verified=false,dataSent=false,faulted=false;
function selectedSoloSpec(m,origin){
 const pin=Object.prototype.hasOwnProperty.call(soloPins,m.soloSlug)?soloPins[m.soloSlug]:null;
 const f=Array.isArray(m.files)&&m.files.length===1?m.files[0]:null;
 if(!pin||!f||f.file!==origin+'/splat/assets/'+pin.file+'?v='+pin.sha256.slice(0,12)||
    f.group!==pin.group||f.count!==pin.count||f.bytes!==pin.bytes||f.sha256!==pin.sha256||
    f.head!==false||f.additive!==false||f.normalFile!=null||f.windowBacking!==false||
    !Array.isArray(f.layers)||f.layers.length!==0)throw Error('Selected standalone scan identity mismatch.');
 return Object.freeze({...pin,file:f.file,slug:m.soloSlug});
}
function failSolo(error){
 if(faulted)return;faulted=true;send({type:'error',error:String(error?.message||error)});
}
fetchGeometry=async function(file){
 if(!selected||faulted||file!==selected.file)throw Error('Unexpected standalone geometry request.');
 // Reuse the existing streamed, idle-timeout, compressed-byte/SHA validation.
 // Its roomABVerified option is only a generic digest switch in this worker.
 const data=await downloadSolo({...selected,roomABVerified:true});
 if(faulted)throw Error('Standalone geometry request cancelled.');
 verified=true;return data;
};
postMessage=function(message,transfer=[]){
 if(faulted)return;
 if(message.type==='data'){
  if(!selected||!verified||dataSent||message.n!==selected.count)throw Error('Selected standalone decode mismatch.');
  dataSent=true;
  send({...message,soloReceipt:{slug:selected.slug,group:selected.group,count:selected.count,bytes:selected.bytes,sha256:selected.sha256}},transfer);
 }else send(message,transfer);
};
onmessage=e=>{const m=e.data;try{
 if(faulted)return;
 if(m.type==='load'){
  if(selected)throw Error('Standalone worker already owns a scan.');
  selected=selectedSoloSpec(m,self.location.origin);
  decode(m.files,m.recovery===true).catch(failSolo);
 }else if(m.type==='sort'){
  if(!dataSent)throw Error('Standalone sorting before verified geometry.');
  sort(m);
 }
}catch(error){failSolo(error);}};
