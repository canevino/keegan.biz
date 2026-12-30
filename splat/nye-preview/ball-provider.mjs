// Verify source-bound Ball frame ownership before enabling visual playback.
import {createBallDrop} from './assets/ball/ball-drop.mjs?v=r5-c192223b8490';
import {cameraAt} from './assets/ball/camera-contract.mjs';
const modeFor=(w,h)=>w>=h?'desktop':'portrait',sha=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
export function createBallProvider({baseURL=new URL('./assets/ball/frames/',import.meta.url),readBytes=null,decode=null,makeCanvas=()=>document.createElement('canvas')}={}){
 const map=new Map(),pending=new Map(),get=readBytes??(async url=>{let r=await fetch(url,{cache:'force-cache',credentials:'same-origin'});if(!r.ok||r.redirected)throw Error('Ball source unavailable');return new Uint8Array(await r.arrayBuffer())});
 const dec=decode??(async bytes=>createImageBitmap(new Blob([bytes],{type:'image/png'})));
 async function ensure(w,h){const mode=modeFor(w,h);if(map.has(mode))return map.get(mode);if(pending.has(mode))return pending.get(mode);
  let task=(async()=>{const manifest=JSON.parse(new TextDecoder().decode(await get(new URL(mode+'/receipt.json',baseURL))));if(manifest.GL0!==true||manifest.rows?.length!==61)throw Error('Ball source receipt incomplete');for(let i=0;i<61;i++){let r=manifest.rows[i],c=cameraAt(i,mode);if(r.name!=='view-'+String(i).padStart(2,'0')||r.t!==i||r.sourceRows!==198265||r.camera.key!==c.key||r.camera.w!==c.w||r.camera.h!==c.h||r.cropExactAlpha16!==true||!/^[a-f0-9]{64}$/.test(r.pngSHA))throw Error('Ball source receipt mismatch');}
    const provider=await createBallDrop({mode,baseURL,makeCanvas,loadImage:async (u,expectedSHA)=>{const name=u.pathname.split('/').pop().replace('.png',''),r=manifest.rows.find(x=>x.name===name);if(!r||expectedSHA!==r.pngSHA)throw Error('Unknown or unpinned Ball source');const bytes=await get(u);if(await sha(bytes)!==r.pngSHA)throw Error('Ball source identity mismatch');return dec(bytes);}});map.set(mode,provider);return provider;})();
  pending.set(mode,task);try{return await task}finally{pending.delete(mode);}
 }
 return {ensure,ready(w,h){return map.has(modeFor(w,h))},render(t,w,h){const p=map.get(modeFor(w,h));if(!p)throw Error('Ball orientation not ready');return p.render(t,w,h);},finalCells(w,h){const p=map.get(modeFor(w,h));if(!p)throw Error('Ball orientation not ready');return p.finalCells(w,h);}};
}
