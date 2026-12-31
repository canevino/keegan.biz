// Source-owned visual coda only; caller owns time and verifies the native final presentation.
// The room remains intact. The shell and stitch chart have independent timelines.
import {makeJerseyAtlas} from '../nye-preview/jersey-atlas.js';
import {yearTargetCells} from './numerals.mjs?v=solstice33';
import {nightPalette,yearPalette} from '../nye-preview/night-palette.mjs';
import {createVideoTapestry} from '../nye-preview/video-tapestry.mjs?v=solstice36';
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=(a,b,t)=>{let u=clamp((t-a)/(b-a));return u*u*(3-2*u)},hash=(x,y)=>{let u=Math.sin(x*12.9898+y*78.233)*43758.5453;return u-Math.floor(u)};
export const CODA_DURATION=168.2;
// Keep every edge of the recorded field in view throughout the show.
export function footageFocus(){return {zoom:1,zoomY:1,anchorY:.5}}
export function codaPlan(t){return Object.freeze({time:t,scatter:0,burst:clamp(t/2.5),yearOpacity:clamp((t-1.94)/1.8)*clamp((7.85-t)/1.8),footageOpacity:smooth(4.8,7.85,t),...footageFocus(t)});}
export function createCodaVisual({ball,videoFactory=createVideoTapestry,factory=()=>document.createElement('canvas')}={}){
 let C=null,video=videoFactory(factory),key='',captured=false,sourceCells=null;
 const make=(w,h)=>{let c=factory();c.width=w;c.height=h;return c;};
 function setup(w,h,b){if(!b||!Number.isFinite(b.x+b.y+b.r)||b.r<=0||b.x<0||b.x>w||b.y<0||b.y>h)throw Error('missing accepted Ball projection');
  const id=[w,h,b.x,b.y,b.r].map(v=>v.toFixed(4)).join(':');if(C?.threads&&key===id)return;
  C={w,h,b:{...b},canvas:make(w,h),snapshot:make(w,h),fragments:[],year:make(w,h),sample:make(24,24)};key=id;captured=false;
  const f=ball.finalCells(w,h),scale=b.r/f.radius;if(!(scale>.25&&scale<4))throw Error('Ball source projection mismatch');
  sourceCells=f.cells;
  const target=yearTargetCells(w,h,'archivo-black',2027,Math.min(22,Math.max(4,Math.min(w/88,h/50))),.445,true);
  const palette=['101b31','94c5ad','e1d4b6','bf9d61','d5c6a5','f8ead0'];
  const a=makeJerseyAtlas(target.pitch,palette,factory),g=C.year.getContext('2d');
  // Same fixed chart and reveal thresholds as /misc Stitch layout().
  C.threads=target.cells.map(c=>{
   const x=Math.round((c.x-w/2)/target.pitch),y=Math.round((c.y-h/2)/(.75*target.pitch));
   const noise=Math.sin(x*37.3+y*83.7)*43758.5453,r=noise-Math.floor(noise);
   const reveal=.5+.27*Math.sin(.067*x+.08*y)+.1*Math.cos(.21*y-.09*x)+.22*(r-.5);
   return {...c,reveal,role:r>.83?5:2};
  }).sort((a,b)=>b.y-a.y||a.x-b.x);
  C.sparkPitch=Math.max(5,Math.round(Math.min(w,h)/78));
  C.spark=makeJerseyAtlas(C.sparkPitch,['111931','79b9ac','f8dfad','dc8844','d5ad72','fff4d7'],factory);
  for(const c of C.threads)drawYearCell(g,a,c,c.left,c.top,a.tileWidth);
  C.yarn=a;C.yearCells=target.cells.length;C.yearBounds=target.bounds;
 }
 function capture(frame){if(!frame||frame.width!==C.w||frame.height!==C.h)return false;
  const g=C.snapshot.getContext('2d');g.clearRect(0,0,C.w,C.h);g.drawImage(frame,0,0);const {b,sample}=C,q=sample.getContext('2d',{willReadFrequently:true});q.clearRect(0,0,24,24);q.drawImage(C.snapshot,b.x-b.r*.50,b.y-b.r*.50,b.r,b.r,0,0,24,24);const a=q.getImageData(0,0,24,24).data;
  let n=0,sum=0,sq=0;for(let i=0;i<a.length;i+=4){if(a[i+3]<128)continue;let l=.2126*a[i]+.7152*a[i+1]+.0722*a[i+2];n++;sum+=l;sq+=l*l;}
  captured=n>=480&&Math.sqrt(Math.max(0,sq/Math.max(n,1)-(sum/Math.max(n,1))**2))>2;return captured;
 }
 // Project a spherical chrysanthemum shell. Stars coast under drag,
 // fall under gravity and burn out at different times along their arcs.
 function burst(g,t){
  if(t>=2.5)return 0;
  const {b,w,h}=C,S=Math.min(w,h);
  g.save();g.globalCompositeOperation='screen';
  const radius=b.r*(1.8+4*t);
  const light=g.createRadialGradient(b.x,b.y,0,b.x,b.y,radius);
  light.addColorStop(0,'#fff6cd');light.addColorStop(.28,'#ffaf54');light.addColorStop(1,'#ff782000');
  g.globalAlpha=0.65*Math.exp(-9*t);g.fillStyle=light;g.fillRect(0,0,w,h);
  const p=C.sparkPitch,a=C.spark;
  g.font='bold '+Math.round(p*1.95)+'px monospace';
  g.textAlign='center';g.textBaseline='middle';
  let count=0;
  for(let i=0;i<122;i++){
   const seed=hash(i,38),age=t-seed*.048,life=.91+1.55*hash(i,16);
   if(age<=0||age>=life)continue;
   const z=2*hash(i,77)-1,angle=i*2.399963+seed*.19;
   const speed=S*(.38+.18*hash(i,9))*Math.sqrt(1-z*z)*(i%5?1:.53);
   const dx=Math.cos(angle),dy=Math.sin(angle);
   const point=u=>{
    const r=b.r*.36+speed*(1-Math.exp(-2.85*u));
    return [b.x+dx*r+S*.018*u*u,b.y+dy*r+S*.076*u*u];
   };
   const fade=(1-smooth(life*.39,life,age))*(.74+.26*Math.sin(age*24+i));
   // Spaced samples keep the stitches distinct as the shell slows.
   let last=null;
   for(let j=0;j<11;j++){
    const u=age-j*.034;if(u<=0)break;
    const [x,y]=point(u);
    if(last&&Math.hypot(x-last[0],y-last[1])<p*.92)continue;
    last=[x,y];
    g.globalAlpha=fade*(1-j/11)**1.35;
    const cool=i%7===0;
    if(j===0&&i%3!==0){
     const role=cool?1:age>life*.58?3:5;
     g.drawImage(a.canvas,1+i%6*a.stride,1+role*a.stride,a.tileWidth,a.tileWidth,x-p,y-p,p*2,p*2);
    }else{
     g.fillStyle=cool?'#9dd9c8':j<2?'#fff0c8':j<5?'#ffbb63':'#dc8152';
     g.fillText(j===0?'*':j<3?'x':j<6?(dx*dy>0?'\\':'/') : j<8?':':'.',x,y);
    }
   }
   count++;
  }
  g.restore();return count;
 }
 function drawYearCell(g,a,c,x,y,size){
  const scale=size/a.tileWidth,px=c.pitch*scale,cy=y+(c.y-c.top)*scale,cx=x+(c.x-c.left)*scale;
  // A dark yarn base closes the inter-loop openings only within the
  // actual occupied cell, and the physical Jersey loop supplies ALL ink.
  g.save();g.beginPath();g.rect(cx-px*.5-.3,cy-px*.375-.3,px+.6,px*.75+.6);g.clip();
  g.fillStyle='#75694e';g.fillRect(cx-px*.5-.3,cy-px*.375-.3,px+.6,px*.75+.6);
  g.drawImage(a.canvas,1+c.variant*a.stride,1+c.role*a.stride,a.tileWidth,a.tileWidth,x,y,size,size);g.restore();
 }
 function render(w,h,t,frame,b,nativeFrame=null){setup(w,h,b);const g=C.canvas.getContext('2d');g.clearRect(0,0,w,h);if(t<0||t>=CODA_DURATION)return {canvas:C.canvas,phase:'source',sourceTime:null};
  if(!frame)return null;if(t===0){if(!capture(nativeFrame))return null;return {canvas:C.canvas,phase:'source-entry',sourceTime:frame.sourceTime,capture:true,sourceCells:sourceCells.length};}
  if(!captured)return null;
  const plan=codaPlan(t),palette=nightPalette('midnight'),fireworkPalette=[palette[0],'dca194','aac5e6','e9c780','94c5ad','f6e6be'],v=plan.footageOpacity>0?video.render(w,h,t,frame,fireworkPalette,CODA_DURATION,{zoom:plan.zoom,zoomY:plan.zoomY,anchorY:plan.anchorY,contain:true,fieldScale:.98,legibleSourceInk:true}):{weights:[0,0,1],geometry:null};
  g.fillStyle='#'+palette[0];g.fillRect(0,0,w,h);
  if(C.room&&t<6.5){
   g.globalAlpha=1-smooth(.1,6.5,t);g.drawImage(C.room,0,0);
  }
  if(v.canvas){g.globalAlpha=plan.footageOpacity;g.drawImage(v.canvas,0,0);}
  const coverage=1-smooth(0,.13,t);
  if(coverage){g.globalAlpha=coverage;g.drawImage(C.snapshot,0,0);}
  g.globalAlpha=1;
  const particles=burst(g,t);
  if(plan.yearOpacity===1)g.drawImage(C.year,0,0);
  else if(plan.yearOpacity>0){
   // Change yarn in place, then release in the opposite order.
   for(const c of C.threads)if(c.reveal<=plan.yearOpacity)
    drawYearCell(g,C.yarn,c,c.left,c.top,C.yarn.tileWidth);
  }
  return {canvas:C.canvas,phase:t<1.94?'shell':t<7.85?'knit year':t<30?'full-field ASCII fireworks':'planned source optical afterglow',sourceTime:frame.sourceTime,weights:v.weights,geometry:v.geometry,plan,sourceCoverage:coverage,fragmentCount:0,sourceFragments:C.fragments.length,particles,sourceCells:sourceCells.length,yearCells:C.yearCells,yearBounds:C.yearBounds,captured};
 }
 return {render,keepRoom(w,h,b,image){setup(w,h,b);C.room=make(w,h);C.room.getContext("2d").drawImage(image,0,0)},warmFootage(w,h,frame,b){if(!frame||!captured)return false;const r=render(w,h,.95,frame,b);if(!r)return false;r.canvas.getContext('2d').getImageData(0,0,w,h);return video.prewarmPrint(w,h,[nightPalette('midnight')[0],'dca194','aac5e6','e9c780','94c5ad','f6e6be']);},prime(w,h,b,frame){setup(w,h,b);return capture(frame);},reset(){C=null;captured=false;key='';sourceCells=null;video.reset();}};
}

