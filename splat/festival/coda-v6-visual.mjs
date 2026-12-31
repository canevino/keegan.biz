// Source-owned visual coda only; caller owns time and verifies the native final presentation.
// Room and ball share one impulse. The shell and stitch chart have independent timelines.
import {makeJerseyAtlas} from '../nye-preview/jersey-atlas.js';
import {yearTargetCells} from './numerals.mjs?v=solstice42';
import {nightPalette,yearPalette} from '../nye-preview/night-palette.mjs';
import {createVideoTapestry} from '../nye-preview/video-tapestry.mjs?v=solstice36';
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=(a,b,t)=>{let u=clamp((t-a)/(b-a));return u*u*(3-2*u)},hash=(x,y)=>{let u=Math.sin(x*12.9898+y*78.233)*43758.5453;return u-Math.floor(u)};
export const CODA_DURATION=168.2;
// Keep every edge of the recorded field in view throughout the show.
export function footageFocus(){return {zoom:1,zoomY:1,anchorY:.5}}
export function codaPlan(t){return Object.freeze({time:t,scatter:0,burst:clamp(t/2.5),yearOpacity:smooth(.64,2.55,t)*(1-smooth(5.85,7.85,t)),footageOpacity:smooth(4.4,7.45,t),...footageFocus(t)});}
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
 // Splat engine/shaders.js hash32, rnd and cloudTarget, evaluated once
 // per visible scan row. Use the target as an impulse around the ball.
 function rnd(x){
  x^=x>>>16;x=Math.imul(x,0x7feb352d);x^=x>>>15;
  x=Math.imul(x,0x846ca68b);x^=x>>>16;return (x&0xffffff)/16777216;
 }
 function projectRoom(source){
  if(!source)return [];
  const {data,stride,camera:{eye,forward:F}}=source,{w,h,b}=C;
  const l=Math.hypot(F[0],F[1]),rx=F[1]/l,ry=-F[0]/l,focus=h*.5/Math.tan(Math.PI/6);
  const step=Math.max(2.6,Math.sqrt(w*h/19000)),cols=Math.ceil(w/step);
  const bins=new Int32Array(cols*Math.ceil(h/step)).fill(-1),depth=new Float32Array(bins.length).fill(Infinity);
  const screen=(i,out)=>{
   const x=data[i]-eye[0],y=data[i+1]-eye[1],z=data[i+2]-eye[2],d=x*F[0]+y*F[1]+z*F[2];
   if(d<.035||data[i+stride-1]<.07)return false;
   out[0]=w/2+focus*(x*rx+y*ry)/d;
   out[1]=h/2-focus*((ry*x-rx*y)*F[2]+l*z)/d;
   out[2]=d;return out[0]>=0&&out[0]<w&&out[1]>=0&&out[1]<h;
  };
  const p=[0,0,0];
  for(let i=0;i<data.length;i+=stride){
   if(!screen(i,p))continue;
   const k=Math.floor(p[1]/step)*cols+Math.floor(p[0]/step);
   if(p[2]<depth[k]){depth[k]=p[2];bins[k]=i;}
  }
  const stars=[],S=Math.min(w,h);
  for(const i of bins){
   if(i<0)continue;
   screen(i,p);
   // Neighbouring splats start together in small world-space clusters.
   const cluster=(Math.floor(data[i]*7)*73856093)^(Math.floor(data[i+1]*7)*19349663)^(Math.floor(data[i+2]*7)*83492791);
   const [x,y,d]=p,id=cluster,z=2*rnd(id^0x19a2)-1,a=2*Math.PI*rnd(id^0x94bd);
   const r=2.85*rnd(id^0xafe2)**.55*(.72+.24*Math.sin(a*3+z*4)+.16*Math.sin(a*7-z*5)+.12*Math.sin(a*13+z*11)+.12*(rnd(id^0x6b19)-.5));
   const k=r*Math.sqrt(1-z*z),speed=S*(.40+.27*rnd(id)+.09*rnd(i))/Math.max(.85,Math.sqrt(d));
   const dist=Math.max(1,Math.hypot(x-b.x,y-b.y));
   const vx=speed*((x-b.x)/dist+.21*k*Math.cos(a)*1.08);
   const vy=speed*((y-b.y)/dist+.21*k*Math.sin(a)*.94);
   stars.push({x,y,vx,vy,focal:.9*z*r,life:1.08+1.25*rnd(i^157),delay:.19*dist/Math.hypot(w,h),size:step*(.7+.65*rnd(i^13)),jitter:rnd(i^17)-.5});
  }
  // Cache a small Gaussian for each selected source sample. The outer
  // transparent texels prevent filtering across neighbours in the atlas.
  const atlas=make(1024,8*Math.ceil(stars.length/128)||8),ctx=atlas.getContext('2d');
  const pixels=C.room.getContext('2d').getImageData(0,0,w,h).data;
  const tiles=ctx.createImageData(atlas.width,atlas.height),dst=tiles.data;
  const mask=Array.from({length:64},(_,j)=>Math.round(255*Math.exp(-.29*((j%8-3.5)**2+((j>>3)-3.5)**2))));
  stars.forEach((s,n)=>{
   const i=4*(Math.floor(s.y)*w+Math.floor(s.x));
   s.tx=(n%128)*8;s.ty=(n>>7)*8;
   for(let j=0;j<64;j++){
    const k=4*((s.ty+(j>>3))*1024+s.tx+j%8);
    dst[k]=pixels[i];dst[k+1]=pixels[i+1];dst[k+2]=pixels[i+2];dst[k+3]=mask[j];
   }
  });
  ctx.putImageData(tiles,0,0);C.atlas=atlas;
  return stars;
 }
 function roomBurst(g,t){
  if(t>=2.5)return 0;
  const {w,h,room,stars,b}=C;
  const cover=1-smooth(0,stars.length ? .45 : .62,t);
  g.save();
  if(cover){g.globalAlpha=cover;g.drawImage(room,0,0);}
  const gravity=Math.min(w,h)*.17;
  for(const s of stars){
   const age=t-s.delay;
   if(age<0||age>=s.life)continue;
   const u=age/s.life,travel=1-Math.exp(-2.9*age),zoom=1/(1-.21*s.focal*travel);
   const shear=s.jitter*travel*age*.32;
   const x=b.x+(s.x-b.x+s.vx*travel-s.vy*shear)*zoom;
   const y=b.y+(s.y-b.y+s.vy*travel+s.vx*shear)*zoom+gravity*age*age;
   if(x<0||x>=w||y<0||y>=h)continue;
   const size=s.size*zoom*(2.45-1.86*u);
   g.globalAlpha=(1-smooth(.32,1,u))*smooth(0,.08,age)*(.97-.47*travel);
   g.drawImage(C.atlas,s.tx,s.ty,8,8,x-size/2,y-size/2,size,size);
  }
  g.restore();return cover;
 }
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
  const roomCoverage=C.room?roomBurst(g,t):0;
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
  return {canvas:C.canvas,phase:t<.64?'shell':t<7.85?'knit year':t<30?'full-field ASCII fireworks':'planned source optical afterglow',sourceTime:frame.sourceTime,weights:v.weights,geometry:v.geometry,plan,sourceCoverage:Math.max(roomCoverage,coverage),fragmentCount:t<2.5?C.stars?.length??0:0,sourceFragments:C.stars?.length??0,particles,sourceCells:sourceCells.length,yearCells:C.yearCells,yearBounds:C.yearBounds,captured};
 }
 return {render,keepRoom(w,h,b,image,source){setup(w,h,b);C.room=make(w,h);C.room.getContext("2d").drawImage(image,0,0);C.stars=projectRoom(source)},warmFootage(w,h,frame,b){if(!frame||!captured)return false;const r=render(w,h,.95,frame,b);if(!r)return false;r.canvas.getContext('2d').getImageData(0,0,w,h);return video.prewarmPrint(w,h,[nightPalette('midnight')[0],'dca194','aac5e6','e9c780','94c5ad','f6e6be']);},prime(w,h,b,frame){setup(w,h,b);return capture(frame);},reset(){C=null;captured=false;key='';sourceCells=null;video.reset();}};
}
