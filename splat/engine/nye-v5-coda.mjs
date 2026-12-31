// Isolated NYE visual rehearsal only. One native accepted-frame owner. No UTC, audio, RAF.
import {createCodaVisual} from '../nye-preview/coda-v6-visual.mjs?v=solstice33';
import {createVideoTapestry} from '../nye-preview/video-tapestry.mjs?v=solstice33';
import {createNumeralPainter,yearTargetCells} from '../nye-preview/numerals.mjs?v=r5-c192223b8490';
import {nightPalette,yearPalette} from '../nye-preview/night-palette.mjs?v=r5-63a4c900c1e3';
import {createBallYearTransition} from '../nye-preview/assets/ball/ball-year.mjs?v=r5-63a4c900c1e3';
import {createBallProvider} from '../nye-preview/ball-provider.mjs?v=r5-c192223b8490';
import * as footage from '../nye-preview/assets/footage/footage-grid.mjs?v=solstice33';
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
 const visual=createCodaVisual({ball,videoFactory,factory});
 return {render(w,h,t,b,nativeFrame=null){const f=t>=0&&t<duration?source.getFootageFrame(t):null;return visual.render(w,h,t,f,b,nativeFrame);},reset(){visual.reset();},source};
}
export async function loadCoda(w,h){if(footage.duration!==duration||footage.frameCount!==2103||footage.attribution?.sourceSHA256!=='fa9cbca3e96aa5e9bd7d040c6c3c901a779db695abcd3600465f455d3ba492c5')throw Error('Footage source mismatch');const ball=createBallProvider();await Promise.all([ball.ensure(w,h),footage.loadFootage(0)]);return createCodaPainter({ball});}
