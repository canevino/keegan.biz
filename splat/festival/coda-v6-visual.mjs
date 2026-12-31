// Source-owned visual coda only; caller owns time and verifies the native final presentation.
// Original source-pixel fragments, dissolving into glyphs; no full-screen wipe or source geometry reconstruction.
import {makeJerseyAtlas} from '../nye-preview/jersey-atlas.js';
import {yearTargetCells} from './numerals.mjs?v=solstice33';
import {nightPalette,yearPalette} from '../nye-preview/night-palette.mjs';
import {createVideoTapestry} from '../nye-preview/video-tapestry.mjs?v=solstice36';
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=(a,b,t)=>{let u=clamp((t-a)/(b-a));return u*u*(3-2*u)},hash=(x,y)=>{let u=Math.sin(x*12.9898+y*78.233)*43758.5453;return u-Math.floor(u)};
export const CODA_DURATION=168.2;
// Keep every edge of the recorded field in view throughout the show.
export function footageFocus(){return {zoom:1,zoomY:1,anchorY:.5}}
export function codaPlan(t){return Object.freeze({time:t,scatter:smooth(.04,1.6,t),burst:clamp(t/1.36),yearOpacity:smooth(0,2.25,t)*(1-smooth(5.35,7.85,t)),footageOpacity:smooth(.78,2.15,t),...footageFocus(t)});}
export function createCodaVisual({ball,videoFactory=createVideoTapestry,factory=()=>document.createElement('canvas')}={}){
 let C=null,video=videoFactory(factory),key='',captured=false,sourceCells=null;
 const make=(w,h)=>{let c=factory();c.width=w;c.height=h;return c;};
 function setup(w,h,b){if(!b||!Number.isFinite(b.x+b.y+b.r)||b.r<=0||b.x<0||b.x>w||b.y<0||b.y>h)throw Error('missing accepted Ball projection');
  const id=[w,h,b.x,b.y,b.r].map(v=>v.toFixed(4)).join(':');if(C?.threads&&key===id)return;
  C={w,h,b:{...b},canvas:make(w,h),snapshot:make(w,h),fragments:[],year:make(w,h),sample:make(24,24)};key=id;captured=false;
  const f=ball.finalCells(w,h),scale=b.r/f.radius;if(!(scale>.25&&scale<4))throw Error('Ball source projection mismatch');
  const pitch=Math.max(4,Math.min(20,f.pitch*scale));C.ballAtlas=makeJerseyAtlas(pitch,f.palette,factory);C.ballPitch=pitch;
  sourceCells=f.cells.map((c,i)=>{let x=(c.x-f.center[0])*scale,y=(c.y-f.center[1])*scale,len=Math.hypot(x,y),angle=len<1?i*2.399963:Math.atan2(y,x);return {x:b.x+x,y:b.y+y,ux:Math.cos(angle),uy:Math.sin(angle),role:c.role,variant:c.variant,rank:hash(i,c.sourceX),id:i};});
  // The same exact Archivo occupancy, larger at the center. Every fabric
  // cell borrows its impulse origin from a real counted Ball cell.
  const target=yearTargetCells(w,h,'archivo-black',2027,Math.min(22,Math.max(4,Math.min(w/88,h/50))),.445,true);
  const palette=['101b31','94c5ad','e1d4b6','bf9d61','d5c6a5','f8ead0'];
  const a=makeJerseyAtlas(target.pitch,palette,factory),g=C.year.getContext('2d');
  const angular=sourceCells.slice().sort((p,q)=>Math.atan2(p.uy,p.ux)-Math.atan2(q.uy,q.ux));
  const targets=target.cells.slice().sort((p,q)=>Math.atan2(p.y-b.y,p.x-b.x)-Math.atan2(q.y-b.y,q.x-b.x));
  const point=c=>Math.round(c.x/target.pitch*1000)+':'+Math.round(c.y/(target.pitch*.75)*1000),present=new Set(targets.map(point));
  C.threads=targets.map((c,i)=>{
   const source=angular[Math.min(angular.length-1,Math.floor(i*angular.length/targets.length))],r=hash(c.left,c.top);
   const dx=c.x-b.x,dy=c.y-b.y,len=Math.max(1,Math.hypot(dx,dy));
   // Every target cell is genuinely knitted. Seam and warm light roles
   // vary by actual source Ball role and position, but keep the whole
   // four-digit glyph readable; no flat untextured perimeter or inset patch.
   const rim=![[0,-.75],[0,.75],[-1,0],[1,0]].every(([x,y])=>present.has(point({x:c.x+x*target.pitch,y:c.y+y*target.pitch})));
   const role=rim?4:source.role===0||source.role===1?2:source.role===3?3:source.role>=4?5:2;
   return {...c,role,r,sourceId:source.id,ux:dx/len,uy:dy/len,fromX:source.x,fromY:source.y};
  }).sort((p,q)=>q.y-p.y||q.x-p.x);
  for(const c of C.threads)drawYearCell(g,a,c,c.left,c.top,a.tileWidth);
  C.yarn=a;C.yearCells=target.cells.length;C.yearBounds=target.bounds;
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
  const baseFade=1-smooth(0,1.24,t);
  if(baseFade>0){g.globalAlpha=baseFade;g.drawImage(snapshot,0,0);g.globalAlpha=1;}
  let drawn=0,retained=0;g.font=`${Math.max(9,Math.round(step*1.06))}px monospace`;g.textAlign='center';g.textBaseline='middle';
  for(const f of fragments){if(f.d>b.r*1.18)continue;const delay=.04+.27*clamp(f.d/Math.hypot(w*.65,h*.65))+.12*f.rank,p=smooth(delay,1.38+.16*f.rank,t),fade=1-smooth(.66+.18*f.rank,1.48+.10*f.rank,t);
   if(fade<.015)continue;const m=step*(2+5*f.rank)*p,xx=f.cx+f.ux*m,yy=f.cy+f.uy*m+h*.035*p*p,sz=1-.60*p;
   if(xx<-step||xx>w+step||yy<-step||yy>h+step)continue;const tile=1-smooth(.25,.88,p);g.globalAlpha=fade*tile*(1-baseFade);
   if(g.globalAlpha>.008)g.drawImage(fragmentAtlas,f.ax,f.ay,8,8,xx-f.ww*sz/2,yy-f.hh*sz/2,f.ww*sz,f.hh*sz);
   g.globalAlpha=fade*(1-tile)*(1-baseFade);if(g.globalAlpha>.008&&f.l>12){g.drawImage(glyphAtlas,f.gx,f.gy,12,12,xx-step*.5,yy-step*.5,step,step);}
   retained+=fade*tile;drawn++;
  }
  g.globalAlpha=1;return {coverage:Math.max(baseFade,retained/Math.max(1,fragments.length)),drawn};
 }
 function drawYearCell(g,a,c,x,y,size){
  const scale=size/a.tileWidth,px=c.pitch*scale,cy=y+(c.y-c.top)*scale,cx=x+(c.x-c.left)*scale;
  // A dark yarn base closes the inter-loop openings only within the
  // actual occupied cell, and the physical Jersey loop supplies ALL ink.
  g.save();g.beginPath();g.rect(cx-px*.5-.3,cy-px*.375-.3,px+.6,px*.75+.6);g.clip();
  g.fillStyle='#75694e';g.fillRect(cx-px*.5-.3,cy-px*.375-.3,px+.6,px*.75+.6);
  g.drawImage(a.canvas,1+c.variant*a.stride,1+c.role*a.stride,a.tileWidth,a.tileWidth,x,y,size,size);g.restore();
 }
 function targetShift(c,arrival,depart,tile){
  const approach=(1-arrival),dx=(c.fromX-c.x)*approach,dy=(c.fromY-c.y)*approach;
  const drift=depart*(tile*(1.5+2.5*c.r)),size=tile*(.55+.45*arrival)*(1-.72*depart);
  return {x:c.left+dx+c.ux*drift+(tile-size)*.5,y:c.top+dy+c.uy*drift+tile*.4*depart*depart+(tile-size)*.5,size};
 }
 function render(w,h,t,frame,b,nativeFrame=null){setup(w,h,b);const g=C.canvas.getContext('2d');g.clearRect(0,0,w,h);if(t<0||t>=CODA_DURATION)return {canvas:C.canvas,phase:'source',sourceTime:null};
  if(!frame)return null;if(t===0){if(!capture(nativeFrame))return null;return {canvas:C.canvas,phase:'source-entry',sourceTime:frame.sourceTime,capture:true,sourceCells:sourceCells.length};}
  if(!captured)return null;
  const plan=codaPlan(t),palette=nightPalette('midnight'),fireworkPalette=[palette[0],'dca194','aac5e6','e9c780','94c5ad','f6e6be'],v=plan.footageOpacity>0?video.render(w,h,t,frame,fireworkPalette,CODA_DURATION,{zoom:plan.zoom,zoomY:plan.zoomY,anchorY:plan.anchorY,contain:true,fieldScale:.98,legibleSourceInk:true}):{weights:[0,0,1],geometry:null};if(t>=2.15){g.drawImage(v.canvas,0,0);}else{g.fillStyle='#'+palette[0];g.fillRect(0,0,w,h);if(v.canvas){g.globalAlpha=plan.footageOpacity;g.drawImage(v.canvas,0,0);g.globalAlpha=1;}}
  // Keep the terminal camera plate separate from the Ball. Let the
  // recorded sky emerge through the room as the yarn returns to the field.
  if(C.room&&t<12){
   g.save();g.globalAlpha=1-smooth(.04,1.8,t);g.drawImage(C.room,0,0);
   g.globalCompositeOperation='lighten';g.globalAlpha=1-smooth(3.4,12,t);g.drawImage(C.room,0,0);g.restore();
  }
  const d=dissolve(g,t),particles=burst(g,t);
  // Individually settle source-directed yarn into its target Archivo cell.
  // There is no mask wipe or camera cut: the exact chart is fully held from
  // 2.25s, then each released stitch travels only a few cell widths.
  if(plan.yearOpacity>0){
   const a=C.yarn;
   if(t>=2.25&&t<=5.35){g.globalAlpha=1;g.drawImage(C.year,0,0);}
   else for(const c of C.threads){
    const span=Math.abs(c.x-w*.5)/w,arrival=smooth(.04+span*.65+c.r*.16,1.42+span*1.28+c.r*.17,t),depart=smooth(5.35+span*1.7+c.r*.40,7.85-c.r*.24,t);
    if(arrival<=.001||depart>=.999)continue;
    const p=targetShift(c,arrival,depart,a.tileWidth),size=p.size;
    g.globalAlpha=smooth(.05,.94,arrival)*(1-depart);
    drawYearCell(g,a,c,p.x,p.y,size,smooth(.78,1.18,t)*(1-smooth(4.45,5.0,t)));
   }
   g.globalAlpha=1;
  }

  return {canvas:C.canvas,phase:t<1.60?'single Ball burst / source fragment dissolve':t<7.85?'year / counted dissolution':t<30?'full-field ASCII fireworks':'planned source optical afterglow',sourceTime:frame.sourceTime,weights:v.weights,geometry:v.geometry,plan,sourceCoverage:d.coverage,fragmentCount:d.drawn,sourceFragments:C.fragments.length,particles,sourceCells:sourceCells.length,yearCells:C.yearCells,yearBounds:C.yearBounds,captured};
 }
 return {render,keepRoom(w,h,b,image){setup(w,h,b);C.room=make(w,h);C.room.getContext("2d").drawImage(image,0,0)},warmFootage(w,h,frame,b){if(!frame||!captured)return false;const r=render(w,h,.95,frame,b);if(!r)return false;r.canvas.getContext('2d').getImageData(0,0,w,h);return video.prewarmPrint(w,h,[nightPalette('midnight')[0],'dca194','aac5e6','e9c780','94c5ad','f6e6be']);},prime(w,h,b,frame){setup(w,h,b);return capture(frame);},reset(){C=null;captured=false;key='';sourceCells=null;video.reset();}};
}
