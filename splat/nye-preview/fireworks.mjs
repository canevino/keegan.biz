// Original authored counted-jersey New Year tableau. Host supplies time; no audio, timer, RAF, or wall-clock in renderer.
import {makeJerseyAtlas,jerseyGrid} from './jersey-atlas.js';
import {createPatterns} from './misc/stitch-patterns.js';
import {numeralChart,TYPES} from './typography.mjs';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
const TAU=2*Math.PI;
const PALETTES=[['101f1a','006a44','fdb913','efe7ca','c1272d','7aa579'],['12211d','1a7351','e7ad2d','f6e7be','b74435','89a886'],['152426','1b655c','e8b13c','f1dfae','b64138','91ab76']];
const patterns=createPatterns(()=>false);
const hash=(x,y,s)=>{let q=Math.sin(x*12.9898+y*78.233+s*37.719)*43758.5453;return q-Math.floor(q)};
export const FIREWORKS_START=-60,FIREWORKS_END=18;
export function createFireworks(factory=()=>document.createElement('canvas')){
 let cache=null;
 function setup(w,h,seed){
  const pitch=clamp(Math.round(Math.min(w,h)/85),5,14),palette=PALETTES[Math.abs(Math.trunc(seed))%PALETTES.length],atlas=makeJerseyAtlas(pitch,palette,factory),grid=jerseyGrid(w,h,pitch),{cols,rows,nx,ny,placement}=grid;
  const make=()=>{const c=factory();c.width=w;c.height=h;return c},ground=make(),out=make();const g=ground.getContext('2d');g.fillStyle='#'+palette[0];g.fillRect(0,0,w,h);const field=new Uint8Array(nx*ny),border=Math.max(3,Math.round(Math.min(w,h)/pitch*.055));
  const tile=(g,role,k)=>g.drawImage(atlas.canvas,1+placement[k+2]*atlas.stride,1+role*atlas.stride,atlas.tileWidth,atlas.tileWidth,placement[k],placement[k+1],atlas.tileWidth,atlas.tileWidth);
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
   const i=x-cols,j=y-rows,u=Math.abs(i),v=Math.abs(j),edgeX=cols-1-u,edgeY=rows-1-v;let role=0;
   // Canonical counted chain band forms the outer woven selvage. Fair-isle yoke forms a fine second band.
   if(edgeX<border||edgeY<border){const a=edgeX<edgeY?patterns['chain band'](j,edgeX*2):patterns['chain band'](i,edgeY*2);role=(a===1||a===3)?1:0;if(edgeX===border-1||edgeY===border-1)role=1;}
   else if(edgeX===border+1||edgeY===border+1){const a=edgeX<edgeY?patterns['fair isle yoke'](j,edgeX):patterns['fair isle yoke'](i,edgeY);role=a?1:0;}
   else if((Math.abs(i%17)===0&&Math.abs(j%19)===0)&&hash(i,j,seed)>.35)role=1;
   field[y*nx+x]=role;
  }
  for(let k=placement.length-4;k>=0;k-=4)tile(g,field[k/4],k);
  const roles=new Int8Array(nx*ny),weights=new Uint8Array(nx*ny);
  return {w,h,seed,pitch,palette,atlas,grid,field,ground,out,tile,roles,weights,border};
 }
 function render(width,height,t,seed=41,energy=.25,year=2027,fontId="archivo-black"){
  if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||!Number.isFinite(t)||!Number.isFinite(seed)||!Number.isSafeInteger(year)||year<1000||year>9999)throw Error('invalid fireworks dimensions/time');
  if(!cache||cache.w!==width||cache.h!==height||cache.seed!==seed)cache=setup(width,height,seed);
  const {w,h,pitch,palette,grid,field,ground,out,tile,roles,weights,border}=cache,{cols,rows,nx,ny,placement}=grid,g=out.getContext('2d');g.clearRect(0,0,w,h);roles.fill(-1);weights.fill(0);
  if(t<=FIREWORKS_START||t>=FIREWORKS_END)return {canvas:out,phase:'source',coverage:0,motifCells:0,palette:[],launches:0,bursts:0};
  const m=Math.min(w,h),p=clamp(energy),landscape=w/h>1.2,transition=smooth(-60,-48,t)*(1-smooth(13,18,t));
  // A growing counted selvage closes in from the frame edges. The viewport is covered by actual cloth geometry, never a full-frame alpha fade.
  g.save();if(transition<.999){g.beginPath();const rowH=.75*pitch,topRows=Math.floor(h*.5*Math.pow(transition,1.55)/rowH),top=topRows*rowH;for(let y=0;y<h;y+=rowH){const row=Math.round(y/rowH),tooth=(hash(row,1,seed)-.5)*pitch*2*transition*(1-transition),span=Math.floor((w*.5*transition+tooth)/pitch)*pitch;if(y<top||y>=h-top)g.rect(0,y,w,rowH+.5);else if(span>0){g.rect(0,y,span,rowH+.5);g.rect(w-span,y,span,rowH+.5);}}g.clip();}g.drawImage(ground,0,0);
  let launchCount=0,burstCount=0;
  const set=(px,py,role,priority=1,thick=0)=>{const i=Math.round(px/pitch)+cols,j=Math.round(py/(.75*pitch))+rows;for(let dy=-thick;dy<=thick;dy++)for(let dx=-thick;dx<=thick;dx++){if(Math.abs(dx)+Math.abs(dy)>thick)continue;const x=i+dx,y=j+dy;if(x<border+2||x>=nx-border-2||y<border+2||y>=ny-border-2)continue;let k=y*nx+x;if(priority>=weights[k]){roles[k]=role;weights[k]=priority}}};
  const cross=(x,y,r,role,priority=2)=>{set(x,y,role,priority);for(let i=1;i<=r;i++){set(x+i*pitch,y,role,priority);set(x-i*pitch,y,role,priority);set(x,y+i*pitch*.75,role,priority);set(x,y-i*pitch*.75,role,priority)}};
  // Canonical pattern field grows inward in whole counted rows during the rise, then gathers back toward the frame as the fireworks occupy its centre.
  const ornament=(smooth(-39,-20,t)*(1-smooth(-11,0,t)))+.72*smooth(5,10,t)*(1-smooth(12,16,t));
  const bandWidth=Math.round(ornament*Math.min(cols,rows)*.42);
  if(bandWidth>0)for(let y=border+3;y<ny-border-3;y++)for(let x=border+3;x<nx-border-3;x++){
    const dx=x-cols,dy=y-rows,edge=Math.min(cols-1-Math.abs(dx),rows-1-Math.abs(dy));if(edge<border+3||edge>border+3+bandWidth)continue;
    const a=patterns['diagonal blooms'](dx,dy,0),z=patterns['fair isle yoke'](dx,dy);if(a===1||a===2||a===3||z===3){const k=y*nx+x;roles[k]=a===3&&hash(dx,dy,seed)>.74?5:1;weights[k]=1;}
  }

  const arrangements=landscape?[
   {x:-.275*w,y:.055*h,r:.195*m,n:12,role:4,angle:.14,delay:.6},
   {x:.265*w,y:.045*h,r:.205*m,n:12,role:3,angle:.23,delay:.18},
   {x:0,y:-.12*h,r:.31*m,n:20,role:2,angle:.04,delay:0}]:[
   {x:-.22*w,y:.19*h,r:.185*m,n:11,role:4,angle:.13,delay:.6},
   {x:.22*w,y:.18*h,r:.19*m,n:12,role:3,angle:.20,delay:.2},
   {x:0,y:-.17*h,r:.35*m,n:20,role:2,angle:.03,delay:0}];
  // A restrained outer set of six tiny woven stars makes the gathering coherent. Actual movement is geometry admission, not opacity blinking.
  for(let k=0;k<6;k++){const a=TAU*k/6+.15;const x=Math.cos(a)*m*.39,y=Math.sin(a)*m*.38;const r=t>-46+k*1.8?(t>-22+k*.5?2:1):0;if(r)cross(x,y,r, t>-15?5:1,1)}
  // Stage 1: almost bare field; stage 2: launch shafts and gradual ascending yarn trails; stage 3: expanding fireworks motifs.
  for(let n=0;n<arrangements.length;n++){
   const a=arrangements[n],start=-30+n*3,end=-2.3+n*.65,rocket=smooth(start,end,t);const bottom=h*.5-(border+3)*pitch*.78;
   if(rocket>0&&t<8){launchCount++;let steps=80;for(let k=0;k<=steps;k++){let u=k/steps;if(u>rocket)break;const qx=a.x*(.37+.63*u)+Math.sin(Math.PI*u)*m*.045*(n===1?-1:1),qy=bottom+(a.y-bottom)*u;let tail=t<0?1:1-smooth(0,8,t);if(u<rocket-.46*tail&&t<end-1)continue; if(t>0&&u<1-tail)continue; if(k%3!==1)set(qx,qy,k%9===0?3:a.role,2);if(k%15===0&&u>.12)cross(qx,qy,1,a.role,2)}if(t<end)cross(a.x*(.37+.63*rocket)+Math.sin(Math.PI*rocket)*m*.045*(n===1?-1:1),bottom+(a.y-bottom)*rocket,2,3,4);}
   const local=t-a.delay,expand=smooth(-3.2,1.8,local),fall=smooth(3,12,local),retire=smooth(10,16,local);if(expand<=0||retire>=1)continue;burstCount++;
   const R=a.r*(.13+.87*expand),spin=(hash(n,9,seed)-.5)*.1,crest=(.74+.26*smooth(-1.4,0,local));
   // Counted fireworks: coherent radial trajectories with slight gravity curvature. Long and short spokes interlock but do not overlap other bursts' centres.
   for(let j=0;j<a.n;j++){
    const angle=TAU*j/a.n+a.angle+spin,dx=Math.cos(angle),dy=Math.sin(angle),short=j%2===1;let len=R*(short?.64:1)*(.92+.085*hash(j,n,seed));let limit=clamp(crest-retire*.96),startU=retire*.32;
    const count=Math.max(3,Math.ceil(len/(pitch*.58)));for(let k=0;k<=count;k++){
     let u=k/count;if(u>limit||u<startU)continue;
     const gravity=m*.025*fall*u*u,curv=Math.sin(u*Math.PI)*len*.13*(j%2===1?-1:1),x=a.x+dx*len*u-dy*curv,y=a.y+dy*len*u+dx*curv+gravity;
     const role=u<.15?3:u>.75&&j%3===0?3:a.role;
     // Intermittent double-knit thread in long stems, fading into spaced droplets near the tip.
     if(u>.67&&((k+j)%3===1))continue;
     set(x,y,role,5,u<.32&&j%2===0&&expand>.7?1:0);
     if(u>.46&&u<.78&&k%7===0&&!short){const fork=(u-.38)*len*.10;set(x-dy*fork,y+dx*fork+gravity*.1,a.role,4)}
    }
    if(limit>.75&&retire<.60){const u=limit,x=a.x+dx*len*u,y=a.y+dy*len*u+m*.025*fall*u*u;cross(x,y,j%4===0?2:1,j%3===0?3:a.role,6);if(!short&&fall>.12){const d=m*.045*fall;for(let k=1;k<5;k++)set(x+dx*k*pitch*.25,y+d*k/4,k%2?2:3,3)}}
   }
   // A second rising ring of broken radiant arches and an inner eight-arm medallion distinguish the central fireworks from static sweater stars.
   if(n===2&&expand>.40){const ring=smooth(-.9,2.8,local),orb=R*(.70+.24*ring),inner=R*.28*(.55+.45*expand);
    for(let j=0;j<12;j++){const a0=TAU*j/12+spin+.19;for(let k=-2;k<=2;k++){const az=a0+k*.034*ring,rr=orb*(.97+.03*Math.cos(k*Math.PI/2));if(ring>.13&&retire<.75)set(a.x+Math.cos(az)*rr,a.y+Math.sin(az)*rr+m*.015*fall, j%3===0?3:2,4,k===0&&ring>.66?1:0);}if(ring>.45&&retire<.68){const rr=orb*1.04;cross(a.x+Math.cos(a0)*rr,a.y+Math.sin(a0)*rr+m*.021*fall,1,j%2?2:3,4);}}
    for(let j=0;j<8;j++){const az=TAU*j/8+.23,dx=Math.cos(az),dy=Math.sin(az);for(let k=1;k<=6;k++){const u=k/6,rr=inner*u;set(a.x+dx*rr-dy*Math.sin(u*Math.PI)*pitch*.8,a.y+dy*rr+dx*Math.sin(u*Math.PI)*pitch*.8,k>=4?3:2,6,k<3?1:0);}if(retire<.55)cross(a.x+dx*inner,a.y+dy*inner,1,3,6);}
   }
   // Central embroidery knot, small bright center always rooted to the rays. Never fill the whole screen with bright white.
   cross(a.x,a.y,Math.max(1,Math.round(2+expand)),3,7);
   if(expand>.55)for(let j=0;j<8;j++){let q=TAU*j/8;set(a.x+Math.cos(q)*pitch*3,a.y+Math.sin(q)*pitch*2.25,a.role,6)}
  }
  // Peripheral after-bursts are compact and intentionally separated from the three principal motifs and numeral register.
  const peripheral=landscape?[[-.39*w,-.31*h,1.0],[.39*w,-.30*h,2.1],[-.38*w,.31*h,4.3],[.38*w,.29*h,5.4]]:[[-.28*w,-.04*h,1.2],[.29*w,-.01*h,2.8],[-.32*w,.33*h,4.6],[.31*w,.34*h,6.0]];
  for(let i=0;i<peripheral.length;i++){const [x,y,delay]=peripheral[i],local=t-delay,u=smooth(-.4,2.6,local),v=smooth(5,8,local);if(u<=0||v>=1)continue;let r=m*.073*u*(1.-.2*v);for(let j=0;j<8;j++){const az=j*TAU/8+.12*i;for(let k=1;k<=5;k++){let q=k/5;if(q>1-v||q<.08+v*.2)continue;set(x+Math.cos(az)*r*q,y+Math.sin(az)*r*q+m*.009*v*q*q,j%4===0?3:5,3);}if(v<.4&&u>.50)cross(x+Math.cos(az)*r,y+Math.sin(az)*r,1,j%2?2:3,3);}cross(x,y,1,3,3);}
  // Optional sparse falling sparks around the field after midnight. Only 1 or 2 stitches each, seeded, no random flashes.
  if(t>0&&t<15){const f=smooth(0,4,t)*(1-smooth(11,15,t));for(let k=0;k<22;k++){const x=(hash(k,7,seed)-.5)*w*.78,y=(hash(k,8,seed)-.5)*h*.70+m*.04*smooth(0,15,t);if(hash(k,11,seed)<f*.65)cross(x,y,hash(k,2,seed)>.74?1:0,k%5===0?4:k%3===0?3:2,1)}}
  // A compact counted numeral register, reserved independently of the fireworks trajectories.
  // The viewer-local event supplies year; the standalone preview uses 2027 only as its fixture.
  const numeral=t<0?String(Math.ceil(-t)).padStart(2,'0'):String(year),digitsVisible=t>-59.6&&t<15.5;
  if(digitsVisible){let chart;for(const size of (landscape?[18,16]:[20,18,16])){let q=numeralChart(numeral,fontId,size);if(q.width<nx-border*2-8){chart=q;break}}if(!chart)throw Error('font numeral does not fit');const ww=chart.width,hh=chart.height,xc=cols,yc=rows+Math.round((landscape?.375*h:-.403*h)/(.75*pitch)),x0=xc-Math.floor(ww/2),y0=yc-Math.floor(hh/2);
    for(let yy=y0-1;yy<y0+hh+1;yy++)for(let xx=x0-2;xx<x0+ww+2;xx++)if(xx>=0&&xx<nx&&yy>=0&&yy<ny){roles[yy*nx+xx]=-1;weights[yy*nx+xx]=0;}
    for(let yy=0;yy<hh;yy++)for(let xx=0;xx<ww;xx++)if(chart.mask[yy*ww+xx]){let X=x0+xx,Y=y0+yy;if(X<border+1||X>=nx-border-1||Y<border+1||Y>=ny-border-1)throw Error('font clipped');roles[Y*nx+X]=t<0?3:2;weights[Y*nx+X]=9;}
  }
  let motifCells=0,used=new Set();
  // The canonical atlas placement orders whole knitted loops; role is selected by counted geometry, not pixels or a screen overlay.
  for(let k=placement.length-4;k>=0;k-=4){const role=roles[k/4];if(role<0)continue;tile(g,role,k);motifCells++;used.add(role);}
  g.restore();g.globalAlpha=1;return {canvas:out,phase:t<-40?'gather':t<-12?'launch':t<0?'anticipation':t<13?'celebration':'return',coverage:transition,motifCells,palette:palette.slice(),roles:[...used].sort(),launches:launchCount,bursts:burstCount,numeral:digitsVisible?numeral:null,font:TYPES[fontId]?.family??fontId};
 }
 return {render,reset(){cache=null;}};
}
