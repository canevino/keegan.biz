// A frame is sampled only after the source renderer presented successfully.
const factory=()=>document.createElement('canvas');
async function garden(){
 const [{createStudy},{makeJerseyAtlas,jerseyGrid},{createGarden,fitViewport},{createBotanyEngine},{parseBotanicalGeometry,chartFromGeometry},{createPatterns},{loadWatchFrames,frameAt,centralSymbolRole}]=await Promise.all([
 import('../stitch-study/render.mjs'),import('../stitch-study/jersey-atlas.js'),import('./garden.mjs'),import('../../misc/botany-engine.js'),import('../../misc/stitch-botany-chart.js'),import('../../misc/stitch-patterns.js'),import('../../misc/stitch-watch.js')]);
 const image=new Image();image.src='/splat/stitch-study/source/old-j-raw.png';
 const chart=await (await fetch('/splat/stitch-study/source/chart.json')).json();await image.decode();
 const old=createStudy(image,chart,factory),deps={createBotanyEngine,parseBotanicalGeometry,chartFromGeometry,createPatterns,frameAt,centralSymbolRole,makeJerseyAtlas,jerseyGrid,media:null};
 loadWatchFrames().then(m=>deps.media=m).catch(()=>{});
 let design;
 return (t,w,h)=>{
  const [W,H]=fitViewport(w,h);
  if(design?.W!==W||design.H!==H)design=createGarden(old,W,H,factory,deps,{seed:41});
  return design.render(t).canvas
 }
}
async function knit(){
 const {makeJerseyAtlas}=await import('../stitch-study/jersey-atlas.js');
 const colors=['181333','402041','993839','eb7541','ffc958','ffedbd','629b86'],P=6,A=makeJerseyAtlas(P,colors);
 const mix=factory(),q=mix.getContext('2d',{willReadFrequently:true}),out=factory(),g=out.getContext('2d');
 return (t,w,h,source)=>{
  const s=Math.min(1,730/Math.max(w,h)),W=Math.ceil(w*s/P),H=Math.ceil(h*s/(P*.75));
  if(mix.width!==W||mix.height!==H){mix.width=W;mix.height=H;out.width=W*P;out.height=H*P*.75}
  q.drawImage(source,0,0,W,H);const a=q.getImageData(0,0,W,H).data;
  g.fillStyle='#181333';g.fillRect(0,0,out.width,out.height);
  for(let j=H-1;j>=0;j--)for(let i=W-1;i>=0;i--){
   const k=(j*W+i)*4,L=(a[k]*.32+a[k+1]*.56+a[k+2]*.12)/255;
   const role=Math.min(5,Math.floor(.32+L*6));
   if(role===0)continue;
   g.drawImage(A.canvas,1+((i*7+j*3)%6)*A.stride,1+role*A.stride,A.tileWidth,A.tileWidth,i*P-P/2,j*P*.75-P/2,A.tileWidth,A.tileWidth)
  }
  return out
 }
}
const makers={tapestry:garden,stitch:knit,hand:async()=>{const hand=await (await import('./hand.mjs')).loadHand();return t=>hand.draw(t)}};
export function createMaterials(){
 const layer=factory(),g=layer.getContext('2d'),loaded=new Map();
 layer.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none';
 document.getElementById('stage').append(layer);
 let active=null,age=-1,previous=null;
 function hide(){layer.style.display='none';active=null;age=-1}
 function show(plan,source){
  const name=plan?.material;
  if(!name||!makers[name])return hide();
  if(active!==plan){hide();active=plan}
  if(!loaded.has(name)){
   loaded.set(name,null);
   makers[name]().then(draw=>loaded.set(name,draw)).catch(e=>console.warn(name,e))
  }
  const draw=loaded.get(name),u=plan.progress;
  if(!draw||u<=0||u>=1){layer.style.display="none";return}
  if(plan.age-age<.065&&previous===plan)return;
  try{
   const t=name==='tapestry'?7+u*plan.length:26*u;
   const im=draw(t,innerWidth,innerHeight,source);
   const w=Math.round(innerWidth*Math.min(1,960/Math.max(innerWidth,innerHeight))),h=Math.round(w*innerHeight/innerWidth);
   if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h}
   g.fillStyle='#0a0907';g.fillRect(0,0,w,h);
   const scale=name==='hand'?Math.min(w/im.width,h/im.height)*1.04:0;
   if(scale)g.drawImage(im,(w-im.width*scale)/2,(h-im.height*scale)/2,im.width*scale,im.height*scale);
   else g.drawImage(im,0,0,w,h);
   const a=Math.min(1,u*9,(1-u)*9);layer.style.opacity=String(a*a*(3-2*a));layer.style.display='block';layer.dataset.material=name;
   age=plan.age;previous=plan;
  }catch(e){console.warn(name,e);loaded.set(name,null);hide()}
 }
 return {hide,show}
}
