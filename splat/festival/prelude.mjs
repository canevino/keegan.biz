// SPDX-License-Identifier: AGPL-3.0-only
// Reconstruct exact source room and Ball into disjoint optical plates. The
// existing normal Splat canvas remains the background; no clock, RAF or audio.
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=(a,b,x)=>{const q=clamp((x-a)/(b-a));return q*q*(3-2*q)};
const lum=(r,g,b)=>.2126*r+.7152*g+.0722*b;
export function preludeWeights(t){
 const u=clamp((t+120)/60);
 return Object.freeze({room:[smooth(.32,.91,u),smooth(.12,.78,u),smooth(.02,.63,u)],ball:[smooth(.67,.99,u),smooth(.47,.94,u),smooth(.32,.80,u)]});
}
export function createPrelude(factory=()=>document.createElement('canvas')){
 let state=null;
 const make=(w,h)=>{const c=factory();c.width=w;c.height=h;return c;};
 const context=c=>c.getContext('2d',{willReadFrequently:true});
 function split(image,w,h,isBall){
  const source=make(w,h),g=context(source);g.drawImage(image,0,0,w,h);const raw=g.getImageData(0,0,w,h),plates=[make(w,h),make(w,h),make(w,h)],pg=plates.map(context),parts=pg.map(x=>x.createImageData(w,h));
  const at=(x,y)=>Math.max(0,Math.min(h-1,y))*w+Math.max(0,Math.min(w-1,x));
  let pixels=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=at(x,y),i=k*4,a=raw.data[i+3];if(!a)continue;const l=lum(raw.data[i],raw.data[i+1],raw.data[i+2]);let role;
   if(isBall){const j=at(x+1,y)*4,v=at(x,y+1)*4,edge=Math.max(Math.abs(a-raw.data[j+3]),Math.abs(a-raw.data[v+3]),Math.abs(l-lum(raw.data[j],raw.data[j+1],raw.data[j+2])),Math.abs(l-lum(raw.data[v],raw.data[v+1],raw.data[v+2])));role=edge>38?2:l>108?1:0;}
   else role=l>=90?2:l>=48?1:0;
   const dst=parts[role].data;dst[i]=raw.data[i];dst[i+1]=raw.data[i+1];dst[i+2]=raw.data[i+2];dst[i+3]=a;pixels++;
  }
  pg.forEach((g,i)=>g.putImageData(parts[i],0,0));return {source,plates,pixels};
 }
 function prepare(w,h,key,room,ball,receipt){
  if(!room||!ball||receipt?.roomSeconds!==0||receipt?.ballSeconds!==0)return false;
  if(state?.key===key&&state.w===w&&state.h===h)return true;
  const a=split(room,w,h,false),b=split(ball,w,h,true);
  if(a.pixels<w*h*.85||b.pixels<100)return false;
  const out=make(w,h);state={w,h,key,out,g:context(out),room:a,ball:b,receipt:Object.freeze({...receipt})};return true;
 }
 function render(w,h,key,t){
  if(!state||state.w!==w||state.h!==h||state.key!==key||!Number.isFinite(t)||t< -120||t>=-60)return null;
  const s=state,g=s.g,weights=preludeWeights(t);g.clearRect(0,0,w,h);
  for(const name of ['room','ball']){
   const p=s[name],weightsFor=weights[name];
   if(weightsFor.every(x=>x>=.999999)){g.globalAlpha=1;g.drawImage(p.source,0,0);continue;}
   for(let i=0;i<3;i++)if(weightsFor[i]>.00001){g.globalAlpha=weightsFor[i];g.drawImage(p.plates[i],0,0);}
  }
  g.globalAlpha=1;return {canvas:s.out,phase:'prelude',weights,receipt:s.receipt,normalOwns:true};
 }
 return {prepare,render,reset(){state=null;}};
}
