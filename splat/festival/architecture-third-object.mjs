import {createStudyLayer} from './study-optics.mjs?v=solstice33';
// Lightweight source-owned point projection. Caller owns source identity, sampling, time and presentation.
// Sampling derives solely from licensed original textured meshes, documented in studies/architecture-third-provenance.json.
import {plan,viewPose,DURATION} from './architecture-third-policy.mjs?v=solstice15';
import {createStudyOptics} from './architecture-third-optics.mjs?v=solstice15';
const assets=Object.freeze({
 interior:Object.freeze({count:110000,bytes:990000,sha256:'24e31935c2ce38f042dd2405756c6367ce323eb2340ddbe079378b2bb40ab8d5'}),
 hammer:Object.freeze({count:65000,bytes:585000,sha256:'bda452a8ab12ce0f6f2177442d155429d564d63c5a9d72b0d1b4bf351737bc96'})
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
 const interior=name==='interior';const bg=interior?'#0d1720':'#20100c';
 function draw(t,w,h,source,materialPlan){
  if(disposed)throw Error('Architecture study retired');
  if(!Number.isFinite(t)||!Number.isFinite(w+h)||w<1||h<1)throw Error('Invalid architecture frame');
  t=max(0,min(DURATION,t));const q=plan(t,name),view=viewPose(t,name),scale=min(1,640/max(w,h)),rw=max(1,round(w*scale)),rh=max(1,round(h*scale));
  if(!frame||W!==rw||H!==rh){W=c.width=raw.width=rw;H=c.height=raw.height=rh;frame=rawG.createImageData(W,H);pixels=new Uint32Array(frame.data.buffer);depth=new Float32Array(W*H);optics=createStudyOptics(name,W,H)}
  pixels.fill(0);depth.fill(-Infinity);
  const Z=norm(view.camera),X=norm(cross([0,0,1],Z)),Y=cross(Z,X),f=min(W,H*1.48)/view.scale,a=q.a;
  const radius=interior?2:2,off=t*.22,ty=t*.20,tz=t*.31,tw=t*.17;
  // This source is a partial empty building corner (not a complete enclosed
  // room). Enter from its open capture side, look across measured wall/floor
  // surfaces, then retreat along the same host-clock path. No geometry is
  // added, transformed or filled while inside. Exact old projection at 0/26
  // and the explicit clean study opt-out is deliberately retained.
  const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)},u=t/DURATION,journey=interior&&materialPlan?.studyComposition!==false?smooth(t/6)*(1-smooth((t-20)/6)):0;
  if(journey>0){
   const slide=smooth((u-.18)/.60),targetEye=[.285-.17*slide,-.20+.025*sin(Math.PI*u),-.15+.018*sin(Math.PI*u)],targetForward=norm([-.91+.41*slide,1,.035-.065*sin(Math.PI*u)]),
    eye=Z.map((v,i)=>v*view.distance*(1-journey)+targetEye[i]*journey),
    F=norm(Z.map((v,i)=>-v*(1-journey)+targetForward[i]*journey)),R=norm(cross(F,[0,0,1])),U=cross(R,F),
    fp=f*view.distance*(1-journey)+H*.5/Math.tan(Math.PI*63/360)*journey,near=.18*(1-journey)+.035*journey;
   for(let i=0;i<N;i++){
    const x=points[i*3]-eye[0],y=points[i*3+1]-eye[1],z=points[i*3+2]-eye[2],d=x*F[0]+y*F[1]+z*F[2];
    if(d<=near)continue;const sx=round(W/2+fp*(x*R[0]+y*R[1]+z*R[2])/d),sy=round(H/2-fp*(x*U[0]+y*U[1]+z*U[2])/d),zv=-d;
    if(sx<-radius||sy<-radius||sx>=W+radius||sy>=H+radius)continue;
    const color=colors[i];for(let j=max(0,sy-radius);j<=min(H-1,sy+radius);j++){const span=Math.floor(Math.sqrt(radius*radius-(j-sy)*(j-sy)));for(let k=j*W+max(0,sx-span),last=j*W+min(W-1,sx+span);k<=last;k++){if(zv>=depth[k]){depth[k]=zv;pixels[k]=color}}}
   }
  }else for(let i=0;i<N;i++){
   let x=points[3*i],y=points[3*i+1],z=points[3*i+2];
   // Source-normalized continuous shears and reversible motion:
   // Interior depth passage versus industrial axial registration.
   if(a>0){
    if(interior){
     // Push depth only slightly, opening actual scanned planes without fabricating a wall.
     // Entrance advances as an intact spatial volume; wall sections hinge with depth.
     x=x*(1+.09*a)+a*.04*sin(5*z+9*y+t*.17);
     z=z+a*.04*sin(5*x+8*y+t*.13);
     y=y*(1+.27*a)+a*.055*sin(5*x+5*z+t*.14);
    }else{
     // Press-like axial register motion of the actual scanned industrial object.
     // No component replacement: smooth local vertical compression and lateral rake.
     const h=(z+.5),stage=sin(Math.PI*2*h);
     z=z*(1-.13*a)+a*.18*stage*sin(1.25+t*.35);
     x=x*(1+.40*a*(.5+.5*sin(16*h-t*.37)))+a*.15*sin(6*h+t*.23);
     y=y*(1+.23*a)+a*.12*sin(12*h-t*.31);
    }
   }
   const zv=x*Z[0]+y*Z[1]+z*Z[2],distance=view.distance,fp=f*distance/max(.18,distance-zv);
   const sx=round(W/2+fp*(x*X[0]+y*X[1]+z*X[2])),sy=round(H/2-fp*(x*Y[0]+y*Y[1]+z*Y[2]));
   if(sx<-radius||sy<-radius||sx>=W+radius||sy>=H+radius)continue;
   // Every point only covers its local circular screen footprint; no synthetic fill in absent geometry.
   const color=colors[i];for(let j=max(0,sy-radius);j<=min(H-1,sy+radius);j++){const span=Math.floor(Math.sqrt(radius*radius-(j-sy)*(j-sy)));for(let k=j*W+max(0,sx-span),last=j*W+min(W-1,sx+span);k<=last;k++){if(zv>=depth[k]){depth[k]=zv;pixels[k]=color}}}
  }
  if(a>0){const data=frame.data;for(let k=0;k<depth.length;k++){if(!data[4*k+3])continue;const wave=.5+.5*cos(depth[k]*(interior?46:66)+(interior?t*.22:t*.34)),v=1-a*.25*wave;for(let j=0;j<3;j++)data[4*k+j]=round(data[4*k+j]*v)}}
  const r=optics.apply(frame,t,false);lastFrame=studyLayer.apply(r.image,frame,t,materialPlan);rawG.putImageData(lastFrame,0,0);outG.fillStyle=bg;outG.fillRect(0,0,W,H);outG.drawImage(raw,0,0);
  return c
 }
 draw.sourceWitness=()=>({raw:frame,treated:lastFrame,depth,background:bg});
 draw.dispose=()=>{studyLayer.dispose();disposed=true;lastFrame=frame=pixels=depth=optics=null;c.width=c.height=raw.width=raw.height=1};
 return draw
}
