import {createPrelude} from './prelude.mjs?v=solstice19';
// Silent standalone visual host. No calendar, audio, independent RAF or fake clock. Owner-supplied absolute relative time only.
import {createCodaVisual} from './coda-v6-visual.mjs?v=solstice44';
import {createFireworks} from '../nye-preview/fireworks.mjs';import {createNumeralPainter,yearTargetCells,YEAR_PALETTE} from './numerals.mjs?v=solstice42';import {createVideoTapestry} from '../nye-preview/video-tapestry.mjs?v=solstice36';
import {createBallYearTransition} from '../nye-preview/assets/ball/ball-year.mjs?v=r5-63a4c900c1e3';
import {createNightRoom} from './night-room.mjs?v=solstice44';import {nightPalette,yearPalette,countdownPalette} from '../nye-preview/night-palette.mjs?v=r5-63a4c900c1e3';
const clamp=x=>Math.max(0,Math.min(1,x));const smooth=(a,b,x)=>{let z=clamp((x-a)/(b-a));return z*z*(3-2*z)};
export function createNyeHost({ball,footage,room,factory=()=>document.createElement('canvas'),diagnosticNoRoom=false,prewarmEnabled=false,preludeEnabled=false}){const procedural=createFireworks(factory),numbers=createNumeralPainter(factory),video=createVideoTapestry(factory),night=createNightRoom(factory),captureNight=createNightRoom(factory),preludeNight=createNightRoom(factory),prelude=createPrelude(factory),coda=createCodaVisual({ball,factory});let canvas=null,transition=null,transitionKey='',captureKey='',captureFrame=null,captureBall=null;
 function context(w,h){if(!canvas||canvas.width!==w||canvas.height!==h){canvas=factory();canvas.width=w;canvas.height=h;transition=null;transitionKey='';captureKey='';captureFrame=null;captureBall=null;captureNight.reset();coda.reset();}let g=canvas.getContext('2d');g.clearRect(0,0,w,h);return g;}
 function roomFrame(g,w,h,elapsed,palette,renderer=night){if(!room)return diagnosticNoRoom?{diagnostic:true}:false;const got=room.get(w,h,elapsed),im=got?.image??got;if(!im)return false;const r=renderer.render(w,h,im,elapsed,palette);g.drawImage(r.canvas,0,0);return {...r,camera:got?.receipt??null};}
 function preludeKey(w,h,paletteId){return [w,h,paletteId].join(':');}
 function preparePrelude(w,h,paletteId='midnight'){
  if(!preludeEnabled||!room||!ball)return false;
  const key=preludeKey(w,h,paletteId),frame=room.get(w,h,0),im=frame?.image??frame;if(!im||frame?.receipt?.seconds!==0)return false;
  const a=ball.render(0,w,h);if(!a?.canvas||a.roomKey!==0)return false;
  const r=preludeNight.render(w,h,im,0,nightPalette(paletteId));
  return prelude.prepare(w,h,key,r.canvas,a.canvas,{roomSeconds:frame.receipt.seconds,ballSeconds:a.roomKey,renderer:frame.receipt.renderer??'source'});
 }
 function captureStamp(w,h,seed,fontId,year,paletteId,layout){return [w,h,seed,fontId,year,paletteId,layout].join(':');}
 // A real offscreen final source frame, never returned before the caller's
 // relative time reaches zero. The final camera and Ball share the exact t=60.
 function prepareCapture(w,h,seed,fontId,year,paletteId,layout){
  const key=captureStamp(w,h,seed,fontId,year,paletteId,layout);if(captureKey===key&&captureFrame&&captureBall)return true;
  const off=factory();off.width=w;off.height=h;const g=off.getContext('2d',{willReadFrequently:true}),endBall=ball.render(60,w,h),b={x:endBall.center[0],y:endBall.center[1],r:endBall.radius};
  const endRoom=roomFrame(g,w,h,60,nightPalette(paletteId),captureNight);if(!endRoom||endRoom.camera&&endBall.roomKey!==endRoom.camera.seconds)return false;
  coda.keepRoom(w,h,b,g.canvas,room?.burstSource?.(w,h));g.drawImage(endBall.canvas,0,0);g.getImageData(0,0,w,h);if(!coda.prime(w,h,b,off))return false;
  captureKey=key;captureFrame=off;captureBall=b;return true;
 }
 function prewarm(w,h,frame=null,seed=41,fontId='archivo-black',year=2027,paletteId='midnight',layout='center'){
  if(!prewarmEnabled||!Number.isInteger(w)||!Number.isInteger(h)||w<285||h<220||!ball||!footage||!room)return false;
  context(w,h);if(!prepareCapture(w,h,seed,fontId,year,paletteId,layout))return false;
  // Warm only the same source-dependent video atlas; no coda phase or frame
  // is returned or committed, and no audio or clock is touched.
  if(frame)coda.warmFootage(w,h,frame,captureBall);return true;
 }
 function ensureTransition(w,h,fontId,year,paletteId){let key=[w,h,fontId,year,paletteId].join(':');if(!transition||transitionKey!==key){const source=ball.finalCells(w,h),target=yearTargetCells(w,h,fontId,year,source.pitch,w<h?.17:.18);transition=createBallYearTransition({ball,width:w,height:h,target,makeCanvas:factory,yearPalette:yearPalette(paletteId)});transitionKey=key;}return transition;}
 function clothEntry(g,w,h,progress,center){const p=smooth(0,2.4,progress);if(p>=.999)return;g.beginPath();const cell=Math.max(7,Math.round(Math.min(w,h)/52));if(p>0)for(let y=0;y<h;y+=cell)for(let x=0;x<w;x+=cell){const dx=(x+cell*.5-center[0])/(w*.75),dy=(y+cell*.5-center[1])/(h*.95);let n=Math.sin((x/cell)*12.9898+(y/cell)*78.233)*43758.5453;let rank=Math.hypot(dx,dy)+.12*(n-Math.floor(n));if(rank<p*1.48)g.rect(x,y,cell+.4,cell+.4);}g.clip();}
 function render(w,h,t,seed=41,fontId='archivo-black',year=2027,mode='real',paletteId='midnight',layout='center'){
  if(preludeEnabled&&mode==='real'&&t>=-120&&t< -60){const key=preludeKey(w,h,paletteId);let r=prelude.render(w,h,key,t);if(!r&&preparePrelude(w,h,paletteId))r=prelude.render(w,h,key,t);return r||{canvas:null,phase:'hold',reason:'Prelude chair source unavailable'};}
  if(mode==='procedural')return procedural.render(w,h,t,seed,.35,year,fontId);
  const g=context(w,h),palette=nightPalette(paletteId);if(!Number.isFinite(t)||t<-60||t>=(footage?.duration??168.2))return {canvas,phase:'source',sourceRestored:true};
  if(!ball||!footage||(!room&&!diagnosticNoRoom))return {canvas,phase:'hold',reason:!room?'Waiting for the verified V39 chair view':!ball?'Waiting for the verified soccer ball':'Waiting for the verified silent fireworks'};
  if(t<0){const roomOptics=roomFrame(g,w,h,t+60,palette);if(!roomOptics)return {canvas,phase:'hold',reason:'Chair source unavailable'};const a=ball.render(t+60,w,h);if(roomOptics.camera&&a.roomKey!==roomOptics.camera.seconds)return {canvas,phase:"hold",reason:"Ball and chair camera source differ"};g.drawImage(a.canvas,0,0);const n=numbers.draw(w,h,String(Math.ceil(-t)).padStart(2,'0'),fontId,'countdown',countdownPalette(paletteId),{time:t,layout:'top-center',ball:{x:a.center[0],y:a.center[1],r:a.radius}});g.globalAlpha=.55+.45*smooth(0,.30,t+60);g.drawImage(n.canvas,0,0);g.globalAlpha=1;return {canvas,phase:'countdown',sourceView:a.sourceView,ball:a,number:n,room:!!room,roomOptics,sourceTime:null};}
  const frame=footage.getFootageFrame(t);if(!frame)return {canvas,phase:'hold',reason:'The exact fireworks packet is not resident'};
  if(!prewarmEnabled){
  const endBall=ball.render(60,w,h),b={x:endBall.center[0],y:endBall.center[1],r:endBall.radius},k=[w,h,b.x,b.y,b.r].join(':');
  if(captureKey!==k||t===0){const endRoom=roomFrame(g,w,h,60,palette);if(!endRoom)return {canvas,phase:'hold',reason:'Chair source unavailable'};if(endRoom.camera&&endBall.roomKey!==endRoom.camera.seconds)return {canvas,phase:'hold',reason:'Final Ball and chair camera mismatch'};coda.keepRoom(w,h,b,g.canvas,room?.burstSource?.(w,h));g.drawImage(endBall.canvas,0,0);if(!coda.prime(w,h,b,canvas))return {canvas,phase:'hold',reason:'Exact source sample unavailable'};captureKey=k;}
  if(t===0)return {canvas,phase:'source-entry',sourceTime:frame.sourceTime,weights:[1,0,0]};
  const r=coda.render(w,h,t,frame,b);if(!r)return {canvas,phase:'hold',reason:'Exact source coda not ready'};g.clearRect(0,0,w,h);g.drawImage(r.canvas,0,0);return {...r,canvas};
  }
  if(!prepareCapture(w,h,seed,fontId,year,paletteId,layout))return {canvas,phase:'hold',reason:'Exact final chair/Ball source unavailable'};
  const b=captureBall;
  if(t===0){return {canvas:captureFrame,phase:'source-entry',sourceTime:frame.sourceTime,weights:[1,0,0]};}
  const r=coda.render(w,h,t,frame,b);if(!r)return {canvas,phase:'hold',reason:'Exact source coda not ready'};g.clearRect(0,0,w,h);g.drawImage(r.canvas,0,0);return {...r,canvas};

 }
 return {render,prewarm,preparePrelude,reset(){transition=null;transitionKey='';captureKey='';captureFrame=null;captureBall=null;captureNight.reset();preludeNight.reset();prelude.reset();coda.reset();numbers.reset();video.reset();night.reset();procedural.reset();},get duration(){return footage?.duration??168.2;}};
}
