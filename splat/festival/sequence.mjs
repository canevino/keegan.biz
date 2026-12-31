import {createNyeHost} from './nye-host.mjs';
import {createBallProvider} from './ball-provider.mjs?v=solstice10';
import {cameraAt} from './camera-contract.mjs';
import * as footage from '../nye-preview/assets/footage/footage-grid.mjs';
import {scan} from './scan.mjs?v=solstice10';
export async function prepare(){
 const ball=createBallProvider();
 const [render]=await Promise.all([scan('room'),ball.ensure(innerWidth,innerHeight),footage.loadFootage(0)]);
 const room={get(w,h,t){
  const c=cameraAt(t,w>=h?'desktop':'portrait');
  return {image:render(c.w/2,c.h/2,c.eye,c.forward,60),receipt:{seconds:t}}
 }};
 const host=createNyeHost({ball,footage,room});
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
