// SPDX-License-Identifier: AGPL-3.0-only
import '../engine/geometry-kernel.js?v=r5-35a195a294ac';

const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};

// Lift a stable sample of the actual rendered study into the same 3D skies
// as the scan renderer. Keep colors and particle identities through the turn.
export function createStudySky(factory){
 const sample=factory(),read=sample.getContext('2d',{willReadFrequently:true});
 const field=factory(),paint=field.getContext('2d'),point=[0,0,0];
 let owner=null,stars=[],frame;
 function reset(){owner=null;stars=[];frame=null}
 function capture(image,plan,w,h){
  reset();owner=plan;
  const ratio=Math.min(1,200/Math.max(w,h));
  const cols=sample.width=Math.max(1,Math.round(w*ratio)),rows=sample.height=Math.max(1,Math.round(h*ratio));
  read.drawImage(image,0,0,cols,rows);
  const data=read.getImageData(0,0,cols,rows).data;
  field.width=w;field.height=h;frame=paint.createImageData(w,h);
  let state=plan.studyTreatment.seed;
  const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const k=4*(j*cols+i),r=data[k],g=data[k+1],b=data[k+2];
   if(Math.max(r,g,b)<32||!data[k+3])continue;
   const a=random()*Math.PI*2,z=random()*2-1,rho=2.4*random()**.71,d=rho*Math.sqrt(1-z*z);
   stars.push({u:(i+.5)/cols,v:(j+.5)/rows,r,g,b,x:d*Math.cos(a),y:d*Math.sin(a),z:z*rho,seed:random(),seed2:random(),glint:random()**9});
  }
 }
 function draw(g,image,plan,u,w,h,phase){
  // Clamp scored motion to the fully opaque portion after late admission.
  const amount=ease((u-.32)/.18)*ease((.82-u)/.16)*ease((phase-.24)/.11)*ease((.76-phase)/.11);
  if(!amount||!Number.isInteger(plan.studySky))return false;
  if(owner!==plan||field.width!==w||field.height!==h)capture(image,plan,w,h);
  if(stars.length<80)return false;
  const pixels=frame.data;pixels.fill(0);
  const size=Math.min(w,h)*.32,turn=(u-.5)*3.7,pulse=plan.pressure||0;
  for(const s of stars){
   const weight=ease((amount-.18*s.seed)/.82);
   globalThis.SplatGeometry.celestialPoint(0,0,0,s.x,s.y,s.z,s.seed,s.seed2,1,plan.studySky,.58,turn,.08*pulse,point,.52);
   const f=size*6/(6-point[2]);
   const x=Math.round(w*s.u*(1-weight)+(w*.5+point[0]*f)*weight);
   const y=Math.round(h*s.v*(1-weight)+(h*.5-point[1]*f)*weight);
   if(x<2||y<2||x>=w-2||y>=h-2)continue;
   const k=4*(y*w+x),glow=(.38+.96*s.glint+.19*pulse)*Math.min(1.5,f/size);
   const r=(s.r+63)*glow,b=(s.b+87)*glow,green=(s.g+65)*glow;
   for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
    const a=i||j?(i&&j?.04:.18)+s.glint*.3:1,o=k+4*(i+j*w);
    pixels[o]+=a*r;pixels[o+1]+=a*green;pixels[o+2]+=a*b;pixels[o+3]=255;
   }
  }
  paint.putImageData(frame,0,0);
  g.save();g.globalAlpha=1-ease(amount/.72);g.drawImage(image,0,0,w,h);
  g.globalCompositeOperation='lighter';g.globalAlpha=ease(amount/.44);g.drawImage(field,0,0,w,h);g.restore();
  return true;
 }
 return {draw,reset};
}
