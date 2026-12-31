import {createNyeHost} from './nye-host.mjs?v=solstice19';
import {createBallProvider} from './ball-provider.mjs?v=solstice11';
import {cameraAt} from './camera-contract.mjs?v=solstice11';
import * as footage from '../nye-preview/assets/footage/footage-grid.mjs';
import {scan} from './scan.mjs?v=solstice16';
export async function prepare({prelude=false}={}){
 const ball=createBallProvider();
 const [render]=await Promise.all([scan('room',{fineRoom:new URLSearchParams(location.search).getAll('nyeFineRoom').length===1&&new URLSearchParams(location.search).get('nyeFineRoom')==='1'}),ball.ensure(innerWidth,innerHeight),footage.loadFootage(0)]);
 const room={get(w,h,t){
  const c=cameraAt(t,w>=h?'desktop':'portrait');
  const rh=render.gaussian?Math.min(Math.round(h*.64),600,Math.round(900*h/w)):Math.min(c.h/2,Math.round(900*h/w)),rw=Math.round(rh*w/h);return {image:render(rw,rh,c.eye,c.forward,60),receipt:{seconds:t,renderer:render.gaussian?'source-gaussian':'legacy-source'}}
 }};
 const options=new URLSearchParams(location.search),prewarmEnabled=options.getAll('nyePrewarm').length===1&&options.get('nyePrewarm')==='1';
 const host=createNyeHost({ball,footage,room,prewarmEnabled,preludeEnabled:prelude===true});
 // The existing trusted-clock pump begins prepare up to 180 seconds before
 // midnight. Rehearsal likewise enters only after prepare resolves.
 const scale=Math.min(1,1120/Math.max(innerWidth,innerHeight)),pw=Math.round(innerWidth*scale),ph=Math.round(innerHeight*scale);
 if(prewarmEnabled&&pw>=285&&ph>=220){await ball.ensure(pw,ph);await footage.ensureFootageFrame(.95);if(!host.prewarm(pw,ph,footage.getFootageFrame(.95)))throw Error('Final chair/Ball source could not be prepared');}
 if(prelude===true&&pw>=285&&ph>=220){await ball.ensure(pw,ph);if(!host.preparePrelude(pw,ph))throw Error('Prelude chair and Ball source could not be prepared');}
 let changing=false,error=null;
 return t=>{
  if(error)throw error;
  const scale=Math.min(1,1120/Math.max(innerWidth,innerHeight)),w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale);
  if(w<285||h<220)return null;
  if(!ball.ready(w,h)){
   if(!changing){changing=true;ball.ensure(w,h).catch(e=>error=e).finally(()=>changing=false)}
   return null;
  }
  const result=host.render(w,h,t);
  return result.phase==='hold'?null:result.canvas
 }
}
