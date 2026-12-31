// A frame is sampled only after the source renderer presented successfully.
const factory=()=>document.createElement('canvas');
export async function garden(){
 const [{createStudy},{makeJerseyAtlas,jerseyGrid},{createGarden,fitViewport},{createBotanyEngine},{parseBotanicalGeometry,chartFromGeometry},{createPatterns},{loadWatchFrames,frameAt,centralSymbolRole}]=await Promise.all([
 import('../stitch-study/render.mjs'),import('../stitch-study/jersey-atlas.js'),import('./garden.mjs?v=solstice18'),import('../../misc/botany-engine.js'),import('../../misc/stitch-botany-chart.js'),import('../../misc/stitch-patterns.js'),import('../../misc/stitch-watch.js')]);
 const image=new Image();image.src='/splat/stitch-study/source/old-j-raw.png';
 const chart=await (await fetch('/splat/stitch-study/source/chart.json')).json();await image.decode();
 const old=createStudy(image,chart,factory),deps={createBotanyEngine,parseBotanicalGeometry,chartFromGeometry,createPatterns,frameAt,centralSymbolRole,makeJerseyAtlas,jerseyGrid,media:null};
 loadWatchFrames().then(m=>deps.media=m).catch(()=>{});
 let design;
 return (t,w,h,source,plan)=>{
  const [W,H]=fitViewport(w,h);
  const seed=Number.isSafeInteger(plan.gardenSeed)?plan.gardenSeed:41;
  if(design?.W!==W||design.H!==H||design.seed!==seed){design=createGarden(old,W,H,factory,deps,{seed});design.seed=seed;}
  return design.render(t,plan).canvas
 }
}
export async function knit(){
 const {makeJerseyAtlas}=await import('../stitch-study/jersey-atlas.js');
 const colors=['181333','402041','993839','eb7541','ffc958','ffedbd','629b86'],P=6,A=makeJerseyAtlas(P,colors);
 const mix=factory(),q=mix.getContext('2d',{willReadFrequently:true}),out=factory(),g=out.getContext('2d');
 let previousW,previousH;
 const {createPatterns}=await import('../../misc/stitch-patterns.js');
 const patterns=createPatterns(()=>false),border=factory();
 return (t,w,h,source,plan)=>{
  const s=Math.min(1,730/Math.max(w,h)),W=Math.ceil(w*s/P),H=Math.ceil(h*s/(P*.75));
  if(mix.width!==W||mix.height!==H){mix.width=W;mix.height=H;out.width=W*P;out.height=H*P*.75}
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
  q.drawImage(source,0,0,W,H);const a=q.getImageData(0,0,W,H).data;
  g.fillStyle='#181333';g.fillRect(0,0,out.width,out.height);
  for(let j=H-1;j>=0;j--)for(let i=W-1;i>=0;i--){
   const k=(j*W+i)*4,L=(a[k]*.32+a[k+1]*.56+a[k+2]*.12)/255;
   const role=Math.min(5,Math.floor(.32+L*(6+.7*(plan.pressure||0))));
   if(role===0)continue;
   g.drawImage(A.canvas,1+((i*7+j*3)%6)*A.stride,1+role*A.stride,A.tileWidth,A.tileWidth,i*P-P/2,j*P*.75-P/2,A.tileWidth,A.tileWidth)
  }
  g.globalAlpha=.65+.35*(plan.thread||0);g.drawImage(border,0,0);g.globalAlpha=1;
  return out
 }
}
// The garden comes from an actual counted scan, not an unrelated full-frame
// overlay. Its cells take over in a stable source-tone/field order, then the
// same musical lease returns to the CURRENT scan knit before releasing.
export async function gardenBridge(){
 const [gardenDraw,knitDraw]=await Promise.all([garden(),knit()]);
 const out=factory(),g=out.getContext('2d'),sample=factory(),s=sample.getContext('2d',{willReadFrequently:true});
 let key='',ranks=null,cols=0,rows=0;
 const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
 return (t,w,h,source,plan)=>{
  if(!['room-knit','object-knit'].includes(plan.bridge))throw Error('Missing presented scan knit bridge');
  const u=clamp(plan.materialProgress||0),scan=knitDraw(t,w,h,source,plan),
   incoming=ease((u-.07)/.21),outgoing=ease((u-.77)/.18),weight=incoming*(1-outgoing);
  if(weight<=.001)return scan;
  const field=gardenDraw(t,w,h,source,plan);
  if(weight>=.999)return field;
  const W=scan.width,H=scan.height,next=[plan.id,W,H].join(':');
  if(key!==next){
   key=next;cols=Math.ceil(W/6);rows=Math.ceil(H/4.5);sample.width=cols;sample.height=rows;
   s.drawImage(scan,0,0,cols,rows);const d=s.getImageData(0,0,cols,rows).data;ranks=new Float32Array(cols*rows);
   for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    const j=y*cols+x,k=j*4,l=(.2126*d[k]+.7152*d[k+1]+.0722*d[k+2])/255;
    // Intertwined local courses, not a screen-aligned wipe; tone is from
    // the actual counted scan. Stable per-plan ranks prevent flicker.
    const wave=.5+.5*Math.sin(x*.19+y*.27+(plan.id%17)*.31),weave=.5+.5*Math.sin(x*.41-y*.16);
    ranks[j]=.03+.94*(.47*l+.32*wave+.21*weave);
   }
  }
  if(out.width!==W||out.height!==H){out.width=W;out.height=H}
  g.clearRect(0,0,W,H);g.drawImage(scan,0,0);g.save();g.beginPath();
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   const r=ranks[y*cols+x],rank=outgoing>0?1-r:r;
   if(weight>=rank){const x0=x*6,y0=Math.round(y*4.5);g.rect(x0,y0,6,Math.round((y+1)*4.5)-y0)}
  }
  g.clip();g.drawImage(field,0,0,W,H);g.restore();return out
 }
}
const makers={tapestry:gardenBridge,stitch:knit,hand:async()=>{const hand=await (await import('./hand.mjs')).loadHand();return t=>hand.draw(t)}};
export function createMaterials(){
 const layer=factory(),g=layer.getContext('2d'),loaded=new Map();
 layer.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none';
 document.getElementById('stage').append(layer);
 const failed=new WeakSet();let ticket=0,active=null,age=-1,previous=null,objects=[],model=null,currentDraw=null,admitAge=null,bridgeStamp=null,bridgeCapture=null;
 // Metadata only. A missing optional catalogue must leave the three local scenes intact.
 import('./objects.mjs?v=solstice17').then(m=>{if(Array.isArray(m.objectNames)){objects=m.objectNames;model=m}}).catch(()=>{});
 function hide(){
  if(bridgeStamp&&active&&active.age<active.length-.05)failed.add(active);
  layer.style.display='none';active=null;age=-1;admitAge=null;bridgeStamp=null;bridgeCapture=null;
  currentDraw?.dispose?.();currentDraw=null;
 }
 function show(plan,source,visualSource=null){
  const name=plan?.material,isObject=objects.includes(name),bridged=name==='tapestry'&&['room-knit','object-knit'].includes(plan?.bridge),admission=isObject||bridged;
  if(!name||failed.has(plan)||(!Object.hasOwn(makers,name)&&!isObject)||name==='tapestry'&&!bridged)return hide();
  if(bridged&&plan.bridge==='object-knit'&&(!visualSource||visualSource.kind!=='ball'||visualSource.planId!==plan.id||visualSource.group!==11))return hide();
  if(active!==plan){
   hide();active=plan;
   if(isObject){
    const key=++ticket;
    Promise.resolve().then(()=>model.loadObject(name)).then(draw=>{
     if(active!==plan||ticket!==key){draw.dispose?.();return}
     currentDraw=draw;
    }).catch(e=>console.warn(name,e))
   }else if(!loaded.has(name)){
    loaded.set(name,null);
    makers[name]().then(draw=>loaded.set(name,draw)).catch(e=>{loaded.delete(name);console.warn(name,e)})
   }
  }
  const draw=isObject?currentDraw:loaded.get(name),u=plan.progress;
  if(!draw||u<=0||u>=1){layer.style.display="none";return}
  // Optional model downloads may finish well inside a musical lease. Admit
  // only on a successfully painted source frame, not the planned nomination.
  // Keep original endpoint/recovery and never force a late full-opacity cut.
  const entry=plan.entry||plan.length*.13;
  if(admission&&admitAge===null){
   if(!Number.isFinite(plan.age)||!Number.isFinite(plan.length)||!Number.isFinite(entry)||entry<=0||plan.length-plan.age<Math.max(2*entry+4,plan.length*.70)){failed.add(plan);hide();return}
   admitAge=plan.age;
   if(bridged&&plan.bridge==='object-knit'){bridgeStamp={...visualSource};bridgeCapture=factory();bridgeCapture.width=source.width;bridgeCapture.height=source.height;bridgeCapture.getContext('2d').drawImage(source,0,0);}
  }
  if(bridgeStamp&&(!visualSource||['kind','group','slot','poseId','epoch','planId'].some(k=>visualSource[k]!==bridgeStamp[k])||visualSource.seq<bridgeStamp.seq)){failed.add(plan);hide();return}
  if(bridgeStamp)bridgeStamp.seq=visualSource.seq;
  if(plan.age-age<(name==='tapestry'?.041:.048)&&previous===plan)return;
  try{
   const visibleProgress=admission?Math.max(0,Math.min(1,(plan.age-admitAge)/(plan.length-admitAge))):u;
   const t=name==='tapestry'?64*((plan.gardenCycle||0)+visibleProgress):26*visibleProgress;
   const im=draw(t,innerWidth,innerHeight,bridgeCapture||source,bridged?{...plan,materialProgress:visibleProgress}:plan);
   const w=Math.round(innerWidth*Math.min(1,960/Math.max(innerWidth,innerHeight))),h=Math.round(w*innerHeight/innerWidth);
   if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h}
   g.fillStyle='#0a0907';g.fillRect(0,0,w,h);
   const elapsed=admission?plan.age-admitAge:plan.age;
   const a=Math.max(0,Math.min(1,elapsed/entry,(plan.length-plan.age)/entry)),value=a*a*(3-2*a);
   const fit=name==='hand'?Math.min(w/im.width,h/im.height)*1.04:0;
   const scale=(name==='stitch'||name==='tapestry'?1:1+.035*(plan.pressure||0)+.05*(1-value));
   const sw=(fit?im.width*fit:w)*scale,sh=(fit?im.height*fit:h)*scale;
   g.drawImage(im,(w-sw)/2,(h-sh)/2,sw,sh);
   layer.style.opacity=String(value);layer.style.display='block';layer.dataset.material=name;
   age=plan.age;previous=plan;
   return {planId:plan.id,material:name,opacity:value,localTime:t,admitted:admission?admitAge:null};
  }catch(e){failed.add(plan);console.warn(name,e);if(!isObject)loaded.set(name,null);hide()}
 }
 return {hide,show,get objects(){return objects}}
}
