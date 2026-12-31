// Isolated, silent rehearsal using the same captured scan sampler and
// gardenBridge as automatic Splat. The check page alone owns scrub/play time.
import {scan} from './scan.mjs?v=solstice42';
import {cameraAt} from './camera-contract.mjs?v=solstice22';
import {roomQualityRequest,assessDirectFineRoom} from './room-quality.mjs?v=solstice36';
import {gardenBridge} from './materials.mjs?v=solstice42';
// Keep the source camera and widen only the vertical lens on narrow screens.
// The original 50 degree view spans a Ball about 0.56 frame heights across.
export function ballFov(w,h){
 return 360/Math.PI*Math.atan(Math.tan(50*Math.PI/360)*Math.max(1,.70*h/w));
}
export const tapestryDuration=38;
export function tapestryPhase(t){
 const u=Math.max(0,Math.min(1,t/tapestryDuration));
 return u<=.001||u>=.999?'Source scan':u<.17?'Source → counted stitch':u<.29?'Moving counted source':u<.46?'Motif reknitting':u<=.61?'Tapestry':u<.86?'Returning to counted source':'Counted stitch → source'
}
export async function createTapestryRehearsal(kind){
 if(!['room','ball'].includes(kind))throw Error('Unknown source tapestry');
 const options=new URLSearchParams(location.search),request=kind==='room'?roomQualityRequest(options,true):'legacy';
 let [render,bridge]=await Promise.all([scan(kind,{fineRoom:kind==='room'&&(request==='fine'||request==='auto'),reducedRoomCulling:request==='safe'}),gardenBridge()]);
 const source=document.createElement('canvas'),sx=source.getContext('2d'),probe=document.createElement('canvas'),px=probe.getContext('2d',{willReadFrequently:true});
 let quality={request,mode:render.gaussian?'fine':'legacy',reason:request==='safe'?'safe-mode':render.gaussian?'explicit-source-study':request==='fine'?'fine-source-unavailable':'legacy-request',samples:[]},pending=null,fallbackAttempted=false,failedRecovery=false;
 function dimensions(w,h,renderer){const scale=Math.min(1,(request==='safe'&&kind==='room'?620:820)/Math.max(w,h)),W=Math.max(1,Math.round(w*scale)),H=Math.max(1,Math.round(h*scale));
  if(kind==='room'&&renderer.gaussian){const rh=Math.max(1,Math.min(Math.round(H*.76),600,Math.round(900*H/W)));return {W,H,rw:Math.max(1,Math.round(rh*W/H)),rh}}
  return {W,H,rw:W,rh:H};
 }
 function renderSource(renderer,w,h,seconds){
  const {W,H,rw,rh}=dimensions(w,h,renderer);let eye,forward;
  if(kind==='room'){const cam=cameraAt(seconds,w>=h?'desktop':'portrait');eye=cam.eye;forward=cam.forward}
  else{eye=[0,2,.12];const n=Math.hypot(...eye);forward=eye.map(x=>-x/n)}
  return {image:renderer(rw,rh,eye,forward,kind==='room'?60:ballFov(W,H),-1),W,H,rw,rh};
 }
 if(request==='auto'&&render.gaussian){
  const result=await assessDirectFineRoom(seconds=>{const start=performance.now(),r=renderSource(render,innerWidth,innerHeight,seconds);probe.width=r.rw;probe.height=r.rh;px.drawImage(r.image,0,0,r.rw,r.rh);const d=px.getImageData(0,0,r.rw,r.rh).data;let count=0,alpha=0;for(let k=3;k<d.length;k+=4){if(d[k]>=16)count++;alpha+=d[k];}return {seconds,source:'source-gaussian',rows:render.sourceRows,coverage:count/(r.rw*r.rh),meanAlpha:alpha/(255*r.rw*r.rh),ms:performance.now()-start};});
  quality={request,mode:result.accepted?'fine':'legacy',reason:result.reason,samples:result.samples};
  if(!result.accepted){render.dispose?.();render=await scan('room',{fineRoom:false});}
 }else if(request==='auto')quality.reason='fine-source-unavailable';
 const plan={id:kind==='room'?41001:41002,bridge:kind==='room'?'room-knit':'object-knit',bridgeSource:kind,gardenSeed:kind==='room'?128:82,gardenCycle:0,bridgeKind:kind==='room'?'pattern':'plant',gardenDwell:tapestryDuration,materialDuration:tapestryDuration,pressure:.48,thread:.7};
 let sourceKey='';
 function take(w,h,seconds,key){const r=renderSource(render,w,h,seconds);source.width=r.W;source.height=r.H;sx.fillStyle='#000';sx.fillRect(0,0,r.W,r.H);sx.drawImage(r.image,0,0,r.W,r.H);sourceKey=key;}
 // Materialize a genuine first source so later optional failures never need
 // to return an invented, blank, or uninitialized transition image.
 try{take(innerWidth,innerHeight,18,'initial');}catch(e){if(!render.gaussian)throw e;render.dispose?.();render=await scan('room',{fineRoom:false});quality={...quality,mode:'legacy',reason:'fine-opening-failed'};take(innerWidth,innerHeight,18,'initial');}
 const draw=(t,w,h)=>{
  if(!Number.isFinite(t)||!Number.isFinite(w+h)||w<=0||h<=0)throw Error('Invalid rehearsal dimensions');
  const u=Math.max(0,Math.min(1,t/tapestryDuration)),cameraTick=Math.round(t*20)/20,camTime=18+24*Math.sin(Math.PI*Math.max(0,Math.min(1,cameraTick/tapestryDuration)))**2;
  const {W,H}=dimensions(w,h,render),key=W+':'+H+(kind==='room'?':'+cameraTick:'');
  if(key!==sourceKey&&(u<.46||u>.61||!sourceKey||source.width!==W||source.height!==H)&&!pending&&!failedRecovery){
   try{take(w,h,camTime,key);}
   catch(e){if(!render.gaussian||fallbackAttempted)throw e;fallbackAttempted=true;quality={...quality,reason:'fine-runtime-recovering'};draw.roomQuality=Object.freeze(quality);try{render.dispose?.()}catch{}
    pending=scan('room',{fineRoom:false}).then(next=>{render=next;sourceKey='';quality={...quality,mode:'legacy',reason:'fine-runtime-fallback'};draw.roomQuality=Object.freeze(quality)}).catch(err=>{failedRecovery=true;quality={...quality,mode:'held',reason:'source-recovery-failed'};draw.roomQuality=Object.freeze(quality);console.warn(err)}).finally(()=>pending=null);
   }
  }
  return bridge(tapestryDuration*u,w,h,source,{...plan,materialProgress:u});
 };
 draw.roomQuality=Object.freeze(quality);draw.dispose=()=>render.dispose?.();return draw;
}
