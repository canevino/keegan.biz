// Independent of GL, the sort worker and the main scene's memory allocations.
import {install} from './player.mjs?v=solstice14';
import {loadObject,objectNames} from './objects.mjs?v=solstice15';
export function start(){
 const by=id=>document.getElementById(id);
 document.body.classList.add('compatible');
 const player=install(),bar=document.createElement('aside');
 bar.id='compatibleControls';bar.append(by('rehearse'));
 const link=document.createElement('a');link.href='./';link.textContent='Full player';bar.append(link);document.body.append(bar);
 const c=by('view'),g=c.getContext('2d',{alpha:false});let draw,slot=-1,last=-Infinity;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 function frame(now){
  requestAnimationFrame(frame);
  if(document.hidden||now-last<62)return;
  last=now;
  if(player.intercept(performance.now(),!reduce.matches))return;
  const t=reduce.matches?4:now/1000,index=Math.floor(t/26)%objectNames.length;
  if(slot!==index){
   slot=index;loadObject(objectNames[index]).then(next=>{
    if(slot!==index)return next.dispose();
    draw?.dispose();draw=next
   }).catch(console.warn)
  }
  if(!draw)return;
  const image=draw(t%26,innerWidth,innerHeight);
  if(c.width!==image.width||c.height!==image.height){c.width=image.width;c.height=image.height}
  g.drawImage(image,0,0)
 }
 requestAnimationFrame(frame)
}
