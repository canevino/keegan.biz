import {makeJerseyAtlas,jerseyGrid} from './jersey-atlas.js';
import {createPatterns} from './misc/stitch-patterns.js';
export const W=640,H=640,P=6;
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const lum=c=>.2126*c[0]+.7152*c[1]+.0722*c[2];
const cost=(a,b)=>{const d=a.map((x,i)=>x-b[i]);return .75*d[0]**2+1.1*d[1]**2+.65*d[2]**2+1.4*lum(d)**2};
const hex=a=>a.map(x=>Math.round(x).toString(16).padStart(2,'0')).join('');
const rgb=s=>[0,2,4].map(i=>parseInt(s.slice(i,i+2),16));
function sourcePalette(raw,count=6){
 const pts=[];
 for(let i=0;i<raw.length;i+=4)if(raw[i+3]>=200)pts.push([raw[i],raw[i+1],raw[i+2]]);
 pts.sort((a,b)=>lum(a)-lum(b));
 let means=Array.from({length:count},(_,i)=>pts[Math.floor((i+.5)*pts.length/count)]);
 for(let p=0;p<6;p++){let sums=means.map(()=>[0,0,0,0]);for(const c of pts){let k=means.map(m=>cost(m,c));let j=k.indexOf(Math.min(...k));sums[j][0]+=c[0];sums[j][1]+=c[1];sums[j][2]+=c[2];sums[j][3]++}means=means.map((v,j)=>sums[j][3]?sums[j].slice(0,3).map(x=>x/sums[j][3]):v)}
 const used=new Set(),out=[];
 for(const c of means.sort((a,b)=>lum(a)-lum(b))){let best=null,d=Infinity;for(const p of pts){const h=hex(p);if(used.has(h))continue;const q=cost(c,p);if(q<d){d=q;best=h}}if(!best)throw Error('not enough measured source yarns');used.add(best);out.push(best)}
 return out;
}
function nearest(c,p){let b=Infinity,k=0;for(let i=0;i<p.length;i++){let d=cost(c,p[i]);if(d<b){k=i;b=d}}return k}
export function features(t){
 // Synthetic diagnostic control signal only, no audio or composition.
 // Four slowly varying phrases with quiet gaps, sparse accents.
 const z=((t%32)+32)%32,energy=z<8?.10+.10*Math.sin(z*Math.PI/8):z<16?.10+.68*Math.sin((z-8)*Math.PI/8):z<22?.10+.38*Math.sin((z-16)*Math.PI/6):.10+.06*Math.sin((z-22)*Math.PI/10);
 return {energy,phase:(t%0.65)/.65,phrase:z<8?'quiet':z<16?'rise':z<22?'hold':'rest'};
}
// Chart topology is the original Botany raster; role 3 is woody growth, role 1 foliage.
// Reveal whole stitches along 8-connected paths from each real component's lowest woody cell.
// No alpha tween, no guessed bridge or invented cell; branch junctions must be revealed first.
export function plantRevealOrder(chart){
 const {width:w,height:h,data}=chart,n=w*h;
 if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||!data||data.length!==n)throw Error('invalid plant chart');
 const order=new Float64Array(n);order.fill(Infinity);const seen=new Uint8Array(n);
 const occupied=i=>data[i]>0,neighbors=(i,fn)=>{const x=i%w,y=Math.floor(i/w);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if((dx||dy)&&x+dx>=0&&x+dx<w&&y+dy>=0&&y+dy<h){const k=i+dx+dy*w;if(occupied(k))fn(k,dx&&dy?Math.SQRT2:1);}}};
 for(let i=0;i<n;i++)if(occupied(i)&&!seen[i]){
  const component=[i];seen[i]=1;
  for(let p=0;p<component.length;p++)neighbors(component[p],k=>{if(!seen[k]){seen[k]=1;component.push(k)}});
  let roots=component.filter(k=>data[k]===3);if(!roots.length)roots=component;
  const root=roots.reduce((a,b)=>Math.floor(b/w)>Math.floor(a/w)||(Math.floor(b/w)===Math.floor(a/w)&&b<a)?b:a);
  // Dijkstra over real chart cells. Prefer the known woody role, but permit real overlapping leaf cells.
  const pending=new Set(component);order[root]=0;
  while(pending.size){let k=-1,best=Infinity;for(const p of pending)if(order[p]<best){best=order[p];k=p}if(k<0)throw Error('disconnected plant component');
   pending.delete(k);neighbors(k,(j,d)=>{if(pending.has(j))order[j]=Math.min(order[j],best+d*(data[j]===3?1:2.3))});
  }
  const end=Math.max(1,...component.map(k=>order[k]));for(const k of component)order[k]/=end;
 }
 return order;
}
export function plantRevealPhase(t){const z=((t%32)+32)%32;const smooth=u=>u*u*(3-2*u);return z<14?smooth(z/14):z<24?1:smooth((32-z)/8)}

export function createStudy(image,chart,factory){
 const make=()=>{const c=factory();c.width=W;c.height=H;return c};
 const source=make(),g=source.getContext('2d');
 // 320x320 independently rendered transparent fixed frame. 2x exactly, no perspective or invented pixels.
 g.imageSmoothingEnabled=false;g.drawImage(image,0,0,W,H);
 const raw=g.getImageData(0,0,W,H).data,palette=sourcePalette(raw),colors=palette.map(rgb);
 const richPalette=[palette[0],palette[2],palette[3],palette[5],'1e0e3f','f8ed43'],richColors=richPalette.slice(0,4).map(rgb),patterns=createPatterns(()=>false),richAtlas=makeJerseyAtlas(P,richPalette,factory);
 const atlas=makeJerseyAtlas(P,palette,factory),grid=jerseyGrid(W,H,P),{nx,ny,rows,cols,placement}=grid;
 const cells=[];
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){
  const k=(y*nx+x)*4,px=Math.round(W/2+P*(x-cols)),py=Math.round(H/2+.75*P*(y-rows));
  let r=0,g=0,b=0,a=0;
  for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){let u=px+i,v=py+j;if(u<0||u>=W||v<0||v>=H)continue;let p=(v*W+u)*4,w=raw[p+3];a+=w;r+=raw[p]*w;g+=raw[p+1]*w;b+=raw[p+2]*w}
  if(a>0)cells.push({x,y,k,px,py,c:[r/a,g/a,b/a]});
 }
 const cloth=make(),frame=make(),out=make(),originalMask=make();const mg=originalMask.getContext('2d');mg.drawImage(source,0,0);
 const rr=cloth.getContext('2d'),ff=frame.getContext('2d'),gg=out.getContext('2d');
 const tile=(c,role,variant,x,y,a=atlas)=>c.drawImage(a.canvas,1+variant*a.stride,1+role*a.stride,a.tileWidth,a.tileWidth,x,y,a.tileWidth,a.tileWidth);
 const ground=make(),groundContext=ground.getContext('2d');groundContext.fillStyle='#'+richPalette[4];groundContext.fillRect(0,0,W,H);for(let k=placement.length-4;k>=0;k-=4)tile(groundContext,4,placement[k+2],placement[k],placement[k+1],richAtlas);
 const plantOrder=plantRevealOrder(chart);
 const plantSafe=new Uint8Array(chart.width*chart.height);for(let j=0;j<chart.height;j++)for(let i=0;i<chart.width;i++){const x=Math.round((W-chart.width*P)/2+i*P),y=Math.round((H-chart.height*.75*P)/2+j*.75*P);let touches=false;for(let yy=Math.max(0,y);yy<Math.min(H,y+2*P);yy++)for(let xx=Math.max(0,x);xx<Math.min(W,x+2*P);xx++)if(raw[(yy*W+xx)*4+3])touches=true;plantSafe[j*chart.width+i]=touches?0:1;}
 function render(t,mode='portrait'){
  const f=features(t);rr.clearRect(0,0,W,H);ff.clearRect(0,0,W,H);gg.clearRect(0,0,W,H);
  if(mode==='source'){gg.drawImage(source,0,0);return {canvas:out,roles:[],f};}
  let roles=new Set(),botanicalCells=0,fieldCells=0;const rich=mode==='tapestry',activePalette=rich?richPalette:palette,activeColors=rich?richColors:colors,activeAtlas=rich?richAtlas:atlas;
  // A real visible loop grid, fixed source coverage. No final-composite color reads.
  // Gentle variation changes contrast through a slowly moving, spatially coherent yarn field.
  for(const c of cells){
   const wave=Math.sin(c.px*.021+c.py*.012-t*.69)*f.energy*8;
   const role=nearest(c.c.map(v=>clamp(v+wave,0,255)),activeColors);roles.add(role);
   rr.fillStyle='#'+activePalette[role];rr.fillRect(c.px-3,c.py-3,7,6);
   c.role=role;
  }
  for(let i=cells.length-1;i>=0;i--){const c=cells[i];tile(rr,c.role,placement[c.k+2],placement[c.k],placement[c.k+1],activeAtlas);}
  // exact per-pixel source alpha, including holes and soft boundary; filling yarn gaps must not erase source coverage.
  const im=rr.getImageData(0,0,W,H);for(let i=0;i<raw.length;i+=4){im.data[i+3]=raw[i+3];if(raw[i+3]===0){im.data[i]=im.data[i+1]=im.data[i+2]=0}}
  rr.putImageData(im,0,0);
  if(rich){
   // Indigo woven ground + carefully separated outer pattern bands; inner medallion reserved for source and ivy.
   const stage=t%32,flow=Math.sin(stage*Math.PI/16)*3,crest=Math.sin(stage*Math.PI/16),blend=(1-Math.cos(stage*Math.PI/16))/2;
   ff.drawImage(ground,0,0);
   const draw=[];
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const k=(j*nx+i)*4,x=i-cols,y=j-rows;const u=Math.abs(x)/(cols-1),v=Math.abs(y)/(rows-1);
    if(u>1.01||v>1.01)continue;
    const inner=Math.pow(u/.78,2)+Math.pow(v/.81,2)<1;
    let role=4;
    if(!inner){
      const outer=u>.91||v>.91,band=u>.81||v>.81;
      const px=Math.abs(x)>Math.abs(y)*.77?y:x,py=Math.abs(x)>Math.abs(y)*.77?x:y;
      const ix=Math.round(px+flow),iy=py;
      if(outer){const n=patterns['chain band'](ix,iy,0);role=n===1?5:n>=2?2:4}
      else if(band)role=patterns['fair isle yoke'](ix,iy)?(v>.84?5:2):4;
      else {
       const a=patterns['split checks'](x+Math.round(flow),y),b=patterns['diagonal blooms'](x,y+Math.round(flow));
       const threshold=.5+.32*Math.sin(x*.12+y*.13+stage*.19);
       const n=blend>threshold?b:a;
       role=n===1?2:n===2||n===3?5:4;
      }
    }else if(Math.abs(Math.pow(u/.78,2)+Math.pow(v/.81,2)-.91)<.035)role=2;
    if(role!==4)draw.push([role,placement[k+2],placement[k],placement[k+1]]);fieldCells++;
   }
   for(let i=draw.length-1;i>=0;i--)tile(ff,...draw[i],richAtlas);
  }
  if(mode==='botany'||mode==='tapestry'){
   // Independent canonical plant chart, not source content. No overlap with scan footprint.
   const growth=plantRevealPhase(t);
   for(let j=0;j<chart.height;j++)for(let i=0;i<chart.width;i++){
    const role=chart.data[j*chart.width+i];if(!role||plantOrder[j*chart.width+i]>growth)continue;
    const x=Math.round((W-chart.width*P)/2+i*P),y=Math.round((H-chart.height*.75*P)/2+j*.75*P);
    if(mode==='tapestry'&&!plantSafe[j*chart.width+i])continue;
    const k=rich?[0,5,3,2][role]:[0,4,5,2][role]||3;tile(ff,k,(i*19+j*7)%6,x,y,activeAtlas);botanicalCells++;
   }
   if(rich){const im=ff.getImageData(0,0,W,H);for(let i=0;i<raw.length;i+=4)if(raw[i+3]){im.data[i+3]=0;im.data[i]=im.data[i+1]=im.data[i+2]=0}ff.putImageData(im,0,0)}
   gg.drawImage(frame,0,0);
  }
  if(mode!=='botany')gg.drawImage(cloth,0,0);
  return {canvas:out,scan:cloth,botany:frame,palette:activePalette,roles:[...roles],botanicalCells,fieldCells,f};
 }
 return {render,raw,palette,richPalette,source};
}
