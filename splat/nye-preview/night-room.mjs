// Composition from actual source camera frames, luminance and alpha. No invented depth or geometry.
// Host determines elapsed, camera sample and palette. No clocks.
import {makeJerseyAtlas,jerseyGrid} from './jersey-atlas.js';
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=(a,b,t)=>{let p=clamp((t-a)/(b-a));return p*p*(3-2*p)};
const rgb=s=>[0,2,4].map(i=>parseInt(s.slice(i,i+2),16));
const lum=(r,g,b)=>.2126*r+.7152*g+.0722*b;
function bayer(x,y){let k=0;for(let i=0;i<3;i++){let a=(x>>i)&1,b=(y>>i)&1;k=k*4+((a^b)*2+b)}return(k+.5)/64;}
function clear(c){const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);return g;}
export function createNightRoom(factory=()=>document.createElement('canvas')){
 let state=null,previous=null;
 function prepare(w,h,palette){const make=(W,H)=>{let c=factory();c.width=W;c.height=H;return c};const pitch=Math.max(5,Math.round(Math.min(w,h)/92)),grid=jerseyGrid(w,h,pitch),atlas=makeJerseyAtlas(pitch,palette,factory),small=make(Math.ceil(w/2),Math.ceil(h/2)),out=make(w,h),graded=make(small.width,small.height);return {w,h,pitch,grid,atlas,small,out,graded,palette};}
 function render(w,h,im,elapsed,palette){const key=[w,h,...palette].join(':');if(state?.key!==key){state=prepare(w,h,palette);state.key=key;previous=null;}const {small,graded,out,pitch,grid,atlas}=state,g=clear(out),s=small.getContext('2d',{willReadFrequently:true}),q=graded.getContext('2d',{willReadFrequently:true});
 if(previous!==im){s.clearRect(0,0,small.width,small.height);const iw=im.naturalWidth??im.width,ih=im.naturalHeight??im.height,k=Math.max(w/iw,h/ih);s.drawImage(im,(w-iw*k)/2*small.width/w,(h-ih*k)/2*small.height/h,iw*k*small.width/w,ih*k*small.height/h);previous=im;state.pristine=s.getImageData(0,0,small.width,small.height);}
 const raw=state.pristine.data,a=q.createImageData(small.width,small.height),bg=rgb(palette[0]),gain=.86*(1-smooth(0,60,elapsed)),dither=.42*smooth(9,24,elapsed)*(1-smooth(30,44,elapsed)),ascii=.17*smooth(22,35,elapsed)*(1-smooth(42,51,elapsed)),jersey=.32*smooth(36,51,elapsed)*(1-smooth(54,60,elapsed));let sourceWeight=0;
 for(let y=0;y<small.height;y++)for(let x=0;x<small.width;x++){let i=(y*small.width+x)*4,l=lum(raw[i],raw[i+1],raw[i+2])/255,p=raw[i+3]/255,offset=(bayer(x,y)-.5)/6,quant=clamp(Math.floor(l*7+offset*7+.5)/7),light=l+(quant-l)*dither;for(let j=0;j<3;j++){const warm=[.80,.89,1.05][j],pigment=(light*255*.53+raw[i+j]*.47)*warm;a.data[i+j]=Math.round(bg[j]*(1-gain*p)+pigment*gain*p);}a.data[i+3]=255;sourceWeight+=gain*p;}
 q.putImageData(a,0,0);g.imageSmoothingEnabled=true;g.drawImage(graded,0,0,w,h);
 // Actual source-luminance marks only; modest temporary optical treatment, not a constant random overlay.
 if(ascii>.002){g.font=Math.max(7,Math.round(pitch*1.05))+'px monospace';g.textAlign='center';g.textBaseline='middle';const glyphs=' .,:;!ilI?+=xXoO0123456789#%@MW&';for(let y=pitch;y<h;y+=pitch*1.25)for(let x=pitch;x<w;x+=pitch){let sx=Math.min(small.width-1,Math.floor(x/w*small.width)),sy=Math.min(small.height-1,Math.floor(y/h*small.height)),i=(sy*small.width+sx)*4,base=lum(raw[i],raw[i+1],raw[i+2])/255;if(raw[i+3]<96||base<.14||bayer(sx,sy)>.70)continue;let c=Math.max(0,Math.min(glyphs.length-1,Math.floor(base*(glyphs.length-1))));g.globalAlpha=ascii;g.fillStyle='#'+palette[0];g.fillRect(x-pitch/2,y-pitch*.625,pitch,pitch*1.25);g.fillStyle='#'+palette[5];g.globalAlpha=ascii*base;g.fillText(glyphs[c],x,y);}g.globalAlpha=1;}
 if(jersey>.002){const {nx,ny,cols,rows,placement}=grid;g.globalAlpha=jersey;for(let y=ny-1;y>=0;y--)for(let x=nx-1;x>=0;x--){let px=w/2+pitch*(x-cols),py=h/2+pitch*.75*(y-rows);if(px<0||py<0||px>=w||py>=h)continue;let sx=Math.min(small.width-1,Math.floor(px/w*small.width)),sy=Math.min(small.height-1,Math.floor(py/h*small.height)),i=(sy*small.width+sx)*4,l=lum(raw[i],raw[i+1],raw[i+2])/255;if(raw[i+3]<128||l<.20||bayer(sx,sy)>l*.85)continue;let role=l>.75?3:l>.5?2:0,k=(y*nx+x)*4;g.drawImage(atlas.canvas,1+placement[k+2]*atlas.stride,1+role*atlas.stride,atlas.tileWidth,atlas.tileWidth,placement[k],placement[k+1],atlas.tileWidth,atlas.tileWidth);}g.globalAlpha=1;}
 return {canvas:out,sourceGain:gain,sourceWeight:sourceWeight/(small.width*small.height),dither,ascii,jersey,sourceOnly:true};}
 return {render,reset(){state=null;previous=null;}};
}
