// A frame is sampled only after the source renderer presented successfully.
import {motifRole} from '../../misc/stitch-watch.js';
const factory=()=>document.createElement('canvas');
export async function garden({waitForMedia=false}={}){
 const [{createStudy},{makeJerseyAtlas,jerseyGrid},{createGarden,fitViewport},{createBotanyEngine},{parseBotanicalGeometry,chartFromGeometry},{createPatterns},{loadWatchFrames,frameAt,centralSymbolRole}]=await Promise.all([
 import('../stitch-study/render.mjs'),import('../stitch-study/jersey-atlas.js'),import('./garden.mjs?v=solstice20'),import('../../misc/botany-engine.js'),import('../../misc/stitch-botany-chart.js'),import('../../misc/stitch-patterns.js'),import('../../misc/stitch-watch.js')]);
 const image=new Image();image.src='/splat/stitch-study/source/old-j-raw.png';
 const chart=await (await fetch('/splat/stitch-study/source/chart.json')).json();await image.decode();
 const old=createStudy(image,chart,factory),deps={createBotanyEngine,parseBotanicalGeometry,chartFromGeometry,createPatterns,frameAt,centralSymbolRole,makeJerseyAtlas,jerseyGrid,media:null};
 const ready=loadWatchFrames().then(m=>deps.media=m).catch(()=>{});if(waitForMedia)await ready;
 let design;
 const draw=(t,w,h,source,plan)=>{
  const [W,H]=fitViewport(w,h);
  const seed=Number.isSafeInteger(plan.gardenSeed)?plan.gardenSeed:41;
  if(design?.W!==W||design.H!==H||design.seed!==seed){design=createGarden(old,W,H,factory,deps,{seed});design.seed=seed;}
  const frame=design.render(t,plan);draw.witness=frame.bridgeMask;return frame.canvas
 };return draw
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
  if(!plan.bridge){g.globalAlpha=.65+.35*(plan.thread||0);g.drawImage(border,0,0);g.globalAlpha=1;}
  return out
 }
}
// The garden comes from an actual counted scan, not an unrelated full-frame
// overlay. Its cells take over in a stable source-tone/field order, then the
// same musical lease returns to the CURRENT scan knit before releasing.
export function bridgePhases(u){const s=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};return {knit:s(u/.14)*s((1-u)/.10),field:s((u-.23)/.19)*s((.90-u)/.18),time:5+17*s((u-.42)/.30)}}
export async function gardenBridge(){
 const [gardenDraw,knitDraw]=await Promise.all([garden({waitForMedia:true}),knit()]);
 const out=factory(),g=out.getContext('2d',{willReadFrequently:true}),sample=factory(),s=sample.getContext('2d',{willReadFrequently:true}),plate=factory(),p=plate.getContext('2d',{willReadFrequently:true});
 const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)}, bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
 return (t,w,h,source,plan)=>{
  if(!['room-knit','object-knit'].includes(plan.bridge))throw Error('Missing presented scan knit bridge');
  const u=clamp(plan.materialProgress||0),phase=bridgePhases(u);
  if(phase.knit<=.001)return source;
  // At full tapestry ownership, no source knit render or readback is needed.
  let field=null;
  if(phase.field>.001){
   const local=64*(plan.gardenCycle||0)+phase.time;
   field=gardenDraw(local,w,h,source,{...plan,bridgeMotif:phase.field<.999});
   if(phase.field>=.999)return field;
  }
  const scan=knitDraw(t,w,h,source,plan);
  if(phase.field<=.001&&phase.knit>=.999)return scan;
  const W=scan.width,H=scan.height;
  if(out.width!==W||out.height!==H){out.width=W;out.height=H;plate.width=W;plate.height=H}
  g.clearRect(0,0,W,H);g.globalAlpha=1;
  if(phase.field<=.001){g.drawImage(source,0,0,W,H);g.globalAlpha=phase.knit;g.drawImage(scan,0,0);g.globalAlpha=1;return out}
  g.drawImage(scan,0,0);p.clearRect(0,0,W,H);p.drawImage(field,0,0,W,H);
  const A=g.getImageData(0,0,W,H),B=p.getImageData(0,0,W,H),cols=Math.ceil(W/6),rows=Math.ceil(H/4.5);
  sample.width=cols;sample.height=rows;s.drawImage(source,0,0,cols,rows);
  const d=s.getImageData(0,0,cols,rows).data,mask=gardenDraw.witness,from=new Uint8Array(cols*rows),to=new Uint8Array(cols*rows),weights=new Float32Array(cols*rows);
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const j=y*cols+x,k=j*4;
   from[j]=(.32*d[k]+.56*d[k+1]+.12*d[k+2])/255>.39?1:0;
   if(mask){const i=Math.round((x+.5)*mask.W/cols/mask.P-mask.W/2/mask.P+mask.cols),v=Math.round((y+.5)*mask.H/rows/(mask.P*.75)-mask.H/2/(mask.P*.75)+mask.rows);to[j]=i>=0&&v>=0&&i<mask.nx&&v<mask.ny?mask.data[v*mask.nx+i]:0}
  }
  const role=a=>(x,y)=>x<0||y<0||x>=cols||y>=rows?0:a[y*cols+x],a=role(from),b=role(to);
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const j=y*cols+x,stagger=(bayer[(y&3)*4+(x&3)]/15-.5)*.10;
   let threshold=.50+stagger;if(mask&&from[j]!==to[j]){let lo=0,hi=1;const target=to[j]?'ink':'ground';for(let k=0;k<6;k++){const m=(lo+hi)/2;if(motifRole(a,b,x,y,m)===target)hi=m;else lo=m;}threshold=(lo+hi)/2+stagger;}
   const lo=Math.max(0,threshold-.20),hi=Math.min(1,threshold+.20);weights[j]=ease((phase.field-lo)/(hi-lo));
  }
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=(y*W+x)*4,q=weights[Math.min(rows-1,Math.floor(y/4.5))*cols+Math.min(cols-1,Math.floor(x/6))];for(let c=0;c<3;c++)A.data[k+c]=Math.round(A.data[k+c]+(B.data[k+c]-A.data[k+c])*q);}
  g.putImageData(A,0,0);return out
 }
}
const makers={tapestry:gardenBridge,stitch:knit,hand:async()=>{const hand=await (await import('./hand.mjs')).loadHand();return t=>hand.draw(t)}};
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
 const layer=factory(),g=layer.getContext('2d'),loaded=new Map();
 layer.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none';
 document.getElementById('stage').append(layer);
 const failed=new WeakSet();let ticket=0,active=null,age=-1,previous=null,objects=[],model=null,currentDraw=null,admitAge=null,bridgeStamp=null,baseOpacity=0;
 // Metadata only. A missing optional catalogue must leave the three local scenes intact.
 import('./objects.mjs?v=solstice22').then(m=>{if(Array.isArray(m.objectNames)){objects=m.objectNames;model=m}}).catch(()=>{});
 function hide(){
  if(bridgeStamp&&active&&active.age<active.length-.05)failed.add(active);
  layer.style.display='none';active=null;age=-1;admitAge=null;bridgeStamp=null;baseOpacity=0;
  currentDraw?.dispose?.();currentDraw=null;
 }
 function show(plan,source,visualSource=null,opacityScale=1){
  const opacityLimit=Number.isFinite(opacityScale)?Math.max(0,Math.min(1,opacityScale)):0;
  if(opacityLimit===0){if(plan&&typeof plan==='object')failed.add(plan);return hide();}
  const name=plan?.material,isObject=objects.includes(name),bridged=name==='tapestry'&&['room-knit','object-knit'].includes(plan?.bridge),admission=isObject||bridged;
  if(!name||failed.has(plan)||(!Object.hasOwn(makers,name)&&!isObject)||name==='tapestry'&&!bridged)return hide();
  if(bridged&&!validBridgeSource(plan,visualSource))return hide();
  if(active!==plan){
   hide();active=plan;
   if(isObject){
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
  const draw=isObject?currentDraw:loaded.get(name),u=plan.progress;
  if(!draw||u<=0||u>=1){layer.style.display="none";return}
  // Optional model downloads may finish well inside a musical lease. Admit
  // only on a successfully painted source frame, not the planned nomination.
  // Keep original endpoint/recovery and never force a late full-opacity cut.
  const entry=plan.entry||plan.length*.13;
  if(admission&&admitAge===null){
   if(!Number.isFinite(plan.age)||!Number.isFinite(plan.length)||!Number.isFinite(entry)||entry<=0||plan.length-plan.age<Math.max(2*entry+4,plan.length*.70)){failed.add(plan);hide();return}
   admitAge=plan.age;
   if(bridged)bridgeStamp={...visualSource};
  }
  if(bridgeStamp&&!sameBridgeSource(plan,bridgeStamp,visualSource)){failed.add(plan);hide();return}
  if(bridgeStamp)bridgeStamp.seq=visualSource.seq;
  if(plan.age-age<(name==='tapestry'?.041:.048)&&previous===plan){layer.style.opacity=String(baseOpacity*opacityLimit);return}
  try{
   const visibleProgress=admission?Math.max(0,Math.min(1,(plan.age-admitAge)/(plan.length-admitAge))):u;
   const t=name==='tapestry'?64*((plan.gardenCycle||0)+visibleProgress):26*visibleProgress;
   const im=draw(t,innerWidth,innerHeight,source,bridged?{...plan,materialProgress:visibleProgress}:plan);
   const w=Math.round(innerWidth*Math.min(1,960/Math.max(innerWidth,innerHeight))),h=Math.round(w*innerHeight/innerWidth);
   if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h}
   g.fillStyle='#0a0907';g.fillRect(0,0,w,h);
   const elapsed=admission?plan.age-admitAge:plan.age;
   const a=Math.max(0,Math.min(1,elapsed/entry,(plan.length-plan.age)/entry)),value=a*a*(3-2*a);
   const fit=name==='hand'?Math.min(w/im.width,h/im.height)*1.04:0;
   const scale=(name==='stitch'||name==='tapestry'?1:1+.035*(plan.pressure||0)+.05*(1-value));
   const sw=(fit?im.width*fit:w)*scale,sh=(fit?im.height*fit:h)*scale;
   g.drawImage(im,(w-sw)/2,(h-sh)/2,sw,sh);
   baseOpacity=value;layer.style.opacity=String(value*opacityLimit);layer.style.display='block';layer.dataset.material=name;
   age=plan.age;previous=plan;
   return {planId:plan.id,material:name,opacity:value*opacityLimit,localTime:t,admitted:admission?admitAge:null,treatment:plan.studyTreatment?.signature??null};
  }catch(e){failed.add(plan);console.warn(name,e);if(!isObject)loaded.set(name,null);hide()}
 }
 return {hide,show,retire(plan){if(plan&&typeof plan==='object')failed.add(plan);if(active)failed.add(active);hide()},get objects(){return objects}}
}
