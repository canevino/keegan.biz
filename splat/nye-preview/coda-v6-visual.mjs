// Source-owned visual coda only; caller owns time and verifies the native final presentation.
// The peel is an optical screen-sheet treatment of the exact accepted framebuffer, not a 3D geometry reconstruction.
import {makeJerseyAtlas} from './jersey-atlas.js';
import {yearTargetCells} from './numerals.mjs?v=r5-c192223b8490';
import {nightPalette,yearPalette} from './night-palette.mjs';
import {createVideoTapestry} from './video-tapestry.mjs?v=r5-c192223b8490';
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=(a,b,t)=>{let u=clamp((t-a)/(b-a));return u*u*(3-2*u)},hash=(x,y)=>{let u=Math.sin(x*12.9898+y*78.233)*43758.5453;return u-Math.floor(u)};
export const CODA_DURATION=168.2;
// Authored crop keys selected from the actual source support quantiles at 12.5 fps.
// Initial low launch trails are reframed upward and selectively enlarged; real circular bursts retain isotropic scale.
// No source-time offset, speed change, frame skip, generated mark or loop.
const earlyFocus=[[0,1.28,1.72,.84],[3,1.28,1.82,.84],[5,1.30,1.86,.83],[8,1.31,1.76,.81],[10,1.30,1.40,.73],[12,1.24,1.26,.65],[15,1.24,1.24,.51],[17,1.30,1.30,.40],[20,1.43,1.43,.44]];
export function footageFocus(t,vertical=true){
 const normal={zoom:1.42-.27*smooth(12,42,t),anchorY:.61-.11*smooth(10,36,t)};if(t>=24)return {...normal,zoomY:normal.zoom};
 let a=earlyFocus[0],b=earlyFocus[1];for(let i=1;i<earlyFocus.length;i++){if(t<=earlyFocus[i][0]){a=earlyFocus[i-1];b=earlyFocus[i];break;}a=earlyFocus[i];b=earlyFocus[i];}
 let u=a===b?0:smooth(a[0],b[0],t),zoom=a[1]+(b[1]-a[1])*u,zoomY=vertical?a[2]+(b[2]-a[2])*u:zoom,anchorY=a[3]+(b[3]-a[3])*u,back=smooth(20,24,t);
 return {zoom:zoom+(normal.zoom-zoom)*back,zoomY:zoomY+(normal.zoom-zoomY)*back,anchorY:anchorY+(normal.anchorY-anchorY)*back};
}
export function codaPlan(t){return Object.freeze({time:t,peel:smooth(.10,1.58,t),burst:clamp(t/1.36),yearOpacity:smooth(.82,1.12,t)*(1-smooth(1.55,2.85,t)),footageOpacity:smooth(1.62,3.05,t),...footageFocus(t)});}
export function createCodaVisual({ball,videoFactory=createVideoTapestry,factory=()=>document.createElement('canvas')}={}){
 let C=null,video=videoFactory(factory),key='',captured=false,sourceCells=null;
 const make=(w,h)=>{let c=factory();c.width=w;c.height=h;return c;};
 function setup(w,h,b){if(!b||!Number.isFinite(b.x+b.y+b.r)||b.r<=0||b.x<0||b.x>w||b.y<0||b.y>h)throw Error('missing accepted Ball projection');
  const id=[w,h,b.x,b.y,b.r].map(v=>v.toFixed(4)).join(':');if(C&&key===id)return;
  C={w,h,b:{...b},canvas:make(w,h),snapshot:make(w,h),sheet:make(w,h),year:make(w,h),sample:make(24,24)};key=id;captured=false;
  const f=ball.finalCells(w,h),scale=b.r/f.radius;if(!(scale>.25&&scale<4))throw Error('Ball source projection mismatch');
  const pitch=Math.max(4,Math.min(20,f.pitch*scale));C.ballAtlas=makeJerseyAtlas(pitch,f.palette,factory);C.ballPitch=pitch;
  sourceCells=f.cells.map((c,i)=>{let x=(c.x-f.center[0])*scale,y=(c.y-f.center[1])*scale,len=Math.hypot(x,y),angle=len<1?i*2.399963:Math.atan2(y,x);return {x:b.x+x,y:b.y+y,ux:Math.cos(angle),uy:Math.sin(angle),role:c.role,variant:c.variant,rank:hash(i,c.sourceX),id:i};});
  const target=yearTargetCells(w,h,'archivo-black',2027,Math.min(14,Math.max(4,Math.min(w,h)/57)),.49),palette=yearPalette('midnight'),a=makeJerseyAtlas(target.pitch,palette,factory),g=C.year.getContext('2d');
  // Exact chart occupancy, centered behind the source screen sheet.
  for(const c of target.cells.slice().sort((a,b)=>b.y-a.y||b.x-a.x))g.drawImage(a.canvas,1+c.variant*a.stride,1+c.role*a.stride,a.tileWidth,a.tileWidth,c.left,c.top,a.tileWidth,a.tileWidth);
  C.yearCells=target.cells.length;C.yearBounds=target.bounds;
 }
 function capture(frame){if(!frame||frame.width!==C.w||frame.height!==C.h)return false;
  const g=C.snapshot.getContext('2d');g.clearRect(0,0,C.w,C.h);g.drawImage(frame,0,0);const {b,sample}=C,q=sample.getContext('2d',{willReadFrequently:true});q.clearRect(0,0,24,24);q.drawImage(C.snapshot,b.x-b.r*.50,b.y-b.r*.50,b.r,b.r,0,0,24,24);const a=q.getImageData(0,0,24,24).data;
  let n=0,sum=0,sq=0;for(let i=0;i<a.length;i+=4){if(a[i+3]<128)continue;let l=.2126*a[i]+.7152*a[i+1]+.0722*a[i+2];n++;sum+=l;sq+=l*l;}
  captured=n>=480&&Math.sqrt(Math.max(0,sq/Math.max(n,1)-(sum/Math.max(n,1))**2))>2;if(captured){const s=C.sheet.getContext('2d');s.clearRect(0,0,C.w,C.h);s.drawImage(C.snapshot,0,0);s.save();s.globalCompositeOperation='destination-out';s.beginPath();s.arc(b.x,b.y,b.r*1.17+4,0,Math.PI*2);s.fill();s.restore();}return captured;
 }
 function burst(g,t){const {b,w,h,ballAtlas:a,ballPitch:p}=C;if(t<=0||t>=1.36)return 0;
  const q=1-Math.exp(-4.6*t),fade=1-smooth(.46,1.36,t),out=Math.min(w,h)*.47;let drawn=0;g.globalAlpha=fade;
  for(const c of sourceCells){const speed=.45+.60*c.rank,dx=c.ux*out*q*speed,dy=c.uy*out*q*speed+h*.075*t*t,s=p*(1-.55*smooth(.15,1.32,t)),x=c.x+dx,y=c.y+dy;if(x<-s||x>w+s||y<-s||y>h+s)continue;
   g.drawImage(a.canvas,1+c.variant*a.stride,1+c.role*a.stride,a.tileWidth,a.tileWidth,x-s,y-s,2*s,2*s);drawn++;}
  g.globalAlpha=1;return drawn;
 }
 function peel(g,t,p){const {w,h,b,sheet,snapshot}=C;if(t<=0){g.drawImage(snapshot,0,0);return 1;}if(p>=1)return 0;
  // Cut the accepted screen sheet only around the genuine projected Ball at the single burst.
  // This is a screen-region tear, not a claim of exact native object segmentation.
  // The source sheet and projected aperture were captured exactly once.
  // Smooth diagonally slanted moving adhesion frontier. Actual source strips roll outward into a narrow curved fold.
  const fold=w*(.026+.11*Math.sin(Math.PI*p)),slope=w/h*(.14+.07*Math.sin(Math.PI*p)),front0=w*(1.13-1.28*p)-slope*h/2,frontAt=y=>front0+slope*y,edge0=frontAt(0),edge1=frontAt(h);
  // One retained-sheet clip plus eight continuous affine source bands: bounded work, no per-scanline image copy.
  g.save();g.beginPath();g.moveTo(0,0);g.lineTo(edge0,0);g.lineTo(edge1,h);g.lineTo(0,h);g.closePath();g.clip();g.drawImage(sheet,0,0);g.restore();
  const n=8,curve=u=>.56*Math.sin(Math.PI*.90*u);for(let j=n-1;j>=0;j--){const u0=j/n,u1=(j+1)/n,v0=curve(u0),v1=curve(u1),scale=(v1-v0)/(u1-u0),shift=fold*(v0-scale*u0),dy=fold*.075*Math.sin(Math.PI*(u0+u1)/2);
   if(Math.abs(scale)<.001)continue;g.save();g.beginPath();g.moveTo(frontAt(0)+fold*v0,dy);g.lineTo(frontAt(0)+fold*v1,dy);g.lineTo(frontAt(h)+fold*v1,h+dy);g.lineTo(frontAt(h)+fold*v0,h+dy);g.closePath();g.clip();
   g.globalAlpha=.76+.20*Math.sin(Math.PI*(u0+u1)/2);g.transform(scale,0,(1-scale)*slope,1,(1-scale)*front0+shift,dy);g.drawImage(sheet,0,0);g.restore();
  }
  g.save();g.globalAlpha=.30*Math.sin(Math.PI*p);g.strokeStyle='#b49d76';g.lineWidth=Math.max(1,w/900);g.beginPath();g.moveTo(frontAt(0),0);g.lineTo(frontAt(h),h);g.stroke();g.restore();
  let covered=0;for(let j=0;j<64;j++)covered+=clamp(frontAt((j+.5)*h/64)/w);return covered/64;
 }
 function render(w,h,t,frame,b,nativeFrame=null){setup(w,h,b);const g=C.canvas.getContext('2d');g.clearRect(0,0,w,h);if(t<0||t>=CODA_DURATION)return {canvas:C.canvas,phase:'source',sourceTime:null};
  if(!frame)return null;if(t===0){if(!capture(nativeFrame))return null;return {canvas:C.canvas,phase:'source-entry',sourceTime:frame.sourceTime,capture:true,sourceCells:sourceCells.length};}
  if(!captured)return null;
  const plan=codaPlan(t),palette=nightPalette('midnight'),v=plan.footageOpacity>0?video.render(w,h,t,frame,palette,CODA_DURATION,{zoom:plan.zoom,zoomY:plan.zoomY,anchorY:plan.anchorY}):{weights:[1,0,0],geometry:null};if(t>=3.05){g.drawImage(v.canvas,0,0);}else{g.fillStyle='#'+palette[0];g.fillRect(0,0,w,h);if(v.canvas){g.globalAlpha=plan.footageOpacity;g.drawImage(v.canvas,0,0);g.globalAlpha=1;}}
  if(plan.yearOpacity>0){g.globalAlpha=plan.yearOpacity;g.drawImage(C.year,0,0);g.globalAlpha=1;}
  const sheetCoverage=peel(g,t,plan.peel),particles=burst(g,t);
  return {canvas:C.canvas,phase:t<1.58?'single Ball burst / screen peel':t<2.85?'year reveal / fade':t<30?'full-field jersey fireworks':t<65?'jersey to dither / ASCII':'source optical afterglow',sourceTime:frame.sourceTime,weights:v.weights,geometry:v.geometry,plan,sheetCoverage,particles,sourceCells:sourceCells.length,yearCells:C.yearCells,yearBounds:C.yearBounds,captured};
 }
 return {render,prime(w,h,b,frame){setup(w,h,b);return capture(frame);},reset(){C=null;captured=false;key='';sourceCells=null;video.reset();}};
}
