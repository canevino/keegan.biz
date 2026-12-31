// Live Ball scan projection.
// No clocks, RAF, audio, network except caller-supplied owned image loader.
import {makeJerseyAtlas,jerseyGrid,jerseyPalette,jerseySample} from '../nye-preview/assets/ball/engine/jersey-atlas.js';
import {cameraAt,VIEW} from './camera-contract.mjs?v=solstice22';

const S=384,N=61,P=6,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const rgb=s=>[0,2,4].map(i=>parseInt(s.slice(i,i+2),16)/255);
const lum=(r,g,b)=>.2126*r+.7152*g+.0722*b;
const glyphs=' .,:;!ilI?+=xX#@'; // Existing ASCII character family; source-tone ordering.
const bayer=(x,y)=>{let rank=0;for(let i=0;i<2;i++){const a=(x>>i)&1,b=(y>>i)&1;rank=rank*4+((a^b)*2+b)}return (rank+.5)/16};
const makeDefault=()=>document.createElement('canvas');
const defaultImage=async(url,expected)=>{const r=await fetch(url,{cache:'no-cache',credentials:'same-origin'});if(!r.ok)throw Error('Ball source unavailable');const bytes=await r.arrayBuffer(),sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');if(sha!==expected)throw Error('Ball view identity mismatch');const blob=new Blob([bytes],{type:'image/png'});if(typeof createImageBitmap==='function')return createImageBitmap(blob);const a=new Image(),u=URL.createObjectURL(blob);try{a.src=u;await a.decode();return a}finally{URL.revokeObjectURL(u)}};
export async function createBallDrop({loadImage=defaultImage,makeCanvas=makeDefault,baseURL=new URL('./frames/',import.meta.url),mode='desktop',cpuJersey=false}={}){
 if(!VIEW[mode])throw Error('invalid room camera mode');
 const make=(w=S,h=S)=>{const c=makeCanvas();c.width=w;c.height=h;return c};
 const ball=await (await import('./scan.mjs?v=solstice42')).scan('ball');
 const palette=['0b1b19','225a48','8aabc0','cf9b54','ede1bf','f9eac2'],colors=palette.map(rgb),atlas=makeJerseyAtlas(P,palette,makeCanvas),grid=jerseyGrid(S,S,P);
 // Reduced rendering can retain the actual atlas in CPU memory once; the
 // ordinary Canvas path remains unchanged. Source alpha is restored below.
 let atlasRGBA=null,paint=null;
 function paintOver(k,r,g,b,a){const q=1-a;paint[k]=r*a+paint[k]*q;paint[k+1]=g*a+paint[k+1]*q;paint[k+2]=b*a+paint[k+2]*q;paint[k+3]=a+paint[k+3]*q;}
 function paintFill(x,y,role){const left=x-P/2,top=y-P*.375,right=left+P+1,bottom=top+P*.75+1,c=colors[role];
 for(let j=Math.max(0,Math.floor(top));j<Math.min(S,Math.ceil(bottom));j++)for(let i=Math.max(0,Math.floor(left));i<Math.min(S,Math.ceil(right));i++){
 const a=Math.min(i+1,right)-Math.max(i,left),b=Math.min(j+1,bottom)-Math.max(j,top);paintOver((j*S+i)*4,c[0]*255,c[1]*255,c[2]*255,a*b);}}
 function paintAtlas(role,v,l,t){const x0=1+v*atlas.stride,y0=1+role*atlas.stride,sz=atlas.tileWidth,aw=atlas.canvas.width;
 for(let j=Math.max(0,-t);j<Math.min(sz,S-t);j++)for(let i=Math.max(0,-l);i<Math.min(sz,S-l);i++){const k=((y0+j)*aw+x0+i)*4,a=atlasRGBA[k+3]/255;if(a)paintOver(((t+j)*S+l+i)*4,atlasRGBA[k],atlasRGBA[k+1],atlasRGBA[k+2],a);}}
 function beginPaint(){if(!atlasRGBA){atlasRGBA=atlas.canvas.getContext('2d').getImageData(0,0,atlas.canvas.width,atlas.canvas.height).data;paint=new Float32Array(S*S*4);}else paint.fill(0);}
 function finishPaint(){const out=new Uint8ClampedArray(S*S*4);for(let k=0;k<out.length;k+=4){const a=paint[k+3];out[k]=a?paint[k]/a:0;out[k+1]=a?paint[k+1]/a:0;out[k+2]=a?paint[k+2]/a:0;out[k+3]=a*255;}return out;}
 let terminal=null;const composite=make(),pixels=new ImageData(S,S);
 const source=make(),work=make(),cloth=make(),out=make(),g=source.getContext('2d',{willReadFrequently:true}),wg=work.getContext('2d',{willReadFrequently:true}),cg=cloth.getContext('2d',{willReadFrequently:true}),og=out.getContext('2d',{willReadFrequently:true}),cache=new Map();
 function renderView(index){
  if(cache.has(index))return cache.get(index);
  g.clearRect(0,0,S,S);const c=cameraAt(index,mode),eye=c.eye.map((x,i)=>(x-c.center[i])/c.scale);
  const view=ball(c.w,c.h,eye,c.forward,60,-1,5,{x:c.cropX,y:c.cropY,size:S});
  g.drawImage(view,0,0);
  const raw=g.getImageData(0,0,S,S),r=raw.data,di=new Uint8ClampedArray(r.length),mask=new Uint8ClampedArray(S*S),bbox=[S,S,0,0];let alpha16=0;
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){let k=y*S+x,i=k*4,a=r[i+3];mask[k]=a;if(a>16){alpha16++;bbox[0]=Math.min(bbox[0],x);bbox[1]=Math.min(bbox[1],y);bbox[2]=Math.max(bbox[2],x);bbox[3]=Math.max(bbox[3],y);}
   let b=bayer(Math.floor(x/2),Math.floor(y/2));for(let j=0;j<3;j++)di[i+j]=a?Math.floor(r[i+j]/255*4+b)*255/4:0;di[i+3]=a;}
  if(index<=18){const frame={raw:r,dither:di,ascii:di,sewn:di,mask,bbox,alpha16,roles:[],slots:[]};return frame}
  // ASCII source reconstruction: tone-sampled current support, no source pixel underlay.
  wg.clearRect(0,0,S,S);wg.font='bold 9px monospace';wg.textAlign='center';wg.textBaseline='middle';
  for(let y=0;y<S;y+=9)for(let x=0;x<S;x+=6){let sum=0,n=0;for(let j=y;j<Math.min(S,y+9);j++)for(let i=x;i<Math.min(S,x+6);i++){let k=(j*S+i)*4,a=r[k+3]/255;sum+=a*lum(r[k],r[k+1],r[k+2]);n+=a}if(n<=.1)continue;
   const l=sum/n/255,k=clamp(Math.round(Math.pow(l,.60)*(glyphs.length-1)),1,glyphs.length-1),c=Math.round(108+132*l);
   // Reconstruct actual dark/light football panels as two pigment ranges; no extra alpha or source geometry.
   const paper=Math.round(16+104*Math.pow(l,1.18));wg.fillStyle='rgb('+paper+','+Math.min(255,paper+10)+','+Math.min(255,paper+7)+')';wg.fillRect(x,y,6,9);wg.fillStyle='rgb('+Math.min(255,c+12)+','+Math.min(255,c+6)+','+Math.max(0,c-12)+')';wg.fillText(glyphs[k],x+3,y+4.5);}
  const ascii=wg.getImageData(0,0,S,S).data;
  // Exact source alpha even where glyph ink is absent; dark paper reconstructed, not overlay.
  if(index<=34){const frame={raw:r,dither:di,ascii,sewn:ascii,mask,bbox,alpha16,roles:[],slots:[]};return frame}
  const slots=[];if(cpuJersey)beginPaint();else cg.clearRect(0,0,S,S);const {nx,ny,cols,rows,placement}=grid,roles=new Set();
  const sample=(x,y)=>{x=Math.round(x);y=Math.round(y);if(x<0||y<0||x>=S||y>=S)return [0,0,0,0];let k=(y*S+x)*4,a=r[k+3]/255;return [r[k]/255*a,r[k+1]/255*a,r[k+2]/255*a,a]};
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=(j*nx+i)*4,x=S/2+P*(i-cols),y=S/2+P*.75*(j-rows);
   const s=jerseySample([sample(x,y),sample(x-2,y),sample(x+2,y),sample(x,y-2),sample(x,y+2)],colors);if(s.role<0)continue;
   roles.add(s.role);if(cpuJersey)paintFill(x,y,s.role);else{cg.fillStyle='#'+palette[s.role];cg.fillRect(x-P/2,y-P*.375,P+1,P*.75+1);}slots.push([k,s.role,x,y,s.coverage]);}
  for(let i=slots.length-1;i>=0;i--){let [k,role]=slots[i],v=placement[k+2];if(cpuJersey)paintAtlas(role,v,placement[k],placement[k+1]);else cg.drawImage(atlas.canvas,1+v*atlas.stride,1+role*atlas.stride,atlas.tileWidth,atlas.tileWidth,placement[k],placement[k+1],atlas.tileWidth,atlas.tileWidth)}
  const sewn=cpuJersey?finishPaint():cg.getImageData(0,0,S,S).data;
  for(let i=0;i<r.length;i+=4){ascii[i+3]=sewn[i+3]=r[i+3];if(!r[i+3])ascii[i]=ascii[i+1]=ascii[i+2]=sewn[i]=sewn[i+1]=sewn[i+2]=0;else{if(sewn[i]===0&&sewn[i+1]===0&&sewn[i+2]===0){const q=lum(r[i],r[i+1],r[i+2])/255,role=q>.7?5:q>.35?4:0;for(let j=0;j<3;j++)sewn[i+j]=Math.round(colors[role][j]*255);}}}
  const d={raw:r,dither:di,ascii,sewn,mask,bbox,alpha16,roles:[...roles],slots:slots.map(([k,role,x,y,coverage])=>({x,y,role,coverage,variant:placement[k+2]}))};cache.set(index,d);while(cache.size>3)cache.delete(cache.keys().next().value);return d;
 }
 const sewingOrder=Float32Array.from({length:S*S},(_,k)=>{
  const x=k%S,y=Math.floor(k/S),cellX=Math.floor(x/P),cellY=Math.floor(y/(P*.75));
  return .26+.46*(1-y/S)+.08*Math.sin(cellX*.32+cellY*.24)+.06*Math.cos(cellX*.17-cellY*.31)
 });
 function render(t,width,height){
  if(t===60&&terminal?.width===width&&terminal.height===height)return terminal;
  if(!Number.isFinite(t)||!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1)throw Error('invalid Ball draw');
  t=clamp(t,0,60);if((width>=height?'desktop':'portrait')!==mode)throw Error('Room camera mode changed; prepare same-mode provider before presentation');const camera=cameraAt(t,mode);const index=t;const sourceCamera=cameraAt(index,mode),v=renderView(index),w1=ease((t-2)/10),w2=ease((t-18)/12),w3=ease((t-34)/26),registration=.38*ease((t-1)/8)*(1-ease((t-16)/10)),sourceRelief=.24*ease((t-18)/10)*(1-ease((t-40)/15));
  const data=t===60?og.createImageData(S,S):pixels,a=data.data;let textileCells=0;
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){let k=y*S+x,i=k*4,m=v.mask[k];a[i+3]=m;if(!m)continue;
   const rank=w3>0&&w3<1?sewingOrder[k]:0;
   const sewing=w3===0?0:w3===1?1:ease((w3-rank+.17)/.34);if(sewing>.5)textileCells++;
   for(let j=0;j<3;j++){const shift=j===0?-2:j===2?2:0,xx=x+shift,neighbor=xx>=0&&xx<S?(y*S+xx):k,owned=v.mask[neighbor]>=Math.min(200,m),raw=v.raw[i+j]+(owned?v.raw[neighbor*4+j]-v.raw[i+j]:0)*registration,d=raw+(v.dither[i+j]-raw)*w1,q0=d+(v.ascii[i+j]-d)*w2,
   // Preserve some actual currently projected pigment during the optical panel phase.
   // No invented shading, geometry or old texture. Retire exactly before terminal Jersey.
   q=q0+(v.raw[i+j]-q0)*sourceRelief;a[i+j]=q+(v.sewn[i+j]-q)*sewing;}
  }
  og.putImageData(data,0,0);
  const canvas=t===60?make(width,height):composite,ctx=canvas.getContext('2d');
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}else ctx.clearRect(0,0,width,height);
  const cover=height/camera.h,ox=(width-camera.w*cover)/2,oy=(height-camera.h*cover)/2,cx=ox+camera.x*cover,cy=oy+camera.y*cover,radius=camera.radius*cover;
  const scale=cover*camera.radius/sourceCamera.radius,cropLeft=cx+(sourceCamera.cropX-sourceCamera.x)*scale,cropTop=cy+(sourceCamera.cropY-sourceCamera.y)*scale;
  ctx.imageSmoothingEnabled=new URLSearchParams(location.search).get("retro")==="0";ctx.drawImage(out,cropLeft,cropTop,S*scale,S*scale);
  const result={canvas,width,height,center:[cx,cy],radius,phase:t===60?'jersey':w3>0?'weave':w2>0?'ascii':w1>0?'dither':'clean',sourceView:index,sourceAlpha:v.mask,sourceAlpha16:v.alpha16,sourceRGBA:data.data,sourceYaw:sourceCamera.theta*180/Math.PI,roomKey:camera.key,worldCenter:camera.center,depth:camera.depth,projection:{scale,cropLeft,cropTop,cover,sourceCamera,camera},roles:v.roles,textilePixels:textileCells};
  if(t===60)terminal=result;return result;
 }
 function finalCells(width,height){
  const end=render(60,width,height),v=renderView(60),{scale,cropLeft,cropTop}=end.projection;
  const cells=v.slots.map(c=>Object.freeze({...c,sourceX:c.x,sourceY:c.y,x:cropLeft+c.x*scale,y:cropTop+c.y*scale,pitch:P*scale}));
  const rgba=make(),rg=rgba.getContext('2d'),im=rg.createImageData(S,S);im.data.set(end.sourceRGBA);rg.putImageData(im,0,0);
  return {cells,canvas:end.canvas,sourceCanvas:rgba,center:end.center,radius:end.radius,palette:palette.slice(),pitch:P*scale,sourceView:60,alpha:end.sourceAlpha};
 }
 return {render,finalCells,palette,views:N,dispose(){ball.dispose?.()}};
}
