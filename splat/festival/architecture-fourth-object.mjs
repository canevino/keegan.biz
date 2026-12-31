import {createStudyLayer} from './study-optics.mjs?v=solstice33';
// Lightweight source-owned point projection. Caller owns source identity, sampling, time and presentation.
// Sampling derives solely from licensed original textured meshes, documented in studies/architecture-fourth-provenance.json.
import {plan,viewPose,DURATION} from './architecture-fourth-policy.mjs?v=solstice15';
import {createStudyOptics} from './architecture-fourth-optics.mjs?v=solstice15';
const assets=Object.freeze({
 wall:Object.freeze({count:85000,bytes:765000,sha256:'250e7a89dd4871452bd23f5c48e8e2684292e7840cd95ccc59ee93291addb5df'}),
 stump:Object.freeze({count:85000,bytes:765000,sha256:'c2a84898a7d99e01b91d39cbd2f0f883f5571d7913f1623d84cda872daa6d37f'})
});
export const architectureNames=Object.freeze(Object.keys(assets));
const {sin,cos,min,max,round}=Math, norm=p=>{const n=Math.hypot(...p);return p.map(x=>x/n)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sha=async data=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',data))].map(n=>n.toString(16).padStart(2,'0')).join('');
export async function loadArchitectureObject(name){
 const pin=assets[name];if(!pin)throw Error('Unknown architecture study');
 const response=await fetch(new URL('./studies/'+name+'.bin',import.meta.url),{credentials:'same-origin'}),data=await response.arrayBuffer();
 if(!response.ok||data.byteLength!==pin.bytes||await sha(data)!==pin.sha256)throw Error('Architecture study source integrity mismatch');
 const studyLayer=createStudyLayer(name);
 const v=new DataView(data),N=pin.count,points=new Float32Array(N*3),colors=new Uint32Array(N);
 for(let i=0;i<N;i++){const k=9*i;for(let j=0;j<3;j++)points[i*3+j]=v.getInt16(k+j*2,true)/32000;colors[i]=0xff000000|(v.getUint8(k+8)<<16)|(v.getUint8(k+7)<<8)|v.getUint8(k+6)}
 const c=document.createElement('canvas'),g=c.getContext('2d',{alpha:false}),raw=document.createElement('canvas'),rawG=raw.getContext('2d'),outG=g;
 let lastFrame,frame,pixels,depth,optics,W=0,H=0,disposed=false;
 const wall=name==='wall';const bg=wall?'#211823':'#13291f';
 function draw(t,w,h,source,materialPlan){
  if(disposed)throw Error('Architecture study retired');
  if(!Number.isFinite(t)||!Number.isFinite(w+h)||w<1||h<1)throw Error('Invalid architecture frame');
  t=max(0,min(DURATION,t));const q=plan(t,name),view=viewPose(t,name),scale=min(1,640/max(w,h)),rw=max(1,round(w*scale)),rh=max(1,round(h*scale));
  if(!frame||W!==rw||H!==rh){W=c.width=raw.width=rw;H=c.height=raw.height=rh;frame=rawG.createImageData(W,H);pixels=new Uint32Array(frame.data.buffer);depth=new Float32Array(W*H);optics=createStudyOptics(name,W,H)}
  pixels.fill(0);depth.fill(-Infinity);
  const Z=norm(view.camera),X=norm(cross([0,0,1],Z)),Y=cross(Z,X),f=min(W,H*1.48)/view.scale,a=q.a;
  const radius=2,off=t*.22,ty=t*.20,tz=t*.31,tw=t*.17;
  for(let i=0;i<N;i++){
   let x=points[3*i],y=points[3*i+1],z=points[3*i+2];
   // Source-normalized continuous shears and reversible motion:
   // Stone relief plates versus actual elevated organic wood surface.
   if(a>0){
    if(wall){
     // True shallow masonry depth is exaggerated, with broken plate courses following its relief.
     const relief=y;const course=sin(27*z+4*x+t*.22);
     y=y*(1+4.4*a)+a*.13*sin(12*x+6*z+t*.13);
     x=x+a*(.068*course+.32*relief);
     z=z*(1+.12*a)+a*.025*sin(19*x+t*.18);
    }else{
     // Whole actual stump, center estimated from its own upper samples; no reconstructed cross section.
     const dx=x+.02,dy=y-.026,r=Math.hypot(dx,dy),rate=1+a*.32*sin(24*r-1.2*t*.31),theta=a*.30*sin(14*r-.19*t);
     x=-.02+rate*(dx*cos(theta)-dy*sin(theta));
     y=.026+rate*(dx*sin(theta)+dy*cos(theta));
     z=z*(1+.30*a)+.085*a*sin(18*r+7*z+t*.20)+a*.14*min(1,max(0,(z+.07)/.26));
    }
   }
   const zv=x*Z[0]+y*Z[1]+z*Z[2],distance=view.distance,fp=f*distance/max(.18,distance-zv);
   const sx=round(W/2+fp*(x*X[0]+y*X[1]+z*X[2])),sy=round(H/2-fp*(x*Y[0]+y*Y[1]+z*Y[2]));
   if(sx<-radius||sy<-radius||sx>=W+radius||sy>=H+radius)continue;
   // Every point only covers its local circular screen footprint; no synthetic fill in absent geometry.
   const color=colors[i];for(let j=max(0,sy-radius);j<=min(H-1,sy+radius);j++){const span=Math.floor(Math.sqrt(radius*radius-(j-sy)*(j-sy)));for(let k=j*W+max(0,sx-span),last=j*W+min(W-1,sx+span);k<=last;k++){if(zv>=depth[k]){depth[k]=zv;pixels[k]=color}}}
  }
  if(a>0){const data=frame.data;for(let k=0;k<depth.length;k++){if(!data[4*k+3])continue;const wave=.5+.5*cos(depth[k]*(wall?95:18)+(wall?t*.22:t*.34)),v=1-a*(wall?.34:.10)*wave;for(let j=0;j<3;j++)data[4*k+j]=round(data[4*k+j]*v)}}
  const r=optics.apply(frame,t,false);lastFrame=studyLayer.apply(r.image,frame,t,materialPlan);rawG.putImageData(lastFrame,0,0);outG.fillStyle=bg;outG.fillRect(0,0,W,H);outG.drawImage(raw,0,0);
  return c
 }
 draw.sourceWitness=()=>({raw:frame,treated:lastFrame,depth,background:bg});
 draw.dispose=()=>{studyLayer.dispose();disposed=true;lastFrame=frame=pixels=depth=optics=null;c.width=c.height=raw.width=raw.height=1};
 return draw
}
