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
 function prepare(w,h,palette){const make=(W,H)=>{let c=factory();c.width=W;c.height=H;return c};const pitch=Math.max(5,Math.round(Math.min(w,h)/92)),grid=jerseyGrid(w,h,pitch),base=rgb(palette[0]),roomYarns=palette.map((hex,i)=>i===0?hex:rgb(hex).map((v,j)=>Math.round(base[j]+(v-base[j])*.43).toString(16).padStart(2,'0')).join('')),atlas=makeJerseyAtlas(pitch,roomYarns,factory),small=make(Math.ceil(w/2),Math.ceil(h/2)),out=make(w,h),graded=make(small.width,small.height);return {w,h,pitch,grid,atlas,small,out,graded,palette,roomYarns};}
 function render(w,h,im,elapsed,palette){const key=[w,h,...palette].join(':');if(state?.key!==key){state=prepare(w,h,palette);state.key=key;previous=null;}const {small,graded,out,pitch,grid,atlas,roomYarns}=state,g=clear(out),s=small.getContext('2d',{willReadFrequently:true}),q=graded.getContext('2d',{willReadFrequently:true});
 if(previous!==im||im.tagName==="CANVAS"){s.clearRect(0,0,small.width,small.height);const iw=im.naturalWidth??im.width,ih=im.naturalHeight??im.height,k=Math.max(w/iw,h/ih);s.drawImage(im,(w-iw*k)/2*small.width/w,(h-ih*k)/2*small.height/h,iw*k*small.width/w,ih*k*small.height/h);previous=im;state.pristine=s.getImageData(0,0,small.width,small.height);}
 const raw=state.pristine.data,a=q.createImageData(small.width,small.height),bg=rgb(palette[0]),gain=.86-.24*smooth(4,25,elapsed)-.25*smooth(25,46,elapsed)-.19*smooth(46,60,elapsed),dither=.90*smooth(4,16,elapsed)*(1-smooth(27,40,elapsed))+.55*smooth(43,57,elapsed),ascii=.55*smooth(24,35,elapsed)*(1-smooth(44,53,elapsed)),jersey=.88*smooth(41,56,elapsed);let sourceWeight=0;
 // Source-registered blueprint: broad tonal plates and directional contour registration, never fabricated coverage.
 const sw=small.width,sh=small.height,N=sw*sh,tone=new Float32Array(N),edges=new Float32Array(N),ink=rgb(palette[2]),gold=rgb(palette[3]),sea=rgb(palette[4]);
 const at=(x,y)=>Math.max(0,Math.min(sh-1,y))*sw+Math.max(0,Math.min(sw-1,x));
 for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){const k=y*sw+x;let l=0,n=0;for(let dy=-2;dy<=2;dy+=2)for(let dx=-2;dx<=2;dx+=2){const i=at(x+dx,y+dy)*4,p=raw[i+3]/255,m=(dx===0&&dy===0?4:1)*p;l+=m*lum(raw[i],raw[i+1],raw[i+2])/255;n+=m}tone[k]=n?l/n:0}
 const registration=.80+.20*smooth(5,20,elapsed)*(1-smooth(30,47,elapsed));
 for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){const k=y*sw+x,i=k*4,p=raw[i+3]/255,l=tone[k],dx=tone[at(x+3,y)]-tone[at(x-3,y)],dy=tone[at(x,y+2)]-tone[at(x,y-2)],edge=clamp((Math.hypot(dx,dy)-.045)*4.5),level=clamp(Math.floor(clamp((l-.13)*1.20)*4+.35+(bayer(x,y)-.5)*dither*.55)/4),accent=edge*registration*.92,plate=(dx+dy*.28)>0?gold:ink;edges[k]=edge;for(let j=0;j<3;j++){const base=bg[j]+(ink[j]-bg[j])*(.035+.44*level),tint=base+(sea[j]-base)*.10*level,pigment=tint+(plate[j]-tint)*accent;a.data[i+j]=Math.round(bg[j]+(pigment-bg[j])*gain*p)}a.data[i+3]=255;sourceWeight+=gain*p;}

 q.putImageData(a,0,0);g.imageSmoothingEnabled=true;g.drawImage(graded,0,0,w,h);
 // Actual source-luminance marks only; modest temporary optical treatment, not a constant random overlay.
 if(ascii>.002){g.font=Math.max(7,Math.round(pitch*1.05))+'px monospace';g.textAlign='center';g.textBaseline='middle';const glyphs=' .,:;!ilI?+=xXoO0123456789#%@MW&';for(let y=pitch;y<h;y+=pitch*1.25)for(let x=pitch;x<w;x+=pitch){let sx=Math.min(small.width-1,Math.floor(x/w*small.width)),sy=Math.min(small.height-1,Math.floor(y/h*small.height)),i=(sy*small.width+sx)*4,base=tone[sy*sw+sx],edge=edges[sy*sw+sx];if(raw[i+3]<96||base<.20||edge<.22||bayer(sx,sy)>.78)continue;let c=Math.max(0,Math.min(glyphs.length-1,Math.floor(base*(glyphs.length-1))));g.fillStyle='#'+palette[edge>.65?3:2];g.globalAlpha=ascii*Math.min(1,base+edge*.32);g.fillText(glyphs[c],x,y);}g.globalAlpha=1;}
 if(jersey>.002){const {nx,ny,cols,rows,placement}=grid;g.globalAlpha=jersey;for(let y=ny-1;y>=0;y--)for(let x=nx-1;x>=0;x--){let px=w/2+pitch*(x-cols),py=h/2+pitch*.75*(y-rows);if(px<0||py<0||px>=w||py>=h)continue;let sx=Math.min(small.width-1,Math.floor(px/w*small.width)),sy=Math.min(small.height-1,Math.floor(py/h*small.height)),i=(sy*small.width+sx)*4,l=tone[sy*sw+sx];if(raw[i+3]<128)continue;let role=l>.80?5:l>.60?3:l>.34?2:0,k=(y*nx+x)*4;g.fillStyle='#'+roomYarns[role];g.fillRect(px-pitch/2,py-pitch*.375,pitch+.5,pitch*.75+.5);g.drawImage(atlas.canvas,1+placement[k+2]*atlas.stride,1+role*atlas.stride,atlas.tileWidth,atlas.tileWidth,placement[k],placement[k+1],atlas.tileWidth,atlas.tileWidth);}g.globalAlpha=1;}
 const withdraw=.52*smooth(46,60,elapsed);if(withdraw>0){g.globalAlpha=withdraw;g.fillStyle='#'+palette[0];g.fillRect(0,0,w,h);g.globalAlpha=1;}
 return {canvas:out,sourceGain:gain,sourceWeight:sourceWeight/(small.width*small.height),dither,ascii,jersey,sourceOnly:true};}
 return {render,reset(){state=null;previous=null;}};
}
