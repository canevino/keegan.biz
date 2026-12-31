// Same approved procedural renderer, driven by the current material lease.
import {createPassages} from '../engine/passages.js?v=solstice35';
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
export async function createAbstractMaterial(name,seed=41){
 if(!['matter-atlas','night-print'].includes(name))throw Error('Unknown abstract material');
 const canvas=document.createElement('canvas'),out=document.createElement('canvas'),sample=document.createElement('canvas');
 const g=out.getContext('2d'),sg=sample.getContext('2d',{willReadFrequently:true});
 const stage=createPassages(canvas,seed,{nightPrintStudy:name==='night-print',matterAtlasStudy:name==='matter-atlas',ownedClock:true,maxSize:640});
 stage.choose(.35,name==='matter-atlas'?0:1);
 let last=null,cost=0,retired=false;
 function draw(t,w,h,source,plan={}){
  if(retired)throw Error('Abstract material retired');
  const u=clamp(plan.materialProgress??t/34),local=u*34,dt=last===null?0:Math.max(0,Math.min(.20,local-last));
  const measured=Number.isFinite(plan.materialProgress);
  const pressure=measured?clamp(plan.pressure||0):0,thread=measured?clamp(plan.thread||0):0,warmth=measured?clamp(plan.warmth||0):0;
  const start=performance.now();
  const receipt=stage.draw(dt*1000,{energy:pressure,bands:[pressure,warmth,thread],accent:pressure,auto:false,ownedSeconds:local,cost});
  cost=performance.now()-start;last=local;if(!receipt||!canvas.width||!canvas.height)throw Error('Abstract source not presented');
  const W=canvas.width,H=canvas.height;
  // Entry and recovery use original source luminance and a stable counted
  // cell order. The procedural plate owns only cells that have been handed
  // to it; there is never a second independent scene clock or invented scan.
  if(!source||!measured)return canvas;
  const amount=smooth(u/.17)*smooth((1-u)/.17);
  if(amount<=.001)return source;
  if(amount>=.999)return canvas;
  if(out.width!==W||out.height!==H){out.width=W;out.height=H;}
  g.drawImage(canvas,0,0,W,H);
  const step=Math.max(4,Math.round(Math.min(W,H)/62)),cols=Math.ceil(W/step),rows=Math.ceil(H/step);
  sample.width=cols;sample.height=rows;sg.drawImage(source,0,0,cols,rows);const d=sg.getImageData(0,0,cols,rows).data;
  g.save();g.beginPath();
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   const k=4*(y*cols+x),l=(.2126*d[k]+.7152*d[k+1]+.0722*d[k+2])/255;
   const rank=.14+.68*(.74*l+.26*(.5+.5*Math.sin(x*.31+y*.16)));
   if(amount<rank)g.rect(x*step,y*step,step,step);
  }
  g.clip();g.drawImage(source,0,0,W,H);g.restore();return out;
 }
 draw.dispose=()=>{if(retired)return;retired=true;stage.dispose();canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();};
 return draw;
}
