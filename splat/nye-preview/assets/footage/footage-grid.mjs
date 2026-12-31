// Source-derived silent footage, exact physical grid and time-ordered gzip packets.
export const palette=Object.freeze(["000000", "97413e", "6175aa", "b57a46", "5c9871", "d4b16d"]);
export const attribution=Object.freeze({"title": "Nagaoka Festival Fireworks 2015 Tenchijin Fireworks (No audio version)", "author": "113icecream Japanese Fireworks", "source": "https://commons.wikimedia.org/wiki/File:Nagaoka_Festival_Fireworks_2015_Tenchijin_Fireworks_(No_audio_version).webm", "originalYouTube": "https://www.youtube.com/watch?v=il5BcZ1gSOw", "license": "CC BY 3.0", "licenseURL": "https://creativecommons.org/licenses/by/3.0/", "modification": "Cropped actual silent sky footage, retained every second original 25fps frame across all 168.2 s; five muted counted yarns from actual high-contrast source sparks plus independent quantized source luminance and hue. Bright area and positive luminance changes bounded; no audio, generated bursts, clip cuts, interpolation or loop.", "sourceSHA256": "fa9cbca3e96aa5e9bd7d040c6c3c901a779db695abcd3600465f455d3ba492c5", "start": 0, "duration": 168.2, "fps": 12.5, "frameCount": 2103, "width": 108, "height": 112, "crop": {"x": 208, "y": 0, "width": 864, "height": 672}, "physicalYarnAspect": 1.2857142857142858});
export const width=108,height=112,fps=12.5,duration=168.2,frameCount=2103;
const segments=[{"startFrame":0,"count":125,"offset":0,"bytes":200121,"rawBytes":3024000,"sha256":"6f8d58c830ccb862cb1d9bd28e4035786c0472eaaa8d0a3c1a4c5fac0464d6dd"},{"startFrame":125,"count":125,"offset":200121,"bytes":272289,"rawBytes":3024000,"sha256":"a8b3220a940a4297294da77302bc811d76230179333f537576bf37f900bf3124"},{"startFrame":250,"count":125,"offset":472410,"bytes":334507,"rawBytes":3024000,"sha256":"095a1a0e0368d077d85e415add27d237d2f61074406347f54f1034670c4be56a"},{"startFrame":375,"count":125,"offset":806917,"bytes":424448,"rawBytes":3024000,"sha256":"468984d944a27a0db31364b6cb9e0f33cbf3ba43041ec1105756322ef04b228b"},{"startFrame":500,"count":125,"offset":1231365,"bytes":660482,"rawBytes":3024000,"sha256":"199a979c34700abc3508db2ed0a24ba2107af2ecbc455a4d4c10b0de010cc372"},{"startFrame":625,"count":125,"offset":1891847,"bytes":430259,"rawBytes":3024000,"sha256":"3de229b1405b258c35ab4fee3f0a566391b0b36960aade9457431ce353fb1fd3"},{"startFrame":750,"count":125,"offset":2322106,"bytes":669197,"rawBytes":3024000,"sha256":"9bf20b484792430c322927676ef556d38a7099f6eee3fb581e1782c504e395bc"},{"startFrame":875,"count":125,"offset":2991303,"bytes":674876,"rawBytes":3024000,"sha256":"e51b47cbd4cefa413be3aea7b5a5a5264496ec4381fe6062a406bebad89e948e"},{"startFrame":1000,"count":125,"offset":3666179,"bytes":392081,"rawBytes":3024000,"sha256":"7d2cc0483422237aacf3d30f346161c750ef48830431d73b504c55b262df1fe6"},{"startFrame":1125,"count":125,"offset":4058260,"bytes":725398,"rawBytes":3024000,"sha256":"bff21ba57bb076610eade8c9059a150e1a06585a5f2daa89d186fe2c21f7cdc2"},{"startFrame":1250,"count":125,"offset":4783658,"bytes":517018,"rawBytes":3024000,"sha256":"02782c5443cb8030e7883a6d2777fae62295cbd5067ebe09f42b613421e5bbd3"},{"startFrame":1375,"count":125,"offset":5300676,"bytes":495839,"rawBytes":3024000,"sha256":"2182ec4547494443b4fda01d5abc30ff0aa872974ceb881b3f41d572ac023139"},{"startFrame":1500,"count":125,"offset":5796515,"bytes":545329,"rawBytes":3024000,"sha256":"8bbee76eaa4fe5c434080f1dcc7be2893f4af4d3772855ea1391a8957fb819a8"},{"startFrame":1625,"count":125,"offset":6341844,"bytes":506583,"rawBytes":3024000,"sha256":"6aeaeae457f93012e744646c5cbdc325587e297edb362ded47e7777d3459b861"},{"startFrame":1750,"count":125,"offset":6848427,"bytes":531545,"rawBytes":3024000,"sha256":"a9e76ab8c7bf79fc5346ec00467e39cd95537919d55216d5d0ff73e14b2fecc4"},{"startFrame":1875,"count":125,"offset":7379972,"bytes":634688,"rawBytes":3024000,"sha256":"26a4d3249e9d1376685d5564cf35fee685062b73ca1738de357f7b8edb988be1"},{"startFrame":2000,"count":103,"offset":8014660,"bytes":377231,"rawBytes":2491776,"sha256":"3cb058799583c383ce15249154c8fa108b922f40bf0634bb87783114a9bfcb04"}];
const cells=width*height,stride=cells*2,cache=new Map(),inkBoundsCache=new WeakMap(),pending=new Map();let bytes=null,loading=null,lastError=null;
function frameIndex(t){return Number.isFinite(t)&&t>=0&&t<duration?Math.min(frameCount-1,Math.floor(t*fps+1e-8)):-1;}
function segmentFor(i){return Math.floor(i/125);}
async function loadPacket(s){
 const i=segments.indexOf(s);if(i<0)throw Error('Wrong footage segment');
 const url=new URL('footage-grid-'+String(i).padStart(2,'0')+'.bin',import.meta.url);
 const r=await fetch(url,{credentials:'same-origin',redirect:'error'});
 if(!r.ok||r.status!==200||r.redirected||new URL(r.url).href!==url.href)throw Error('Source footage HTTP '+r.status);
 const a=new Uint8Array(await r.arrayBuffer());
 if(a.length!==s.bytes)throw Error('Wrong source footage bytes');
 return a;
}
async function verifiedPacket(s){
 const z=await loadPacket(s);
 if(!globalThis.crypto?.subtle||typeof DecompressionStream!=='function')throw Error('Browser lacks source footage integrity decoder');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',z)),v=>v.toString(16).padStart(2,'0')).join('');
 if(hash!==s.sha256)throw Error('Source footage segment integrity mismatch');
 return z;
}
async function segment(k){if(k<0||k>=segments.length)return null;if(cache.has(k)){const hit=cache.get(k);cache.delete(k);cache.set(k,hit);return hit;}if(pending.has(k))return pending.get(k);const s=segments[k];const task=(async()=>{const z=await verifiedPacket(s);const decoded=new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());if(decoded.length!==s.rawBytes||decoded.length!==s.count*stride)throw Error('Wrong decoded source segment');if(cache.size>=3)cache.delete(cache.keys().next().value);cache.set(k,decoded);return decoded;})();pending.set(k,task);try{return await task;}catch(e){lastError=e;throw e;}finally{pending.delete(k);}}
export async function loadFootage(elapsedSeconds=0){return ensureFootageFrame(elapsedSeconds);}
export async function ensureFootageFrame(elapsedSeconds){const i=frameIndex(elapsedSeconds);if(i<0)return null;const k=segmentFor(i);await segment(k);if(k+1<segments.length&&!cache.has(k+1))segment(k+1).catch(()=>{});return getFootageFrame(elapsedSeconds);}
// One lazy per-packet source-support index; all cells retain their original roles/time.
// A buffered ±0.8s envelope lets the frame breathe without chasing each spark.
function packetInkBounds(raw,count){
 let rows=inkBoundsCache.get(raw);if(!rows){rows=Array(count);for(let f=0;f<count;f++){let x0=width,y0=height,x1=-1,y1=-1,offset=f*stride;for(let i=0;i<cells;i++){let role=raw[offset+i],luma=raw[offset+cells+i]>>3;if(!role||role>5||!luma)continue;let x=i%width,y=Math.floor(i/width);x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}rows[f]=x1>=0?[x0,y0,x1+1,y1+1]:null;}inkBoundsCache.set(raw,rows);}return rows;
}
function sourceInkBounds(raw,k,local,count){
 const rows=packetInkBounds(raw,count);let box=null;
 const add=q=>{if(q)box=box?[Math.min(box[0],q[0]),Math.min(box[1],q[1]),Math.max(box[2],q[2]),Math.max(box[3],q[3])]:q.slice();};
 for(let j=Math.max(0,local-10);j<=Math.min(count-1,local+10);j++)add(rows[j]);
 // The normal loader already prefetches the next verified packet. Include
 // its first frames and the previous cached tail; never request extra data.
 if(local+10>=count&&k+1<segments.length){
  const next=cache.get(k+1);if(next){let n=packetInkBounds(next,segments[k+1].count);for(let j=0;j<=Math.min(n.length-1,local+10-count);j++)add(n[j]);}
  else add([0,0,width,height]);
 }
 if(local<10&&k>0&&cache.has(k-1)){const old=cache.get(k-1),n=packetInkBounds(old,segments[k-1].count);for(let j=Math.max(0,n.length+local-10);j<n.length;j++)add(n[j]);}
 return box;
}
export function getFootageFrame(elapsedSeconds){const i=frameIndex(elapsedSeconds);if(i<0)return null;const k=segmentFor(i),raw=cache.get(k);if(!raw){segment(k).catch(()=>{});return null;}if(k+1<segments.length&&(i%125)>90&&!cache.has(k+1))segment(k+1).catch(()=>{});const offset=(i-segments[k].startFrame)*stride,packed=raw.subarray(offset+cells,offset+stride),luma=new Uint8Array(cells),chroma=new Uint8Array(cells);for(let j=0;j<cells;j++){luma[j]=packed[j]>>3;chroma[j]=packed[j]&7;}return {time:i/fps,sourceTime:i/fps,width,height,roles:raw.slice(offset,offset+cells),luma,chroma,sourceKey:segments[k].sha256+':'+i,inkBounds:sourceInkBounds(raw,k,i-segments[k].startFrame,segments[k].count)};}
export function footageStatus(){return {loaded:!!bytes||cache.size>0,wholeFileResident:!!bytes,resident:Array.from(cache.keys()),pending:Array.from(pending.keys()),error:lastError?.message||null};}
