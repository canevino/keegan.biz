// Isolated, silent rehearsal using the same captured scan sampler and
// gardenBridge as automatic Splat. The check page alone owns scrub/play time.
import {scan} from './scan.mjs?v=check1';
import {cameraAt} from './camera-contract.mjs?v=solstice11';
import {gardenBridge} from './materials.mjs?v=solstice18';
export const tapestryDuration=38;
export function tapestryPhase(t){
 const u=Math.max(0,Math.min(1,t/tapestryDuration));
 return u<=.07?'Counted source':u<.28?'Reknitting source':u<=.77?'Tapestry':u<.95?'Returning to source':'Counted source'
}
export async function createTapestryRehearsal(kind){
 if(!['room','ball'].includes(kind))throw Error('Unknown source tapestry');
 const [render,bridge]=await Promise.all([scan(kind),gardenBridge()]);
 const source=document.createElement('canvas'),sx=source.getContext('2d');
 const plan={id:kind==='room'?41001:41002,bridge:kind==='room'?'room-knit':'object-knit',bridgeSource:kind,gardenSeed:41,gardenCycle:0,gardenDwell:tapestryDuration,pressure:.48,thread:.7};
 let sourceKey='';
 return (t,w,h)=>{
  if(!Number.isFinite(t)||!Number.isFinite(w+h)||w<=0||h<=0)throw Error('Invalid rehearsal dimensions');
  const scale=Math.min(1,820/Math.max(w,h)),W=Math.max(1,Math.round(w*scale)),H=Math.max(1,Math.round(h*scale)),key=W+':'+H;
  if(key!==sourceKey){
   sourceKey=key;source.width=W;source.height=H;
   let eye,forward;
   if(kind==='room'){const cam=cameraAt(18,w>=h?'desktop':'portrait');eye=cam.eye;forward=cam.forward}
   else{eye=[0,2,.12];const d=Math.hypot(...eye);forward=eye.map(x=>-x/d)}
   // Copy the actual authenticated source render immediately, before its
   // WebGL drawing buffer is retired. Deliberately hold the same source
   // camera so the before/after counted endpoint can be compared exactly.
   const frame=render(W,H,eye,forward,kind==='room'?60:50,-1);
   sx.fillStyle='#000';sx.fillRect(0,0,W,H);sx.drawImage(frame,0,0,W,H);
  }
  const u=Math.max(0,Math.min(1,t/tapestryDuration));
  return bridge(64*u,w,h,source,{...plan,materialProgress:u});
 }
}
