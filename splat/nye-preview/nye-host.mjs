// Silent standalone visual host. No calendar, audio, independent RAF or fake clock. Owner-supplied absolute relative time only.
import {createFireworks} from './fireworks.mjs';import {createNumeralPainter,yearTargetCells,YEAR_PALETTE} from './numerals.mjs';import {createVideoTapestry} from './video-tapestry.mjs';
import {createBallYearTransition} from './assets/ball/ball-year.mjs';
import {createNightRoom} from './night-room.mjs';import {nightPalette,yearPalette,countdownPalette} from './night-palette.mjs';
const clamp=x=>Math.max(0,Math.min(1,x));const smooth=(a,b,x)=>{let z=clamp((x-a)/(b-a));return z*z*(3-2*z)};
export function createNyeHost({ball,footage,room,factory=()=>document.createElement('canvas'),diagnosticNoRoom=false}){const procedural=createFireworks(factory),numbers=createNumeralPainter(factory),video=createVideoTapestry(factory),night=createNightRoom(factory);let canvas=null,transition=null,transitionKey='';
 function context(w,h){if(!canvas||canvas.width!==w||canvas.height!==h){canvas=factory();canvas.width=w;canvas.height=h;transition=null;transitionKey='';}let g=canvas.getContext('2d');g.clearRect(0,0,w,h);return g;}
 function roomFrame(g,w,h,elapsed,palette){if(!room)return diagnosticNoRoom?{diagnostic:true}:false;const got=room.get(w,h,elapsed),im=got?.image??got;if(!im)return false;const r=night.render(w,h,im,elapsed,palette);g.drawImage(r.canvas,0,0);return {...r,camera:got?.receipt??null};}
 function ensureTransition(w,h,fontId,year,paletteId){let key=[w,h,fontId,year,paletteId].join(':');if(!transition||transitionKey!==key){const source=ball.finalCells(w,h),target=yearTargetCells(w,h,fontId,year,source.pitch,w<h?.17:.18);transition=createBallYearTransition({ball,width:w,height:h,target,makeCanvas:factory,yearPalette:yearPalette(paletteId)});transitionKey=key;}return transition;}
 function clothEntry(g,w,h,progress,center){const p=smooth(0,2.4,progress);if(p>=.999)return;g.beginPath();const cell=Math.max(7,Math.round(Math.min(w,h)/52));if(p>0)for(let y=0;y<h;y+=cell)for(let x=0;x<w;x+=cell){const dx=(x+cell*.5-center[0])/(w*.75),dy=(y+cell*.5-center[1])/(h*.95);let n=Math.sin((x/cell)*12.9898+(y/cell)*78.233)*43758.5453;let rank=Math.hypot(dx,dy)+.12*(n-Math.floor(n));if(rank<p*1.48)g.rect(x,y,cell+.4,cell+.4);}g.clip();}
 function render(w,h,t,seed=41,fontId='archivo-black',year=2027,mode='real',paletteId='midnight',layout='center'){
  if(mode==='procedural')return procedural.render(w,h,t,seed,.35,year,fontId);
  const g=context(w,h),palette=nightPalette(paletteId);if(!Number.isFinite(t)||t<-60||t>=(footage?.duration??168.2))return {canvas,phase:'source',sourceRestored:true};
  if(!ball||!footage||(!room&&!diagnosticNoRoom))return {canvas,phase:'hold',reason:!room?'Waiting for the verified V39 chair view':!ball?'Waiting for the verified soccer ball':'Waiting for the verified silent fireworks'};
  if(t<0){const roomOptics=roomFrame(g,w,h,t+60,palette);if(!roomOptics)return {canvas,phase:'hold',reason:'Chair source unavailable'};const a=ball.render(t+60,w,h);if(roomOptics.camera&&a.roomKey!==roomOptics.camera.seconds)return {canvas,phase:"hold",reason:"Ball and chair camera source differ"};g.drawImage(a.canvas,0,0);const n=numbers.draw(w,h,String(Math.ceil(-t)).padStart(2,'0'),fontId,'countdown',countdownPalette(paletteId),{time:t,layout});g.drawImage(n.canvas,0,0);return {canvas,phase:'countdown',sourceView:a.sourceView,ball:a,number:n,room:!!room,roomOptics,sourceTime:null};}
  const frame=footage.getFootageFrame(t);if(!frame)return {canvas,phase:'hold',reason:'The exact fireworks packet is not resident'};
  // The licensed footage's five original hue categories retain their role indices; midnight yarn harmony reinterprets them.
  const v=video.render(w,h,t,frame,palette,footage.duration);
  if(t<2.4){const endRoom=roomFrame(g,w,h,60,palette);if(!endRoom)return {canvas,phase:'hold',reason:'Chair source unavailable'};const endBall=ball.render(60,w,h);if(endRoom.camera&&endBall.roomKey!==endRoom.camera.seconds)return {canvas,phase:'hold',reason:'Final Ball and chair camera mismatch'};g.save();clothEntry(g,w,h,t,endBall.center);g.drawImage(v.canvas,0,0);g.restore();}else g.drawImage(v.canvas,0,0);
  let yr=null;if(t<=55){const tr=ensureTransition(w,h,fontId,year,paletteId);yr=t<=35?tr.render(t):tr.dissolve(smooth(35,55,t));g.drawImage(yr.canvas,0,0);}
  return {canvas,phase:t<3?'ball explosion':t<30?'jersey fireworks':t<65?'jersey to dither / ASCII':'source optical afterglow',sourceTime:frame.sourceTime,frameTime:frame.time,weights:v.weights,visible:v.visible,year:yr,number:year,room:!!room,geometry:v.geometry};
 }
 return {render,reset(){transition=null;transitionKey='';numbers.reset();video.reset();night.reset();procedural.reset();},get duration(){return footage?.duration??168.2;}};
}
