// A frame is sampled only after the source renderer presented successfully.
const factory=()=>document.createElement('canvas');
export async function garden(){
 const [{createStudy},{makeJerseyAtlas,jerseyGrid},{createGarden,fitViewport},{createBotanyEngine},{parseBotanicalGeometry,chartFromGeometry},{createPatterns},{loadWatchFrames,frameAt,centralSymbolRole}]=await Promise.all([
 import('../stitch-study/render.mjs'),import('../stitch-study/jersey-atlas.js'),import('./garden.mjs?v=solstice15'),import('../../misc/botany-engine.js'),import('../../misc/stitch-botany-chart.js'),import('../../misc/stitch-patterns.js'),import('../../misc/stitch-watch.js')]);
 const image=new Image();image.src='/splat/stitch-study/source/old-j-raw.png';
 const chart=await (await fetch('/splat/stitch-study/source/chart.json')).json();await image.decode();
 const old=createStudy(image,chart,factory),deps={createBotanyEngine,parseBotanicalGeometry,chartFromGeometry,createPatterns,frameAt,centralSymbolRole,makeJerseyAtlas,jerseyGrid,media:null};
 loadWatchFrames().then(m=>deps.media=m).catch(()=>{});
 let design;
 return (t,w,h,source,plan)=>{
  const [W,H]=fitViewport(w,h);
  if(design?.W!==W||design.H!==H)design=createGarden(old,W,H,factory,deps,{seed:41});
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
const makers={tapestry:garden,stitch:knit,hand:async()=>{const hand=await (await import('./hand.mjs')).loadHand();return t=>hand.draw(t)}};
export function createMaterials(){
 const layer=factory(),g=layer.getContext('2d'),loaded=new Map();
 layer.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none';
 document.getElementById('stage').append(layer);
 const failed=new WeakSet();let ticket=0,active=null,age=-1,previous=null,objects=[],model=null,currentDraw=null,admitAge=null;
 // Metadata only. A missing optional catalogue must leave the three local scenes intact.
 import('./objects.mjs?v=solstice15').then(m=>{if(Array.isArray(m.objectNames)){objects=m.objectNames;model=m}}).catch(()=>{});
 function hide(){
  layer.style.display='none';active=null;age=-1;admitAge=null;
  currentDraw?.dispose?.();currentDraw=null;
 }
 function show(plan,source){
  const name=plan?.material,isObject=objects.includes(name);
  if(!name||failed.has(plan)||(!Object.hasOwn(makers,name)&&!isObject))return hide();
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
  if(isObject&&admitAge===null){
   if(!Number.isFinite(plan.age)||!Number.isFinite(plan.length)||!Number.isFinite(entry)||entry<=0||plan.length-plan.age<Math.max(2*entry+4,plan.length*.70)){failed.add(plan);hide();return}
   admitAge=plan.age;
  }
  if(plan.age-age<(name==='tapestry'?.041:.048)&&previous===plan)return;
  try{
   const visibleProgress=isObject?Math.max(0,Math.min(1,(plan.age-admitAge)/(plan.length-admitAge))):u;
   const t=name==='tapestry'?64*((plan.gardenCycle||0)+u):26*visibleProgress;
   const im=draw(t,innerWidth,innerHeight,source,plan);
   const w=Math.round(innerWidth*Math.min(1,960/Math.max(innerWidth,innerHeight))),h=Math.round(w*innerHeight/innerWidth);
   if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h}
   g.fillStyle='#0a0907';g.fillRect(0,0,w,h);
   const elapsed=isObject?plan.age-admitAge:plan.age;
   const a=Math.max(0,Math.min(1,elapsed/entry,(plan.length-plan.age)/entry)),value=a*a*(3-2*a);
   const fit=name==='hand'?Math.min(w/im.width,h/im.height)*1.04:0;
   const scale=(name==='stitch'||name==='tapestry'?1:1+.035*(plan.pressure||0)+.05*(1-value));
   const sw=(fit?im.width*fit:w)*scale,sh=(fit?im.height*fit:h)*scale;
   g.drawImage(im,(w-sw)/2,(h-sh)/2,sw,sh);
   layer.style.opacity=String(value);layer.style.display='block';layer.dataset.material=name;
   age=plan.age;previous=plan;
   return {planId:plan.id,material:name,opacity:value,localTime:t,admitted:isObject?admitAge:null};
  }catch(e){failed.add(plan);console.warn(name,e);if(!isObject)loaded.set(name,null);hide()}
 }
 return {hide,show,get objects(){return objects}}
}
