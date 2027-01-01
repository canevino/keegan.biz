import {studyProgress} from '../engine/composition.js?v=device1';
import {createStudySky} from './study-sky.mjs?v=score2';
const softCell=(amount,rank,width)=>{const lo=Math.max(0,rank-width/2),hi=Math.min(1,rank+width/2);return Math.max(0,Math.min(1,(amount-lo)/(hi-lo)))**2*(3-2*Math.max(0,Math.min(1,(amount-lo)/(hi-lo))));};
import {createSourceHandoff} from './source-handoff.mjs?v=score2';
// A frame is sampled only after the source renderer presented successfully.
import {motifRole} from '../../misc/stitch-watch.js';
const factory=()=>document.createElement('canvas');
export async function garden({waitForMedia=false,prepare=false}={}){
 const [{createStudy},{makeJerseyAtlas,jerseyGrid},{createGarden,prepareGarden,fitViewport},{createBotanyEngine},{parseBotanicalGeometry,chartFromGeometry},{createPatterns},{loadWatchFrames,frameAt,centralSymbolRole}]=await Promise.all([
 import('../stitch-study/render.mjs'),import('../stitch-study/jersey-atlas.js'),import('./garden.mjs?v=solstice36'),import('../../misc/botany-engine.js'),import('../../misc/stitch-botany-chart.js'),import('../../misc/stitch-patterns.js'),import('../../misc/stitch-watch.js')]);
 const image=new Image();image.src='/splat/stitch-study/source/old-j-raw.png';
 const chart=await (await fetch('/splat/stitch-study/source/chart.json')).json();await image.decode();
 const gardenFactory=()=>{const c=factory();c.getContext('2d',{willReadFrequently:true});return c;};const old=createStudy(image,chart,gardenFactory),deps={createBotanyEngine,parseBotanicalGeometry,chartFromGeometry,createPatterns,frameAt,centralSymbolRole,makeJerseyAtlas,jerseyGrid,media:null};
 const ready=loadWatchFrames().then(m=>deps.media=m).catch(()=>{});if(waitForMedia)await ready;
 let design,wanted=null,job=null;
 const same=(a,W,H)=>a?.W===W&&a.H===H;
 function request(W,H){
  if(same(design,W,H)&&!job)return Promise.resolve(design);
  wanted={W,H};
  if(!job)job=(async()=>{let next;while(wanted){const aim=wanted;wanted=null;
    next=await prepareGarden(old,aim.W,aim.H,gardenFactory,deps,{seed:41});
    if(wanted&&same(wanted,aim.W,aim.H))wanted=null;
    if(!wanted)design=next;
   }return design;})().finally(()=>job=null);
  return job;
 }
 const [initialW,initialH]=fitViewport(innerWidth,innerHeight);if(prepare)await request(initialW,initialH);
 const draw=(t,w,h,source,plan)=>{
  const [W,H]=fitViewport(w,h);
  if(!same(design,W,H)){if(prepare){request(W,H).catch(()=>{});return null}design=createGarden(old,W,H,gardenFactory,deps,{seed:41});}
  draw.preparation=design.preparation??null;
  const frame=design.render(t,plan);draw.witness=frame.bridgeMask;draw.pattern=frame.field;draw.palette=frame.palette;return frame.canvas
 };Object.defineProperty(draw,'prepared',{get:()=>design?.preparation??null});return draw
}

// Reuse source-measured counted material only for a room/Ball bridge. The
// existing local Jersey and ordinary stand-alone knit palette stay untouched.
// Six actual source color representatives, including the deepest captured role.
const yarnLuma=c=>.2126*c[0]+.7152*c[1]+.0722*c[2];
const yarnCost=(a,b)=>{const r=a[0]-b[0],g=a[1]-b[1],q=a[2]-b[2],l=.2126*r+.7152*g+.0722*q;return .75*r*r+1.1*g*g+.65*q*q+1.4*l*l;};
const yarnHex=c=>c.map(x=>Math.round(x).toString(16).padStart(2,'0')).join('');
const yarnRGB=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16));
export function bridgeSourceYarns(bytes){
 if(!(bytes instanceof Uint8ClampedArray)||bytes.length%4||bytes.length<64)return null;
 const map=new Map();let support=0;
 for(let i=0;i<bytes.length;i+=4){if(bytes[i+3]<128)continue;const rgb=[bytes[i],bytes[i+1],bytes[i+2]],key=(rgb[0]>>4)*256+(rgb[1]>>4)*16+(rgb[2]>>4);let b=map.get(key);if(!b)map.set(key,b={n:0,sum:[0,0,0],sample:rgb});b.n++;for(let j=0;j<3;j++)b.sum[j]+=rgb[j];support++;}
 if(support<16||map.size<4)return null;
 const points=[...map.values()].map(b=>({rgb:b.sum.map(x=>x/b.n),sample:b.sample,n:b.n})).sort((a,b)=>yarnLuma(a.rgb)-yarnLuma(b.rgb)||yarnHex(a.sample).localeCompare(yarnHex(b.sample)));
 const count=Math.min(6,points.length),minSupport=Math.max(1,Math.floor(support*.001)),dark=points.find(p=>p.n>=minSupport)||points[0],means=[dark.rgb];
 // Distance plus bounded population chooses real blue seams as well as the
 // large neutral panels; a dark background cannot consume every role.
 while(means.length<count){let selected=null,best=-1;for(const p of points){const gap=Math.min(...means.map(m=>yarnCost(p.rgb,m))),score=gap*Math.sqrt(Math.min(36,p.n));if(score>best){best=score;selected=p;}}if(!selected||best<=0)break;means.push(selected.rgb);}
 if(means.length<4)return null;
 for(let pass=0;pass<6;pass++){const sums=means.map(()=>[0,0,0,0]);for(const p of points){let k=0,best=Infinity;for(let j=0;j<means.length;j++){const d=yarnCost(p.rgb,means[j]);if(d<best){k=j;best=d;}}const w=Math.sqrt(p.n);for(let j=0;j<3;j++)sums[k][j]+=p.rgb[j]*w;sums[k][3]+=w;}for(let k=1;k<means.length;k++)if(sums[k][3]>0)means[k]=sums[k].slice(0,3).map(x=>x/sums[k][3]);}
 // Snap each representative to an actual sampled source cell, not a guessed
 // palette. Resolve any duplicate role without introducing a new color.
 const out=[];for(const m of means.sort((a,b)=>yarnLuma(a)-yarnLuma(b))){let best=null,v=Infinity;for(const p of points){const h=yarnHex(p.sample);if(out.includes(h))continue;const d=yarnCost(p.sample,m);if(d<v){v=d;best=h;}}if(best)out.push(best);}
 return out.length>=4&&out.length<=6?Object.freeze(out):null;
}
// Expand from the seams late enough that the panels remain readable
// through the first half of the exchange, especially on a narrow canvas.
export const ballZoom=(u,w,h)=>1+Math.min(1.15,.52*w/h)*u*u;
export async function knit(){
 const {makeJerseyAtlas,jerseyGrid}=await import('../stitch-study/jersey-atlas.js');
 const colors=['181333','402041','993839','eb7541','ffc958','ffedbd','629b86'],P=6,A=makeJerseyAtlas(P,colors);
 const mix=factory(),q=mix.getContext('2d',{willReadFrequently:true}),out=factory(),g=out.getContext('2d');
 let previousW,previousH,measuredOwner=null,measuredAtlas=null,measuredPalette=null,measuredRGB=null;
 const {createPatterns}=await import('../../misc/stitch-patterns.js');
 const patterns=createPatterns(()=>false),border=factory();
 const draw=(t,w,h,source,plan,acceptSample)=>{
  const ball=plan.bridge==='object-knit',s=Math.min(1,(ball?850:730)/Math.max(w,h)),bw=Math.max(1,Math.round(w*s)),bh=Math.max(1,Math.round(h*s)),grid=ball?jerseyGrid(bw,bh,P):null,W=ball?grid.nx:Math.ceil(w*s/P),H=ball?grid.ny:Math.ceil(h*s/(P*.75)),ow=ball?bw:W*P,oh=ball?bh:Math.floor(H*P*.75);
  if(mix.width!==W||mix.height!==H||out.width!==ow||out.height!==oh){mix.width=W;mix.height=H;out.width=ow;out.height=oh}
  if(W!==previousW||H!==previousH){
   previousW=W;previousH=H;border.width=out.width;border.height=out.height;
   const bc=border.getContext('2d');
   for(let j=H-1;j>=0;j--)for(let i=W-1;i>=0;i--){
    const a=Math.min(i,W-1-i),b=Math.min(j,H-1-j),d=Math.min(a,b);
    if(d>5)continue;
    const along=a<b?j:i;
    const role=d===0||d===5?4:patterns['fair isle yoke'](along,d,0)?6:1;
    bc.drawImage(A.canvas,1+((i*7+j*3)%6)*A.stride,1+role*A.stride,A.tileWidth,A.tileWidth,i*P-P/2,j*P*.75-P/2,A.tileWidth,A.tileWidth)
   }
  }
  q.clearRect(0,0,W,H);
  const evolving=plan.bridge==='object-knit'&&Number.isFinite(plan.sourceReknit)?Math.max(0,Math.min(1,plan.sourceReknit)):0;
  const zoom=ballZoom(evolving,ow,oh);
  if(ball){const sw=out.width/P*zoom,sh=out.height/(P*.75)*zoom;q.drawImage(source,grid.cols+.5-sw/2,grid.rows+.5-sh/2,sw,sh)}else q.drawImage(source,(1-zoom)*W/2,(1-zoom)*H/2,W*zoom,H*zoom);
  const a=q.getImageData(0,0,W,H).data;
  const chosen=typeof plan.sourcePattern==='string'&&typeof patterns[plan.sourcePattern]==='function'?patterns[plan.sourcePattern]:patterns.tartan;
  const bridged=['room-knit','object-knit'].includes(plan.bridge),owner=plan.bridgePaletteOwner??plan.id;
  if(bridged&&owner!==measuredOwner){measuredOwner=owner;measuredPalette=null;measuredAtlas=null;measuredRGB=null;}
  if(bridged&&!measuredAtlas){const pal=bridgeSourceYarns(a);if(!pal)return source;measuredPalette=pal;measuredRGB=pal.map(yarnRGB);measuredAtlas=makeJerseyAtlas(P,pal);}
  const atlas=bridged?measuredAtlas:A;
  let bg=bridged?measuredPalette[0]:'181333';
  if(ball&&evolving>0&&typeof plan.sourceGround==='string'&&/^[0-9a-f]{6}$/i.test(plan.sourceGround)){const src=yarnRGB(bg),dst=yarnRGB(plan.sourceGround);bg=yarnHex(src.map((v,i)=>v+(dst[i]-v)*Math.min(1,evolving*1.9)));}
  g.fillStyle='#'+bg;g.fillRect(0,0,out.width,out.height);
  for(let j=H-1;j>=0;j--)for(let i=W-1;i>=0;i--){
   const k=(j*W+i)*4,L=(a[k]*.32+a[k+1]*.56+a[k+2]*.12)/255;
   let role=Math.min(5,Math.floor(.32+L*(6+.7*(plan.pressure||0))));
   if(bridged){const rgb=[a[k],a[k+1],a[k+2]];let best=Infinity;for(let n=0;n<measuredRGB.length;n++){const d=yarnCost(rgb,measuredRGB[n]);if(d<best){best=d;role=n;}}}
   if(role===0)continue;
   // Keep the Ball's colour roles and gauge, but weave an authentic recurring
   // pattern into its existing panels as it expands. The local pattern phase
   // is part of the source knit, never a faded overlay.
   if(evolving>0&&bridged){const x=i-(grid?.cols??Math.floor(W/2)),y=j-(grid?.rows??Math.floor(H/2)),v=chosen(x,y,t*.03),along=.5+.5*Math.sin(x*.11+y*.06),rank=.19+.42*(1-Math.min(1,L*1.6))+.19*along;
    if(evolving>rank&&v){const n=measuredRGB.length;role=v===1?Math.max(1,role-1):v===2?Math.min(n-1,role+1):Math.max(1,(role+Math.ceil(n/2))%n);}
   }
   const kk=(j*W+i)*4,variant=ball?grid.placement[kk+2]:(i*7+j*3)%6,left=ball?grid.placement[kk]:i*P-P/2,top=ball?grid.placement[kk+1]:j*P*.75-P/2;
   g.drawImage(atlas.canvas,1+variant*atlas.stride,1+role*atlas.stride,atlas.tileWidth,atlas.tileWidth,left,top,atlas.tileWidth,atlas.tileWidth)
  }
  if(!plan.bridge){g.globalAlpha=.65+.35*(plan.thread||0);g.drawImage(border,0,0);g.globalAlpha=1;}
  draw.yarns=bridged?measuredPalette:null;
  // Pass only the freshly sampled current Ball to this synchronous caller.
  if(ball&&typeof acceptSample==='function')acceptSample({source,width:ow,height:oh,zoom,grid,data:a});
  return out
 };return draw
}
// The garden comes from an actual counted scan, not an unrelated full-frame
// overlay. Its cells take over in a stable source-tone/field order, then the
// same musical lease returns to the CURRENT scan knit before releasing.
export function bridgePhases(u,duration=38){const clamp=x=>Math.max(0,Math.min(1,x)),s=x=>{x=clamp(x);return x*x*(3-2*x)},length=Number.isFinite(duration)&&duration>0?duration:38;return {knit:s(u/.20)*s((1-u)/.17),field:s((u-.17)/.29)*s((.86-u)/.25),time:clamp(u)*length}}
export async function gardenBridge(){
 const [gardenDraw,knitDraw]=await Promise.all([garden({waitForMedia:true,prepare:true}),knit()]);
 const out=factory(),g=out.getContext('2d',{willReadFrequently:true}),sample=factory(),s=sample.getContext('2d',{willReadFrequently:true}),plate=factory(),p=plate.getContext('2d',{willReadFrequently:true});
 const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)}, bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
 const {jerseyGrid}=await import('../stitch-study/jersey-atlas.js'),authored=(await import('../../misc/stitch-patterns.js')).createPatterns(()=>false),ballFields=['tartan','herringbone','fair isle','braid rows','rosette'].filter(k=>typeof authored[k]==='function');
 if(!ballFields.length)throw Error('No authored source-reknit pattern');
 const ballPattern=plan=>ballFields[Math.abs((plan.gardenSeed??0)|0)%ballFields.length];
 const sampleBall=(source,W,H,zoom=1)=>{const grid=jerseyGrid(W,H,6),cols=grid.nx,rows=grid.ny,sw=W/6*zoom,sh=H/4.5*zoom;sample.width=cols;sample.height=rows;s.drawImage(source,grid.cols+.5-sw/2,grid.rows+.5-sh/2,sw,sh);return {...grid,cols,rows,centerX:grid.cols,centerY:grid.rows,data:s.getImageData(0,0,cols,rows).data};};
 const cellBall=(W,H,x,y,grid)=>{const u=x-grid.centerX,v=y-grid.centerY,x0=Math.round(W/2+6*(u-.5)),x1=Math.round(W/2+6*(u+.5)),y0=Math.round(H/2+4.5*(v-.5)),y1=Math.round(H/2+4.5*(v+.5));g.rect(x0,y0,x1-x0,y1-y0)};
 const bridge=(t,w,h,source,plan)=>{
  if(!['room-knit','object-knit'].includes(plan.bridge))throw Error('Missing presented scan knit bridge');
  const u=clamp(plan.materialProgress||0),phase=bridgePhases(u,plan.materialDuration??plan.gardenDwell??plan.length);bridge.gardenTime=null;
  if(phase.knit<=.001)return source;
  // At full tapestry ownership, no source knit render or readback is needed.
  let field=null;
  if(phase.field>.001){
   const local=64*(plan.gardenCycle||0)+phase.time;
   field=gardenDraw(local,w,h,source,{...plan,bridgeMotif:phase.field<.999,bridgeChapter:true,bridgeProgress:u});
   if(!field)return knitDraw(t,w,h,source,plan);
   bridge.gardenTime=local;
   if(phase.field>=.999&&phase.knit>=.999)return field;
  }
  const ball=plan.bridge==='object-knit',pattern=ball&&(field&&authored[gardenDraw.pattern]?gardenDraw.pattern:ballPattern(plan));
  let currentSample=null;
  const scan=knitDraw(t,w,h,source,ball?{...plan,sourcePattern:pattern,sourceReknit:phase.field,sourceGround:field?gardenDraw.palette?.[4]:null}:plan,ball?sample=>{currentSample=sample}:undefined);
  if(phase.field<=.001&&phase.knit>=.999)return scan;
  const W=scan.width,H=scan.height;
  // Only a sample computed within this call can be reused. Canvas identity
  // alone is insufficient across moving camera frames. If the counted
  // raster or zoom differs, keep the original fresh, centred fallback.
  const currentBallGrid=(zoom=1)=>{
   const r=currentSample,v=r?.grid;
   if(r&&r.source===source&&r.width===W&&r.height===H&&r.zoom===zoom&&v&&r.data.length===v.nx*v.ny*4)
    return {...v,cols:v.nx,rows:v.ny,centerX:v.cols,centerY:v.rows,data:r.data};
   return sampleBall(source,W,H,zoom);
  };
  if(out.width!==W||out.height!==H){out.width=W;out.height=H;plate.width=W;plate.height=H}
  g.clearRect(0,0,W,H);g.globalAlpha=1;
  function paintCells(target,cols,rows,weight,cell){
   const bins=Array.from({length:17},()=>[]);
   for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const level=Math.round(16*clamp(weight(x,y)));if(level)bins[level].push([x,y]);}
   for(let n=1;n<=16;n++)if(bins[n].length){g.save();g.globalAlpha=n/16;g.beginPath();for(const [x,y] of bins[n])cell(x,y);g.clip();g.drawImage(target,0,0,W,H);g.restore();}
  }
  const rect=(x,y)=>{const x0=x*6,x1=Math.min(W,(x+1)*6),y0=Math.round(y*4.5),y1=Math.min(H,Math.round((y+1)*4.5));g.rect(x0,y0,x1-x0,y1-y0)};
  // Counted source material forms by travelling pigment fronts, with a
  // continuous partial loop weight. No popping isolated on/off cells.
  if(phase.knit<.999){
   g.drawImage(source,0,0,W,H);
   const grid=ball?currentBallGrid():null,cols=grid?grid.cols:Math.ceil(W/6),rows=grid?grid.rows:Math.ceil(H/4.5);
   if(!grid){sample.width=cols;sample.height=rows;s.drawImage(source,0,0,cols,rows)}
   const d=grid?grid.data:s.getImageData(0,0,cols,rows).data;
   const luminance=(x,y)=>{const k=(Math.max(0,Math.min(rows-1,y))*cols+Math.max(0,Math.min(cols-1,x)))*4;return (.32*d[k]+.56*d[k+1]+.12*d[k+2])/255};
   paintCells(scan,cols,rows,(x,y)=>{
    const l=luminance(x,y),edge=Math.min(1,2.6*(Math.abs(l-luminance(x+1,y))+Math.abs(l-luminance(x,y+1)))),wave=.5+.5*Math.sin(x*.10+y*.064),rank=.18+.50*(.47*(1-edge)+.32*wave+.21*(1-l));
    return softCell(phase.knit,rank,.54);
   },grid?(x,y)=>cellBall(W,H,x,y,grid):rect);
   if(phase.field<=.001)return out;
  }else g.drawImage(scan,0,0);
  if(phase.field<=.001)return out;
  p.clearRect(0,0,W,H);p.drawImage(field,0,0,W,H);
  if(ball){
   const mask=gardenDraw.witness,zoom=ballZoom(phase.field,W,H),grid=currentBallGrid(zoom),{cols,rows,data:d}=grid,N=cols*rows,from=new Uint8Array(N),to=new Uint8Array(N);
   for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const j=y*cols+x,k=j*4,l=(.32*d[k]+.56*d[k+1]+.12*d[k+2])/255;from[j]=l>.21?1:0;
    if(mask&&mask.nx===cols&&mask.ny===rows)to[j]=mask.data[j];
   }
   // The source Ball's real seams and panel edges are seeds for cloth
   // development. Multi-source Manhattan distance and connected target
   // motif geodesics give complete advancing pattern runs, not screen noise.
   const adjacent=(i,fn)=>{const x=i%cols,y=Math.floor(i/cols);if(x>0)fn(i-1);if(x+1<cols)fn(i+1);if(y>0)fn(i-cols);if(y+1<rows)fn(i+cols)};
   const lum=new Float32Array(N);for(let i=0;i<N;i++)lum[i]=(.32*d[i*4]+.56*d[i*4+1]+.12*d[i*4+2])/255;
   const dist=new Int32Array(N).fill(-1),queue=new Int32Array(N);let read=0,write=0;
   for(let i=0;i<N;i++)if(from[i]){let edge=false;adjacent(i,j=>{if(!from[j]||Math.abs(lum[j]-lum[i])>.17)edge=true});if(edge){dist[i]=0;queue[write++]=i;}}
   if(!write){const i=grid.centerY*cols+grid.centerX;dist[i]=0;queue[write++]=i;}
   while(read<write){const i=queue[read++];adjacent(i,j=>{if(dist[j]<0){dist[j]=dist[i]+1;queue[write++]=j}})}
   const edgeScale=Math.max(1,Math.min(cols,rows)*.48),distance=i=>Math.min(1,dist[i]/edgeScale);
   const seen=new Uint8Array(N),along=new Float32Array(N),delay=new Float32Array(N),walk=new Int32Array(N),level=new Int32Array(N).fill(-1);
   for(let i=0;i<N;i++)if(to[i]&&!seen[i]){
    read=0;write=0;queue[write++]=i;seen[i]=1;let seed=i;
    while(read<write){const j=queue[read++];if(dist[j]<dist[seed]||dist[j]===dist[seed]&&j<seed)seed=j;adjacent(j,k=>{if(to[k]&&!seen[k]){seen[k]=1;queue[write++]=k}})}
    let r=0,n=0,m=0;walk[n++]=seed;level[seed]=0;
    while(r<n){const j=walk[r++];m=Math.max(m,level[j]);adjacent(j,k=>{if(to[k]&&level[k]<0){level[k]=level[j]+1;walk[n++]=k}})}
    const start=.06+.35*distance(seed);
    for(let k=0;k<n;k++){const j=walk[k];along[j]=level[j]/Math.max(1,m);delay[j]=start;}
   }
   let chosen=0,shared=0,retained=0;
   paintCells(plate,cols,rows,(x,y)=>{
    const j=y*cols+x,f=from[j],n=to[j];if(f&&n)shared++;
    // First connected motif grows at the source seam, its ground follows.
    // Every stitch passes through a continuous color/weight exchange
    // before ownership changes; the Ball does not suddenly disappear.
    const rank=n?delay[j]+.40*along[j]+(f?.18:0):f?.47+.35*distance(j):.25+.38*distance(j);
    const q=softCell(phase.field,rank,.40);if(q>.5)chosen++;else retained+=f;return q;
   },(x,y)=>cellBall(W,H,x,y,grid));
   out.dataset.reknit=JSON.stringify({chosen,total:N,shared,retained,pattern,zoom,field:phase.field});
   return out;
  }
  const A=g.getImageData(0,0,W,H),B=p.getImageData(0,0,W,H),cols=Math.ceil(W/6),rows=Math.ceil(H/4.5);
  sample.width=cols;sample.height=rows;s.drawImage(source,0,0,cols,rows);
  const d=s.getImageData(0,0,cols,rows).data,mask=gardenDraw.witness,from=new Uint8Array(cols*rows),to=new Uint8Array(cols*rows),weights=new Float32Array(cols*rows);
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const j=y*cols+x,k=j*4;
   from[j]=(.32*d[k]+.56*d[k+1]+.12*d[k+2])/255>.39?1:0;
   if(mask){const i=Math.round((x+.5)*mask.W/cols/mask.P-mask.W/2/mask.P+mask.cols),v=Math.round((y+.5)*mask.H/rows/(mask.P*.75)-mask.H/2/(mask.P*.75)+mask.rows);to[j]=i>=0&&v>=0&&i<mask.nx&&v<mask.ny?mask.data[v*mask.nx+i]:0}
  }
  const role=a=>(x,y)=>x<0||y<0||x>=cols||y>=rows?0:a[y*cols+x],a=role(from),b=role(to);
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const j=y*cols+x,stagger=.07*Math.sin(x*.09+y*.055)+.04*Math.cos(y*.13-x*.047);
   let threshold=.50+stagger;if(mask&&from[j]!==to[j]){let lo=0,hi=1;const target=to[j]?'ink':'ground';for(let k=0;k<6;k++){const m=(lo+hi)/2;if(motifRole(a,b,x,y,m)===target)hi=m;else lo=m;}threshold=.14+.72*(lo+hi)/2+stagger;}
   const lo=Math.max(0,threshold-.28),hi=Math.min(1,threshold+.28);weights[j]=ease((phase.field-lo)/(hi-lo));
  }
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=(y*W+x)*4,q=weights[Math.min(rows-1,Math.floor(y/4.5))*cols+Math.min(cols-1,Math.floor(x/6))];for(let c=0;c<3;c++)A.data[k+c]=Math.round(A.data[k+c]+(B.data[k+c]-A.data[k+c])*q);}
  g.putImageData(A,0,0);return out
 };Object.defineProperty(bridge,'preparation',{get:()=>gardenDraw.prepared});return bridge;
}
const makers={tapestry:gardenBridge,stitch:knit,hand:async()=>{const hand=await (await import('./hand.mjs?v=solstice42')).loadHand();return t=>hand.draw(t)}};
// Both bridge source kinds are admitted by an actual current frame. A room
// epoch is just as important as a Ball slot/pose identity; a fresh source
// cannot resume the same old material lease after loss of ownership.
export function validBridgeSource(plan,source){
 if(plan?.material!=='tapestry'||!source||source.planId!==plan.id||!Number.isSafeInteger(source.epoch)||source.epoch<0||!Number.isSafeInteger(source.seq)||source.seq<0)return false;
 if(plan.bridge==='room-knit')return plan.bridgeSource==='room'&&source.kind==='room';
 return plan.bridge==='object-knit'&&plan.bridgeSource==='ball'&&source.kind==='ball'&&source.group===11&&Number.isSafeInteger(source.slot)&&Number.isSafeInteger(source.poseId);
}
export function sameBridgeSource(plan,old,next){
 return validBridgeSource(plan,next)&&!!old&&['kind','group','slot','poseId','epoch','planId'].every(k=>next[k]===old[k])&&next.seq>=old.seq;
}
export function createMaterials(){
 const layer=factory(),g=layer.getContext('2d'),loaded=new Map(),handoff=createSourceHandoff(),sky=createStudySky(factory);
 let coverage=0;
 layer.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none';
 document.getElementById('stage').append(layer);
 const failed=new WeakSet();let ticket=0,active=null,age=-1,previous=null,objects=[],model=null,currentDraw=null,admitAge=null,bridgeStamp=null,baseOpacity=0,bridgeSerial=0;
 // Metadata only. A missing optional catalogue must leave the three local scenes intact.
 import('./objects.mjs?v=solstice42').then(m=>{if(Array.isArray(m.objectNames)){objects=m.objectNames;model=m}}).catch(()=>{});
 function hide(){
  if((bridgeStamp||admitAge!==null)&&active&&active.age<active.length-.05)failed.add(active);
  layer.style.display='none';coverage=0;sky.reset();handoff.reset();active=null;age=-1;admitAge=null;bridgeStamp=null;baseOpacity=0;
  currentDraw?.dispose?.();currentDraw=null;
 }
 function show(plan,source,visualSource=null,opacityScale=1){
  const opacityLimit=Number.isFinite(opacityScale)?Math.max(0,Math.min(1,opacityScale)):0;
  if(opacityLimit===0){if(plan&&typeof plan==='object')failed.add(plan);return hide();}
  const name=plan?.material,isObject=objects.includes(name),owned=isObject,bridged=name==='tapestry'&&['room-knit','object-knit'].includes(plan?.bridge),admission=owned||bridged;
  if(!name||failed.has(plan)||(!Object.hasOwn(makers,name)&&!owned)||name==='tapestry'&&!bridged)return hide();
  if(bridged&&!validBridgeSource(plan,visualSource))return hide();
  if(active!==plan){
   hide();active=plan;
   if(owned){
    const key=++ticket;
    Promise.resolve().then(()=>model.loadObject(name,{interiorPassage:plan.studyInterior===true})).then(draw=>{
     if(active!==plan||ticket!==key){draw.dispose?.();return}
     currentDraw=draw;
    }).catch(e=>console.warn(name,e))
   }else if(!loaded.has(name)){
    loaded.set(name,null);
    makers[name]().then(draw=>loaded.set(name,draw)).catch(e=>{loaded.delete(name);console.warn(name,e)})
   }
  }
  const draw=owned?currentDraw:loaded.get(name),u=plan.progress;
  if(!draw||u<=0||u>=1){layer.style.display="none";coverage=0;return}
  // Optional model downloads may finish well inside a musical lease. Admit
  // only on a successfully painted source frame, not the planned nomination.
  // Keep original endpoint/recovery and never force a late full-opacity cut.
  const entry=isObject?Math.min(5,plan.length*.16,Math.max(3.2,plan.entry||plan.length*.13)):plan.entry||plan.length*.13;
  if(admission&&admitAge===null){
   if(!Number.isFinite(plan.age)||!Number.isFinite(plan.length)||!Number.isFinite(entry)||entry<=0||plan.length-plan.age<Math.max(2*entry+4,plan.length*.70)){failed.add(plan);hide();return}
   admitAge=plan.age;
   if(bridged){bridgeStamp={...visualSource};bridgeSerial++;}
  }
  if(bridgeStamp&&!sameBridgeSource(plan,bridgeStamp,visualSource)){failed.add(plan);hide();return}
  if(bridgeStamp)bridgeStamp.seq=visualSource.seq;
  if(plan.age-age<(name==='tapestry'?.041:.048)&&previous===plan){layer.style.opacity=String(baseOpacity*opacityLimit);return}
  try{
   const visibleProgress=admission?Math.max(0,Math.min(1,(plan.age-admitAge)/(plan.length-admitAge))):u;
   const materialDuration=admission?plan.length-admitAge:plan.length;
   const t=name==='tapestry'?64*(plan.gardenCycle||0)+visibleProgress*materialDuration:26*(isObject?studyProgress(visibleProgress,plan,admitAge||0):visibleProgress);
   const im=draw(t,innerWidth,innerHeight,source,bridged?{...plan,materialProgress:visibleProgress,materialDuration,bridgePaletteOwner:bridgeSerial}:plan);
   if(!im?.width||!im.height){coverage=0;layer.style.display='none';return}
   if(bridged&&im===source){coverage=0;layer.style.display='none';baseOpacity=0;age=plan.age;previous=plan;return {planId:plan.id,material:name,opacity:0,layerOpacity:0,localTime:t,admitted:admission?admitAge:null,treatment:plan.studyTreatment?.signature??null};}
   const w=Math.round(innerWidth*Math.min(1,960/Math.max(innerWidth,innerHeight))),h=Math.round(w*innerHeight/innerWidth);
   if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h}
   g.fillStyle='#0a0907';g.fillRect(0,0,w,h);
   const elapsed=admission?plan.age-admitAge:plan.age;
   const a=Math.max(0,Math.min(1,elapsed/entry,(plan.length-plan.age)/entry)),value=a*a*(3-2*a);
   const fit=name==='hand'?Math.min(w/im.width,h/im.height)*1.04:0;
   const scale=(name==='stitch'||name==='tapestry'||isObject?1:1+.035*(plan.pressure||0)+.05*(1-value));
   const sw=(fit?im.width*fit:w)*scale,sh=(fit?im.height*fit:h)*scale;
   if(isObject&&source?.width&&source?.height){
    if(value<1){
     // Composite the incoming alpha over the live, full-resolution WebGL
     // frame. Avoid replacing it with a resized copy at either endpoint.
     const plate=handoff.draw(source,im,w,h,value,plan.id,true);
     g.clearRect(0,0,w,h);if(plate)g.drawImage(plate,0,0,w,h);
    }else if(!sky.draw(g,im,plan,t/26,w,h,visibleProgress))g.drawImage(im,0,0,w,h);
   }else g.drawImage(im,(w-sw)/2,(h-sh)/2,sw,sh);
   coverage=value*opacityLimit;
   baseOpacity=bridged||isObject?1:value;layer.style.opacity=String(baseOpacity*opacityLimit);layer.style.display='block';layer.dataset.material=name;
   age=plan.age;previous=plan;
   const witness=isObject&&draw.studyPresentation?.canvas===im?draw.studyPresentation.layout:null;
   return {planId:plan.id,material:name,opacity:value*opacityLimit,layerOpacity:baseOpacity*opacityLimit,localTime:t,admitted:admission?admitAge:null,treatment:plan.studyTreatment?.signature??null,studyLayout:witness};
  }catch(e){failed.add(plan);console.warn(name,e);if(!owned)loaded.delete(name);hide()}
 }
 return {hide,show,get coverage(){return coverage},hold(plan){
  // Only bridge a short sort gap for this exact study. Retirement, input
  // changes and seeks still invalidate its ticket through hide/retire.
  if(active!==plan||!objects.includes(plan.material)||plan.age-age>.55)return hide();
 },retire(plan){if(plan&&typeof plan==='object')failed.add(plan);if(active)failed.add(active);hide()},get objects(){return objects}}
}
