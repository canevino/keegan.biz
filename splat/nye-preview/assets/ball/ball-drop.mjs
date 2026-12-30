// Private visual-only ball drop. Authentic 61 software-rendered source poses.
// No clocks, RAF, audio, network except caller-supplied owned image loader.
import {makeJerseyAtlas,jerseyGrid,jerseyPalette,jerseySample} from './engine/jersey-atlas.js';
const S=320,N=61,P=5,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const rgb=s=>[0,2,4].map(i=>parseInt(s.slice(i,i+2),16)/255);
const lum=(r,g,b)=>.2126*r+.7152*g+.0722*b;
const glyphs=' .,:;!ilI?+=xX#@'; // Existing ASCII character family; source-tone ordering.
const bayer=(x,y)=>{let rank=0;for(let i=0;i<2;i++){const a=(x>>i)&1,b=(y>>i)&1;rank=rank*4+((a^b)*2+b)}return (rank+.5)/16};
const makeDefault=()=>document.createElement('canvas');
const defaultImage=async url=>{const a=new Image();a.src=url;await a.decode();return a};
export async function createBallDrop({loadImage=defaultImage,makeCanvas=makeDefault,baseURL=new URL('./frames/',import.meta.url)}={}){
 const make=(w=S,h=S)=>{const c=makeCanvas();c.width=w;c.height=h;return c};
 const images=await Promise.all(Array.from({length:N},(_,i)=>loadImage(new URL('view-'+String(i).padStart(2,'0')+'.png',baseURL))));
 if(images.some(im=>(im.naturalWidth??im.width)!==S||(im.naturalHeight??im.height)!==S))throw Error('Bad original Ball view size');
 const palette=jerseyPalette(1,6),colors=palette.map(rgb),atlas=makeJerseyAtlas(P,palette,makeCanvas),grid=jerseyGrid(S,S,P);
 const source=make(),work=make(),cloth=make(),out=make(),g=source.getContext('2d',{willReadFrequently:true}),wg=work.getContext('2d',{willReadFrequently:true}),cg=cloth.getContext('2d',{willReadFrequently:true}),og=out.getContext('2d',{willReadFrequently:true}),cache=new Map();
 function renderView(index){
  if(cache.has(index))return cache.get(index);
  g.clearRect(0,0,S,S);g.drawImage(images[index],0,0,S,S);
  const raw=g.getImageData(0,0,S,S),r=raw.data,di=new Uint8ClampedArray(r.length),mask=new Uint8ClampedArray(S*S),bbox=[S,S,0,0];let alpha16=0;
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){let k=y*S+x,i=k*4,a=r[i+3];mask[k]=a;if(a>16){alpha16++;bbox[0]=Math.min(bbox[0],x);bbox[1]=Math.min(bbox[1],y);bbox[2]=Math.max(bbox[2],x);bbox[3]=Math.max(bbox[3],y);}
   let b=bayer(Math.floor(x/2),Math.floor(y/2));for(let j=0;j<3;j++)di[i+j]=a?Math.floor(r[i+j]/255*4+b)*255/4:0;di[i+3]=a;}
  // ASCII source reconstruction: tone-sampled current support, no source pixel underlay.
  wg.clearRect(0,0,S,S);wg.font='9px monospace';wg.textAlign='center';wg.textBaseline='middle';
  for(let y=0;y<S;y+=9)for(let x=0;x<S;x+=6){let sum=0,n=0;for(let j=y;j<Math.min(S,y+9);j++)for(let i=x;i<Math.min(S,x+6);i++){let k=(j*S+i)*4,a=r[k+3]/255;sum+=a*lum(r[k],r[k+1],r[k+2]);n+=a}if(n<=.1)continue;
   const l=sum/n/255,k=clamp(Math.round(Math.pow(l,.68)*(glyphs.length-1)),1,glyphs.length-1),c=Math.round(65+190*l);
   wg.fillStyle='rgb(15,23,25)';wg.fillRect(x,y,6,9);wg.fillStyle='rgb('+c+','+Math.min(255,c+6)+','+Math.max(0,c-4)+')';wg.fillText(glyphs[k],x+3,y+4.5);}
  const ascii=wg.getImageData(0,0,S,S).data;
  // Exact source alpha even where glyph ink is absent; dark paper reconstructed, not overlay.
  const slots=[];cg.clearRect(0,0,S,S);const {nx,ny,cols,rows,placement}=grid,roles=new Set();
  const sample=(x,y)=>{x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=S||y>=S)return [0,0,0,0];let k=(y*S+x)*4,a=r[k+3]/255;return [r[k]/255*a,r[k+1]/255*a,r[k+2]/255*a,a]};
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=(j*nx+i)*4,x=S/2+P*(i-cols),y=S/2+P*.75*(j-rows);
   const s=jerseySample([sample(x,y),sample(x-2,y),sample(x+2,y),sample(x,y-2),sample(x,y+2)],colors);if(s.role<0)continue;
   roles.add(s.role);cg.fillStyle='#'+palette[s.role];cg.fillRect(x-P/2,y-P*.375,P+1,P*.75+1);slots.push([k,s.role,x,y,s.coverage]);}
  for(let i=slots.length-1;i>=0;i--){let [k,role]=slots[i],v=placement[k+2];cg.drawImage(atlas.canvas,1+v*atlas.stride,1+role*atlas.stride,atlas.tileWidth,atlas.tileWidth,placement[k],placement[k+1],atlas.tileWidth,atlas.tileWidth)}
  const sewn=cg.getImageData(0,0,S,S).data;
  for(let i=0;i<r.length;i+=4){ascii[i+3]=sewn[i+3]=r[i+3];if(!r[i+3])ascii[i]=ascii[i+1]=ascii[i+2]=sewn[i]=sewn[i+1]=sewn[i+2]=0;else{if(sewn[i]===0&&sewn[i+1]===0&&sewn[i+2]===0){const q=lum(r[i],r[i+1],r[i+2])/255,role=q>.7?5:q>.35?4:0;for(let j=0;j<3;j++)sewn[i+j]=Math.round(colors[role][j]*255);}}}
  const d={raw:r,dither:di,ascii,sewn,mask,bbox,alpha16,roles:[...roles],slots:slots.map(([k,role,x,y,coverage])=>({x,y,role,coverage,variant:placement[k+2]}))};cache.set(index,d);while(cache.size>3)cache.delete(cache.keys().next().value);return d;
 }
 function render(t,width,height){
  if(!Number.isFinite(t)||!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1)throw Error('invalid Ball draw');
  t=clamp(t,0,60);const index=Math.round(t),v=renderView(index),w1=ease((t-8)/12),w2=ease((t-23)/12),w3=ease((t-38)/22);
  const data=og.createImageData(S,S),a=data.data;let textileCells=0;
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){let k=y*S+x,i=k*4,m=v.mask[k];a[i+3]=m;if(!m)continue;
   const cellX=Math.floor(x/P),cellY=Math.floor(y/(P*.75)),rank=.26+.46*(1-y/S)+.08*Math.sin(cellX*.32+cellY*.24)+.06*Math.cos(cellX*.17-cellY*.31);
   const sewing=w3===0?0:w3===1?1:ease((w3-rank+.17)/.34);if(sewing>.5)textileCells++;
   for(let j=0;j<3;j++){const raw=v.raw[i+j],d=raw+(v.dither[i+j]-raw)*w1,q=d+(v.ascii[i+j]-d)*w2;a[i+j]=q+(v.sewn[i+j]-q)*sewing;}
  }
  og.putImageData(data,0,0);
  const canvas=make(width,height),ctx=canvas.getContext('2d'),u=t/60,min=Math.min(width,height),radius=min*(.145+.074*ease(u)),cx=width*.5,cy=height*(.19+.50*(u*.82+.18*u*u));
  const bx=(v.bbox[0]+v.bbox[2])/2,by=(v.bbox[1]+v.bbox[3])/2,actualR=Math.max(v.bbox[2]-v.bbox[0],v.bbox[3]-v.bbox[1])/2,scale=radius/actualR;
  ctx.imageSmoothingEnabled=true;ctx.drawImage(out,cx-bx*scale,cy-by*scale,S*scale,S*scale);
  return {canvas,width,height,center:[cx,cy],radius,phase:t===60?'jersey':w3>0?'weave':w2>0?'ascii':w1>0?'dither':'clean',sourceView:index,sourceAlpha:v.mask,sourceAlpha16:v.alpha16,sourceRGBA:data.data,sourceYaw:-18+36*index/60,roles:v.roles,textilePixels:textileCells};
 }
 function finalCells(width,height){
  const end=render(60,width,height),v=renderView(60),bx=(v.bbox[0]+v.bbox[2])/2,by=(v.bbox[1]+v.bbox[3])/2,scale=end.radius/(Math.max(v.bbox[2]-v.bbox[0],v.bbox[3]-v.bbox[1])/2),[cx,cy]=end.center;
  const cells=v.slots.map(c=>Object.freeze({...c,sourceX:c.x,sourceY:c.y,x:cx+(c.x-bx)*scale,y:cy+(c.y-by)*scale,pitch:P*scale}));
  const rgba=make(),rg=rgba.getContext('2d'),im=rg.createImageData(S,S);im.data.set(end.sourceRGBA);rg.putImageData(im,0,0);
  return {cells,canvas:end.canvas,sourceCanvas:rgba,center:end.center,radius:end.radius,palette:palletteSafe(),pitch:P*scale,sourceView:60,alpha:end.sourceAlpha};
 }
 const palletteSafe=()=>palette.slice();
 return {render,finalCells,palette,views:N};
}
