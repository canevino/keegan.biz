// Host-owned optical treatments over the same continuous authorized footage frame, no audio, clocks or RAF.
import {makeJerseyAtlas,jerseyGrid} from './jersey-atlas.js';
const clamp=x=>Math.max(0,Math.min(1,x));const smooth=(a,b,x)=>{let z=clamp((x-a)/(b-a));return z*z*(3-2*z)};const hash=(x,y)=>{let a=Math.sin(x*12.9898+y*78.233)*43758.5453;return a-Math.floor(a)};
// Exact ASCII ramp and Bayer rank convention from user's engine/effects.js, original optical implementation remains separate.
const GLYPHS=' .,:;!ilI?+=xXoO0123456789#%@MW&';
function bayer(x,y,n=4){let rank=0;for(let i=0;(1<<i)<n;i++){let a=(x>>i)&1,b=(y>>i)&1;rank=rank*4+((a^b)*2+b);}return (rank+.5)/(n*n)}
export function footageWeights(t){
 // ASCII leads the real footage, then counted jersey and dither in purposeful spans.
 const j=.82*smooth(26,46,t)*(1-smooth(63,84,t))+.48*smooth(115,132,t)*(1-smooth(150,165,t));
 const d=.67*smooth(48,73,t)*(1-smooth(95,115,t))+.46*smooth(136,152,t);
 const a=Math.max(.08,1-j-d),sum=j+d+a;return [j/sum,d/sum,a/sum];
 }
// Coda print treatment: every mark is still one authenticated nonzero source
// cell. Reframe the *recorded* support incl. a short buffered source envelope;
// never draw a new spark, tile a burst, or stretch the physical yarn aspect.
function createCodaPrint(factory){
 let cache=null,last=null;
 const inkRGB=['','ffad8d','d1e6ff','ffe086','aaf5cc','fff4d8'];
 const styles=Object.freeze({
  wide:{name:'wide field',stretch:1,lens:0,anchor:.51,ink:inkRGB},
  print:{name:'horizontal print',stretch:1.43,lens:0,anchor:.50,ink:['','8cb1ff','75e9d0','e8ff74','ff8c75','fff0cc']},
  hero:{name:'upper burst detail',stretch:1.26,lens:.40,anchor:.62,ink:['','64e2b5','c5b0ff','ffd76b','ff9c7e','fff7e2']},
  column:{name:'right-side cool print',stretch:.92,lens:0,anchor:.68,ink:['','ff946f','9ac8ff','f4bfff','a4f4db','f6faff']}
 });
 const planAt=t=>t<29.2?styles.wide:t<53.4?styles.print:t<78.8?styles.hero:t<115?styles.column:t<139?styles.wide:styles.print;
 const paletteFor=(palette,style=styles.wide)=>[palette[0],...style.ink.slice(1)];
 function glyphPlate(ink,factory){
  const glyph=factory(),tile=20;glyph.width=16*tile;glyph.height=6*tile;let g=glyph.getContext('2d');g.textAlign='center';g.textBaseline='middle';g.font='bold 19px monospace';
  const ramp='.:+x#%@MW&';for(let role=1;role<6;role++)for(let l=1;l<16;l++){g.fillStyle='#'+ink[role];const k=Math.min(ramp.length-1,Math.floor((l/15)**.7*(ramp.length-1)));g.fillText(ramp[k],l*tile+tile/2,role*tile+tile/2);}return {glyph,tile,ink};
 }
 function artSetup(w,h,palette){
  const out=factory();out.width=w;out.height=h;
  return {out,plates:new Map(),jersey:null,yarnTints:new Map(),yarnBasePixels:null,key:[w,h,...palette].join(':')};
 }
 // Reuse the already-authenticated Misc yarn shape. The wide atlas's
 // role-5 red component is white (FF), so it retains the exact grayscale
 // intensity. Copy that source yarn variant's alpha verbatim into every
 // phrase palette; only RGB tint changes. One base raster, max three
 // small alternate atlases, no yarn regeneration on ordinary frames.
 function phraseJersey(palette,style){
  const base=cache.jersey||(cache.jersey=makeJerseyAtlas(8,paletteFor(palette),factory));
  if(style===styles.wide)return base;
  const colors=paletteFor(palette,style),key=colors.join(':');if(cache.yarnTints.has(key)){const a=cache.yarnTints.get(key);cache.yarnTints.delete(key);cache.yarnTints.set(key,a);return a;}
  if(base.palette[5].slice(0,2).toLowerCase()!=='ff')throw Error('source yarn reference no longer neutral-red');
  const w=base.canvas.width,h=base.canvas.height,src=cache.yarnBasePixels||(cache.yarnBasePixels=base.canvas.getContext('2d').getImageData(0,0,w,h).data),canvas=factory();canvas.width=w;canvas.height=h;
  const g=canvas.getContext('2d'),data=g.createImageData(w,h),stride=base.stride,tile=base.tileWidth;
  for(let role=0;role<6;role++){const rgb=[0,2,4].map(n=>parseInt(colors[role].slice(n,n+2),16));for(let v=0;v<base.variants;v++)for(let y=0;y<tile;y++)for(let x=0;x<tile;x++){const a=4*((5*stride+1+y)*w+1+v*stride+x),b=4*((role*stride+1+y)*w+1+v*stride+x),lum=src[a];for(let k=0;k<3;k++)data.data[b+k]=Math.round(lum*rgb[k]/255);data.data[b+3]=src[a+3];}}
  g.putImageData(data,0,0);const atlas={canvas,tileWidth:tile,stride,variants:base.variants,palette:colors};
  if(cache.yarnTints.size>=3)cache.yarnTints.delete(cache.yarnTints.keys().next().value);cache.yarnTints.set(key,atlas);return atlas;
 }
 function render(w,h,t,frame,palette,duration,fieldScale,oldAtlas){
  const key=[w,h,...palette].join(':');if(!cache||cache.key!==key){cache=artSetup(w,h,palette);last=null;}const {out}=cache,g=out.getContext('2d'),W=frame.width,H=frame.height;const frameKey=typeof frame.sourceKey==='string'?frame.sourceKey:null;if(cache.result&&frameKey!==null&&cache.frameKey===frameKey&&cache.fieldScale===fieldScale&&cache.duration===duration&&Math.abs(t-cache.elapsed)<.10)return {...cache.result,weights:footageWeights(t)};
  let x0=W,y0=H,x1=0,y1=0,visible=0,roles=new Set();for(let i=0;i<frame.roles.length;i++){const r=frame.roles[i],l=frame.luma[i];if(!r||r>5||!l)continue;let x=i%W,y=Math.floor(i/W);x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+1);y1=Math.max(y1,y+1);visible++;roles.add(r)}
  const weights=footageWeights(t);g.clearRect(0,0,w,h);if(!visible){g.fillStyle='#'+palette[0];g.fillRect(0,0,w,h);last=null;cache.result=null;return{canvas:out,weights,visible,roles:[],sourceTime:frame.sourceTime,frameTime:frame.time,geometry:{sourceCells:0}};}
  const box=Array.isArray(frame.inkBounds)&&frame.inkBounds.length===4&&frame.inkBounds.every(Number.isFinite)&&frame.inkBounds[0]<=x0&&frame.inkBounds[1]<=y0&&frame.inkBounds[2]>=x1&&frame.inkBounds[3]>=y1?frame.inkBounds:[x0,y0,x1,y1];
  const [bx0,by0,bx1,by1]=box,margin=Math.max(10,Math.min(w,h)*.035),safeW=(w-2*margin)*fieldScale,safeH=(h-2*margin)*fieldScale,
   base=Math.min(w*.87/W,h*.79/(H*.75)),density=visible/(W*H);
  const frameTime=Number.isFinite(frame.sourceTime)?frame.sourceTime:t,dt=last?frameTime-last.time:Infinity,sequential=dt>=0&&dt<=.30;
  const desired=planAt(t),style=sequential&&density>.12?last.style:desired,styleChanged=!!last&&last.style!==style,stretch=style.stretch;
  const yMap=y=>{const v=y/H;return H*(v+style.lens*v*(1-v));}; // monotone; upper original burst can fill more of the composition
  const byA=yMap(by0),byB=yMap(by1),fit=Math.min(safeW/((bx1-bx0+2)*stretch),safeH/((byB-byA)*.75+2.8)),
   limit=base*(1.45+.55*smooth(.012,.12,density)),intro=smooth(6.5,9.3,t),wanted=Math.min(fit,base+(Math.min(fit*.99,limit)-base)*intro);
  if(!cache.plates.has(style.name))cache.plates.set(style.name,glyphPlate(paletteFor(palette,style),factory));
  const {glyph,tile,ink}=cache.plates.get(style.name);
  // Integer source-cell lattice. Hold a developed burst's camera through
  // dense frames; let sparse intervals carry the scale/placement variation.
  // A containment reduction is allowed only when the recorded support demands it.
  const hold=sequential&&!styleChanged&&density>.10;
  let pitchFloat=hold?last.pitch:sequential&&!styleChanged?last.pitchFloat+(wanted-last.pitchFloat)*(1-Math.exp(-Math.max(dt,.001)/.54)):wanted;
  pitchFloat=Math.min(fit,pitchFloat);let pitch=Math.max(1,Math.floor(pitchFloat+1e-6));const px=pitch*stretch,py=pitch*.75,centerX=(bx0+bx1)/2,centerY=(byA+byB)/2;
  const targetX=w*(style.anchor+.045*Math.sin(t*.109-.8)*intro),targetY=h*(.49+.030*Math.cos(t*.131)*intro);
  const wantX=targetX-centerX*px,wantY=targetY-centerY*py;
  let ox=hold?last.ox:sequential&&!styleChanged?last.ox+(wantX-last.ox)*(1-Math.exp(-Math.max(dt,.001)/.55)):wantX,oy=hold?last.oy:sequential&&!styleChanged?last.oy+(wantY-last.oy)*(1-Math.exp(-Math.max(dt,.001)/.55)):wantY;
  // Clip no active source cell, including the full buffered envelope and yarn tile footprint.
  ox=Math.max(Math.ceil(margin+px-bx0*px),Math.min(Math.floor(w-margin-px-bx1*px),Math.round(ox)));
  oy=Math.max(Math.ceil(margin+pitch*1.4-byA*py),Math.min(Math.floor(h-margin-pitch*1.4-byB*py),Math.round(oy)));last={time:frameTime,pitch,pitchFloat,ox,oy,style};
  // During the first two seconds of the source print, interpolate from the
  // exact earlier contained ASCII field. Every authenticated cell travels
  // once; there is no doubled image, wipe, or new spark. The existing host
  // still owns the clock and year overlay.
  const handoff=smooth(6.5,8.5,t),legacyPitch=Math.max(4,Math.min(9,Math.floor(Math.min(w*.87/W,h*.79/(H*.75))))),
   legacyCols=Math.ceil(w/legacyPitch/2)+1,legacyRows=Math.ceil(h/legacyPitch/1.5)+1,
   legacyScale=Math.min(w*.87/(W*legacyPitch),h*.79/(H*.75*legacyPitch),1.5),
   legacyDw=Math.max(1,Math.floor(W*legacyScale)),legacyDh=Math.max(1,Math.floor(H*legacyScale)),
   legacyX0=legacyCols-Math.floor(legacyDw/2),legacyY0=legacyRows-Math.floor(legacyDh/2),
   legacyPx=legacyPitch*legacyDw/W*fieldScale,legacyPy=legacyPitch*.75*legacyDh/H*fieldScale,
   legacyOx=w*.5+fieldScale*legacyPitch*(legacyX0-legacyCols-.5),legacyOy=h*.5+fieldScale*legacyPitch*.75*(legacyY0-legacyRows-.5),
   lerp=(a,b,t)=>a+(b-a)*t,drawPx=lerp(legacyPx,px,handoff),drawPy=lerp(legacyPy,py,handoff),
   drawOx=lerp(legacyOx,ox,handoff),drawOy=lerp(legacyOy,oy,handoff),legacyInk=1-smooth(.24,.55,density),
   legacyFont=Math.max(7,legacyPitch*(1.36+.14*legacyInk))*fieldScale;
  // For the small early handoff the wide field has lens=0; keep the general
  // source projection continuous for a seek without synthesizing a frame.
  const drawY=y=>lerp(y,yMap(y),handoff);
  const reveal=1-smooth(duration-3.2,duration,t);g.save();if(reveal<.999){g.beginPath();for(let y=0;y<h;y+=py)for(let x=0;x<w;x+=pitch)if(bayer(Math.floor(x/pitch),Math.floor(y/py),8)*.82+.18*hash(x/pitch,y/py)<reveal)g.rect(x,y,pitch+.3,py+.3);g.clip();}
  g.fillStyle='#'+palette[0];g.fillRect(0,0,w,h);
  // Deliberate negative space rather than luminous fake haze/extra sparks.
  // Sharply printed ASCII leads; actual Jersey and dither become other media
  // for the same source cells as footageWeights evolves.
  const atlas=weights[0]>.01?phraseJersey(palette,style):null;
  const dense=smooth(.24,.55,density);let drawn=0,inkCells=0,knitCells=0,dotCells=0,legacyCells=0;g.imageSmoothingEnabled=true;g.textAlign='center';g.textBaseline='middle';g.font='bold '+legacyFont+'px monospace';
  for(let y=H-1;y>=0;y--)for(let x=W-1;x>=0;x--){let i=y*W+x,r=frame.roles[i],l=frame.luma[i];if(!r||r>5||!l)continue;const u=hash(x,y),cx=Math.round(drawOx+(x+.5)*drawPx),cy=Math.round(drawOy+drawY(y+.5)*drawPy),localY=drawY(y+1)-drawY(y),variant=Math.min(5,Math.floor(6*u));
   if(u<weights[0]&&atlas){const sz=pitch*(2.0-.18*dense);g.globalAlpha=.85+.15*l/15;g.drawImage(atlas.canvas,1+variant*atlas.stride,1+r*atlas.stride,atlas.tileWidth,atlas.tileWidth,cx-sz*stretch*.5,cy-sz*localY*.5,sz*stretch,sz*localY);knitCells++;}
   else if(u<weights[0]+weights[1]){const level=Math.max(1,Math.min(4,Math.floor(l/15*4+bayer(x,y,4)))),sz=pitch*(.38+.62*level/4);g.fillStyle='#'+ink[r];g.globalAlpha=.42+.58*level/4;g.fillRect(cx-sz*stretch*.5,cy-sz*localY*.375,sz*stretch,sz*.75*localY);dotCells++;}
   else if(u>=handoff){
    const char=GLYPHS[Math.min(GLYPHS.length-1,Math.round(Math.pow(l/15,1-.20*legacyInk)*(GLYPHS.length-1)))];g.globalAlpha=1-.18*dense;g.fillStyle='#'+palette[r];g.fillText(char,cx,cy);inkCells++;legacyCells++;
   }else{const sz=pitch*(1.22+.15*l/15-.24*dense),lv=Math.min(15,Math.max(1,l));g.globalAlpha=(.66+.34*l/15)*(1-.16*dense);g.drawImage(glyph,lv*tile,r*tile,tile,tile,cx-sz*stretch*.5,cy-sz*localY*.5,sz*stretch,sz*localY);inkCells++;}
   drawn++;
  }g.globalAlpha=1;g.restore();
  const result={canvas:out,weights,visible,roles:[...roles],sourceTime:frame.sourceTime,frameTime:frame.time,geometry:{sourceCells:visible,drawn,inkCells,knitCells,dotCells,sourceBounds:[x0,y0,x1,y1],envelope:box,pitch,style:style.name,stretch,lens:style.lens,yarnPalette:atlas?.palette||null,yarnAtlasCount:cache.yarnTints.size+(cache.jersey?1:0),x0:drawOx,y0:drawOy,fieldScale,margin,handoff,legacyCells,occupied:[drawOx+x0*drawPx,drawOy+drawY(y0)*drawPy,drawOx+x1*drawPx,drawOy+drawY(y1)*drawPy]}};Object.assign(cache,{result,frameKey,fieldScale,duration,elapsed:t});return result;
 }
 function prewarm(w,h,palette){
  const key=[w,h,...palette].join(':');if(!cache||cache.key!==key){cache=artSetup(w,h,palette);last=null;}
  // Material-only preparation. Do not call render, set a frame/history, or
  // advance any placement/camera state before the authentic coda sample.
  for(const style of Object.values(styles)){
   if(!cache.plates.has(style.name))cache.plates.set(style.name,glyphPlate(paletteFor(palette,style),factory));
   phraseJersey(palette,style);
  }
  return true;
 }
 return {render,prewarm,reset(){cache=null;last=null}};
}
export function createVideoTapestry(factory=()=>document.createElement('canvas')){let cached=null;const art=createCodaPrint(factory);
 function setup(w,h,palette,sw,sh,contain){const desktop=!contain&&w/h>1.2,availableW=w*(contain?.87:.995),availableH=h*(contain?.79:desktop?.985:.94),pitch=Math.max(4,Math.min(9,Math.floor(Math.min(availableW/sw,availableH/(sh*.75))))),atlas=makeJerseyAtlas(pitch,palette,factory),grid=jerseyGrid(w,h,pitch),{cols,rows,nx,ny,placement}=grid;let out=factory(),ground=factory();out.width=ground.width=w;out.height=ground.height=h;let g=ground.getContext('2d');g.fillStyle='#'+palette[0];g.fillRect(0,0,w,h);
  const tile=(ctx,role,k)=>ctx.drawImage(atlas.canvas,1+placement[k+2]*atlas.stride,1+role*atlas.stride,atlas.tileWidth,atlas.tileWidth,placement[k],placement[k+1],atlas.tileWidth,atlas.tileWidth);
  for(let y=ny-1;y>=0;y--)for(let x=nx-1;x>=0;x--){tile(g,0,(y*nx+x)*4)}
  const scale=Math.min(availableW/(sw*pitch),availableH/(sh*.75*pitch),1.5),dw=desktop?nx-4:Math.max(1,Math.floor(sw*scale)),dh=desktop?ny-4:Math.max(1,Math.floor(sh*scale));const cx=cols,cy=rows;return {w,h,palette,sw,sh,pitch,atlas,grid,out,ground,tile,dw,dh,x0:cx-Math.floor(dw/2),y0:cy-Math.floor(dh/2)};}
 return {prewarmPrint(w,h,palette){return art.prewarm(w,h,palette)},render(w,h,elapsed,frame,palette,duration,{zoom=1,zoomY=zoom,anchorY=.5,contain=false,fieldScale=1,legibleSourceInk=false}={}){if(!Number.isFinite(fieldScale)||fieldScale<.65||fieldScale>1)throw Error('invalid footage presentation scale');if(!frame||!(frame.roles instanceof Uint8Array)||!(frame.luma instanceof Uint8Array)||frame.roles.length!==frame.width*frame.height||frame.luma.length!==frame.roles.length||!Number.isFinite(elapsed)||!Number.isFinite(duration)||palette.length!==6)throw Error('invalid authorized footage grid');if(legibleSourceInk&&contain&&zoom===1&&zoomY===1&&anchorY===.5&&elapsed>=6.5&&elapsed<duration)return art.render(w,h,elapsed,frame,palette,duration,fieldScale,cached?.atlas);const key=[w,h,frame.width,frame.height,contain,...palette].join(':');if(!cached||cached.key!==key){cached=setup(w,h,palette,frame.width,frame.height,contain);cached.key=key;}const {out,ground,tile,dw,dh,x0,y0,pitch,grid:{cols,rows,nx,ny,placement}}=cached,g=out.getContext('2d');g.clearRect(0,0,w,h);if(elapsed<0||elapsed>=duration)return {canvas:out,weights:[0,0,0],visible:0,roles:[]};
   // No global luminance fade: the cloth withdraws from the edges only at the original video's endpoint.
   let reveal=1-smooth(duration-3.2,duration,elapsed);g.save();if(reveal<.999){g.beginPath();const sx=pitch,sy=.75*pitch;for(let y=0;y<h;y+=sy)for(let x=0;x<w;x+=sx){const rank=(bayer(Math.floor(x/sx),Math.floor(y/sy),8)*.82+.18*hash(x/sx,y/sy));if(rank<reveal)g.rect(x,y,sx+.3,sy+.3);}g.clip();}let mix=footageWeights(elapsed);g.fillStyle='#'+palette[0];g.fillRect(0,0,w,h);if(mix[0]>.01){g.globalAlpha=mix[0];g.drawImage(ground,0,0);g.globalAlpha=1;}let visible=0,used=new Set();let marks=g;if(fieldScale<1){if(!cached.marks){cached.marks=factory();cached.marks.width=w;cached.marks.height=h;}marks=cached.marks.getContext('2d');marks.clearRect(0,0,w,h);}const active=legibleSourceInk?frame.roles.reduce((a,r,i)=>a+(r>0&&r<palette.length&&frame.luma[i]>0?1:0),0)/frame.roles.length:0;const ink=legibleSourceInk*(1-smooth(.24,.55,active));marks.font=`${legibleSourceInk?'bold ':''}${legibleSourceInk?Math.max(7,pitch*(1.36+.14*ink)):Math.max(7,Math.round(pitch*1.36))}px monospace`;marks.textAlign='center';marks.textBaseline='middle';
   for(let y=dh-1;y>=0;y--)for(let x=dw-1;x>=0;x--){const sx=Math.floor((.5+((x+.5)/dw-.5)/zoom)*frame.width),sy=Math.floor((anchorY+((y+.5)/dh-.5)/zoomY)*frame.height);if(sx<0||sy<0||sx>=frame.width||sy>=frame.height)continue;const i=sy*frame.width+sx,role=frame.roles[i],l=frame.luma[i];if(role===0||role>=palette.length||l===0)continue;let X=x0+x,Y=y0+y;if(X<2||X>=nx-2||Y<2||Y>=ny-2)continue;visible++;used.add(role);const k=(Y*nx+X)*4,u=hash(x,y),px=Math.round(w/2+pitch*(X-cols)),py=Math.round(h/2+pitch*.75*(Y-rows));if(u<mix[0])tile(marks,role,k);else if(u<mix[0]+mix[1]){const levels=5,level=Math.min(levels-1,Math.floor(l/15*(levels-1)+bayer(x,y,4)));if(level>0){marks.globalAlpha=.28+.72*level/(levels-1);marks.fillStyle='#'+palette[role];let size=Math.max(1,Math.round(pitch*(.4+.6*level/(levels-1))));marks.fillRect(px-size/2,py-size*.375,size,size*.75);marks.globalAlpha=1;}}else{let glyph=GLYPHS[Math.min(GLYPHS.length-1,Math.round(Math.pow(l/15,1-.20*ink)*(GLYPHS.length-1)))];marks.globalAlpha=legibleSourceInk?1-.18*smooth(.24,.55,active):1;marks.fillStyle='#'+palette[role];marks.fillText(glyph,px,py);marks.globalAlpha=1;}}
   if(marks!==g){const fw=w*fieldScale,fh=h*fieldScale;g.imageSmoothingEnabled=true;g.drawImage(cached.marks,(w-fw)/2,(h-fh)/2,fw,fh);}
   g.restore();return {canvas:out,weights:mix,visible,roles:[...used],sourceTime:frame.sourceTime,frameTime:frame.time,geometry:{dw,dh,pitch,x0,y0,zoom,zoomY,anchorY,fieldScale}};},reset(){cached=null;art.reset()}};}
