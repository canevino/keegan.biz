// Source-owned visual coda only; caller owns time and verifies the native final presentation.
// Original source-pixel fragments, dissolving into glyphs; no full-screen wipe or source geometry reconstruction.
import {makeJerseyAtlas} from '../nye-preview/jersey-atlas.js';
import {yearTargetCells} from './numerals.mjs?v=r5-c192223b8490';
import {nightPalette,yearPalette} from '../nye-preview/night-palette.mjs';
import {createVideoTapestry} from '../nye-preview/video-tapestry.mjs?v=solstice12';
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=(a,b,t)=>{let u=clamp((t-a)/(b-a));return u*u*(3-2*u)},hash=(x,y)=>{let u=Math.sin(x*12.9898+y*78.233)*43758.5453;return u-Math.floor(u)};
export const CODA_DURATION=168.2;
// Keep every edge of the recorded field in view throughout the show.
export function footageFocus(){return {zoom:1,zoomY:1,anchorY:.5}}
export function codaPlan(t){return Object.freeze({time:t,scatter:smooth(.04,1.6,t),burst:clamp(t/1.36),yearOpacity:smooth(.32,.70,t)*(1-smooth(4.9,5.4,t)),footageOpacity:smooth(.70,2.15,t),...footageFocus(t)});}
export function createCodaVisual({ball,videoFactory=createVideoTapestry,factory=()=>document.createElement('canvas')}={}){
 let C=null,video=videoFactory(factory),key='',captured=false,sourceCells=null;
 const make=(w,h)=>{let c=factory();c.width=w;c.height=h;return c;};
 function setup(w,h,b){if(!b||!Number.isFinite(b.x+b.y+b.r)||b.r<=0||b.x<0||b.x>w||b.y<0||b.y>h)throw Error('missing accepted Ball projection');
  const id=[w,h,b.x,b.y,b.r].map(v=>v.toFixed(4)).join(':');if(C?.threads&&key===id)return;
  C={w,h,b:{...b},canvas:make(w,h),snapshot:make(w,h),fragments:[],year:make(w,h),sample:make(24,24)};key=id;captured=false;
  const f=ball.finalCells(w,h),scale=b.r/f.radius;if(!(scale>.25&&scale<4))throw Error('Ball source projection mismatch');
  const pitch=Math.max(4,Math.min(20,f.pitch*scale));C.ballAtlas=makeJerseyAtlas(pitch,f.palette,factory);C.ballPitch=pitch;
  sourceCells=f.cells.map((c,i)=>{let x=(c.x-f.center[0])*scale,y=(c.y-f.center[1])*scale,len=Math.hypot(x,y),angle=len<1?i*2.399963:Math.atan2(y,x);return {x:b.x+x,y:b.y+y,ux:Math.cos(angle),uy:Math.sin(angle),role:c.role,variant:c.variant,rank:hash(i,c.sourceX),id:i};});
  const target=yearTargetCells(w,h,'archivo-black',2027,Math.min(14,Math.max(4,Math.min(w/95,h/60))),.49),palette=yearPalette('midnight'),a=makeJerseyAtlas(target.pitch,palette,factory),g=C.year.getContext('2d');
  // Exact chart occupancy, centered behind the source screen sheet.
  for(const c of target.cells.slice().sort((a,b)=>b.y-a.y||b.x-a.x))g.drawImage(a.canvas,1+c.variant*a.stride,1+c.role*a.stride,a.tileWidth,a.tileWidth,c.left,c.top,a.tileWidth,a.tileWidth);
  C.yarn=a;const ring=sourceCells.map(p=>({p,angle:Math.atan2(p.y-b.y,p.x-b.x)})).sort((a,b)=>a.angle-b.angle);const nearest=t=>{let lo=0,hi=ring.length;while(lo<hi){const i=(lo+hi)>>1;if(ring[i].angle<t)lo=i+1;else hi=i}const x=ring[(lo+ring.length-1)%ring.length],y=ring[lo%ring.length];return Math.cos(x.angle-t)>=Math.cos(y.angle-t)?x.p:y.p;};
 C.threads=target.cells.map(c=>{const r=hash(c.left,c.top),s=hash(c.top+93,c.left),origin=nearest(Math.atan2(c.top+a.tileWidth*.5-b.y,c.left+a.tileWidth*.5-b.x));return {...c,r,s,originX:origin.x,originY:origin.y};});C.entryThreads=C.threads.slice().sort((a,b)=>b.y-a.y||b.x-a.x);C.yearCells=target.cells.length;C.yearBounds=target.bounds;
 }
 function capture(frame){if(!frame||frame.width!==C.w||frame.height!==C.h)return false;
  const g=C.snapshot.getContext('2d');g.clearRect(0,0,C.w,C.h);g.drawImage(frame,0,0);const {b,sample}=C,q=sample.getContext('2d',{willReadFrequently:true});q.clearRect(0,0,24,24);q.drawImage(C.snapshot,b.x-b.r*.50,b.y-b.r*.50,b.r,b.r,0,0,24,24);const a=q.getImageData(0,0,24,24).data;
  let n=0,sum=0,sq=0;for(let i=0;i<a.length;i+=4){if(a[i+3]<128)continue;let l=.2126*a[i]+.7152*a[i+1]+.0722*a[i+2];n++;sum+=l;sq+=l*l;}
  captured=n>=480&&Math.sqrt(Math.max(0,sq/Math.max(n,1)-(sum/Math.max(n,1))**2))>2;if(captured){
   // One bounded read at capture; each room fragment is derived from its own source tile.
   // The Ball uses its separate authenticated counted cells; this exclusion is the projected locus, not segmentation.
   const step=Math.max(12,Math.round(Math.min(C.w,C.h)/30)),nx=Math.ceil(C.w/step),ny=Math.ceil(C.h/step),m=make(nx,ny),q=m.getContext('2d',{willReadFrequently:true});q.drawImage(C.snapshot,0,0,nx,ny);const raw=q.getImageData(0,0,nx,ny).data;
   C.fragments=[];C.fragmentStep=step;C.fragmentAtlas=make(nx*8,ny*8);const ag=C.fragmentAtlas.getContext('2d');ag.drawImage(C.snapshot,0,0,nx*8,ny*8);C.glyphAtlas=make(nx*12,ny*12);const gg=C.glyphAtlas.getContext('2d');gg.font='12px monospace';gg.textAlign='center';gg.textBaseline='middle';
   for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const i=(y*nx+x)*4,left=x*step,top=y*step,ww=Math.min(step,C.w-left),hh=Math.min(step,C.h-top),cx=left+ww/2,cy=top+hh/2,dx=cx-b.x,dy=cy-b.y,d=Math.hypot(dx,dy);if(raw[i+3]<128||d<b.r*1.12+step*.7)continue;
    const l=.2126*raw[i]+.7152*raw[i+1]+.0722*raw[i+2],rank=hash(x,y),angle=Math.atan2(dy,dx)+(hash(y+17,x)-.5)*1.1,glyph=' .,:;!ilI?+=xXoO0123456789#%@MW&'[Math.min(30,Math.max(1,Math.round(l/255*30)))];gg.fillStyle='rgb('+raw[i]+','+raw[i+1]+','+raw[i+2]+')';if(l>12&&glyph)gg.fillText(glyph,x*12+6,y*12+6);C.fragments.push({ax:x*8,ay:y*8,gx:x*12,gy:y*12,left,top,ww,hh,cx,cy,ux:Math.cos(angle),uy:Math.sin(angle),rank,d,l,glyph,color:'rgb('+raw[i]+','+raw[i+1]+','+raw[i+2]+')'});}
  }return captured;
 }
 function burst(g,t){const {b,w,h,ballAtlas:a,ballPitch:p}=C;if(t<=0||t>=1.36)return 0;
  const q=1-Math.exp(-4.6*t),fade=1-smooth(.46,1.36,t),out=Math.min(w,h)*.24;let drawn=0;g.globalAlpha=fade;
  for(const c of sourceCells){const speed=.45+.60*c.rank,dx=c.ux*out*q*speed,dy=c.uy*out*q*speed+h*.033*t*t,s=p*(1-.55*smooth(.15,1.32,t)),margin=2*s+Math.min(w,h)*.035,
   travel=Math.min(1,(dx>0?w-margin-c.x:c.x-margin)/Math.max(.001,Math.abs(dx)),(dy>0?h-margin-c.y:c.y-margin)/Math.max(.001,Math.abs(dy))),
   x=c.x+dx*travel,y=c.y+dy*travel;
   g.drawImage(a.canvas,1+c.variant*a.stride,1+c.role*a.stride,a.tileWidth,a.tileWidth,x-s,y-s,2*s,2*s);drawn++;}
  g.globalAlpha=1;return drawn;
 }
 function dissolve(g,t){const {w,h,b,snapshot,fragments,fragmentAtlas,glyphAtlas,fragmentStep:step}=C;if(t<=0){g.drawImage(snapshot,0,0);return {coverage:1,drawn:fragments.length};}
  if(t>=1.60)return {coverage:0,drawn:0};
  // No moving edge or wipe. Full original room is retained beneath locally separating material.
  // Near-Ball impulse starts first, with different source-owned tiles relaxing outward by radial distance.
  const baseFade=1-smooth(.025,.38,t);
  if(baseFade>0){g.globalAlpha=baseFade;g.drawImage(snapshot,0,0);g.globalAlpha=1;}
  let drawn=0,retained=0;g.font=`${Math.max(9,Math.round(step*1.06))}px monospace`;g.textAlign='center';g.textBaseline='middle';
  for(const f of fragments){const delay=.06+.22*clamp(f.d/Math.hypot(w*.65,h*.65))+.12*f.rank,p=smooth(delay,1.38+.16*f.rank,t),fade=1-smooth(.66+.18*f.rank,1.48+.10*f.rank,t);
   if(fade<.015)continue;const m=step*(2+5*f.rank)*p,xx=f.cx+f.ux*m,yy=f.cy+f.uy*m+h*.035*p*p,sz=1-.60*p;
   if(xx<-step||xx>w+step||yy<-step||yy>h+step)continue;const tile=1-smooth(.25,.88,p);g.globalAlpha=fade*tile*(1-baseFade);
   if(g.globalAlpha>.008)g.drawImage(fragmentAtlas,f.ax,f.ay,8,8,xx-f.ww*sz/2,yy-f.hh*sz/2,f.ww*sz,f.hh*sz);
   g.globalAlpha=fade*(1-tile)*(1-baseFade);if(g.globalAlpha>.008&&f.l>12){g.drawImage(glyphAtlas,f.gx,f.gy,12,12,xx-step*.5,yy-step*.5,step,step);}
   retained+=fade*tile;drawn++;
  }
  g.globalAlpha=1;return {coverage:Math.max(baseFade,retained/Math.max(1,fragments.length)),drawn};
 }
 function render(w,h,t,frame,b,nativeFrame=null){setup(w,h,b);const g=C.canvas.getContext('2d');g.clearRect(0,0,w,h);if(t<0||t>=CODA_DURATION)return {canvas:C.canvas,phase:'source',sourceTime:null};
  if(!frame)return null;if(t===0){if(!capture(nativeFrame))return null;return {canvas:C.canvas,phase:'source-entry',sourceTime:frame.sourceTime,capture:true,sourceCells:sourceCells.length};}
  if(!captured)return null;
  const plan=codaPlan(t),palette=nightPalette('midnight'),v=plan.footageOpacity>0?video.render(w,h,t,frame,palette,CODA_DURATION,{zoom:plan.zoom,zoomY:plan.zoomY,anchorY:plan.anchorY,contain:true,fieldScale:.86}):{weights:[0,0,1],geometry:null};if(t>=2.15){g.drawImage(v.canvas,0,0);}else{g.fillStyle='#'+palette[0];g.fillRect(0,0,w,h);if(v.canvas){g.globalAlpha=plan.footageOpacity;g.drawImage(v.canvas,0,0);g.globalAlpha=1;}}
  const d=dissolve(g,t),particles=burst(g,t);
  if(plan.yearOpacity>0){g.globalAlpha=plan.yearOpacity;if(t<1.30){
 const a=C.yarn;for(const c of C.entryThreads){const u=smooth(.32+.16*c.r,1.02+.28*c.s,t);if(u<=0)continue;const arc=Math.sin(Math.PI*u),sz=a.tileWidth*(.58+.42*u),x=c.originX+(c.left+a.tileWidth*.5-c.originX)*u,y=c.originY+(c.top+a.tileWidth*.5-c.originY)*u-arc*h*.04*(.45+c.s);
 g.globalAlpha=plan.yearOpacity*smooth(0,.24,u);g.drawImage(a.canvas,1+c.variant*a.stride,1+c.role*a.stride,a.tileWidth,a.tileWidth,x-sz*.5,y-sz*.5,sz,sz)}
 }else if(t<3.15)g.drawImage(C.year,0,0);else{
 const a=C.yarn;for(const c of C.threads){const u=smooth(3.15+c.r*.95,4.25+c.r*1.12,t);if(u>=1)continue;
 const dx=(c.left-w/2)*.23*u+Math.sin(c.s*11+u*4)*u*h*.048,dy=h*u*((c.s-.76)*.31+.15*u),s=a.tileWidth*(1-u*u);
 g.globalAlpha=(1-u*u)*plan.yearOpacity;g.drawImage(a.canvas,1+c.variant*a.stride,1+c.role*a.stride,a.tileWidth,a.tileWidth,c.left+dx,c.top+dy,s,s)}}g.globalAlpha=1;}
  return {canvas:C.canvas,phase:t<1.60?'single Ball burst / source fragment dissolve':t<5.4?'year / loose threads':t<30?'full-field ASCII fireworks':'planned source optical afterglow',sourceTime:frame.sourceTime,weights:v.weights,geometry:v.geometry,plan,sourceCoverage:d.coverage,fragmentCount:d.drawn,sourceFragments:C.fragments.length,particles,sourceCells:sourceCells.length,yearCells:C.yearCells,yearBounds:C.yearBounds,captured};
 }
 return {render,warmFootage(w,h,frame,b){if(!frame||!captured)return false;const r=render(w,h,.95,frame,b);if(!r)return false;r.canvas.getContext('2d').getImageData(0,0,w,h);return true;},prime(w,h,b,frame){setup(w,h,b);return capture(frame);},reset(){C=null;captured=false;key='';sourceCells=null;video.reset();}};
}
