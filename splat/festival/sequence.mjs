import {renderLoadMode,nyeRenderSize} from '../engine/root-quality.mjs?v=solstice36';
import {createNyeHost} from './nye-host.mjs?v=solstice39b';
import {createBallProvider} from './ball-provider.mjs?v=solstice38';
import {cameraAt} from './camera-contract.mjs?v=solstice22';
import * as footage from '../nye-preview/assets/footage/footage-grid.mjs?v=solstice33';
import {scan} from './scan.mjs?v=solstice40';
import {roomQualityRequest,assessFineRoom,prewarmRequest,prepareWithFallback,hasPreparationTime} from './room-quality.mjs?v=solstice36';
export async function prepare({prelude=false,budgetMs=Infinity,loadMode=null}={}){
 const started=performance.now(),remaining=()=>budgetMs===Infinity?Infinity:Math.max(0,budgetMs-(performance.now()-started));
 const options=new URLSearchParams(location.search),load=loadMode??renderLoadMode(options),requestedRoom=roomQualityRequest(options,prelude),request=load==='reduced'&&requestedRoom!=='safe'?'legacy':requestedRoom,ball=createBallProvider({cpuJersey:load==='reduced'}),[pw,ph]=nyeRenderSize(innerWidth,innerHeight,load);
 const attemptFine=request==='fine'&&hasPreparationTime(remaining(),12000)||request==='auto'&&hasPreparationTime(remaining(),30000);
 const density=[1,2,3].includes(+options.get('roomDensity'))?+options.get('roomDensity'):null;
 let roomScale=1,slowFrames=0,fastFrames=0;
 let [render]=await Promise.all([scan('room',{rawDisplay:true,fineRoom:attemptFine,density,reducedRoomCulling:load==='reduced'}),ball.ensure(pw,ph),footage.loadFootage(0)]);
 // Use the main player’s wall fold and room warp. Return to the exact
 // surveyed pose at capture so every burst origin matches its source.
 const roomFor=renderer=>({burstSource(w,h){
  return renderer.scanRows?{...renderer.scanRows,camera:cameraAt(60,w>=h?'desktop':'portrait')}:null;
 },get(w,h,t){
  const c=cameraAt(t,w>=h?'desktop':'portrait');
  const weight=t>43&&t<60?Math.sin(Math.PI*(t-43)/17)**2:0;
  const motion=weight?[weight*.48,weight*.68,(t-43)*4.2]:null;
  const baseHeight=renderer.gaussian?Math.min(Math.round(h*.76*roomScale),660,Math.round(1050*h/w*roomScale)):Math.min(c.h/2,Math.round(900*h/w)),rh=load==='reduced'?Math.max(72,Math.min(baseHeight,Math.round(h*.34),240)):baseHeight,rw=Math.round(rh*w/h);return {image:renderer(rw,rh,c.eye,c.forward,60,-1,undefined,null,motion),receipt:{seconds:t,renderer:renderer.gaussian?'source-gaussian':'legacy-source',width:rw,height:rh}}
 }});
 let quality={request,mode:render.gaussian?'fine':'legacy',reason:request==='fine'?'preferred-high-detail-source':request==='safe'?'safe-mode':'legacy-request',samples:[]};
 if(request==='auto'&&render.gaussian&&pw>=285&&ph>=220){
  await ball.ensure(pw,ph);const probe=createNyeHost({ball,footage,room:roomFor(render)}),check=document.createElement('canvas');check.width=pw;check.height=ph;const ctx=check.getContext('2d',{willReadFrequently:true});
  const outcome=await assessFineRoom(async t=>{const start=performance.now(),f=probe.render(pw,ph,t);if(f.phase!=='countdown'||!f.canvas)throw Error('Room quality frame held');ctx.drawImage(f.canvas,0,0);const data=ctx.getImageData(0,0,pw,ph).data,ms=performance.now()-start;let alpha=0;for(let i=3;i<data.length;i+=4)if(data[i]>=250)alpha++;
   return {ms,coverage:alpha/(pw*ph),sourceMeanAlpha:f.roomOptics?.sourceWeight/f.roomOptics?.sourceGain,source:f.roomOptics?.camera?.renderer,sourceRows:render.sourceRows,seconds:f.roomOptics?.camera?.seconds,ballSeconds:f.ball?.roomKey};});
  probe.reset();quality={request,mode:outcome.accepted?'fine':'legacy',reason:outcome.reason,samples:outcome.samples};
  if(!outcome.accepted){render.dispose?.();render=await scan('room',{rawDisplay:true,fineRoom:false,reducedRoomCulling:load==='reduced'});}
 }else if(request==='auto'){quality={request,mode:'legacy',reason:attemptFine?'fine-source-unavailable':'deadline',samples:[]};if(render.gaussian){render.dispose?.();render=await scan('room',{rawDisplay:true,fineRoom:false,reducedRoomCulling:load==='reduced'});}}
 if(request==='fine'&&!render.gaussian)quality.reason='fine-source-unavailable';
 const warmRequested=prewarmRequest(options,prelude);
 let warmDeadline=false;
 const canWarm=()=>{const admitted=warmRequested&&hasPreparationTime(remaining(),15000)&&pw>=285&&ph>=220;if(warmRequested&&!admitted)warmDeadline=true;return admitted;};
 const make=warm=>createNyeHost({ball,footage,room:roomFor(render),prewarmEnabled:warm,preludeEnabled:prelude===true});
 const warm=async host=>{
  if(!canWarm())return false;
  await ball.ensure(pw,ph);
  const frame=await footage.ensureFootageFrame(.95);
  if(!frame||!canWarm())return false;
  // Once actual work is complete, keep its prepared resources even if
  // prelude headroom was consumed. The caller separately gates prelude
  // against remaining() >= 5000; do not repeat costly work at countdown.
  return host.prewarm(pw,ph,frame);
 };
 let prepared=await prepareWithFallback(make,canWarm(),warm),host=prepared.host;
 let preludeReady=prelude===true&&hasPreparationTime(remaining(),5000)&&pw>=285&&ph>=220;
 if(preludeReady){try{await ball.ensure(pw,ph);preludeReady=host.preparePrelude(pw,ph);}catch{preludeReady=false;}}
 // A fine context which cannot even prepare its genuine opening source is
 // rejected during loading, never at midnight. Retry the legacy source once.
 if(prelude===true&&!preludeReady&&render.gaussian&&hasPreparationTime(remaining(),5000)&&pw>=285&&ph>=220){host.reset();render.dispose?.();render=await scan('room',{rawDisplay:true,fineRoom:false,reducedRoomCulling:load==='reduced'});quality.mode='legacy';quality.reason='fine-opening-failed';prepared=await prepareWithFallback(make,canWarm(),warm);host=prepared.host;try{preludeReady=hasPreparationTime(remaining(),5000)&&host.preparePrelude(pw,ph);}catch{preludeReady=false;}}
 quality.sourceRows=render.sourceRows??null;quality.sourceStep=render.sourceStep??null;quality.load=load;quality.width=pw;quality.height=ph;if(load==='reduced'&&quality.mode==='legacy')quality.reason='reduced-load';quality.prewarm=prepared.prewarm;quality.prewarmReason=!prepared.prewarm&&warmDeadline?'deadline':prepared.reason;quality.prelude=preludeReady;
 const transparent=document.createElement('canvas');
 let changing=false,error=null,fallbackPending=null,fallbackAttempted=false;
 const draw=t=>{
  if(error)throw error;if(fallbackPending)return null;
  const [w,h]=nyeRenderSize(innerWidth,innerHeight,load);
  if(w<285||h<220)return null;
  if(!ball.ready(w,h)){
   if(!changing){changing=true;ball.ensure(w,h).catch(e=>error=e).finally(()=>changing=false)}
   return null;
  }
  if(t< -60&&prelude===true&&!preludeReady){if(transparent.width!==w||transparent.height!==h){transparent.width=w;transparent.height=h;}return transparent;}
  try{const start=performance.now(),result=host.render(w,h,t),ms=performance.now()-start;
   // Preserve the full selected source density. If real frames are too
   // expensive, spend fewer raster pixels instead of throwing away rows.
   if(t<0&&t>=-60&&render.gaussian&&result.phase==='countdown'){
    if(ms>62){slowFrames++;fastFrames=0;if(slowFrames>=3){roomScale=Math.max(.54,roomScale-.07);slowFrames=0;}}
    else if(ms<28){fastFrames++;slowFrames=0;if(fastFrames>=16){roomScale=Math.min(1,roomScale+.035);fastFrames=0;}}
    else{slowFrames=fastFrames=0;}
   }
   return result.phase==='hold'?null:result.canvas;}
  catch(e){if(!render.gaussian||fallbackAttempted)throw e;fallbackAttempted=true;host.reset();try{render.dispose?.();}catch{}quality={...quality,reason:'fine-runtime-recovering',recovering:true};draw.roomQuality=Object.freeze(quality);
   fallbackPending=scan('room',{rawDisplay:true,fineRoom:false,reducedRoomCulling:load==='reduced'}).then(next=>{render=next;host=make(false);preludeReady=false;quality={...quality,sourceRows:null,sourceStep:null,mode:'legacy',reason:'fine-runtime-fallback',recovering:false,prewarm:false,prewarmReason:'runtime-fallback',prelude:false};draw.roomQuality=Object.freeze(quality);}).catch(err=>error=err).finally(()=>fallbackPending=null);return null;}

 };draw.roomQuality=Object.freeze(quality);draw.dispose=()=>{host.reset();render.dispose?.();ball.dispose();};return draw;
}
