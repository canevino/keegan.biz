// Isolated NYE visual rehearsal only. One native accepted-frame owner. No UTC, audio, RAF.
import {createVideoTapestry} from '../nye-preview/video-tapestry.mjs';
import {createNumeralPainter,yearTargetCells} from '../nye-preview/numerals.mjs?v=r5-63a4c900c1e3';
import {nightPalette,yearPalette} from '../nye-preview/night-palette.mjs?v=r5-63a4c900c1e3';
import {createBallYearTransition} from '../nye-preview/assets/ball/ball-year.mjs?v=r5-63a4c900c1e3';
import {createBallProvider} from '../nye-preview/ball-provider.mjs';
import * as footage from '../nye-preview/assets/footage/footage-grid.mjs';
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export const duration=168.2;
// Actual presentation call receives strict final native pose/owner, not a
// sampled camera. Coda frame is committed only after successful GL submit.
export function createCodaClock(){
 let owner=null,key=null,t=null,at=null,done=false;
 return Object.freeze({
  clear(){owner=key=t=at=null;done=false;},
  hold(now){if(t!==null)at=now;},
  offer(o,k,now,ready){if(!o||!k||!Number.isFinite(now)||!ready||done)return null;if(owner!==o||key!==k){owner=o;key=k;t=null;at=null;}return {owner,key,time:t===null?0:Math.min(duration,t+Math.max(0,Math.min(.125,(now-at)/1000))),now};},
  accept(p){if(!p||p.owner!==owner||p.key!==key||!Number.isFinite(p.time)||p.time<0||p.time>duration||t!==null&&(p.time<t||p.time>t+.12501)||!Number.isFinite(p.now))return false;t=p.time;at=p.now;done=t===duration;return true;},
  get time(){return t;},get done(){return done;}
 });
}
export function createCodaPainter({ball,videoFactory=createVideoTapestry,source=footage,factory=()=>document.createElement('canvas')}={}){
 let output=null,video=videoFactory(factory),transition=null,key='';
 const palette=nightPalette('midnight');
 function clear(w,h){if(!output||output.width!==w||output.height!==h){output=factory();output.width=w;output.height=h;transition=null;key='';}const g=output.getContext('2d');g.clearRect(0,0,w,h);return g;}
 function transport(w,h,b){
  // Original rendered final Ball chart is repositioned to the actual native
  // Ball screen projection. Geometry and pixel ownership stay source-bound.
  if(!b||!Number.isFinite(b.x+b.y+b.r)||b.r<=0)throw Error('Native Ball projection missing');
  let k=[w,h,b.x,b.y,b.r].map(v=>v.toFixed(4)).join(':');if(key===k&&transition)return transition;
  const f=ball.finalCells(w,h),scale=b.r/f.radius;
  if(!(scale>.25&&scale<4))throw Error('Native Ball projected scale mismatch');
  const mapped={...f,center:[b.x,b.y],pitch:f.pitch*scale,radius:b.r,cells:f.cells.map(c=>({...c,x:b.x+(c.x-f.center[0])*scale,y:b.y+(c.y-f.center[1])*scale,pitch:c.pitch*scale}))};
  // At t=0 keep native Ball itself; no sampled frame covers it. Subsequent
  // source-owned chart cells begin from the accepted native projected locus.
  const target=yearTargetCells(w,h,'archivo-black',2027,mapped.pitch,w<h?.17:.18);
  transition=createBallYearTransition({ball:{finalCells:()=>mapped},width:w,height:h,target,makeCanvas:factory,yearPalette:yearPalette('midnight')});key=k;return transition;
 }
 function render(w,h,t,b){
  const g=clear(w,h);if(!Number.isFinite(t)||t<0||t>=duration)return {canvas:output,phase:'source',sourceTime:null};
  const f=source.getFootageFrame(t);if(!f)return null;
  // At exact zero the same native countdown framebuffer is left intact.
  if(t===0)return {canvas:output,phase:'source-entry',sourceTime:f.sourceTime};
  const v=video.render(w,h,t,f,palette,duration);
  if(t<2.4){let p=smooth(t/2.4),cell=Math.max(7,Math.round(Math.min(w,h)/52));g.save();g.beginPath();for(let y=0;y<h;y+=cell)for(let x=0;x<w;x+=cell){let n=Math.sin(x/cell*12.9898+y/cell*78.233)*43758.5453;let rank=Math.hypot((x+cell*.5-b.x)/(w*.75),(y+cell*.5-b.y)/(h*.95))+.12*(n-Math.floor(n));if(rank<p*1.48)g.rect(x,y,cell+.4,cell+.4);}g.clip();g.globalAlpha=smooth(t/1.55);g.drawImage(v.canvas,0,0);g.restore();}else g.drawImage(v.canvas,0,0);
  let yr=null;if(t<=55){const tr=transport(w,h,b);yr=t<=35?tr.render(t):tr.dissolve(smooth((t-35)/20));g.save();g.globalAlpha=smooth(t/.22);g.drawImage(yr.canvas,0,0);g.restore();}
  return {canvas:output,phase:t<3?'native Ball source burst':t<30?'jersey fireworks':t<65?'jersey to dither / ASCII':'source optical afterglow',sourceTime:f.sourceTime,weights:v.weights,year:yr,geometry:v.geometry};
 }
 return {render,reset(){transition=null;key='';video.reset();},source};
}
export async function loadCoda(w,h){if(footage.duration!==duration||footage.frameCount!==2103||footage.attribution?.sourceSHA256!=='fa9cbca3e96aa5e9bd7d040c6c3c901a779db695abcd3600465f455d3ba492c5')throw Error('Footage source mismatch');const ball=createBallProvider();await Promise.all([ball.ensure(w,h),footage.loadFootage(0)]);return createCodaPainter({ball});}
