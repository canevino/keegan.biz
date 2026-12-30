// Isolated source-to-glyph transport. No timers/audio or independent timeline.
// Every moving cell belongs to the final actual source Ball chart. Target is exact supplied numeral occupancy.
import {makeJerseyAtlas} from './engine/jersey-atlas.js';
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const defaultPalette=['101f1a','006a44','fdb913','efe7ca','c1272d','7aa579'];
export function createBallYearTransition({ball,width,height,target,makeCanvas=()=>document.createElement('canvas'),yearPalette=defaultPalette}={}){
 if(!ball||!target?.cells?.length||!Number.isFinite(target.pitch)||target.pitch<4||target.pitch>40)throw Error('Invalid Ball/year owner');
 const f=ball.finalCells(width,height),S=f.cells, T=target.cells;
 if(T.length>S.length)throw Error('Year target must not exceed actual source cell capacity');
 const unique=new Set(T.map(c=>c.x+':'+c.y));if(unique.size!==T.length)throw Error('Duplicate year target');
 const make=(w,h)=>{let c=makeCanvas();c.width=w;c.height=h;return c};
 const out=make(width,height),g=out.getContext('2d'),J=makeJerseyAtlas(target.pitch,yearPalette,makeCanvas);
 // Partition every actual final source pixel to a real nearest counted cell. No invented source ID or texture.
 const src=f.sourceCanvas.getContext('2d').getImageData(0,0,320,320).data,owner=new Int32Array(320*320).fill(-1),rects=Array.from({length:S.length},()=>[320,320,-1,-1]),bins=new Map();
 for(let i=0;i<S.length;i++){let c=S[i];bins.set(Math.round(c.sourceX/5)+':'+Math.round(c.sourceY/3.75),i)}
 let supported=0;
 for(let y=0;y<320;y++)for(let x=0;x<320;x++){
  let p=y*320+x;if(!src[p*4+3])continue;supported++;let bx=Math.round(x/5),by=Math.round(y/3.75),best=-1,d=Infinity;
  for(let k=-2;k<=2;k++)for(let j=-2;j<=2;j++){let n=bins.get((bx+j)+':'+(by+k));if(n===undefined)continue;let c=S[n],v=(x-c.sourceX)**2+(y-c.sourceY)**2;if(v<d){d=v;best=n}}
  if(best<0){for(let i=0;i<S.length;i++){let c=S[i],v=(x-c.sourceX)**2+(y-c.sourceY)**2;if(v<d){d=v;best=i}}}
  owner[p]=best;const b=rects[best];b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y);
 }
 const tile=Math.max(...rects.map(b=>Math.max(b[2]-b[0]+1,b[3]-b[1]+1)),1),columns=Math.min(96,Math.ceil(Math.sqrt(S.length))),rows=Math.ceil(S.length/columns),patch=make(columns*tile,rows*tile),pg=patch.getContext('2d'),data=pg.createImageData(patch.width,patch.height);
 for(let y=0;y<320;y++)for(let x=0;x<320;x++){let p=y*320+x,i=owner[p];if(i<0)continue;let b=rects[i],u=(i%columns)*tile+x-b[0],v=Math.floor(i/columns)*tile+y-b[1];for(let k=0;k<4;k++)data.data[(v*patch.width+u)*4+k]=src[p*4+k];}
 pg.putImageData(data,0,0);
 let partitionExact=true;for(let y=0;y<320;y++)for(let x=0;x<320;x++){let p=y*320+x,i=owner[p];if(i<0)continue;let b=rects[i],u=(i%columns)*tile+x-b[0],v=Math.floor(i/columns)*tile+y-b[1];for(let k=0;k<4;k++)if(data.data[(v*patch.width+u)*4+k]!==src[p*4+k])partitionExact=false;}
 if(!partitionExact)throw Error('Source chart partition mismatch');
 // One-to-one assignment by exact nearest source center, balanced target sampling order.
 const mapping=new Int32Array(S.length).fill(-1),used=new Uint8Array(S.length);
 const order=T.map((_,i)=>i).sort((a,b)=>Math.abs(T[a].x-width/2)-Math.abs(T[b].x-width/2)||T[a].y-T[b].y||a-b);
 for(const j of order){const target=T[j];let best=-1,d=Infinity;for(let i=0;i<S.length;i++){if(used[i]||rects[i][2]<rects[i][0])continue;let c=S[i],v=(c.x-target.x)**2+(c.y-target.y)**2;if(v<d){d=v;best=i}}if(best<0)throw Error('No source cell');used[best]=1;mapping[best]=j;}
 const endpoint=make(width,height),eg=endpoint.getContext('2d');
 const targetTile=(ctx,c,x,y,scale=1)=>{let w=J.tileWidth*scale;ctx.drawImage(J.canvas,1+c.variant*J.stride,1+c.role*J.stride,J.tileWidth,J.tileWidth,x+(Number.isFinite(c.left)?c.left-c.x:-target.pitch)*scale,y+(Number.isFinite(c.top)?c.top-c.y:-target.pitch)*scale,w,w)};
 // Match canonical reverse course draw order from the actual numeral chart.
 for(const c of T.slice().sort((a,b)=>b.y-a.y||b.x-a.x))targetTile(eg,c,c.x,c.y);
 function render(t){
  if(!Number.isFinite(t))throw Error('invalid midnight time');
  if(t<0)return {...ball.render(t+60,width,height),stage:'countdown'};
  if(t===0)return {canvas:f.canvas,stage:'ball',matched:T.length,sourceCells:S.length};
  if(t>=3)return {canvas:endpoint,stage:'year',matched:T.length,sourceCells:S.length,yearCells:T.length};
  g.clearRect(0,0,width,height);const p=ease(t/3),burst=Math.sin(Math.PI*clamp(t/1.7))*Math.min(width,height)*.17,skin=ease((t-.65)/1.60);
  for(let i=S.length-1;i>=0;i--){
   const s=S[i],j=mapping[i],c=j>=0?T[j]:null,b=rects[i];if(b[2]<b[0])continue;
   let dx=s.x-f.center[0],dy=s.y-f.center[1],len=Math.max(1,Math.hypot(dx,dy)),ux=dx/len,uy=dy/len;
   if(len<2){let a=i*2.399963;ux=Math.cos(a);uy=Math.sin(a);}
   const scatter=burst*(.65+.35*Math.sin(i*17.13)**2),q=c?ease((t-.18)/1.72):ease(t/2.8);
   let x=c?s.x+(c.x-s.x)*q+ux*scatter*(1-q):s.x+ux*(scatter+q*Math.min(width,height)*.25),y=c?s.y+(c.y-s.y)*q+uy*scatter*(1-q):s.y+uy*(scatter+q*Math.min(width,height)*.25);
   const pitch=c?s.pitch+(target.pitch-s.pitch)*p:s.pitch*(1-.6*q),scale=pitch/5;
   x=Math.max(pitch,Math.min(width-pitch,x));y=Math.max(pitch,Math.min(height-pitch,y));
   const alpha=c?1:1-ease((t-.65)/2.1);if(alpha<=0)continue;
   const sw=b[2]-b[0]+1,sh=b[3]-b[1]+1;
   g.globalAlpha=alpha*(c?1-skin:1);
   if(g.globalAlpha>0)g.drawImage(patch,(i%columns)*tile,Math.floor(i/columns)*tile,sw,sh,x+(b[0]-s.sourceX)*scale,y+(b[1]-s.sourceY)*scale,sw*scale,sh*scale);
   if(c&&skin>0){g.globalAlpha=skin;targetTile(g,c,x,y,pitch/target.pitch);}
  }
  g.globalAlpha=1;
  return {canvas:out,stage:'explosion',matched:T.length,sourceCells:S.length,yearCells:T.length,phase:p};
 }
 function dissolve(progress){
 const p=clamp(progress);if(p===0)return {canvas:endpoint,stage:'year',remaining:T.length,moved:0};g.clearRect(0,0,width,height);if(p===1)return {canvas:out,stage:'dissolved',remaining:0,moved:T.length};
 const minY=Math.min(...T.map(c=>c.y)),maxY=Math.max(...T.map(c=>c.y)),minX=Math.min(...T.map(c=>c.x)),maxX=Math.max(...T.map(c=>c.x));let remaining=0,moved=0;
 // The actual glyph cells release in a connected lower-to-upper course wave, then flow outward and down.
 for(const c of T.slice().sort((a,b)=>b.y-a.y||b.x-a.x)){
  const u=(c.x-minX)/Math.max(1,maxX-minX),v=(c.y-minY)/Math.max(1,maxY-minY),wave=.07+.57*(1-v)+.09*Math.sin(u*Math.PI*4)**2,start=Math.min(.79,wave),q=ease(clamp((p-start)/(1-start))),drift=q*q,fade=1-ease((q-.70)/.30);
  if(fade<=0)continue;const left=c.x-width/2,group=Math.floor((c.x-minX)/(target.pitch*4)),dx=left*.48*drift+Math.sin(group*.91)*target.pitch*5*drift,dy=height*(.24*drift+.06*q),scale=1-.38*ease((q-.5)/.5);
  const x=c.x+dx,y=c.y+dy,r=q>.6?(group%4===0?4:3):c.role;g.globalAlpha=fade;targetTile(g,r===c.role?c:{...c,role:r},x,y,scale);remaining++;if(q>.005)moved++;
 }
 g.globalAlpha=1;return {canvas:out,stage:'dispersal',remaining,moved};
 }
 return {render,dissolve,endpoint,mapping,receipt:{sourceCells:S.length,targetCells:T.length,assigned:T.length,unused:S.length-T.length,supportedPixels:supported,partitionExact,sourceRoleCount:f.cells.reduce((a,c)=>(a[c.role]=(a[c.role]||0)+1,a),{}),targetPitch:target.pitch,sourcePitch:f.pitch}};
}
