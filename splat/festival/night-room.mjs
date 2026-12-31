// Composition from actual source camera frames, luminance and alpha. No invented depth or geometry.
// Host determines elapsed, camera sample and palette. No clocks.
import {makeJerseyAtlas,jerseyGrid} from '../nye-preview/jersey-atlas.js';
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=(a,b,t)=>{let p=clamp((t-a)/(b-a));return p*p*(3-2*p)};
const rgb=s=>[0,2,4].map(i=>parseInt(s.slice(i,i+2),16));
const lum=(r,g,b)=>.2126*r+.7152*g+.0722*b;
function bayer(x,y){let k=0;for(let i=0;i<3;i++){let a=(x>>i)&1,b=(y>>i)&1;k=k*4+((a^b)*2+b)}return(k+.5)/64;}
function clear(c){const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);return g;}
export function createNightRoom(factory=()=>document.createElement('canvas')){
 let state=null,previous=null;
 function prepare(w,h,palette){const make=(W,H)=>{let c=factory();c.width=W;c.height=H;return c};const pitch=Math.max(5,Math.round(Math.min(w,h)/92)),grid=jerseyGrid(w,h,pitch),base=rgb(palette[0]).map(v=>Math.round(v*.35)),dark=base.map(v=>v.toString(16).padStart(2,'0')).join(''),roomYarns=palette.map((hex,i)=>i===0?dark:rgb(hex).map((v,j)=>Math.round(base[j]+(v-base[j])*(i===5?.44:i===3?.46:.20)).toString(16).padStart(2,'0')).join('')),atlas=makeJerseyAtlas(pitch,roomYarns,factory),small=make(Math.ceil(w*.86),Math.ceil(h*.86)),out=make(w,h),graded=make(small.width,small.height);return {w,h,pitch,grid,atlas,small,out,graded,palette,roomYarns,bg:base};}
 function render(w,h,im,elapsed,palette){const key=[w,h,...palette].join(':');if(state?.key!==key){state=prepare(w,h,palette);state.key=key;previous=null;}const {small,graded,out,pitch,grid,atlas,roomYarns}=state,g=clear(out),s=small.getContext('2d',{willReadFrequently:true}),q=graded.getContext('2d',{willReadFrequently:true});
 if(previous!==im||im.tagName==="CANVAS"){s.clearRect(0,0,small.width,small.height);const iw=im.naturalWidth??im.width,ih=im.naturalHeight??im.height,k=Math.max(w/iw,h/ih);s.drawImage(im,(w-iw*k)/2*small.width/w,(h-ih*k)/2*small.height/h,iw*k*small.width/w,ih*k*small.height/h);previous=im;state.pristine=s.getImageData(0,0,small.width,small.height);}
 const finalPrint=smooth(32,56,elapsed);
 const raw=state.pristine.data,a=q.createImageData(small.width,small.height),bg=state.bg,gain=1.04-.09*smooth(30,59,elapsed),
  dither=.25+.72*smooth(5,16,elapsed)*(1-smooth(25,38,elapsed))+.44*smooth(43,55,elapsed),
  ascii=.88*smooth(18,29,elapsed)*(1-smooth(40,50,elapsed)),jersey=.90*smooth(36,57,elapsed),registration=.72*smooth(9,20,elapsed)*(1-smooth(32,45,elapsed)),relief=.63*smooth(28,39,elapsed)*(1-smooth(49,57,elapsed));let sourceWeight=0;
 // A real low-key print rather than uniformly dimmed daylight. Tone roles are
 // derived from THIS native camera's captured luma/chroma only. The near-black
 // sheet holds dark apertures; warm high-luma existing surfaces become small
 // practical accents. No light is placed in or around missing scan geometry.
 const sw=small.width,sh=small.height,N=sw*sh,tone=new Float32Array(N),edges=new Float32Array(N),ink=rgb(palette[2]),gold=rgb(palette[3]),cream=rgb(palette[5]);
 const at=(x,y)=>Math.max(0,Math.min(sh-1,y))*sw+Math.max(0,Math.min(sw-1,x));
 for(let k=0;k<N;k++)tone[k]=lum(raw[k*4],raw[k*4+1],raw[k*4+2])/255;
 const plate=smooth(5,22,elapsed)*.82,step=7;
 for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){
  const k=y*sw+x,i=k*4,p=raw[i+3]/255,l=tone[k],dx=tone[at(x+1,y)]-tone[at(x-1,y)],dy=tone[at(x,y+1)]-tone[at(x,y-1)],edge=clamp(Math.hypot(dx,dy)*3.1),rank=bayer(x,y)-.5;
  const ql=clamp(Math.floor(l*step+.5+rank*dither*.82)/step),v=l+(ql-l)*dither*.68;
  const darkTone=Math.pow(clamp((v-.055)/.945),2.05),high=smooth(.63,.95,l),warm=clamp((raw[i]-raw[i+2])/94)*smooth(.13,.68,l),practical=high*(.58+.42*warm),edgeInk=edge*smooth(.15,.62,l)*(.085+.10*plate);
  edges[k]=edge;
  // The final ink plate uses the original source luma, not a blanket
  // threshold. Warm practicals are existing local bright edges/peaks only.
  const neighborhood=(tone[at(x-1,y)]+tone[at(x+1,y)]+tone[at(x,y-1)]+tone[at(x,y+1)])*.25,localPeak=Math.max(0,l-neighborhood),localLight=smooth(.70,.96,l)*smooth(.025,.22,localPeak+.30*edge),coolTone=Math.pow(clamp((l-.03)/.97),1.36);
  for(let j=0;j<3;j++){
   const offset=j===0?-2:j===2?2:0,neighbor=at(x+offset,y),ns=raw[neighbor*4+3]/255,orig=raw[i+j]/255+registration*edge*Math.min(p,ns)*.56*(raw[neighbor*4+j]-raw[i+j])/255,basePigment=bg[j]+(ink[j]-bg[j])*darkTone*(.36+.13*(1-plate)),sourcePigment=(orig-l)*255*.24*smooth(.12,.65,l),
    // Luminous captured pale fixtures and source highlights, never a synthetic halo.
    practicalPigment=(gold[j]-bg[j])*practical*.47+cream[j]*Math.pow(high,2)*.12,
    mark=ink[j]*edgeInk*(.28+.72*clamp(rank+.5)),oldWash=basePigment+sourcePigment+practicalPigment+mark,
    navy=[66,91,118][j],sourceChroma=(orig-l)*255*.20,
    // Broad captured walls remain navy. Only the original light's local
    // contrast permits a warm practical accent; no synthetic halo or mask.
    finalWash=bg[j]+(navy-bg[j])*coolTone+(gold[j]-navy)*localLight*.66+cream[j]*localLight*.17+sourceChroma,
    wash=oldWash+(finalWash-oldWash)*finalPrint+relief*edge*(l-neighborhood)*ink[j]*.40;
   a.data[i+j]=Math.round(clamp((bg[j]+(wash-bg[j])*gain*p)/255)*255);
  }a.data[i+3]=255;sourceWeight+=gain*p;
 }
 q.putImageData(a,0,0);g.imageSmoothingEnabled=true;g.drawImage(graded,0,0,w,h);
 // Actual source-luminance marks only; modest temporary optical treatment, not a constant random overlay.
 if(ascii>.002){g.font=Math.max(7,Math.round(pitch*1.05))+'px monospace';g.textAlign='center';g.textBaseline='middle';const glyphs=' .,:;!ilI?+=xXoO0123456789#%@MW&';for(let y=pitch;y<h;y+=pitch*1.25)for(let x=pitch;x<w;x+=pitch){let sx=Math.min(small.width-1,Math.floor(x/w*small.width)),sy=Math.min(small.height-1,Math.floor(y/h*small.height)),i=(sy*small.width+sx)*4,base=tone[sy*sw+sx],edge=edges[sy*sw+sx];if(raw[i+3]<96||base<.22||edge<.20||bayer(sx,sy)>.86)continue;let c=Math.max(0,Math.min(glyphs.length-1,Math.floor(base*(glyphs.length-1))));g.fillStyle='#'+roomYarns[edge>.68&&base>.58?3:2];g.globalAlpha=ascii*Math.min(1,base+edge*.48);g.fillText(glyphs[c],x,y);}g.globalAlpha=1;}
 if(jersey>.002){const {nx,ny,cols,rows,placement}=grid;g.globalAlpha=jersey;for(let y=ny-1;y>=0;y--)for(let x=nx-1;x>=0;x--){let px=w/2+pitch*(x-cols),py=h/2+pitch*.75*(y-rows);if(px<0||py<0||px>=w||py>=h)continue;let sx=Math.min(small.width-1,Math.floor(px/w*small.width)),sy=Math.min(small.height-1,Math.floor(py/h*small.height)),i=(sy*small.width+sx)*4,l=tone[sy*sw+sx];if(raw[i+3]<128)continue;let role=l>.86?5:l>.68?3:l>.40?2:0,k=(y*nx+x)*4;
 // Retain the previous plate during the continuous transition. The new
 // source-bound marks are selective contours and actual practical lights,
 // never solid gold wall fill or an arbitrary full-screen overlay.
 const yarn=(role)=>g.drawImage(atlas.canvas,1+placement[k+2]*atlas.stride,1+role*atlas.stride,atlas.tileWidth,atlas.tileWidth,placement[k],placement[k+1],atlas.tileWidth,atlas.tileWidth);
 if(finalPrint<.999){g.globalAlpha=jersey*(1-finalPrint);g.fillStyle='#'+roomYarns[role];g.fillRect(px-pitch/2,py-pitch*.375,pitch+.5,pitch*.75+.5);yarn(role);}
 if(finalPrint>.001){const edge=edges[sy*sw+sx],e=smooth(.09,.54,edge),light=smooth(.72,.96,l)*smooth(.12,.58,edge);g.globalAlpha=jersey*finalPrint*(.045+.38*e+.25*light);if(g.globalAlpha>.015)yarn(light>.42?3:l>.70?5:2);}
}g.globalAlpha=1;}
 const withdraw=(.08-.04*finalPrint)*smooth(50,60,elapsed);if(withdraw>0){g.globalAlpha=withdraw;g.fillStyle='#'+roomYarns[0];g.fillRect(0,0,w,h);g.globalAlpha=1;}
 // Pull focus off the room as the ball arrives. Filter only the
 // background plate, before the player composites the foreground.
 if(elapsed>43){
  const lens=state.lens??=factory();
  if(lens.width!==w||lens.height!==h){lens.width=w;lens.height=h;}
  const q=lens.getContext('2d'),blur=Math.min(w,h)*.005*smooth(43,58,elapsed);
  q.clearRect(0,0,w,h);q.filter='blur('+blur+'px)';q.drawImage(out,0,0);q.filter='none';
  g.drawImage(lens,0,0);
  // Let the actual architecture catch successive bands of printed light.
  // Keep the dark areas quiet and the ball and countdown on their own plane.
  const strength=smooth(43,49,elapsed)*(1-.52*smooth(58,60,elapsed));
  const {nx,ny,cols,rows,placement}=grid;
  const bright=state.bright??=makeJerseyAtlas(pitch,['101b31','84bcad','becbd9','e4aa62','849ab9','ffe4a9'],factory);
  g.save();g.textAlign='center';g.textBaseline='middle';g.font=Math.round(pitch*1.5)+'px monospace';
  for(let y=ny-1;y>=0;y--)for(let x=0;x<nx;x++){
   const X=w/2+pitch*(x-cols),Y=h/2+pitch*.75*(y-rows);
   if(X<0||Y<0||X>=w||Y>=h)continue;
   const i=Math.floor(Y/h*small.height)*sw+Math.floor(X/w*sw);
   const l=tone[i],e=edges[i],k=(y*nx+x)*4;
   if(raw[i*4+3]<128||l<.07)continue;
   const wave=.5+.5*Math.cos(10*X/w+4*Y/h+1.1*Math.sin(7*Y/h)-elapsed*1.25);
   const weight=strength*(.14+.86*wave**3)*(.62*smooth(.055,.43,e)+.33*smooth(.31,.9,l));
   if(weight<.055)continue;
   g.globalAlpha=weight;
   if(e>.19&&wave>.65){
    const role=l>.62?5:l>.37?3:1;
    g.drawImage(bright.canvas,1+placement[k+2]*bright.stride,1+role*bright.stride,bright.tileWidth,bright.tileWidth,placement[k],placement[k+1],bright.tileWidth,bright.tileWidth);
   }else{
    g.fillStyle=l>.57?'#f8d397':'#9ab8d3';
    g.fillText('.,:;+x#@'[Math.min(7,Math.floor(l*8))],X,Y);
   }
  }
  g.restore();
 }
 return {canvas:out,sourceGain:gain,sourceWeight:sourceWeight/(small.width*small.height),dither,ascii,jersey,registration,relief,sourceOnly:true};}
 return {render,reset(){state=null;previous=null;}};
}

